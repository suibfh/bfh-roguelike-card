import { NextRequest, NextResponse } from "next/server";

export type BfhTokenResponse = {
  access_token: string;
  token_type: "Bearer" | string;
  expires_in: number;
  refresh_token?: string;
  scope?: string;
  id_token?: string;
};

export const BFH_COOKIE_ACCESS = "bfh_access_token";
export const BFH_COOKIE_REFRESH = "bfh_refresh_token";
export const BFH_COOKIE_STATE = "bfh_oauth_state";

const COOKIE_MAX_AGE_ACCESS_FALLBACK = 55 * 60;
const COOKIE_MAX_AGE_REFRESH = 60 * 60 * 24 * 30;

export function getRequiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set.`);
  return value;
}

export function getBfhRedirectUri(request?: NextRequest): string {
  if (process.env.BFH_REDIRECT_URI) return process.env.BFH_REDIRECT_URI;
  if (!request) return "http://localhost:3000/api/auth/callback";
  return new URL("/api/auth/callback", request.url).toString();
}

export function getBfhAuthUrl(): string {
  return process.env.BFH_AUTH_URL || "https://auth.bravefrontierheroes.com/oauth2/auth";
}

export function getBfhTokenUrl(): string {
  return process.env.BFH_TOKEN_URL || "https://auth.bravefrontierheroes.com/oauth2/token";
}

export function getBfhApiBaseUrl(): string {
  return process.env.BFH_API_BASE_URL || "https://api.bravefrontierheroes.com";
}

export function createBasicAuthHeader(): string {
  const clientId = getRequiredEnv("BFH_CLIENT_ID");
  const clientSecret = getRequiredEnv("BFH_CLIENT_SECRET");
  const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  return `Basic ${credentials}`;
}

export function createRandomState(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Buffer.from(bytes).toString("base64url");
}

export function setStateCookie(response: NextResponse, state: string): void {
  response.cookies.set(BFH_COOKIE_STATE, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 10 * 60
  });
}

export function clearStateCookie(response: NextResponse): void {
  response.cookies.set(BFH_COOKIE_STATE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0
  });
}

export function setTokenCookies(response: NextResponse, tokens: BfhTokenResponse): void {
  response.cookies.set(BFH_COOKIE_ACCESS, tokens.access_token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.max(60, Math.min(tokens.expires_in || COOKIE_MAX_AGE_ACCESS_FALLBACK, COOKIE_MAX_AGE_ACCESS_FALLBACK))
  });

  if (tokens.refresh_token) {
    response.cookies.set(BFH_COOKIE_REFRESH, tokens.refresh_token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: COOKIE_MAX_AGE_REFRESH
    });
  }
}

export function clearTokenCookies(response: NextResponse): void {
  for (const name of [BFH_COOKIE_ACCESS, BFH_COOKIE_REFRESH, BFH_COOKIE_STATE]) {
    response.cookies.set(name, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 0
    });
  }
}

export async function exchangeCodeForTokens(code: string, redirectUri: string): Promise<BfhTokenResponse> {
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri
  });

  const response = await fetch(getBfhTokenUrl(), {
    method: "POST",
    headers: {
      Authorization: createBasicAuthHeader(),
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body,
    cache: "no-store"
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`BFH token exchange failed: ${response.status} ${text}`);
  }

  return response.json() as Promise<BfhTokenResponse>;
}

export async function refreshAccessToken(refreshToken: string): Promise<BfhTokenResponse> {
  const body = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: refreshToken
  });

  const response = await fetch(getBfhTokenUrl(), {
    method: "POST",
    headers: {
      Authorization: createBasicAuthHeader(),
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body,
    cache: "no-store"
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`BFH token refresh failed: ${response.status} ${text}`);
  }

  return response.json() as Promise<BfhTokenResponse>;
}
