export type BfhAssetKind = "unit" | "sphere";

export type BfhUnitMetadata = {
  name?: string;
  description?: string;
  image?: string;
  timestamp?: number;
  language?: string;
  attributes?: {
    type_name?: string;
    rarity?: string;
    lv?: number;
    hp?: number;
    phy?: number;
    int?: number;
    agi?: number;
    spr?: number;
    def?: number;
    ex_ascension_phase?: number;
    ex_ascension_level?: number;
    brave_burst?: string;
    art_skill?: string;
  };
};

export type BfhSphereMetadata = {
  name?: string;
  description?: string;
  image?: string;
  timestamp?: number;
  language?: string;
  attributes?: {
    type_name?: string;
    rarity?: string;
    lv?: number;
    hp?: number;
    phy?: number;
    int?: number;
    agi?: number;
    spr?: number;
    def?: number;
    sphere_skill?: string;
    [key: string]: unknown;
  };
};

export type UnsupportedAssetMetadata = {
  unsupported: true;
  kind?: BfhAssetKind;
  id?: string;
  reason?: string;
};

export type BfhAssetMetadata = BfhUnitMetadata | BfhSphereMetadata;

const MEMORY_CACHE = new Map<string, BfhAssetMetadata | null>();

// v2: v16-v18 could cache failed metadata or old sphere image state.
// Changing the key avoids reusing stale cached entries.
const LOCAL_STORAGE_KEY = "bfh_metadata_cache_v2";
const CACHE_TTL_MS = 1000 * 60 * 60 * 24 * 30;

type StoredMetadata = {
  fetchedAt: number;
  metadata: BfhAssetMetadata;
};

type StoredMetadataCache = Record<string, StoredMetadata>;

export function getUnitMetadataUrl(unitId: string): string {
  return `https://core.bravefrontierheroes.com/metadata/units/${encodeURIComponent(unitId)}`;
}

export function getSphereMetadataUrl(sphereId: string): string {
  return `https://core.bravefrontierheroes.com/metadata/spheres/${encodeURIComponent(sphereId)}`;
}

export async function fetchUnitMetadata(unitId: string): Promise<BfhUnitMetadata | null> {
  return fetchAssetMetadata("unit", unitId) as Promise<BfhUnitMetadata | null>;
}

export async function fetchSphereMetadata(sphereId: string): Promise<BfhSphereMetadata | null> {
  return fetchAssetMetadata("sphere", sphereId) as Promise<BfhSphereMetadata | null>;
}

async function fetchAssetMetadata(kind: BfhAssetKind, assetId: string): Promise<BfhAssetMetadata | null> {
  const cacheKey = getCacheKey(kind, assetId);
  if (MEMORY_CACHE.has(cacheKey)) return MEMORY_CACHE.get(cacheKey) ?? null;

  const local = readLocalMetadata(cacheKey);
  if (local !== undefined) {
    MEMORY_CACHE.set(cacheKey, local);
    return local;
  }

  try {
    const params = new URLSearchParams({ kind, id: assetId });
    const response = await fetch(`/api/bfh/metadata?${params.toString()}`, { cache: "force-cache" });
    if (!response.ok) throw new Error(`metadata fetch failed: ${response.status}`);
    const metadata = (await response.json()) as BfhAssetMetadata | UnsupportedAssetMetadata;
    if (isUnsupportedMetadata(metadata)) {
      // Do not persist unsupported metadata. Special spheres may gain metadata later.
      MEMORY_CACHE.set(cacheKey, null);
      return null;
    }
    MEMORY_CACHE.set(cacheKey, metadata);
    writeLocalMetadata(cacheKey, metadata);
    return metadata;
  } catch {
    // Do not persist failures. A temporary network/CORS/server issue should be retried
    // when candidates are drawn again.
    MEMORY_CACHE.set(cacheKey, null);
    return null;
  }
}

function isUnsupportedMetadata(metadata: BfhAssetMetadata | UnsupportedAssetMetadata): metadata is UnsupportedAssetMetadata {
  return (metadata as UnsupportedAssetMetadata).unsupported === true;
}

function getCacheKey(kind: BfhAssetKind, assetId: string): string {
  return `${kind}:${assetId}`;
}

function canUseLocalStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function readLocalMetadata(cacheKey: string): BfhAssetMetadata | null | undefined {
  if (!canUseLocalStorage()) return undefined;

  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return undefined;
    const cache = JSON.parse(raw) as StoredMetadataCache;
    const entry = cache[cacheKey];
    if (!entry) return undefined;
    if (Date.now() - entry.fetchedAt > CACHE_TTL_MS) {
      delete cache[cacheKey];
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(cache));
      return undefined;
    }
    return entry.metadata;
  } catch {
    return undefined;
  }
}

function writeLocalMetadata(cacheKey: string, metadata: BfhAssetMetadata) {
  if (!canUseLocalStorage()) return;

  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    const cache = raw ? (JSON.parse(raw) as StoredMetadataCache) : {};
    cache[cacheKey] = { fetchedAt: Date.now(), metadata };
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(cache));
  } catch {
    // localStorage quota errors should not break the game.
  }
}

export function clearAssetMetadataCache() {
  MEMORY_CACHE.clear();
  if (!canUseLocalStorage()) return;
  window.localStorage.removeItem(LOCAL_STORAGE_KEY);
  // Also remove old cache keys produced by prior builds.
  window.localStorage.removeItem("bfh_metadata_cache_v1");
}

export function getLightweightUnitImageUrl(metadataImageUrl?: string): string | undefined {
  const imageId = extractUnitImageId(metadataImageUrl);
  if (!imageId) return undefined;
  return `https://rsc.bravefrontierheroes.com/rsc/unit/${imageId}/unit_ills_thum_${imageId}.png`;
}

export function getLightweightSphereImageUrl(metadataImageUrl?: string): string | undefined {
  const imageId = extractSphereImageId(metadataImageUrl);
  if (!imageId) return undefined;
  return `https://rsc.bravefrontierheroes.com/rsc/sphere/${imageId}.png`;
}

export function getLightweightAssetImageUrl(kind: BfhAssetKind, metadataImageUrl?: string): string | undefined {
  return kind === "unit"
    ? getLightweightUnitImageUrl(metadataImageUrl)
    : getLightweightSphereImageUrl(metadataImageUrl);
}

function extractUnitImageId(metadataImageUrl?: string): string | undefined {
  if (!metadataImageUrl) return undefined;
  const match = metadataImageUrl.match(/unit_ills_thum_(\d+)\.png(?:\?.*)?$/);
  return match?.[1];
}

function extractSphereImageId(metadataImageUrl?: string): string | undefined {
  if (!metadataImageUrl) return undefined;

  // Metadata example:
  // https://rsc.bravefrontierheroes.com/rsc/sphere/2000/1018.png
  // Lightweight URL must use the image file number, not the asset ID:
  // https://rsc.bravefrontierheroes.com/rsc/sphere/1018.png
  const metadataPathMatch = metadataImageUrl.match(/\/rsc\/sphere\/\d+\/(\d+)\.png(?:\?.*)?$/);
  if (metadataPathMatch?.[1]) return metadataPathMatch[1];

  // Already lightweight.
  const lightweightPathMatch = metadataImageUrl.match(/\/rsc\/sphere\/(\d+)\.png(?:\?.*)?$/);
  return lightweightPathMatch?.[1];
}

export function getUnitDisplayNameFromMetadata(unitId: string, metadata: BfhUnitMetadata | null): string {
  return metadata?.attributes?.type_name?.trim() || metadata?.name || `Unit ${unitId}`;
}

export function getSphereDisplayNameFromMetadata(sphereId: string, metadata: BfhSphereMetadata | null): string {
  return (
    metadata?.attributes?.type_name?.trim() ||
    metadata?.attributes?.sphere_skill?.trim() ||
    metadata?.name ||
    `Sphere ${sphereId}`
  );
}
