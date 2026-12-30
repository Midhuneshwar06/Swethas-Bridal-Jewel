import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};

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

    const { items } = await request.json();
    if (!Array.isArray(items) || items.length === 0) throw new Error("Cart is empty.");
    const ids = items.map((item) => item.productId);
    const service = createClient(supabaseUrl, serviceKey);
    const { data: products, error } = await service
      .from("products")
      .select("id,price")
      .in("id", ids);
    if (error) throw error;

    const priceMap = new Map(products?.map((p) => [String(p.id), Number(p.price)]));
    const amount = items.reduce((sum, item) => {
      const price = priceMap.get(String(item.productId));
      const quantity = Number(item.quantity);
      if (!price || !Number.isFinite(quantity) || quantity < 1) throw new Error("Invalid cart item.");
      return sum + price * quantity;
    }, 0);
    if (!amount || amount < 1) throw new Error("Invalid cart amount.");

    const keyId = Deno.env.get("RAZORPAY_KEY_ID")!;
    const keySecret = Deno.env.get("RAZORPAY_KEY_SECRET")!;
    const razorpayResponse = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${btoa(`${keyId}:${keySecret}`)}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        amount: Math.round(amount * 100),
        currency: "INR",
        receipt: `xyz-${Date.now()}`
      })
    });
    const razorpayOrder = await razorpayResponse.json();
    if (!razorpayResponse.ok) throw new Error(razorpayOrder.error?.description || "Razorpay order creation failed.");

    return new Response(JSON.stringify({
      order_id: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      key_id: keyId
    }), { headers: { ...cors, "Content-Type": "application/json" } });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400,
      headers: { ...cors, "Content-Type": "application/json" }
    });
  }
});
