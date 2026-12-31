import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};

const hex = (buffer: ArrayBuffer) =>
  Array.from(new Uint8Array(buffer)).map((b) => b.toString(16).padStart(2, "0")).join("");

serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const authHeader = request.headers.get("Authorization") ?? "";
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const authClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } }
    });
    const { data: { user }, error: authError } = await authClient.auth.getUser();
    if (authError || !user) throw new Error("Authentication required.");

    const body = await request.json();
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, items } = body;
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !Array.isArray(items)) {
      throw new Error("Invalid payment response.");
    }

    const keyId = Deno.env.get("RAZORPAY_KEY_ID")!;
    const keySecret = Deno.env.get("RAZORPAY_KEY_SECRET")!;
    const expected = `${razorpay_order_id}|${razorpay_payment_id}`;
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(keySecret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );
    const signature = hex(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(expected)));
    if (signature !== razorpay_signature) throw new Error("Payment signature verification failed.");

    const authorization = `Basic ${btoa(`${keyId}:${keySecret}`)}`;
    const paymentResponse = await fetch(`https://api.razorpay.com/v1/payments/${razorpay_payment_id}`, {
      headers: { Authorization: authorization }
    });
    const payment = await paymentResponse.json();
    if (!paymentResponse.ok || payment.status !== "captured") throw new Error("Payment was not captured.");

    const orderResponse = await fetch(`https://api.razorpay.com/v1/orders/${razorpay_order_id}`, {
      headers: { Authorization: authorization }
    });
    const razorpayOrder = await orderResponse.json();
    if (!orderResponse.ok) throw new Error("Razorpay order verification failed.");

    const service = createClient(supabaseUrl, serviceKey);
    const ids = items.map((item) => item.productId);
    const { data: products, error } = await service
      .from("products")
      .select("id,name,price")
      .in("id", ids);
    if (error) throw error;
    const priceMap = new Map(products?.map((p) => [String(p.id), { name: p.name, price: Number(p.price) }]));
    const orderItems = items.map((item) => {
      const product = priceMap.get(String(item.productId));
      const quantity = Number(item.quantity);
      if (!product || !Number.isFinite(quantity) || quantity < 1) throw new Error("Invalid cart item.");
      return { productId: item.productId, name: product.name, price: product.price, quantity };
    });
    const subtotal = orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
    if (Math.round(subtotal * 100) !== razorpayOrder.amount) throw new Error("Payment amount mismatch.");

    const { data: order, error: orderError } = await service.from("orders").insert({
      user_id: user.id,
      customer_name: user.user_metadata?.name || user.email?.split("@")[0] || "Customer",
      email: user.email,
      status: "confirmed",
      payment_provider: "razorpay",
      payment_status: "paid",
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      subtotal,
      items: orderItems,
      paid_at: new Date().toISOString()
    }).select().single();
    if (orderError) throw orderError;

    return new Response(JSON.stringify({ order }), {
      headers: { ...cors, "Content-Type": "application/json" }
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400,
      headers: { ...cors, "Content-Type": "application/json" }
    });
  }
});
