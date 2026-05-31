import { NextRequest, NextResponse } from "next/server";
import { createRandomState, getBfhAuthUrl, getBfhRedirectUri, getRequiredEnv, setStateCookie } from "@/lib/bfh-api/serverAuth";

export async function GET(request: NextRequest) {
  const state = createRandomState();
  const authUrl = new URL(getBfhAuthUrl());

  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("client_id", getRequiredEnv("BFH_CLIENT_ID"));
  authUrl.searchParams.set("redirect_uri", getBfhRedirectUri(request));
  authUrl.searchParams.set("scope", "openid profile email offline_access");
  authUrl.searchParams.set("state", state);

  const response = NextResponse.redirect(authUrl);
  setStateCookie(response, state);
  return response;
}
