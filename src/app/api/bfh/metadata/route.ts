import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const revalidate = 60 * 60 * 24 * 30;

type AssetKind = "unit" | "sphere";

const METADATA_BASE_URL = "https://core.bravefrontierheroes.com/metadata";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const kind = searchParams.get("kind") as AssetKind | null;
  const id = searchParams.get("id");

  if (kind !== "unit" && kind !== "sphere") {
    return NextResponse.json({ error: "kind must be unit or sphere" }, { status: 400 });
  }

  if (!id || !/^\d+$/.test(id)) {
    return NextResponse.json({ error: "id must be numeric" }, { status: 400 });
  }

  const path = kind === "unit" ? "units" : "spheres";
  const url = `${METADATA_BASE_URL}/${path}/${encodeURIComponent(id)}`;

  try {
    const response = await fetch(url, {
      next: { revalidate },
      headers: { accept: "application/json" },
    });

    if (!response.ok) {
      // Some special spheres do not have official metadata yet.
      // Treat missing sphere metadata as a normal unsupported asset response so the UI can show
      // the Lucide ChessQueen fallback instead of crashing on a 500.
      if (kind === "sphere") {
        return NextResponse.json(
          {
            unsupported: true,
            kind,
            id,
            reason: "sphere metadata is not available",
          },
          {
            status: 200,
            headers: {
              "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=3600",
            },
          }
        );
      }

      return NextResponse.json(
        { error: "metadata fetch failed", status: response.status },
        { status: response.status }
      );
    }

    const metadata = await response.json();
    return NextResponse.json(metadata, {
      headers: {
        "Cache-Control": "public, max-age=86400, s-maxage=2592000, stale-while-revalidate=86400",
      },
    });
  } catch {
    if (kind === "sphere") {
      return NextResponse.json(
        {
          unsupported: true,
          kind,
          id,
          reason: "sphere metadata is not available",
        },
        {
          status: 200,
          headers: {
            "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=3600",
          },
        }
      );
    }

    return NextResponse.json({ error: "metadata fetch failed" }, { status: 502 });
  }
}
