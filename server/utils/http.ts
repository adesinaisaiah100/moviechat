import { NextResponse } from "next/server";

export function okJson<T>(data: T, status = 200): NextResponse<T> {
  return NextResponse.json(data, { status });
}

export function errorJson(
  requestId: string,
  message: string,
  status = 400,
  details?: unknown,
): NextResponse {
  return NextResponse.json(
    {
      error: {
        message,
        requestId,
        details: details ?? null,
      },
    },
    { status },
  );
}
