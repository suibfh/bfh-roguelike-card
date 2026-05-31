import { BfhApiErrorPayload } from "./types";

const defaultBaseUrl = "https://bfh-api.bfheroes.com";

export function getBfhApiBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_BFH_API_BASE_URL || defaultBaseUrl).replace(/\/$/, "");
}

export async function fetchBfhApi<T>(path: string, accessToken: string): Promise<T> {
  if (!accessToken.trim()) {
    throw new Error("BFHアクセストークンが未入力です。");
  }

  const url = `${getBfhApiBaseUrl()}${path.startsWith("/") ? path : `/${path}`}`;
  const response = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken.trim()}`,
      Accept: "application/json"
    }
  });

  const text = await response.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = text;
    }
  }

  if (!response.ok) {
    const payload = parsed as BfhApiErrorPayload | string | null;
    const message = typeof payload === "object" && payload
      ? payload.message || payload.error || response.statusText
      : response.statusText;
    throw new Error(`BFH APIエラー: ${response.status} ${message}`);
  }

  return parsed as T;
}
