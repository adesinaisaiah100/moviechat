"use client";

import Image from "next/image";
import { BookmarkPlus, Film } from "lucide-react";

import type { Movie } from "@/types/domain";

interface MovieCardProps {
  movie: Movie;
  onWatchTrailer: (movie: Movie) => void;
  onSaveMovie: (movie: Movie) => void;
}

export function MovieCard({ movie, onWatchTrailer, onSaveMovie }: MovieCardProps) {
  return (
    <article className="group overflow-hidden rounded-2xl border border-slate-800/90 bg-transparent transition hover:-translate-y-0.5 hover:border-slate-700">
      <div className="relative aspect-video w-full overflow-hidden bg-slate-200">
        <Image
          src={movie.posterUrl}
          alt={movie.title}
          fill
          sizes="(max-width: 768px) 100vw, 40vw"
          className="object-cover transition duration-500 group-hover:scale-105"
          unoptimized
        />
        <div className="absolute inset-0 bg-black/25" />
        <p className="absolute bottom-3 left-3 rounded-full bg-slate-950/85 px-2.5 py-1 text-xs font-semibold text-slate-100">
          {movie.year}
        </p>
      </div>
      <div className="space-y-3 p-4">
        <div>
          <h3 className="text-lg font-semibold tracking-tight text-slate-100">{movie.title}</h3>
          <p className="mt-1 text-sm text-slate-400">{movie.overview}</p>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          {movie.genres.slice(0, 3).map((genre) => (
            <span key={genre} className="rounded-full bg-slate-800 px-2.5 py-1 font-medium text-slate-200">
              {genre}
            </span>
          ))}
          {movie.rating ? (
            <span className="rounded-full bg-slate-700 px-2.5 py-1 font-semibold text-slate-100">Rating {movie.rating}</span>
          ) : null}
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onWatchTrailer(movie)}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-slate-100 px-3 py-2 text-sm font-medium text-slate-900 transition hover:bg-white"
          >
            <Film size={16} /> Watch Trailer
          </button>
          <button
            type="button"
            onClick={() => onSaveMovie(movie)}
            className="inline-flex items-center justify-center rounded-xl border border-slate-700 px-3 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-900"
          >
            <BookmarkPlus size={16} />
          </button>
        </div>
      </div>
    </article>
  );
}
