import { BfhSphereAsset, makeSeed, pickStable } from "./assets";
import { Relic, RelicEffectType } from "./types";

const commonEffects: RelicEffectType[] = ["startBlock", "statusDamageBonus", "firstTurnEnergy"];
const uncommonEffects: RelicEffectType[] = ["thirdCardEnergy", "twoCostDamage", "startBlock"];
const rareEffects: RelicEffectType[] = ["statusDamageBonus", "lowHpEnergy", "firstTurnEnergy"];
const epicEffects: RelicEffectType[] = ["thirdCardEnergy", "twoCostDamage", "lowHpEnergy"];
const legendaryEffects: RelicEffectType[] = ["firstTurnEnergy", "thirdCardEnergy", "statusDamageBonus"];

function effectLabel(type: RelicEffectType, value: number): string {
  switch (type) {
    case "firstTurnEnergy":
      return `各戦闘の1ターン目だけ、エネルギー+${value}。`;
    case "startBlock":
      return `各戦闘開始時、${value}ブロックを得る。`;
    case "thirdCardEnergy":
      return `各ターン3枚目のカード使用後、エネルギー+${value}。`;
    case "drawEveryThreeCards":
      return `旧効果。現在はカードを引かず、3枚目使用時にエネルギー+${value}として扱う。`;
    case "retainOne":
      return "旧効果。ターン終了時の手札持ち越しは未使用。";
    case "twoCostDamage":
      return `2コスト以上のカードのダメージ+${value}。`;
    case "statusDamageBonus":
      return `状態異常カードの直接ダメージ+${value}。毒の継続ダメージなどには乗らない。`;
    case "lowHpEnergy":
      return `HPが半分以下なら、ターン開始時にエネルギー+${value}。`;
    case "artifactOverdrive":
      return `神器。各戦闘の1ターン目にエネルギー+${value}、さらに3ブロック。`;
  }
}

function effectValue(type: RelicEffectType, sphere: BfhSphereAsset): number {
  if (type === "artifactOverdrive") return 1;
  if (type === "firstTurnEnergy" || type === "lowHpEnergy" || type === "thirdCardEnergy" || type === "drawEveryThreeCards") return 1;
  if (type === "statusDamageBonus") return sphere.rarity === "legendary" ? 3 : sphere.rarity === "epic" ? 2 : 1;
  if (type === "twoCostDamage") return sphere.rarity === "legendary" || sphere.rarity === "epic" ? 4 : 3;
  if (type === "startBlock") return sphere.rarity === "common" ? 4 : sphere.rarity === "uncommon" ? 5 : 6;
  return 1;
}

function pickEffect(sphere: BfhSphereAsset): RelicEffectType {
  if (sphere.isArtifact) return "artifactOverdrive";

  const seed = makeSeed(`sphere-rule-v2:${sphere.id}:${sphere.rarity}`);
  switch (sphere.rarity) {
    case "common":
      return pickStable(commonEffects, seed);
    case "uncommon":
      return pickStable(uncommonEffects, seed);
    case "rare":
      return pickStable(rareEffects, seed);
    case "epic":
      return pickStable(epicEffects, seed);
    case "legendary":
      return pickStable(legendaryEffects, seed);
  }
}

export function makeRelicFromSphere(sphere: BfhSphereAsset): Relic {
  const type = pickEffect(sphere);
  const value = effectValue(type, sphere);
  return {
    id: `relic-${sphere.id}`,
    name: sphere.displayName,
    description: effectLabel(type, value),
    effect: { type, value },
    source: { kind: "sphere", assetId: sphere.id }
  };
}
