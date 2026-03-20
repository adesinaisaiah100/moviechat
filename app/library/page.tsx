"use client";

import { useEffect, useState } from "react";
import { Bookmark, Search, Star } from "lucide-react";

import { listLibrary } from "@/lib/api/library";
import type { Movie } from "@/types/domain";

export default function LibraryPage() {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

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

  const filteredMovies = movies.filter((movie) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return `${movie.title} ${movie.overview} ${movie.genres.join(" ")}`.toLowerCase().includes(q);
  });

  return (
    <main className="w-full px-4 py-6 sm:px-6">
      <div className="border-t border-slate-800 pt-4 sm:pt-5">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-xl font-bold text-slate-100 sm:text-2xl">My Library</h1>
          <button className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-200">
            <Bookmark size={18} />
          </button>
        </div>

        <div className="relative mb-4">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search saved movies..."
            className="w-full rounded-xl border border-slate-800 bg-slate-900 py-2.5 pl-10 pr-3 text-sm text-slate-100 outline-none placeholder:text-slate-500"
          />
        </div>

        <div className="mb-4 flex gap-2 border-b border-slate-800 pb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
          <button className="rounded-lg bg-slate-800 px-3 py-1.5 text-slate-100">All</button>
          <button className="rounded-lg px-3 py-1.5">Movies</button>
          <button className="rounded-lg px-3 py-1.5">TV Shows</button>
        </div>

        {isLoading ? <p className="mt-6 text-sm text-slate-400">Loading library...</p> : null}
        {error ? <p className="mt-6 rounded-lg border border-rose-800 bg-rose-950/40 p-3 text-sm text-rose-300">{error}</p> : null}

        {!isLoading && !error ? (
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredMovies.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-700 p-4 text-sm text-slate-400">No saved movies yet.</p>
            ) : (
              filteredMovies.map((movie) => (
                <article key={movie.id} className="rounded-xl border border-slate-800/90 bg-transparent p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-base font-semibold text-slate-100">{movie.title}</h2>
                    <Bookmark className="fill-slate-200 text-slate-200" size={16} />
                  </div>
                  <p className="mt-1 text-xs text-slate-400">{movie.year} • {movie.genres.slice(0, 2).join(" / ") || "Movie"}</p>
                  {movie.rating ? (
                    <div className="mt-2 inline-flex items-center gap-1 rounded-full border border-slate-700 px-2 py-1 text-xs text-slate-300">
                      <Star size={12} className="fill-amber-400 text-amber-400" /> {movie.rating}
                    </div>
                  ) : null}
                  <p className="mt-3 line-clamp-3 text-sm text-slate-300">{movie.overview || "No overview available."}</p>
                </article>
              ))
            )}
          </div>
        ) : null}
      </div>
    </main>
  );
}
