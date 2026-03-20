export type LogLevel = "info" | "warn" | "error";

interface LogPayload {
  requestId: string;
  message: string;
  metadata?: Record<string, unknown>;
}

export function log(level: LogLevel, payload: LogPayload): void {
  const logData = {
    level,
    at: new Date().toISOString(),
    requestId: payload.requestId,
    message: payload.message,
    metadata: payload.metadata ?? {},
  };

  console[level === "info" ? "log" : level](JSON.stringify(logData));
}

export function serializeError(error: unknown): Record<string, unknown> {
  if (error instanceof Error) {
    const base: Record<string, unknown> = {
      name: error.name,
      message: error.message,
      stack: error.stack,
    };

    if ("cause" in error) {
      const cause = (error as Error & { cause?: unknown }).cause;
      if (cause !== undefined) {
        base.cause = cause instanceof Error ? { name: cause.name, message: cause.message, stack: cause.stack } : cause;
      }
    }

    return base;
  }

  return {
    message: "Non-Error value thrown",
    value: error,
  };
}

export function startTimer(): () => number {
  const start = performance.now();
  return () => Math.round(performance.now() - start);
}
