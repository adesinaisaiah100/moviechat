"use client";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-700">Route Error</p>
      <h2 className="text-2xl font-bold text-slate-900">Something went wrong on this page.</h2>
      <p className="max-w-xl text-sm text-slate-600">{error.message || "An unexpected rendering error occurred."}</p>
      <button
        type="button"
        onClick={reset}
        className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700"
      >
        Retry
      </button>
    </div>
  );
}
