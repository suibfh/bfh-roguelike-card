import {
  fetchSphereMetadata,
  fetchUnitMetadata,
  getLightweightSphereImageUrl,
  getLightweightUnitImageUrl,
  getSphereDisplayNameFromMetadata,
  getUnitDisplayNameFromMetadata,
} from "./assetMetadata";

type AssetLike = {
  id: string;
  displayName?: string;
  imageUrl?: string;
};

export async function enrichUnitAssets<T extends AssetLike>(units: T[]): Promise<T[]> {
  return Promise.all(
    units.map(async (unit) => {
      const metadata = await fetchUnitMetadata(unit.id);
      const imageUrl = getLightweightUnitImageUrl(metadata?.image);
      return {
        ...unit,
        displayName: getUnitDisplayNameFromMetadata(unit.id, metadata),
        // Unit image fallback is kept because older mock data may have a valid lightweight image.
        imageUrl: imageUrl ?? unit.imageUrl,
      };
    })
  );
}

export async function enrichSphereAssets<T extends AssetLike>(spheres: T[]): Promise<T[]> {
  return Promise.all(
    spheres.map(async (sphere) => {
      const metadata = await fetchSphereMetadata(sphere.id);
      const imageUrl = getLightweightSphereImageUrl(metadata?.image);
      return {
        ...sphere,
        displayName: getSphereDisplayNameFromMetadata(sphere.id, metadata),
        // Important: do not fall back to sphere.imageUrl here.
        // Prior builds could produce a bad URL like /sphere/{assetId}.png.
        // Sphere lightweight image must be derived from metadata.image's file number.
        imageUrl,
      };
    })
  );
}
