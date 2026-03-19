import type { Movie } from "@/types/domain";

import { listSavedMovies, removeSavedMovie, saveMovieForUser } from "@/server/repositories/movie-repository";

export function resolveUserId(inputUserId?: string): string {
  if (inputUserId && inputUserId.trim().length > 0) {
    return inputUserId;
  }

  throw new Error("Authenticated user is required");
}

export async function getLibrary(userId?: string): Promise<Movie[]> {
  const resolved = resolveUserId(userId);
  return listSavedMovies(resolved);
}

export async function saveLibraryMovie(movie: Movie, userId?: string): Promise<{ saved: boolean; alreadySaved: boolean }> {
  const resolved = resolveUserId(userId);
  return saveMovieForUser(resolved, movie);
}

export async function deleteLibraryMovie(movieId: string, userId?: string): Promise<{ removed: boolean }> {
  const resolved = resolveUserId(userId);
  const removed = await removeSavedMovie(resolved, movieId);
  return { removed };
}
