const tokenStorageKey = "bfh-roguelike:bff-access-token";

export function loadAccessToken(): string {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(tokenStorageKey) || "";
}

export function saveAccessToken(token: string): void {
  if (typeof window === "undefined") return;
  if (token.trim()) {
    window.localStorage.setItem(tokenStorageKey, token.trim());
  } else {
    window.localStorage.removeItem(tokenStorageKey);
  }
}
