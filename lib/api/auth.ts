export function getAuthHeaders(): Record<string, string> {
  if (typeof window === "undefined") {
    return {};
  }

  const headers: Record<string, string> = {};
  const token = getAuthToken();
  const devUserId = window.localStorage.getItem("moviechat.dev.userId");

  if (token) {
    headers.authorization = `Bearer ${token}`;
  }

  if (devUserId) {
    headers["x-dev-user-id"] = devUserId;
  }

  return headers;
}

export function getAuthToken(): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  return window.localStorage.getItem("moviechat.auth.token");
}

export function setAuthToken(token: string | null): void {
  if (typeof window === "undefined") {
    return;
  }

  if (token && token.trim().length > 0) {
    window.localStorage.setItem("moviechat.auth.token", token);
  } else {
    window.localStorage.removeItem("moviechat.auth.token");
  }
}
