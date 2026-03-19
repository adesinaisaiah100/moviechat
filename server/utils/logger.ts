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

export function startTimer(): () => number {
  const start = performance.now();
  return () => Math.round(performance.now() - start);
}
