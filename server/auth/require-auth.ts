import type { NextRequest } from "next/server";

import { getSupabaseClient, isSupabaseConfigured } from "@/server/database/supabase";

export class AuthError extends Error {
  status: number;

  constructor(message: string, status = 401) {
    super(message);
    this.status = status;
  }
}

function getBearerToken(request: NextRequest): string | null {
  const authHeader = request.headers.get("authorization");
  if (!authHeader) return null;

  const [scheme, token] = authHeader.split(" ");
  if (!scheme || !token || scheme.toLowerCase() !== "bearer") {
    return null;
  }

  return token;
}

export async function requireAuthenticatedUser(request: NextRequest): Promise<{ userId: string }> {
  const devUserId = request.headers.get("x-dev-user-id");
  if (process.env.NODE_ENV !== "production" && devUserId && devUserId.trim().length > 0) {
    return { userId: devUserId.trim() };
  }

  if (!isSupabaseConfigured()) {
    throw new AuthError("Supabase auth is not configured", 500);
  }

  const token = getBearerToken(request);
  if (!token) {
    throw new AuthError("Missing bearer token", 401);
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.getUser(token);

  if (error || !data.user) {
    throw new AuthError("Invalid auth token", 401);
  }

  return { userId: data.user.id };
}
