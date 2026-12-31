import { createClient } from "@supabase/supabase-js";

const rawUrl = import.meta.env.VITE_SUPABASE_URL;
const publishableKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY;

const isLocalHost =
  typeof window !== "undefined" &&
  (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");

const useVercelProxy =
  import.meta.env.PROD &&
  typeof window !== "undefined" &&
  !isLocalHost &&
  Boolean(rawUrl && rawUrl.includes(".supabase.co"));

export const supabaseRawUrl = rawUrl ? rawUrl.replace(/\/$/, "") : "";
export const supabaseUrl = useVercelProxy
  ? `${window.location.origin}/api/supabase`
  : supabaseRawUrl;

export const hasSupabaseConfig = Boolean(supabaseUrl && publishableKey);
export const supabase = hasSupabaseConfig ? createClient(supabaseUrl, publishableKey) : null;
