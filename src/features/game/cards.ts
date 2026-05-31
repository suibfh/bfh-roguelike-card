import { BfhUnitAsset, getArchetypeLabel, getCostByRarity, makeSeed, pickStable, Rarity, UnitArchetype } from "./assets";
import { Card } from "./types";

let seq = 0;
const uid = (base: string) => `${base}-${Date.now()}-${seq++}`;

export const starterDeck = (unitCards: Card[] = []): Card[] => [
  makePoison(),
  makePoison(),
  makeInjury(),
  makeInjury(),
  makeWeakness(),
  makeSickness(),
  makeParalysis(),
  makeCurse(),
  ...unitCards
];

export function makePoison(): Card {
  return { id: uid("poison"), name: "毒", kind: "status", cost: 1, damage: 3, applyStatus: { name: "poison", value: 3 }, description: "敵に3ダメージ。毒3を付与。", source: { kind: "system" } };
}

export function makeWeakness(): Card {
  return { id: uid("weakness"), name: "弱体", kind: "status", cost: 1, damage: 4, applyStatus: { name: "weakness", value: 2 }, description: "敵に4ダメージ。弱体2を付与。弱体中は敵のブロック獲得量が半減。", source: { kind: "system" } };
}

export function makeSickness(): Card {
  return { id: uid("sickness"), name: "病気", kind: "status", cost: 1, damage: 2, applyStatus: { name: "sickness", value: 2 }, description: "敵に2ダメージ。病気2を付与。", source: { kind: "system" } };
}

export function makeInjury(): Card {
  return { id: uid("injury"), name: "怪我", kind: "status", cost: 1, damage: 4, applyStatus: { name: "injury", value: 2 }, description: "敵に4ダメージ。怪我2を付与。怪我中は敵の攻撃ダメージが30%低下。", source: { kind: "system" } };
}

export function makeParalysis(): Card {
  return { id: uid("paralysis"), name: "麻痺", kind: "status", cost: 2, applyStatus: { name: "paralysis", value: 1 }, description: "麻痺1を付与。", source: { kind: "system" } };
}

export function makeCurse(): Card {
  return { id: uid("curse"), name: "呪い", kind: "status", cost: 2, damage: 5, applyStatus: { name: "curse", value: 1 }, description: "敵に5ダメージ。呪い1を付与。呪い中は敵の強攻撃・防御などの特殊行動を1回弱める。", source: { kind: "system" } };
}

function basePower(cost: number) {
  if (cost <= 1) return { damage: 7, block: 6, bonus: 4 };
  if (cost === 2) return { damage: 14, block: 12, bonus: 7 };
  return { damage: 21, block: 18, bonus: 10 };
}

function splitBfhMixedName(value: string): { displayName: string; subName?: string } {
  const trimmed = value.trim();
  if (!trimmed) return { displayName: trimmed };

  const japaneseMatch = trimmed.match(/[一-龯ぁ-んァ-ヶー＝・々].*$/u);
  if (!japaneseMatch || japaneseMatch.index === undefined) {
    return { displayName: trimmed };
  }

  const japaneseName = japaneseMatch[0].trim();
  const englishName = trimmed.slice(0, japaneseMatch.index).trim();

  return {
    displayName: japaneseName || trimmed,
    subName: englishName || undefined
  };
}

function cardName(unit: BfhUnitAsset, _archetype: UnitArchetype): string {
  const skillName = unit.braveBurst ?? unit.artSkill;
  if (skillName) return splitBfhMixedName(skillName).displayName;
  return splitBfhMixedName(unit.typeName ?? unit.displayName).displayName;
}

function makeBaseUnitCard(unit: BfhUnitAsset, archetype: UnitArchetype, cost: number, stableKey: string): Omit<Card, "kind" | "description"> {
  return {
    id: uid(`unit-${unit.id}`),
    stableKey,
    name: cardName(unit, archetype),
    cost,
    rarity: unit.rarity,
    archetype,
    imageUrl: unit.imageUrl,
    source: { kind: "unit", assetId: unit.id }
  };
}

type UnitCardTemplate = (unit: BfhUnitAsset, cost: number, stableKey: string) => Card;

const templates: Record<UnitArchetype, UnitCardTemplate[]> = {
  lord: [
    (unit, cost, stableKey) => {
      const p = basePower(cost);
      return { ...makeBaseUnitCard(unit, "lord", cost, stableKey), kind: "skill", damage: p.damage - 5, block: p.block - 4, description: `敵に${p.damage - 5}ダメージ。${p.block - 4}ブロックを得る。` };
    },
    (unit, cost, stableKey) => {
      const p = basePower(cost);
      return { ...makeBaseUnitCard(unit, "lord", cost, stableKey), kind: "setup", damage: p.damage - 8, block: p.block - 5, nextAttackBonus: Math.ceil(p.bonus / 2), description: `敵に${p.damage - 8}ダメージ。${p.block - 5}ブロックを得る。次の攻撃カードのダメージ+${Math.ceil(p.bonus / 2)}。` };
    }
  ],
  anima: [
    (unit, cost, stableKey) => {
      const p = basePower(cost);
      return { ...makeBaseUnitCard(unit, "anima", cost, stableKey), kind: "defense", block: p.block + 1, nextAttackBonus: Math.ceil(p.bonus / 2), description: `${p.block + 1}ブロックを得る。次の攻撃カードのダメージ+${Math.ceil(p.bonus / 2)}。` };
    },
    (unit, cost, stableKey) => {
      const p = basePower(cost);
      return { ...makeBaseUnitCard(unit, "anima", cost, stableKey), kind: "skill", block: p.block - 1, draw: cost >= 2 ? 1 : undefined, description: `${p.block - 1}ブロックを得る。${cost >= 2 ? "カードを1枚引く。" : ""}` };
    }
  ],
  breaker: [
    (unit, cost, stableKey) => {
      const p = basePower(cost);
      return { ...makeBaseUnitCard(unit, "breaker", cost, stableKey), kind: "attack", damage: p.damage + 1, description: `敵に${p.damage + 1}ダメージ。` };
    },
    (unit, cost, stableKey) => {
      const p = basePower(cost);
      return { ...makeBaseUnitCard(unit, "breaker", cost, stableKey), kind: "attack", damage: p.damage - 3, nextAttackBonus: Math.ceil(p.bonus / 2), description: `敵に${p.damage - 3}ダメージ。次の攻撃カードのダメージ+${Math.ceil(p.bonus / 2)}。` };
    }
  ],
  guardian: [
    (unit, cost, stableKey) => {
      const p = basePower(cost);
      return { ...makeBaseUnitCard(unit, "guardian", cost, stableKey), kind: "skill", damage: p.damage - 7, block: p.block, description: `敵に${p.damage - 7}ダメージ。${p.block}ブロックを得る。` };
    },
    (unit, cost, stableKey) => {
      const p = basePower(cost);
      return { ...makeBaseUnitCard(unit, "guardian", cost, stableKey), kind: "attack", damage: p.damage - 8, bonusIfBlockedThisTurn: p.bonus, description: `敵に${p.damage - 8}ダメージ。このターン中に防御していれば追加${p.bonus}ダメージ。` };
    }
  ],
  oracle: [
    (unit, cost, stableKey) => {
      const p = basePower(cost);
      return { ...makeBaseUnitCard(unit, "oracle", cost, stableKey), kind: "setup", block: p.block - 3, nextAttackBonus: p.bonus, description: `${p.block - 3}ブロックを得る。次の攻撃カードのダメージ+${p.bonus}。` };
    },
    (unit, cost, stableKey) => {
      const p = basePower(cost);
      return { ...makeBaseUnitCard(unit, "oracle", cost, stableKey), kind: "skill", damage: Math.max(2, p.damage - 8), draw: 1, description: `敵に${Math.max(2, p.damage - 8)}ダメージ。カードを1枚引く。` };
    }
  ]
};
export function makeUnitCard(unit: BfhUnitAsset): Card {
  const cost = getCostByRarity(unit.rarity);
  const stableKey = `card-rule-v1:${unit.id}:${unit.typeName ?? unit.displayName}:${unit.rarity}`;
  const seed = makeSeed(stableKey);
  const archetype = unit.archetype;
  const template = pickStable(templates[archetype], seed);
  return template(unit, cost, stableKey);
}

export function makeUnitCards(units: BfhUnitAsset[]): Card[] {
  return units.map(makeUnitCard);
}


export function rewardPool(): Card[] {
  const makers = [
    () => ({ ...makePoison(), name: "猛毒", damage: 4, applyStatus: { name: "poison" as const, value: 4 }, description: "敵に4ダメージ。毒4を付与。" }),
    () => ({ ...makeWeakness(), name: "大弱体", damage: 5, applyStatus: { name: "weakness" as const, value: 3 }, description: "敵に5ダメージ。弱体3を付与。" }),
    () => ({ ...makeInjury(), name: "深手", damage: 5, applyStatus: { name: "injury" as const, value: 3 }, description: "敵に5ダメージ。怪我3を付与。" }),
    () => ({ ...makeSickness(), name: "重病", damage: 3, applyStatus: { name: "sickness" as const, value: 3 }, description: "敵に3ダメージ。病気3を付与。" }),
    () => ({ ...makeCurse(), name: "封呪", damage: 7, applyStatus: { name: "curse" as const, value: 1 }, description: "敵に7ダメージ。呪い1を付与。" })
  ];
  return makers.map((m) => m());
}

export function rewardPoolWithUnits(units: BfhUnitAsset[]): Card[] {
  const unitRewards = units.map(makeUnitCard);
  return [...rewardPool(), ...unitRewards];
}

export function raritySortValue(rarity: Rarity): number {
  return ["common", "uncommon", "rare", "epic", "legendary"].indexOf(rarity);
}
