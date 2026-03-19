import { NextRequest } from "next/server";
import { ZodError } from "zod";

import { AuthError, requireAuthenticatedUser } from "@/server/auth/require-auth";
import {
  deleteLibraryMovie,
  getLibrary,
  saveLibraryMovie,
} from "@/server/services/library-service";
import {
  listLibraryQuerySchema,
  removeLibraryBodySchema,
  saveLibraryBodySchema,
} from "@/server/schemas/library";
import { errorJson, okJson } from "@/server/utils/http";
import { log } from "@/server/utils/logger";
import { checkRateLimit } from "@/server/utils/rate-limit";
import { createRequestId } from "@/server/utils/request";

export async function GET(request: NextRequest) {
  const requestId = createRequestId();
  const rateLimit = await checkRateLimit(request, {
    key: "api_library_get",
    limit: 90,
    windowMs: 60_000,
  });

  if (!rateLimit.allowed) {
    return errorJson(requestId, "Rate limit exceeded", 429, {
      retryAfterSeconds: rateLimit.retryAfterSeconds,
    });
  }

  try {
    const auth = await requireAuthenticatedUser(request);
    listLibraryQuerySchema.parse({
      userId: request.nextUrl.searchParams.get("userId") ?? undefined,
    });
    const movies = await getLibrary(auth.userId);
    return okJson({
      movies,
      count: movies.length,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return errorJson(requestId, error.message, error.status);
    }

    if (error instanceof ZodError) {
      return errorJson(requestId, "Invalid library query", 422, error.issues);
    }

    log("error", {
      requestId,
      message: "Library GET failed",
      metadata: {
        error: error instanceof Error ? error.message : "Unknown error",
      },
    });
    return errorJson(requestId, "Internal server error", 500);
  }
}

export async function POST(request: NextRequest) {
  const requestId = createRequestId();
  const rateLimit = await checkRateLimit(request, {
    key: "api_library_post",
    limit: 45,
    windowMs: 60_000,
  });

  if (!rateLimit.allowed) {
    return errorJson(requestId, "Rate limit exceeded", 429, {
      retryAfterSeconds: rateLimit.retryAfterSeconds,
    });
  }

  try {
    const auth = await requireAuthenticatedUser(request);
    const body = await request.json();
    const payload = saveLibraryBodySchema.parse(body);
    const result = await saveLibraryMovie(payload.movie, auth.userId);

    return okJson({
      saved: result.saved,
      alreadySaved: result.alreadySaved,
      movieId: payload.movie.id,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return errorJson(requestId, error.message, error.status);
    }

    if (error instanceof ZodError) {
      return errorJson(requestId, "Invalid library payload", 422, error.issues);
    }

    log("error", {
      requestId,
      message: "Library POST failed",
      metadata: {
        error: error instanceof Error ? error.message : "Unknown error",
      },
    });
    return errorJson(requestId, "Internal server error", 500);
  }
}

export async function DELETE(request: NextRequest) {
  const requestId = createRequestId();
  const rateLimit = await checkRateLimit(request, {
    key: "api_library_delete",
    limit: 45,
    windowMs: 60_000,
  });

  if (!rateLimit.allowed) {
    return errorJson(requestId, "Rate limit exceeded", 429, {
      retryAfterSeconds: rateLimit.retryAfterSeconds,
    });
  }

  try {
    const auth = await requireAuthenticatedUser(request);
    const body = await request.json();
    const payload = removeLibraryBodySchema.parse(body);
    const result = await deleteLibraryMovie(payload.movieId, auth.userId);

    return okJson({
      removed: result.removed,
      movieId: payload.movieId,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return errorJson(requestId, error.message, error.status);
    }

    if (error instanceof ZodError) {
      return errorJson(requestId, "Invalid library payload", 422, error.issues);
    }

    log("error", {
      requestId,
      message: "Library DELETE failed",
      metadata: {
        error: error instanceof Error ? error.message : "Unknown error",
      },
    });
    return errorJson(requestId, "Internal server error", 500);
  }
}
