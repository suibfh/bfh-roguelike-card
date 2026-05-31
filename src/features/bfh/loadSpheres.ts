import { BfhOwnedSpheresResponse } from "@/lib/bfh-api/types";

export async function loadOwnedSphereIds(): Promise<string[]> {
  const response = await fetch("/api/bfh/spheres", { cache: "no-store" });
  const data = (await response.json()) as BfhOwnedSpheresResponse;

  if (!response.ok || data.status !== "OK") {
    throw new Error(data.message || "スフィア取得に失敗しました。");
  }

  return data.spheres || [];
}
