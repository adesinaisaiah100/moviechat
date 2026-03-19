"use client";

import { useEffect, useState } from "react";

import { listLibrary } from "@/lib/api/library";
import type { Movie } from "@/types/domain";

export default function LibraryPage() {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    async function loadLibrary() {
      setIsLoading(true);
      setError(null);

      try {
        const result = await listLibrary();
        if (mounted) {
          setMovies(result);
        }
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : "Failed to load library");
        }
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    }

    void loadLibrary();
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-8">
      <h1 className="text-2xl font-bold text-slate-900">Your Library</h1>
      <p className="mt-1 text-sm text-slate-600">Saved movies synced from your account.</p>

      {isLoading ? <p className="mt-6 text-sm text-slate-500">Loading library...</p> : null}
      {error ? <p className="mt-6 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p> : null}

      {!isLoading && !error ? (
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {movies.length === 0 ? (
            <p className="rounded-lg border border-dashed border-slate-300 p-4 text-sm text-slate-600">No saved movies yet.</p>
          ) : (
            movies.map((movie) => (
              <article key={movie.id} className="rounded-xl border border-slate-200 bg-white/90 p-4 shadow-sm">
                <h2 className="text-base font-semibold text-slate-900">{movie.title}</h2>
                <p className="mt-1 text-xs text-slate-500">{movie.year}</p>
                <p className="mt-2 text-sm text-slate-700">{movie.overview || "No overview available."}</p>
              </article>
            ))
          )}
        </div>
      ) : null}
    </main>
  );
}
