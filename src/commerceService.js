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

export const createOrder = async ({ userId, email, items, subtotal }) => {
  const order = {
    id: `XYZ-${Date.now()}`,
    user_id: userId || null,
    email,
    status: "confirmed",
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
