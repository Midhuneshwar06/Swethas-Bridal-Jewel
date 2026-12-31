import { supabase, supabaseRawUrl, supabaseUrl, hasSupabaseConfig } from "./supabaseClient";

const resolveProductImage = (image) => {
  if (!image || !supabaseRawUrl || supabaseUrl === supabaseRawUrl) return image;
  const rawPrefix = `${supabaseRawUrl}/storage/v1/object/public/`;
  if (image.startsWith(rawPrefix)) {
    return `${supabaseUrl}/storage/v1/object/public/${image.slice(rawPrefix.length)}`;
  }
  return image;
};

const LOCAL_PRODUCTS_KEY = "swethas-bridal-jewels-products";
const LEGACY_PRODUCTS_KEY = "xyz-jewelers-products";
const LOCAL_CATEGORIES_KEY = "swethas-bridal-jewels-custom-categories";
const LEGACY_CATEGORIES_KEY = "xyz-jewelers-custom-categories";

const isMissingCategoriesTable = (error) =>
  error?.code === "42P01" || error?.code === "PGRST205";

export const normalizeCategories = (list, fallback = ["All"]) => {
  const source = Array.isArray(list) ? list : fallback;
  const seen = new Set(["all"]);
  const cleaned = ["All"];
  for (const item of source) {
    const name = typeof item === "string" ? item.trim().replace(/\s+/g, " ") : "";
    if (!name) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    cleaned.push(name);
  }
  return cleaned;
};

export const readLocalCategories = (fallbackCategories) => {
  try {
    const saved = JSON.parse(
      localStorage.getItem(LOCAL_CATEGORIES_KEY) ||
      localStorage.getItem(LEGACY_CATEGORIES_KEY)
    );
    return normalizeCategories(
      Array.isArray(saved) && saved.length ? saved : fallbackCategories,
      fallbackCategories
    );
  } catch {
    return normalizeCategories(fallbackCategories, fallbackCategories);
  }
};

export const saveLocalCategories = (categories) =>
  localStorage.setItem(LOCAL_CATEGORIES_KEY, JSON.stringify(normalizeCategories(categories)));

export const loadCategories = async (fallbackCategories) => {
  const local = readLocalCategories(fallbackCategories);
  if (!hasSupabaseConfig) return local;
  const { data, error } = await supabase.from("categories").select("name").order("id");
  if (error) {
    if (isMissingCategoriesTable(error)) return local;
    throw error;
  }
  return normalizeCategories((data || []).map((row) => row.name));
};

export const createCategory = async (name) => {
  const trimmed = name.trim().replace(/\s+/g, " ");
  if (!hasSupabaseConfig) return { name: trimmed, localOnly: true };
  const { data, error } = await supabase
    .from("categories")
    .insert({ name: trimmed })
    .select("name")
    .single();
  if (error) {
    if (isMissingCategoriesTable(error)) return { name: trimmed, localOnly: true };
    if (error.code === "23505") throw new Error("Category already exists.");
    throw error;
  }
  return { name: data.name, localOnly: false };
};

export const removeCategory = async (name) => {
  if (!hasSupabaseConfig) return { localOnly: true };
  const { error } = await supabase.from("categories").delete().eq("name", name);
  if (error) {
    if (isMissingCategoriesTable(error)) return { localOnly: true };
    throw error;
  }
  return { localOnly: false };
};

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
  return (data || []).map((product) => ({
    ...product,
    image: resolveProductImage(product.image)
  }));
};

export const saveLocalProducts = (products) =>
  localStorage.setItem(LOCAL_PRODUCTS_KEY, JSON.stringify(products));

export const addProduct = async (product) => {
  if (!hasSupabaseConfig) return { ...product, id: `local-${Date.now()}` };
  const { data, error } = await supabase.from("products").insert(product).select().single();
  if (error) throw error;
  return { ...data, image: resolveProductImage(data.image) };
};

export const updateProduct = async (id, updates) => {
  if (!hasSupabaseConfig) return { id, ...updates };
  const { data, error } = await supabase
    .from("products")
    .update(updates)
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return { ...data, image: resolveProductImage(data.image) };
};

export const removeProduct = async (id) => {
  if (!hasSupabaseConfig) return;
  const { data: product, error: productError } = await supabase
    .from("products")
    .select("image")
    .eq("id", id)
    .maybeSingle();
  if (productError) throw productError;

  const { error } = await supabase.from("products").delete().eq("id", id);
  if (error) throw error;

  const prefixes = [...new Set([supabaseUrl, supabaseRawUrl].filter(Boolean))].map(
    (base) => `${base}/storage/v1/object/public/product-images/`
  );
  const matchedPrefix = prefixes.find((prefix) => product?.image?.startsWith(prefix));
  if (matchedPrefix) {
    const path = product.image.slice(matchedPrefix.length).split("?")[0];
    const { error: storageError } = await supabase.storage
      .from("product-images")
      .remove([decodeURIComponent(path)]);
    if (storageError) throw storageError;
  }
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
