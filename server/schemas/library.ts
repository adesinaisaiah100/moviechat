import { z } from "zod";

import { movieSchema } from "@/server/schemas/chat";

export const listLibraryQuerySchema = z.object({
  userId: z.string().optional(),
});

export const saveLibraryBodySchema = z.object({
  userId: z.string().optional(),
  movie: movieSchema,
});

export const removeLibraryBodySchema = z.object({
  userId: z.string().optional(),
  movieId: z.string().min(1),
});
