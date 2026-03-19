"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="m-0 bg-slate-950 text-white">
        <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col items-center justify-center gap-4 px-6 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-300">Global Error</p>
          <h2 className="text-2xl font-bold">MovieChat hit a critical error.</h2>
          <p className="max-w-xl text-sm text-slate-300">{error.message || "An unexpected application error occurred."}</p>
          <button
            type="button"
            onClick={reset}
            className="rounded-xl bg-white px-4 py-2 text-sm font-semibold text-slate-900 transition hover:bg-slate-200"
          >
            Reload App
          </button>
        </div>
      </body>
    </html>
  );
}
