import { supabase, hasSupabaseConfig } from "./supabaseClient";

const LOCAL_PRODUCTS_KEY = "swethas-bridal-jewels-products";
const LEGACY_PRODUCTS_KEY = "xyz-jewelers-products";

export const loadProducts = async (fallbackProducts) => {
  if (!hasSupabaseConfig) {
    try {
      return JSON.parse(localStorage.getItem(LOCAL_PRODUCTS_KEY) || localStorage.getItem(LEGACY_PRODUCTS_KEY)) || fallbackProducts;
    } catch {
      return fallbackProducts;
    }
  }
  const { data, error } = await supabase.from("products").select("*").order("id");
  if (error) throw error;
  return data;
};

export const saveLocalProducts = (products) =>
  localStorage.setItem(LOCAL_PRODUCTS_KEY, JSON.stringify(products));

export const addProduct = async (product) => {
  if (!hasSupabaseConfig) return { ...product, id: `local-${Date.now()}` };
  const { data, error } = await supabase.from("products").insert(product).select().single();
  if (error) throw error;
  return data;
};

export const removeProduct = async (id) => {
  if (!hasSupabaseConfig) return;
  const { error } = await supabase.from("products").delete().eq("id", id);
  if (error) throw error;
};

export const updateProductCategory = async (fromCategory, toCategory) => {
  if (!hasSupabaseConfig) return;
  const { error } = await supabase
    .from("products")
    .update({ category: toCategory })
    .eq("category", fromCategory);
  if (error) throw error;
};
