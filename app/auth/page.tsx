"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import type { User } from "@supabase/supabase-js";

import { getAuthToken, setAuthToken } from "@/lib/api/auth";
import { getBrowserSupabaseClient, isBrowserSupabaseConfigured } from "@/lib/supabase/browser";

type AuthMode = "signin" | "signup" | "reset";

function readRecoveryTypeFromHash(): string | null {
  if (typeof window === "undefined") return null;
  const hash = window.location.hash.replace(/^#/, "");
  const params = new URLSearchParams(hash);
  return params.get("type");
}

export default function AuthPage() {
  const [mode, setMode] = useState<AuthMode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isRecoveryFlow, setIsRecoveryFlow] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  const supabaseReady = useMemo(() => isBrowserSupabaseConfigured(), []);

  useEffect(() => {
    if (!supabaseReady) return;

    const supabase = getBrowserSupabaseClient();

    supabase.auth
      .getUser()
      .then(({ data }) => {
        setUser(data.user ?? null);
      })
      .catch(() => {
        setUser(null);
      });

    const hashType = readRecoveryTypeFromHash();
    if (hashType === "recovery") {
      setIsRecoveryFlow(true);
      setMessage("Recovery session detected. Set your new password below.");
      setMode("reset");
    }

    const { data: subscription } = supabase.auth.onAuthStateChange((event, session) => {
      const accessToken = session?.access_token ?? null;
      setAuthToken(accessToken);
      setUser(session?.user ?? null);

      if (event === "PASSWORD_RECOVERY") {
        setIsRecoveryFlow(true);
        setMode("reset");
        setMessage("Password recovery verified. You can now set a new password.");
      }

      if (event === "SIGNED_IN") {
        setMessage("Signed in. Your API token is synced.");
      }

      if (event === "SIGNED_OUT") {
        setIsRecoveryFlow(false);
        setMessage("Signed out.");
      }
    });

    return () => {
      subscription.subscription.unsubscribe();
    };
  }, [supabaseReady]);

  async function onSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);

    if (!supabaseReady) {
      setError("Supabase browser auth env is not configured.");
      return;
    }

    setIsBusy(true);
    try {
      const supabase = getBrowserSupabaseClient();
      const { data, error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError) throw signInError;

      setAuthToken(data.session?.access_token ?? null);
      setUser(data.user ?? null);
      setMessage("Signed in successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed.");
    } finally {
      setIsBusy(false);
    }
  }

  async function onSignUp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);

    if (!supabaseReady) {
      setError("Supabase browser auth env is not configured.");
      return;
    }

    setIsBusy(true);
    try {
      const supabase = getBrowserSupabaseClient();
      const { error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth`,
        },
      });

      if (signUpError) throw signUpError;
      setMessage("Sign up complete. Check your email for verification link.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign up failed.");
    } finally {
      setIsBusy(false);
    }
  }

  async function onSendReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);

    if (!supabaseReady) {
      setError("Supabase browser auth env is not configured.");
      return;
    }

    setIsBusy(true);
    try {
      const supabase = getBrowserSupabaseClient();
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth`,
      });

      if (resetError) throw resetError;
      setMessage("Reset link sent. Check your inbox and open the link in this browser.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reset request failed.");
    } finally {
      setIsBusy(false);
    }
  }

  async function onUpdatePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);

    if (!supabaseReady) {
      setError("Supabase browser auth env is not configured.");
      return;
    }

    setIsBusy(true);
    try {
      const supabase = getBrowserSupabaseClient();
      const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
      if (updateError) throw updateError;

      setIsRecoveryFlow(false);
      setNewPassword("");
      setMessage("Password updated successfully. You can now sign in normally.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Password update failed.");
    } finally {
      setIsBusy(false);
    }
  }

  async function onSignOut() {
    setError(null);
    setMessage(null);

    if (!supabaseReady) {
      setError("Supabase browser auth env is not configured.");
      return;
    }

    setIsBusy(true);
    try {
      const supabase = getBrowserSupabaseClient();
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) throw signOutError;

      setAuthToken(null);
      setUser(null);
      setIsRecoveryFlow(false);
      setMessage("Signed out.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign out failed.");
    } finally {
      setIsBusy(false);
    }
  }

  const currentToken = getAuthToken();

  return (
    <main className="w-full max-w-4xl px-4 py-6 sm:px-6">
      <h1 className="text-2xl font-bold text-slate-100">Auth</h1>
      <p className="mt-1 text-sm text-slate-400">Sign in and manage password flows. Settings now focuses on preferences.</p>

      <section className="mt-6 border-t border-slate-800 pt-4">
        <div className="mb-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setMode("signin")}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${mode === "signin" ? "bg-slate-100 text-slate-900" : "border border-slate-700 bg-slate-900 text-slate-300"}`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode("signup")}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${mode === "signup" ? "bg-slate-100 text-slate-900" : "border border-slate-700 bg-slate-900 text-slate-300"}`}
          >
            Sign Up
          </button>
          <button
            type="button"
            onClick={() => setMode("reset")}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${mode === "reset" ? "bg-slate-100 text-slate-900" : "border border-slate-700 bg-slate-900 text-slate-300"}`}
          >
            Reset Password
          </button>
        </div>

        {mode === "signin" ? (
          <form onSubmit={onSignIn} className="space-y-3">
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Email"
              className="w-full rounded-lg border border-slate-800 bg-slate-900 p-2 text-sm text-slate-100 outline-none"
            />
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Password"
              className="w-full rounded-lg border border-slate-800 bg-slate-900 p-2 text-sm text-slate-100 outline-none"
            />
            <button
              type="submit"
              disabled={!supabaseReady || isBusy}
              className="rounded-lg bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-900 transition hover:bg-white disabled:opacity-50"
            >
              Sign In
            </button>
          </form>
        ) : null}

        {mode === "signup" ? (
          <form onSubmit={onSignUp} className="space-y-3">
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Email"
              className="w-full rounded-lg border border-slate-800 bg-slate-900 p-2 text-sm text-slate-100 outline-none"
            />
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Password"
              className="w-full rounded-lg border border-slate-800 bg-slate-900 p-2 text-sm text-slate-100 outline-none"
            />
            <button
              type="submit"
              disabled={!supabaseReady || isBusy}
              className="rounded-lg bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-900 transition hover:bg-white disabled:opacity-50"
            >
              Create Account
            </button>
          </form>
        ) : null}

        {mode === "reset" ? (
          <div className="space-y-4">
            <form onSubmit={onSendReset} className="space-y-3">
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Email for reset link"
                className="w-full rounded-lg border border-slate-800 bg-slate-900 p-2 text-sm text-slate-100 outline-none"
              />
              <button
                type="submit"
                disabled={!supabaseReady || isBusy}
                className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-slate-800 disabled:opacity-50"
              >
                Send Reset Link
              </button>
            </form>

            <form onSubmit={onUpdatePassword} className="space-y-3 rounded-lg border border-slate-800 bg-slate-900 p-3">
              <p className="text-xs text-slate-400">
                {isRecoveryFlow
                  ? "Recovery session detected. Enter a new password now."
                  : "After opening your reset link, return here and set a new password."}
              </p>
              <input
                type="password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                placeholder="New password"
                className="w-full rounded-lg border border-slate-800 bg-slate-950 p-2 text-sm text-slate-100 outline-none"
              />
              <button
                type="submit"
                disabled={!supabaseReady || isBusy || newPassword.length < 8}
                className="rounded-lg bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-900 transition hover:bg-white disabled:opacity-50"
              >
                Update Password
              </button>
            </form>
          </div>
        ) : null}

        <div className="mt-4 text-xs text-slate-400">
          <p>Supabase ready: {supabaseReady ? "Yes" : "No"}</p>
          <p>Current user: {user?.email ?? "Not signed in"}</p>
          <p>Token synced: {currentToken ? "Yes" : "No"}</p>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void onSignOut()}
            disabled={!supabaseReady || isBusy}
            className="rounded-lg border border-rose-800 bg-rose-950/50 px-4 py-2 text-sm font-semibold text-rose-300 transition hover:bg-rose-950 disabled:opacity-50"
          >
            Sign Out
          </button>
        </div>

        {message ? <p className="mt-3 text-sm text-emerald-400">{message}</p> : null}
        {error ? <p className="mt-3 text-sm text-rose-400">{error}</p> : null}
      </section>
    </main>
  );
}
