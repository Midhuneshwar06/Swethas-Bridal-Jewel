import { supabase, hasSupabaseConfig } from "./supabaseClient";

const USERS_KEY = "swethas-bridal-jewels-demo-users";
const SESSION_KEY = "swethas-bridal-jewels-demo-session";
const LEGACY_USERS_KEY = "xyz-jewelers-demo-users";
const LEGACY_SESSION_KEY = "xyz-jewelers-demo-session";
const ADMIN_EMAILS = ["admin1@xyz.com", "admin2@xyz.com", "admin3@xyz.com"];
const roleForEmail = (email) => ADMIN_EMAILS.includes(email.trim().toLowerCase()) ? "admin" : "customer";

const readUsers = () => {
  try {
    const saved = localStorage.getItem(USERS_KEY) || localStorage.getItem(LEGACY_USERS_KEY);
    return JSON.parse(saved || "[]");
  } catch {
    return [];
  }
};

const writeUsers = (users) => localStorage.setItem(USERS_KEY, JSON.stringify(users));
const hashPassword = async (password) => {
  const bytes = new TextEncoder().encode(password);
  const digest = await window.crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
};
const saveSession = (user) => {
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  return user;
};

export const getDemoSession = () => {
  if (hasSupabaseConfig) return null;
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY) || localStorage.getItem(LEGACY_SESSION_KEY));
  } catch {
    return null;
  }
};

export const getSupabaseSession = async () => {
  if (!hasSupabaseConfig) return null;
  const { data } = await supabase.auth.getSession();
  const sessionUser = data.session?.user;
  if (!sessionUser) return null;
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", sessionUser.id)
    .maybeSingle();
  if (profileError) throw profileError;
  if (!profile) throw new Error("Supabase account created, but its profile was not found.");
  return {
    id: sessionUser.id,
    name: sessionUser.user_metadata?.name || sessionUser.email?.split("@")[0],
    email: sessionUser.email,
    role: profile?.role || "customer",
    provider: sessionUser.app_metadata?.provider || "email"
};
}

export const onSupabaseAuthChange = (callback) => {
  if (!hasSupabaseConfig) return () => {};
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    if (!session) {
      callback(null);
      return;
    }
    getSupabaseSession().then(callback).catch(() => callback(null));
  });
  return () => data.subscription.unsubscribe();
};

export const createDemoAccount = async ({ name, email, password }) => {
  const normalizedEmail = email.trim().toLowerCase();
  const users = readUsers();
  if (users.some((user) => user.email === normalizedEmail)) throw new Error("An account with this email already exists.");
  const user = {
    id: `local-${Date.now()}`,
    name: name.trim(),
    email: normalizedEmail,
    passwordHash: await hashPassword(password),
    role: roleForEmail(normalizedEmail),
    provider: "email"
  };
  writeUsers([...users, user]);
  const { passwordHash: _passwordHash, ...session } = user;
  return saveSession(session);
};

export const createSupabaseAccount = async ({ name, email, password }) => {
  if (!hasSupabaseConfig) return createDemoAccount({ name, email, password });
  const { data, error } = await supabase.auth.signUp({
    email: email.trim().toLowerCase(),
    password,
    options: { data: { name: name.trim() } }
  });
  if (error) throw error;
  if (!data.session) return { pendingConfirmation: true, email: email.trim().toLowerCase() };
  const user = await getSupabaseSession();
  if (!user) throw new Error("Supabase account created, but no session was returned.");
  return user;
};

export const signInDemoAccount = async ({ email, password }) => {
  const normalizedEmail = email.trim().toLowerCase();
  const user = readUsers().find((item) => item.email === normalizedEmail);
  if (!user || user.passwordHash !== await hashPassword(password)) throw new Error("Email or password is incorrect.");
  const { passwordHash: _passwordHash, ...storedUser } = user;
  const session = { ...storedUser, role: roleForEmail(normalizedEmail) };
  return saveSession(session);
};

export const signInSupabaseAccount = async ({ email, password }) => {
  if (!hasSupabaseConfig) return signInDemoAccount({ email, password });
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
  if (error) throw error;
  return getSupabaseSession();
};

export const signInDemoProvider = () => {
  return saveSession({ id: `demo-google-${Date.now()}`, name: "Google Demo User", email: "google.demo@xyzjewelers.local", role: "customer", provider: "google" });
};

export const signInSupabaseProvider = async (provider) => {
  if (!hasSupabaseConfig) return signInDemoProvider();
  if (provider !== "google") throw new Error("Only Google OAuth is enabled.");
  const { error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: `${window.location.origin}/`,
      queryParams: { prompt: "select_account" }
    }
  });
  if (error) throw error;
};

export const signInWithGoogleIdToken = async (credential) => {
  if (!hasSupabaseConfig) {
    return saveSession({
      id: `demo-google-${Date.now()}`,
      name: "Google Demo User",
      email: "google.demo@xyzjewelers.local",
      role: "customer",
      provider: "google"
    });
  }
  const { error } = await supabase.auth.signInWithIdToken({
    provider: "google",
    token: credential
  });
  if (error) throw error;
  return getSupabaseSession();
};

export const signOutDemo = () => {
  localStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(LEGACY_SESSION_KEY);
};
export const signOutSupabase = async () => {
  if (hasSupabaseConfig) await supabase.auth.signOut();
  else signOutDemo();
};
