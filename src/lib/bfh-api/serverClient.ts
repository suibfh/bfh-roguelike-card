import { NextRequest } from "next/server";
import {
  BFH_COOKIE_ACCESS,
  BFH_COOKIE_REFRESH,
  BfhTokenResponse,
  getBfhApiBaseUrl,
  refreshAccessToken
} from "./serverAuth";

export type BfhProtectedFetchResult<T> = {
  data: T;
  refreshedTokens?: BfhTokenResponse;
};

export async function fetchBfhProtected<T>(request: NextRequest, path: string): Promise<BfhProtectedFetchResult<T>> {
  const accessToken = request.cookies.get(BFH_COOKIE_ACCESS)?.value;
  const refreshToken = request.cookies.get(BFH_COOKIE_REFRESH)?.value;

  if (!accessToken && !refreshToken) {
    throw new Error("BFHログインが必要です。");
  }

  if (accessToken) {
    const first = await fetchWithAccessToken(path, accessToken);
    if (first.ok) {
      return { data: (await first.json()) as T };
    }

    if (first.status !== 401 || !refreshToken) {
      const text = await first.text();
      throw new Error(`BFH API request failed: ${first.status} ${text}`);
    }
  }

  if (!refreshToken) {
    throw new Error("BFHログインの有効期限が切れています。再ログインしてください。");
  }

  const refreshedTokens = await refreshAccessToken(refreshToken);
  const retry = await fetchWithAccessToken(path, refreshedTokens.access_token);

  if (!retry.ok) {
    const text = await retry.text();
    throw new Error(`BFH API retry failed: ${retry.status} ${text}`);
  }

  return { data: (await retry.json()) as T, refreshedTokens };
}

function fetchWithAccessToken(path: string, accessToken: string): Promise<Response> {
  const url = new URL(path, getBfhApiBaseUrl());
  return fetch(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/json"
    },
    cache: "no-store"
  });
}
