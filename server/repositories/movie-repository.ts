import type { Movie } from "@/types/domain";

import { newId, nowIso, readDatabase, updateDatabase } from "@/server/database/client";
import { getSupabaseClient, isSupabaseConfigured } from "@/server/database/supabase";

function movieToSupabaseRow(movie: Movie) {
  return {
    id: movie.id,
    canonical_title: movie.title,
    release_year: movie.year,
    overview: movie.overview,
    poster_url: movie.posterUrl,
    backdrop_url: movie.backdropUrl ?? null,
    rating: movie.rating ?? null,
    runtime_minutes: movie.runtimeMinutes ?? null,
    genres_json: movie.genres,
    external_ids_json: movie.externalIds,
    updated_at: nowIso(),
    created_at: nowIso(),
  };
}

function supabaseRowToMovie(row: {
  id: string;
  canonical_title: string;
  release_year: number | null;
  overview: string | null;
  poster_url: string | null;
  backdrop_url: string | null;
  rating: number | null;
  runtime_minutes: number | null;
  genres_json: unknown;
  external_ids_json: unknown;
}): Movie {
  return {
    id: row.id,
    title: row.canonical_title,
    year: row.release_year ?? 0,
    overview: row.overview ?? "",
    posterUrl: row.poster_url ?? "https://via.placeholder.com/500x750?text=No+Poster",
    backdropUrl: row.backdrop_url ?? undefined,
    rating: row.rating ?? undefined,
    runtimeMinutes: row.runtime_minutes ?? undefined,
    genres: Array.isArray(row.genres_json) ? (row.genres_json as string[]) : [],
    externalIds:
      row.external_ids_json && typeof row.external_ids_json === "object"
        ? (row.external_ids_json as Record<string, string>)
        : {},
  };
}

export async function upsertMovies(movies: Movie[]): Promise<void> {
  if (movies.length === 0) return;

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();

    const rows = movies.map((movie) => movieToSupabaseRow(movie));
    const { error } = await supabase.from("movies").upsert(rows, { onConflict: "id" });

    if (error) {
      throw error;
    }

    return;
  }

  await updateDatabase((state) => {
    for (const movie of movies) {
      const index = state.movies.findIndex((item) => item.id === movie.id);
      if (index >= 0) {
        state.movies[index] = movie;
      } else {
        state.movies.push(movie);
      }
    }
  });
}

export async function listSavedMovies(userId: string): Promise<Movie[]> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();

    const { data: savedRows, error: savedError } = await supabase
      .from("saved_movies")
      .select("movie_id")
      .eq("user_id", userId)
      .order("saved_at", { ascending: false });

    if (savedError) {
      throw savedError;
    }

    const movieIds = (savedRows ?? []).map((item) => item.movie_id);
    if (movieIds.length === 0) {
      return [];
    }

    const { data: movieRows, error: movieError } = await supabase
      .from("movies")
      .select("id,canonical_title,release_year,overview,poster_url,backdrop_url,rating,runtime_minutes,genres_json,external_ids_json")
      .in("id", movieIds);

    if (movieError) {
      throw movieError;
    }

    const byId = new Map((movieRows ?? []).map((row) => [row.id, supabaseRowToMovie(row)]));
    return movieIds.map((id) => byId.get(id)).filter((item): item is Movie => Boolean(item));
  }

  const state = await readDatabase();
  const savedIds = state.savedMovies.filter((item) => item.userId === userId).map((item) => item.movieId);
  return state.movies.filter((movie) => savedIds.includes(movie.id));
}

export async function saveMovieForUser(userId: string, movie: Movie): Promise<{ saved: boolean; alreadySaved: boolean }> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();

    await upsertMovies([movie]);

    const { data: existing, error: existingError } = await supabase
      .from("saved_movies")
      .select("id")
      .eq("user_id", userId)
      .eq("movie_id", movie.id)
      .maybeSingle();

    if (existingError) {
      throw existingError;
    }

    if (existing?.id) {
      return { saved: true, alreadySaved: true };
    }

    const { error: insertError } = await supabase.from("saved_movies").insert({
      id: newId("saved"),
      user_id: userId,
      movie_id: movie.id,
      tags_json: [],
      saved_at: nowIso(),
    });

    if (insertError) {
      throw insertError;
    }

    return { saved: true, alreadySaved: false };
  }

  return updateDatabase((state) => {
    const movieIndex = state.movies.findIndex((item) => item.id === movie.id);
    if (movieIndex >= 0) {
      state.movies[movieIndex] = movie;
    } else {
      state.movies.push(movie);
    }

    const existing = state.savedMovies.find((item) => item.userId === userId && item.movieId === movie.id);
    if (existing) {
      return { saved: true, alreadySaved: true };
    }

    state.savedMovies.push({
      id: newId("saved"),
      userId,
      movieId: movie.id,
      tags: [],
      savedAt: nowIso(),
    });

    return { saved: true, alreadySaved: false };
  });
}

export async function removeSavedMovie(userId: string, movieId: string): Promise<boolean> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
      .from("saved_movies")
      .delete()
      .eq("user_id", userId)
      .eq("movie_id", movieId)
      .select("id");

    if (error) {
      throw error;
    }

    return (data ?? []).length > 0;
  }

  return updateDatabase((state) => {
    const before = state.savedMovies.length;
    state.savedMovies = state.savedMovies.filter((item) => !(item.userId === userId && item.movieId === movieId));
    return state.savedMovies.length < before;
  });
}

export async function getMovieById(movieId: string): Promise<Movie | null> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
      .from("movies")
      .select("id,canonical_title,release_year,overview,poster_url,backdrop_url,rating,runtime_minutes,genres_json,external_ids_json")
      .eq("id", movieId)
      .maybeSingle();

    if (error) {
      throw error;
    }

    return data ? supabaseRowToMovie(data) : null;
  }

  const state = await readDatabase();
  return state.movies.find((movie) => movie.id === movieId) ?? null;
}
