import { mockBfhAssets } from "@/dev/local-storage-demo/mockAssets";

export async function loadMockOwnedUnitIds(): Promise<string[]> {
  return mockBfhAssets.units;
}

export async function loadMockOwnedSphereIds(): Promise<string[]> {
  return mockBfhAssets.spheres;
}
