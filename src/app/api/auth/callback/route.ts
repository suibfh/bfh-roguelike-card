import { NextRequest, NextResponse } from "next/server";
import { BFH_COOKIE_STATE, clearStateCookie, exchangeCodeForTokens, getBfhRedirectUri, setTokenCookies } from "@/lib/bfh-api/serverAuth";

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const returnedState = url.searchParams.get("state");
  const savedState = request.cookies.get(BFH_COOKIE_STATE)?.value;

  if (!code) {
    return NextResponse.redirect(new URL("/?auth_error=missing_code", request.url));
  }

  if (!savedState || !returnedState || savedState !== returnedState) {
    return NextResponse.redirect(new URL("/?auth_error=invalid_state", request.url));
  }

  try {
    const tokens = await exchangeCodeForTokens(code, getBfhRedirectUri(request));
    const response = NextResponse.redirect(new URL("/", request.url));
    setTokenCookies(response, tokens);
    clearStateCookie(response);
    return response;
  } catch (error) {
    const errorUrl = new URL("/", request.url);
    errorUrl.searchParams.set("auth_error", error instanceof Error ? error.message : "token_exchange_failed");
    return NextResponse.redirect(errorUrl);
  }
}
