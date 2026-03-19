import type { Movie } from "@/types/domain";
import { getAuthHeaders } from "@/lib/api/auth";

export async function saveMovieToLibrary(movie: Movie, userId?: string): Promise<{ saved: boolean; alreadySaved: boolean }> {
  const response = await fetch("/api/library", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify({ movie, userId }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(typeof data?.error?.message === "string" ? data.error.message : "Failed to save movie");
  }

  return {
    saved: Boolean(data.saved),
    alreadySaved: Boolean(data.alreadySaved),
  };
}

export async function listLibrary(userId?: string): Promise<Movie[]> {
  const params = userId ? `?userId=${encodeURIComponent(userId)}` : "";
  const response = await fetch(`/api/library${params}`, {
    headers: {
      ...getAuthHeaders(),
    },
  });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(typeof data?.error?.message === "string" ? data.error.message : "Failed to load library");
  }

  return Array.isArray(data.movies) ? (data.movies as Movie[]) : [];
}
