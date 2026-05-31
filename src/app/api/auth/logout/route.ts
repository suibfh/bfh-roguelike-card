import { NextRequest, NextResponse } from "next/server";
import { clearTokenCookies } from "@/lib/bfh-api/serverAuth";

export async function POST(request: NextRequest) {
  const response = NextResponse.json({ ok: true });
  clearTokenCookies(response);
  return response;
}
