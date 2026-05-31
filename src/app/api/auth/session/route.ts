import { NextRequest, NextResponse } from "next/server";
import { BFH_COOKIE_ACCESS, BFH_COOKIE_REFRESH } from "@/lib/bfh-api/serverAuth";

export async function GET(request: NextRequest) {
  const hasAccessToken = Boolean(request.cookies.get(BFH_COOKIE_ACCESS)?.value);
  const hasRefreshToken = Boolean(request.cookies.get(BFH_COOKIE_REFRESH)?.value);
  return NextResponse.json({ loggedIn: hasAccessToken || hasRefreshToken });
}
