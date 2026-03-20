"use client";

import { ExternalLink, Sparkles } from "lucide-react";

import { MovieCard } from "@/components/chat/movie-card";
import type { ChatAction, UIBlock } from "@/types/chat";
import type { Movie, ReviewSummary } from "@/types/domain";

interface BlockRendererProps {
  blocks: UIBlock[];
  movies: Movie[];
  reviews?: ReviewSummary[];
  actions?: ChatAction[];
  onWatchTrailer: (movie: Movie) => void;
  onSaveMovie: (movie: Movie) => void;
  onActionClick: (action: ChatAction) => void;
}

function movieMapById(movies: Movie[]): Record<string, Movie> {
  return movies.reduce<Record<string, Movie>>((acc, movie) => {
    acc[movie.id] = movie;
    return acc;
  }, {});
}

export function BlockRenderer({
  blocks,
  movies,
  reviews,
  actions,
  onWatchTrailer,
  onSaveMovie,
  onActionClick,
}: BlockRendererProps) {
  const movieMap = movieMapById(movies);

  if (blocks.length === 0 && movies.length === 0) {
    return null;
  }

  return (
    <div className="mt-3 space-y-3">
      {blocks.length === 0 && movies.length > 0 ? (
        <section className="grid gap-3 sm:grid-cols-2">
          {movies.map((movie) => (
            <MovieCard key={movie.id} movie={movie} onWatchTrailer={onWatchTrailer} onSaveMovie={onSaveMovie} />
          ))}
        </section>
      ) : null}
      {blocks.map((block) => {
        if (block.type === "movie_list") {
          const ids = Array.isArray(block.payload.movieIds) ? (block.payload.movieIds as string[]) : movies.map((movie) => movie.id);
          const blockMovies = ids.map((id) => movieMap[id]).filter(Boolean);

          return (
            <section key={block.id} className="space-y-2">
              {block.title ? <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">{block.title}</p> : null}
              <div className="grid gap-3 sm:grid-cols-2">
                {blockMovies.map((movie) => (
                  <MovieCard key={movie.id} movie={movie} onWatchTrailer={onWatchTrailer} onSaveMovie={onSaveMovie} />
                ))}
              </div>
            </section>
          );
        }

        if (block.type === "movie_highlight") {
          const movieId = typeof block.payload.movieId === "string" ? block.payload.movieId : movies[0]?.id;
          const movie = movieId ? movieMap[movieId] : undefined;
          if (!movie) return null;

          return (
            <section key={block.id}>
              <MovieCard movie={movie} onWatchTrailer={onWatchTrailer} onSaveMovie={onSaveMovie} />
            </section>
          );
        }

        if (block.type === "review_summary") {
          const summary = reviews?.[0];
          if (!summary) return null;

          return (
            <section key={block.id} className="rounded-2xl border border-slate-800/90 bg-transparent p-4">
              <div className="mb-2 flex items-center gap-2 text-slate-100">
                <Sparkles size={15} />
                <p className="text-sm font-semibold">Review Pulse: {summary.sentiment}</p>
              </div>
              <p className="text-sm text-slate-300">Score: {summary.score}/10</p>
              <ul className="mt-2 space-y-1 text-sm text-slate-400">
                {summary.highlights.map((highlight) => (
                  <li key={highlight}>- {highlight}</li>
                ))}
              </ul>
            </section>
          );
        }

        if (block.type === "provider_options") {
          const providerActions = (actions ?? []).filter((action) => action.action === "open_provider" && action.url);
          if (providerActions.length === 0) return null;

          return (
            <section key={block.id} className="flex flex-wrap gap-2">
              {providerActions.map((action) => (
                <button
                  key={`${action.label}-${action.url}`}
                  type="button"
                  onClick={() => onActionClick(action)}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-transparent px-3 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-900/40"
                >
                  <ExternalLink size={14} /> {action.label}
                </button>
              ))}
            </section>
          );
        }

        if (block.type === "action_row") {
          return (
            <section key={block.id} className="flex flex-wrap gap-2">
              {(actions ?? []).map((action) => (
                <button
                  key={`${action.action}-${action.label}`}
                  type="button"
                  onClick={() => onActionClick(action)}
                  className="rounded-xl border border-slate-700 bg-transparent px-3 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-900/40"
                >
                  {action.label}
                </button>
              ))}
            </section>
          );
        }

        return null;
      })}
    </div>
  );
}
