import { BfhOwnedUnitsResponse } from "@/lib/bfh-api/types";

export async function loadOwnedUnitIds(): Promise<string[]> {
  const response = await fetch("/api/bfh/units", { cache: "no-store" });
  const data = (await response.json()) as BfhOwnedUnitsResponse;

  if (!response.ok || data.status !== "OK") {
    throw new Error(data.message || "ユニット取得に失敗しました。");
  }

  return data.units || [];
}
