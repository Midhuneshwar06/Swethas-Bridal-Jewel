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

export const uploadProductImage = async (file) => {
  if (!hasSupabaseConfig) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("Image preview could not be read."));
      reader.readAsDataURL(file);
    });
  }
  const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, "-");
  const path = `${Date.now()}-${safeName}`;
  const { error } = await supabase.storage
    .from("product-images")
    .upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw error;
  const { data } = supabase.storage.from("product-images").getPublicUrl(path);
  return data.publicUrl;
};
