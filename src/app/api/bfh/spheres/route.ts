import { NextRequest, NextResponse } from "next/server";
import { fetchBfhProtected } from "@/lib/bfh-api/serverClient";
import { setTokenCookies } from "@/lib/bfh-api/serverAuth";
import { BfhOwnedSpheresResponse } from "@/lib/bfh-api/types";

export async function GET(request: NextRequest) {
  try {
    const result = await fetchBfhProtected<BfhOwnedSpheresResponse>(request, "/v1/me/spheres");
    const response = NextResponse.json(result.data);
    if (result.refreshedTokens) setTokenCookies(response, result.refreshedTokens);
    return response;
  } catch (error) {
    return NextResponse.json(
      { status: "NG", message: error instanceof Error ? error.message : "スフィア取得に失敗しました。" },
      { status: 401 }
    );
  }
}
