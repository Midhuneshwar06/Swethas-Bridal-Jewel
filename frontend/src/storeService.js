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
const readOwner = (name) => localStorage.getItem(localKey(`${name}-owner`)) || "guest";
const writeOwner = (name, owner) => localStorage.setItem(localKey(`${name}-owner`), owner || "guest");

const mergeCarts = (remoteCart, guestCart) => {
  const merged = new Map();
  for (const item of remoteCart) {
    merged.set(String(item.productId), { productId: item.productId, quantity: Number(item.quantity || 1) });
  }
  for (const item of guestCart) {
    const key = String(item.productId);
    const existing = merged.get(key);
    if (existing) {
      merged.set(key, { productId: existing.productId, quantity: existing.quantity + Number(item.quantity || 1) });
    } else {
      merged.set(key, { productId: item.productId, quantity: Number(item.quantity || 1) });
    }
  }
  return [...merged.values()];
};

export const clearLocalSessionCart = () => {
  writeLocal("cart", []);
  writeOwner("cart", "guest");
  writeLocal("wishlist", []);
  writeOwner("wishlist", "guest");
};

export const loadCart = async (userId) => {
  const localCart = readLocal("cart", []);
  if (!hasSupabaseConfig || !userId) return localCart;
  const { data, error } = await supabase.from("cart_items").select("product_id,quantity").eq("user_id", userId);
  if (error) throw error;
  const remoteCart = (data || []).map((item) => ({ productId: item.product_id, quantity: item.quantity }));
  const owner = readOwner("cart");
  if (owner === "guest" && localCart.length > 0) {
    const merged = mergeCarts(remoteCart, localCart);
    try {
      await saveCart(userId, merged);
    } catch {
      writeLocal("cart", merged);
    }
    return merged;
  }
  writeLocal("cart", remoteCart);
  writeOwner("cart", userId);
  return remoteCart;
};

export const saveCart = async (userId, cart) => {
  writeLocal("cart", cart);
  writeOwner("cart", userId || "guest");
  if (!hasSupabaseConfig || !userId) return;
  if (cart.length) {
    const rows = cart.map((item) => ({
      user_id: userId,
      product_id: item.productId,
      quantity: item.quantity
    }));
    const { error: upsertError } = await supabase
      .from("cart_items")
      .upsert(rows, { onConflict: "user_id,product_id" });
    if (upsertError) throw upsertError;
  }
  const { data: existingRows, error: fetchError } = await supabase
    .from("cart_items")
    .select("product_id")
    .eq("user_id", userId);
  if (fetchError) throw fetchError;
  const keepIds = new Set(cart.map((item) => String(item.productId)));
  const staleIds = (existingRows || [])
    .map((row) => row.product_id)
    .filter((id) => !keepIds.has(String(id)));
  if (staleIds.length) {
    const { error: deleteError } = await supabase
      .from("cart_items")
      .delete()
      .eq("user_id", userId)
      .in("product_id", staleIds);
    if (deleteError) throw deleteError;
  }
};

export const loadWishlist = async (userId) => {
  const localIds = readLocal("wishlist", []);
  if (!hasSupabaseConfig || !userId) return localIds;
  const { data, error } = await supabase.from("wishlists").select("product_id").eq("user_id", userId);
  if (error) throw error;
  const remoteIds = (data || []).map((item) => item.product_id);
  const owner = readOwner("wishlist");
  if (owner === "guest" && localIds.length > 0) {
    const merged = [...new Set([...remoteIds, ...localIds])];
    try {
      await saveWishlist(userId, merged);
    } catch {
      writeLocal("wishlist", merged);
    }
    return merged;
  }
  writeLocal("wishlist", remoteIds);
  writeOwner("wishlist", userId);
  return remoteIds;
};

export const saveWishlist = async (userId, ids) => {
  const uniqueIds = [...new Set(ids)];
  writeLocal("wishlist", uniqueIds);
  writeOwner("wishlist", userId || "guest");
  if (!hasSupabaseConfig || !userId) return;
  if (uniqueIds.length) {
    const rows = uniqueIds.map((id) => ({ user_id: userId, product_id: id }));
    const { error: upsertError } = await supabase
      .from("wishlists")
      .upsert(rows, { onConflict: "user_id,product_id" });
    if (upsertError) throw upsertError;
  }
  const { data: existingRows, error: fetchError } = await supabase
    .from("wishlists")
    .select("product_id")
    .eq("user_id", userId);
  if (fetchError) throw fetchError;
  const keepIds = new Set(uniqueIds.map((id) => String(id)));
  const staleIds = (existingRows || [])
    .map((row) => row.product_id)
    .filter((id) => !keepIds.has(String(id)));
  if (staleIds.length) {
    const { error: deleteError } = await supabase
      .from("wishlists")
      .delete()
      .eq("user_id", userId)
      .in("product_id", staleIds);
    if (deleteError) throw deleteError;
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

export const updateOrderStatus = async (orderId, status) => {
  if (!hasSupabaseConfig) {
    const orders = readLocal("orders", []).map((order) =>
      String(order.id) === String(orderId) ? { ...order, status } : order
    );
    writeLocal("orders", orders);
    return { id: orderId, status };
  }
  const { data, error } = await supabase
    .from("orders")
    .update({ status })
    .eq("id", orderId)
    .select("id,status")
    .single();
  if (error) throw error;
  return data;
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
