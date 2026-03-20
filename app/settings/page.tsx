"use client";

import { FormEvent, useEffect, useState } from "react";

import { getAuthToken, setAuthToken } from "@/lib/api/auth";

export default function SettingsPage() {
  const [tokenOverride, setTokenOverride] = useState("");
  const [devUserId, setDevUserId] = useState("");
  const [enableAnimations, setEnableAnimations] = useState(true);
  const [compactTimeline, setCompactTimeline] = useState(false);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  useEffect(() => {
    const currentToken = getAuthToken() ?? "";
    const currentDevUser = window.localStorage.getItem("moviechat.dev.userId") ?? "";
    const anim = window.localStorage.getItem("moviechat.pref.animations");
    const compact = window.localStorage.getItem("moviechat.pref.compactTimeline");

    setTokenOverride(currentToken);
    setDevUserId(currentDevUser);
    setEnableAnimations(anim !== "false");
    setCompactTimeline(compact === "true");
  }, []);

  function onSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setAuthToken(tokenOverride.trim().length > 0 ? tokenOverride.trim() : null);

    if (devUserId.trim().length > 0) {
      window.localStorage.setItem("moviechat.dev.userId", devUserId.trim());
    } else {
      window.localStorage.removeItem("moviechat.dev.userId");
    }

    window.localStorage.setItem("moviechat.pref.animations", String(enableAnimations));
    window.localStorage.setItem("moviechat.pref.compactTimeline", String(compactTimeline));

    setSavedMessage("Preferences saved.");
  }

  return (
    <main className="w-full max-w-4xl px-4 py-6 sm:px-6">
      <h1 className="text-2xl font-bold text-slate-100">Profile & Settings</h1>
      <p className="mt-1 text-sm text-slate-400">Preferences and advanced overrides. Authentication lives on `/auth`.</p>

      <form onSubmit={onSave} className="mt-6 space-y-4 border-t border-slate-800 pt-4">
        <h2 className="text-base font-semibold text-slate-100">UI Preferences</h2>

        <label className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900 p-3">
          <span className="text-sm font-medium text-slate-300">Enable animations</span>
          <input
            type="checkbox"
            checked={enableAnimations}
            onChange={(event) => setEnableAnimations(event.target.checked)}
            className="h-4 w-4"
          />
        </label>

        <label className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900 p-3">
          <span className="text-sm font-medium text-slate-300">Compact timeline mode</span>
          <input
            type="checkbox"
            checked={compactTimeline}
            onChange={(event) => setCompactTimeline(event.target.checked)}
            className="h-4 w-4"
          />
        </label>

        <h2 className="pt-2 text-base font-semibold text-slate-100">Advanced Overrides</h2>

        <label className="block">
          <span className="text-sm font-semibold text-slate-300">Bearer Token Override</span>
          <textarea
            value={tokenOverride}
            onChange={(event) => setTokenOverride(event.target.value)}
            rows={4}
            placeholder="Optional manual override for API bearer token"
            className="mt-2 w-full rounded-lg border border-slate-800 bg-slate-900 p-2 text-sm text-slate-100 outline-none"
          />
        </label>

        <label className="block">
          <span className="text-sm font-semibold text-slate-300">Dev User ID (non-production fallback)</span>
          <input
            value={devUserId}
            onChange={(event) => setDevUserId(event.target.value)}
            placeholder="dev-user"
            className="mt-2 w-full rounded-lg border border-slate-800 bg-slate-900 p-2 text-sm text-slate-100 outline-none"
          />
        </label>

        <button
          type="submit"
          className="rounded-lg bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-900 transition hover:bg-white"
        >
          Save Preferences
        </button>
      </form>

      {savedMessage ? <p className="mt-3 text-sm text-emerald-400">{savedMessage}</p> : null}
    </main>
  );
}
