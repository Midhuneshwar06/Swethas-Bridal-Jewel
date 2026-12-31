import React, { useEffect, useRef, useState } from "react";
import {
  createSupabaseAccount,
  signInSupabaseAccount,
  signInWithGoogleIdToken
} from "./authService";
import { hasSupabaseConfig } from "./supabaseClient";

const GOOGLE_CLIENT_ID =
  import.meta.env.VITE_GOOGLE_CLIENT_ID ||
  "605741708322-6g864i4mmggbho6qb8abu9ero4p2ia3v.apps.googleusercontent.com";

export default function AuthModal({ onClose, onAuthenticated }) {
  const [mode, setMode] = useState("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const googleButtonRef = useRef(null);

  useEffect(() => {
    if (!hasSupabaseConfig) return;
    const initializeGoogle = () => {
      if (!window.google?.accounts?.id || !googleButtonRef.current) return;
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        auto_select: false,
        cancel_on_tap_outside: false,
        callback: async ({ credential }) => {
          setError("");
          setBusy(true);
          try {
            const user = await signInWithGoogleIdToken(credential);
            onAuthenticated(user);
            onClose();
          } catch (err) {
            const msg = err?.message || "";
            if (/failed to fetch|networkerror|load failed/i.test(msg)) {
              setError("Could not reach the authentication server. Your network/ISP may be blocking *.supabase.co — enable Secure DNS (DNS-over-HTTPS) in your browser settings or try another network.");
            } else {
              setError(msg || "Google sign-in failed.");
            }
          } finally {
            setBusy(false);
          }
        }
      });
      window.google.accounts.id.renderButton(googleButtonRef.current, {
        type: "standard",
        theme: "outline",
        size: "large",
        text: "signin_with",
        shape: "rectangular",
        width: 320
      });
    };

    if (window.google?.accounts?.id) {
      initializeGoogle();
      return;
    }
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = initializeGoogle;
    document.head.appendChild(script);
    return () => script.remove();
  }, [onAuthenticated, onClose]);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const user = mode === "signup"
        ? await createSupabaseAccount({ name, email, password })
        : await signInSupabaseAccount({ email, password });
      if (user?.pendingConfirmation) {
        setNotice("Account created. Check your email to confirm it, then sign in.");
        setMode("signin");
        setPassword("");
        return;
      }
      onAuthenticated(user);
      onClose();
    } catch (err) {
      const msg = err?.message || "";
      if (/failed to fetch|networkerror|load failed/i.test(msg)) {
        setError("Could not reach the authentication server. Your network/ISP may be blocking *.supabase.co — enable Secure DNS (DNS-over-HTTPS) in your browser settings or try another network.");
      } else {
        setError(msg || "Unable to authenticate.");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="bg-[#fbf5f0] max-w-md w-full p-7 sm:p-9 border border-[#d4af37]/60 shadow-2xl relative"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute right-5 top-5 text-[#6d4f55] hover:text-[#c41e3a]"
          aria-label="Close authentication"
        >
          ×
        </button>
        <p className="text-[10px] uppercase tracking-[0.24em] text-[#a67c1a] mb-2">
          Swetha's Bridal Jewels
        </p>
        <h2
          className="text-3xl font-normal text-[#240c11] mb-6"
          style={{ fontFamily: "'Cormorant Garamond', serif" }}
        >
          {mode === "signup" ? "Create your account" : "Welcome back"}
        </h2>

        <div className="grid grid-cols-2 border-b border-[#e4cf9f] mb-6">
          {["signin", "signup"].map((tab) => (
            <button
              key={tab}
              onClick={() => { setMode(tab); setError(""); }}
              className={`pb-3 text-xs uppercase tracking-[0.14em] ${
                mode === tab ? "border-b-2 border-[#c41e3a] text-[#c41e3a] font-medium" : "text-[#6d4f55]"
              }`}
            >
              {tab === "signin" ? "Sign In" : "Create Account"}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="space-y-4">
          {mode === "signup" && (
            <label className="block text-xs text-[#5e2a35]">
              Full name
              <input
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="mt-1.5 w-full border border-[#e4cf9f] bg-[#fffdf9] px-3 py-2.5 text-sm text-[#240c11] focus:outline-none focus:border-[#c41e3a]"
              />
            </label>
          )}
          <label className="block text-xs text-[#5e2a35]">
            Email address
            <input
              required
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-1.5 w-full border border-[#e4cf9f] bg-[#fffdf9] px-3 py-2.5 text-sm text-[#240c11] focus:outline-none focus:border-[#c41e3a]"
            />
          </label>
          <label className="block text-xs text-[#5e2a35]">
            Password
            <div className="relative">
              <input
                required
                type={showPassword ? "text" : "password"}
                minLength={6}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="mt-1.5 w-full border border-[#e4cf9f] bg-[#fffdf9] px-3 py-2.5 pr-16 text-sm text-[#240c11] focus:outline-none focus:border-[#c41e3a]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                className="absolute right-3 top-1/2 translate-y-[-35%] text-[10px] uppercase tracking-[0.12em] text-[#6d4f55] hover:text-[#c41e3a]"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </label>
          {error && <p className="text-xs text-[#c41e3a]">{error}</p>}
          {notice && <p className="text-xs text-green-700">{notice}</p>}
          <button
            disabled={busy}
            className="w-full bg-[#c41e3a] text-[#fff8ee] hover:bg-[#9e162e] py-3 text-xs uppercase tracking-[0.2em] disabled:opacity-60 transition-colors"
          >
            {busy ? "Please wait…" : mode === "signup" ? "Create Account" : "Sign In"}
          </button>
        </form>

        <div className="flex items-center gap-3 my-5 text-[10px] uppercase tracking-[0.16em] text-[#a67c1a]">
          <span className="h-px bg-[#e4cf9f] flex-1" /> or <span className="h-px bg-[#e4cf9f] flex-1" />
        </div>
        <div className="grid grid-cols-1 gap-3">
          {hasSupabaseConfig ? (
            <div ref={googleButtonRef} className="flex justify-center" />
          ) : (
            <button
              onClick={async () => {
                const user = await signInWithGoogleIdToken("");
                onAuthenticated(user);
                onClose();
              }}
              className="border border-[#e4cf9f] bg-[#fffdf9] py-2.5 text-xs flex items-center justify-center gap-2 hover:border-[#c41e3a] hover:text-[#c41e3a]"
            >
              Google Demo
            </button>
          )}
        </div>
        {!hasSupabaseConfig && (
          <p className="mt-5 text-[10px] leading-relaxed text-[#6d4f55] text-center">
            Demo mode stores accounts only in this browser. Google sign-in is simulated.
          </p>
        )}
      </div>
    </div>
  );
}
