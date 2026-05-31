import { BfhSphereAsset, BfhUnitAsset, Rarity, UnitArchetype } from "./assets";

export type CardKind = "attack" | "defense" | "setup" | "skill" | "status";
export type EnemyIntentType = "attack" | "block" | "bigAttack" | "multiAttack" | "buff" | "status";
export type EnemyStatusName = "poison" | "weakness" | "sickness" | "injury" | "paralysis" | "curse";
export type RelicEffectType =
  | "firstTurnEnergy"
  | "startBlock"
  | "drawEveryThreeCards"
  | "thirdCardEnergy"
  | "statusDamageBonus"
  | "retainOne"
  | "twoCostDamage"
  | "lowHpEnergy"
  | "artifactOverdrive";

export type Card = {
  id: string;
  stableKey?: string;
  name: string;
  kind: CardKind;
  cost: number;
  description: string;
  imageUrl?: string;
  rarity?: Rarity;
  archetype?: UnitArchetype;
  damage?: number;
  block?: number;
  nextAttackBonus?: number;
  draw?: number;
  bonusIfBlockedThisTurn?: number;
  bonusPerSkillPlayed?: number;
  applyStatus?: {
    name: EnemyStatusName;
    value: number;
  };
  source?: {
    kind: "unit" | "sphere" | "system";
    assetId?: string;
  };
};

export type EnemyStatus = {
  name: EnemyStatusName;
  value: number;
};

export type PlayerStatusName = "cursePressure";

export type PlayerStatus = {
  name: PlayerStatusName;
  value: number;
  turns: number;
};

export type EnemyIntent = {
  type: EnemyIntentType;
  label: string;
  value: number;
};

export type EnemyTrait = {
  label: string;
  description: string;
};

export type Enemy = {
  name: string;
  maxHp: number;
  hp: number;
  block: number;
  turn: number;
  intents: EnemyIntent[];
  statuses: EnemyStatus[];
  isElite?: boolean;
  strength?: number;
  statusResistance?: number;
  traits?: EnemyTrait[];
};


export type RewardEvent = {
  title: string;
  description: string;
  category: "armory" | "altar" | "vault" | "deepCorridor" | "sanctuary";
  nextEnemyHint?: string;
};

export type Relic = {
  id: string;
  name: string;
  description: string;
  effect: {
    type: RelicEffectType;
    value: number;
  };
  source: {
    kind: "sphere";
    assetId: string;
  };
};

export type GameState = {
  runId: string;
  floor: number;
  playerMaxHp: number;
  playerHp: number;
  playerBlock: number;
  energy: number;
  maxEnergy: number;
  deck: Card[];
  drawPile: Card[];
  discardPile: Card[];
  hand: Card[];
  exhaustPile: Card[];
  enemy: Enemy;
  playerStatuses: PlayerStatus[];
  nextAttackBonus: number;
  blockedThisTurn: boolean;
  skillCardsPlayedThisCombat: number;
  cardsPlayedThisTurn: number;
  selectedUnits: BfhUnitAsset[];
  selectedSpheres: BfhSphereAsset[];
  availableSpheres: BfhSphereAsset[];
  relics: Relic[];
  status: "playing" | "reward" | "won" | "lost";
  rewardChoices: Card[];
  rewardEvent?: RewardEvent;
  playerCardEffectPenalty?: number;
  playerCardEffectPenaltyTurns?: number;
  log: string[];
};
