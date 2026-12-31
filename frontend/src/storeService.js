import { supabase, hasSupabaseConfig } from "./supabaseClient";

const localKey = (name) => `swethas-bridal-jewels-${name}`;
const legacyLocalKey = (name) => `xyz-jewelers-${name}`;
const readLocal = (name, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(localKey(name)) || localStorage.getItem(legacyLocalKey(name))) || fallback;
  } catch {
    return fallback;
  }
};
const writeLocal = (name, value) => localStorage.setItem(localKey(name), JSON.stringify(value));

export const loadCart = async (userId) => {
  if (!hasSupabaseConfig || !userId) return readLocal("cart", []);
  const { data, error } = await supabase.from("cart_items").select("product_id,quantity").eq("user_id", userId);
  if (error) throw error;
  return data.map((item) => ({ productId: item.product_id, quantity: item.quantity }));
};

export const saveCart = async (userId, cart) => {
  writeLocal("cart", cart);
  if (!hasSupabaseConfig || !userId) return;
  await supabase.from("cart_items").delete().eq("user_id", userId);
  if (cart.length) {
    const { error } = await supabase.from("cart_items").insert(
      cart.map((item) => ({ user_id: userId, product_id: item.productId, quantity: item.quantity }))
    );
    if (error) throw error;
  }
};

export const loadWishlist = async (userId) => {
  if (!hasSupabaseConfig || !userId) return readLocal("wishlist", []);
  const { data, error } = await supabase.from("wishlists").select("product_id").eq("user_id", userId);
  if (error) throw error;
  return data.map((item) => item.product_id);
};

export const saveWishlist = async (userId, ids) => {
  writeLocal("wishlist", ids);
  if (!hasSupabaseConfig || !userId) return;
  await supabase.from("wishlists").delete().eq("user_id", userId);
  if (ids.length) {
    const { error } = await supabase.from("wishlists").insert(ids.map((id) => ({ user_id: userId, product_id: id })));
    if (error) throw error;
  }
};

export const createOrder = async ({ userId, customerName, email, items, subtotal }) => {
  const resolvedName = customerName?.trim() || email?.split("@")[0] || "Guest Customer";
  const order = {
    id: `XYZ-${Date.now()}`,
    user_id: userId || null,
    customer_name: resolvedName,
    email,
    status: "confirmed",
    payment_status: hasSupabaseConfig ? "pending" : "paid",
    subtotal,
    items,
    created_at: new Date().toISOString()
  };
  if (!hasSupabaseConfig) {
    const orders = readLocal("orders", []);
    writeLocal("orders", [order, ...orders]);
    return order;
  }
  const { data, error } = await supabase.from("orders").insert({
    user_id: userId || null,
    customer_name: resolvedName,
    email,
    status: "confirmed",
    subtotal,
    items
  }).select().single();
  if (error) throw error;
  return data;
};

export const loadOrders = async (userId) => {
  if (!hasSupabaseConfig || !userId) return readLocal("orders", []);
  const { data, error } = await supabase.from("orders").select("*").eq("user_id", userId).order("created_at", { ascending: false });
  if (error) throw error;
  return data;
};

const enrichOrderCustomerName = (order, profileMap) => ({
  ...order,
  customer_name:
    order.customer_name?.trim() ||
    (order.user_id ? profileMap.get(order.user_id) : "") ||
    order.email?.split("@")[0] ||
    "Guest Customer"
});

export const loadAllOrders = async () => {
  if (!hasSupabaseConfig) {
    const localOrders = readLocal("orders", []);
    return [...localOrders]
      .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
      .map((order) => enrichOrderCustomerName(order, new Map()));
  }

  const { data: ordersData, error } = await supabase
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;

  const userIds = [...new Set((ordersData || []).map((o) => o.user_id).filter(Boolean))];
  const profileMap = new Map();
  if (userIds.length > 0) {
    const { data: profilesData, error: profilesError } = await supabase
      .from("profiles")
      .select("id,name")
      .in("id", userIds);
    if (!profilesError && profilesData) {
      for (const profile of profilesData) {
        if (profile.name) profileMap.set(profile.id, profile.name);
      }
    }
  }

  return (ordersData || []).map((order) => enrichOrderCustomerName(order, profileMap));
};

export const loadAllProfiles = async () => {
  if (!hasSupabaseConfig) {
    try {
      const saved =
        localStorage.getItem("swethas-bridal-jewels-demo-users") ||
        localStorage.getItem("xyz-jewelers-demo-users");
      const users = JSON.parse(saved || "[]");
      return users.map((user) => ({
        id: user.id,
        name: user.name || user.email?.split("@")[0] || "Customer",
        email: user.email || "—",
        role: user.role || "customer",
        created_at: user.created_at || null
      }));
    } catch {
      return [];
    }
  }

  const { data, error } = await supabase
    .from("profiles")
    .select("id,name,email,role,created_at")
    .order("created_at", { ascending: false });

  if (error) {
    // Fallback if migration 005 hasn't added the profiles.email column yet
    if (error.code === "42703" || String(error.message || "").includes("email")) {
      const { data: legacyData, error: legacyError } = await supabase
        .from("profiles")
        .select("id,name,role,created_at")
        .order("created_at", { ascending: false });
      if (legacyError) throw legacyError;
      return legacyData || [];
    }
    throw error;
  }

  return data || [];
};
