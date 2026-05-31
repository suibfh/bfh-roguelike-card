export type Rarity = "common" | "uncommon" | "rare" | "epic" | "legendary";
export type UnitArchetype = "lord" | "anima" | "breaker" | "guardian" | "oracle";

export type BfhAsset = {
  id: string;
  rarity: Rarity;
  rarityLabel: string;
  imageUrl?: string;
};

export type BfhUnitStats = {
  hp: number;
  phy: number;
  int: number;
  agi: number;
  spr: number;
  def: number;
};

export type BfhUnitMetadata = {
  id: string;
  name?: string;
  image?: string;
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
    brave_burst?: string;
    art_skill?: string;
  };
};

export type BfhUnitAsset = BfhAsset & {
  kind: "unit";
  displayName: string;
  typeName?: string;
  braveBurst?: string;
  artSkill?: string;
  lv?: number;
  stats?: BfhUnitStats;
  archetype: UnitArchetype;
};

export type BfhSphereAsset = BfhAsset & {
  kind: "sphere";
  displayName: string;
  isArtifact: boolean;
};

export type RunSetup = {
  unitCandidates: BfhUnitAsset[];
  sphereCandidates: BfhSphereAsset[];
  selectedUnitIds: string[];
  selectedSphereId?: string;
};

export function getRarityFromAssetId(assetId: string): Rarity {
  switch (assetId[0]) {
    case "1":
      return "common";
    case "2":
      return "uncommon";
    case "3":
      return "rare";
    case "4":
      return "epic";
    case "5":
      return "legendary";
    default:
      return "common";
  }
}

export function getRarityLabel(rarity: Rarity): string {
  switch (rarity) {
    case "common":
      return "コモン";
    case "uncommon":
      return "アンコモン";
    case "rare":
      return "レア";
    case "epic":
      return "エピック";
    case "legendary":
      return "レジェンダリー";
  }
}

export function getCostByRarity(rarity: Rarity): number {
  switch (rarity) {
    case "common":
    case "uncommon":
      return 1;
    case "rare":
    case "epic":
      return 2;
    case "legendary":
      return 3;
  }
}

export function getArchetypeLabel(archetype: UnitArchetype): string {
  switch (archetype) {
    case "lord":
      return "ロード";
    case "anima":
      return "アニマ";
    case "breaker":
      return "ブレイカー";
    case "guardian":
      return "ガーディアン";
    case "oracle":
      return "オラクル";
  }
}

export function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function makeSeed(input: string): number {
  return hashString(`card-rule-v1:${input}`);
}

export function pickStable<T>(items: T[], seed: number): T {
  return items[seed % items.length];
}

function variance(values: number[]): number {
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  if (mean <= 0) return 0;
  const squared = values.map((value) => (value - mean) ** 2);
  return squared.reduce((sum, value) => sum + value, 0) / values.length;
}

function standardDeviation(values: number[]): number {
  return Math.sqrt(variance(values));
}

export function getUnitTypeScores(stats: BfhUnitStats) {
  const hpScore = stats.hp / 4;
  const attackScore = Math.max(stats.phy, stats.int);
  const defenseScore = stats.def;
  const recoveryScore = stats.spr;
  const speedScore = stats.agi * 11;
  const balanceValues = [hpScore, attackScore, defenseScore, recoveryScore];
  const mean = balanceValues.reduce((sum, value) => sum + value, 0) / balanceValues.length;
  const balanceCv = mean > 0 ? standardDeviation(balanceValues) / mean : 0;
  const maxValue = Math.max(...balanceValues);
  const minValue = Math.min(...balanceValues);
  const maxMinRatio = minValue > 0 ? maxValue / minValue : Number.POSITIVE_INFINITY;

  return {
    lord: mean * (1.22 - balanceCv) + minValue * 0.2,
    anima: hpScore - recoveryScore * 0.25,
    breaker: attackScore + speedScore * 0.15 - defenseScore * 0.25,
    guardian: defenseScore - recoveryScore * 0.15,
    oracle: recoveryScore + speedScore * 0.1 - defenseScore * 0.25,
    meta: {
      hpScore,
      attackScore,
      defenseScore,
      recoveryScore,
      speedScore,
      balanceCv,
      maxMinRatio
    }
  };
}

export function determineUnitArchetype(stats: BfhUnitStats | undefined, fallbackSeed: string): UnitArchetype {
  if (!stats) {
    return pickStable<UnitArchetype>(["lord", "anima", "breaker", "guardian", "oracle"], makeSeed(fallbackSeed));
  }

  const scores = getUnitTypeScores(stats);
  const isBalanced = scores.meta.balanceCv <= 0.18 || scores.meta.maxMinRatio <= 1.28;
  if (isBalanced) return "lord";

  const typedScores: Record<UnitArchetype, number> = {
    lord: scores.lord,
    anima: scores.anima,
    breaker: scores.breaker,
    guardian: scores.guardian,
    oracle: scores.oracle
  };

  const entries = Object.entries(typedScores) as [UnitArchetype, number][];
  return entries.sort((a, b) => b[1] - a[1])[0]?.[0] ?? "lord";
}

export function isArtifactSphereId(sphereId: string): boolean {
  return sphereId.length >= 9;
}

export function optimizeBfhImageUrl(originalUrl: string | undefined): string | undefined {
  if (!originalUrl) return undefined;

  // Do not use large original images directly from metadata.
  // If the BFH lightweight image rule changes, update only this function.
  return originalUrl.replace("/unit_ills_", "/unit_ills_thum_");
}

export function toUnitAsset(unitId: string): BfhUnitAsset {
  const rarity = getRarityFromAssetId(unitId);
  const archetype = determineUnitArchetype(undefined, unitId);
  return {
    id: unitId,
    kind: "unit",
    rarity,
    rarityLabel: getRarityLabel(rarity),
    displayName: `ユニット ${unitId}`,
    archetype
  };
}

export function toUnitAssetFromMetadata(metadata: BfhUnitMetadata): BfhUnitAsset {
  const rarity = getRarityFromAssetId(metadata.id);
  const attrs = metadata.attributes;
  const stats =
    attrs?.hp !== undefined && attrs.phy !== undefined && attrs.int !== undefined && attrs.agi !== undefined && attrs.spr !== undefined && attrs.def !== undefined
      ? {
          hp: attrs.hp,
          phy: attrs.phy,
          int: attrs.int,
          agi: attrs.agi,
          spr: attrs.spr,
          def: attrs.def
        }
      : undefined;
  const typeName = attrs?.type_name;
  const archetype = determineUnitArchetype(stats, `${metadata.id}:${typeName ?? ""}:${rarity}`);

  return {
    id: metadata.id,
    kind: "unit",
    rarity,
    rarityLabel: getRarityLabel(rarity),
    displayName: typeName ?? `ユニット ${metadata.id}`,
    typeName,
    braveBurst: attrs?.brave_burst,
    artSkill: attrs?.art_skill,
    lv: attrs?.lv,
    stats,
    imageUrl: optimizeBfhImageUrl(metadata.image),
    archetype
  };
}

export function toSphereAsset(sphereId: string): BfhSphereAsset {
  const rarity = getRarityFromAssetId(sphereId);
  const isArtifact = isArtifactSphereId(sphereId);
  return {
    id: sphereId,
    kind: "sphere",
    rarity,
    rarityLabel: isArtifact ? "神器" : getRarityLabel(rarity),
    displayName: `${isArtifact ? "神器" : "スフィア"} ${sphereId}`,
    isArtifact
  };
}

export function sampleUnits(unitIds: string[], count: number): BfhUnitAsset[] {
  return shuffle(unitIds).slice(0, count).map(toUnitAsset);
}

export function sampleSpheres(sphereIds: string[], count: number): BfhSphereAsset[] {
  return shuffle(sphereIds).slice(0, count).map(toSphereAsset);
}

export function shuffle<T>(items: T[]): T[] {
  const array = [...items];
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}
