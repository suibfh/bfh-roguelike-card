import { GameState } from "./types";

export function normalizeGameState(input: GameState): GameState {
  const state = input as GameState & Partial<Record<string, unknown>>;
  const enemy = state.enemy ?? {
    name: "魔獣",
    maxHp: 42,
    hp: 42,
    block: 0,
    turn: 0,
    intents: [
      { type: "attack", label: "攻撃", value: 8 },
      { type: "block", label: "防御", value: 8 },
      { type: "bigAttack", label: "強攻撃", value: 15 }
    ],
    statuses: []
  };

  return {
    ...state,
    deck: Array.isArray(state.deck) ? state.deck : [],
    drawPile: Array.isArray(state.drawPile) ? state.drawPile : [],
    discardPile: Array.isArray(state.discardPile) ? state.discardPile : [],
    hand: Array.isArray(state.hand) ? state.hand : [],
    exhaustPile: Array.isArray(state.exhaustPile) ? state.exhaustPile : [],
    selectedUnits: Array.isArray(state.selectedUnits) ? state.selectedUnits : [],
    selectedSpheres: Array.isArray(state.selectedSpheres) ? state.selectedSpheres : [],
    availableSpheres: Array.isArray(state.availableSpheres) ? state.availableSpheres : [],
    relics: Array.isArray(state.relics) ? state.relics : [],
    rewardChoices: Array.isArray(state.rewardChoices) ? state.rewardChoices : [],
    rewardEvent: typeof state.rewardEvent === "object" && state.rewardEvent ? state.rewardEvent as GameState["rewardEvent"] : undefined,
    log: Array.isArray(state.log) ? state.log : [],
    playerStatuses: Array.isArray(state.playerStatuses) ? state.playerStatuses : [],
    cardsPlayedThisTurn: typeof state.cardsPlayedThisTurn === "number" ? state.cardsPlayedThisTurn : 0,
    skillCardsPlayedThisCombat: typeof state.skillCardsPlayedThisCombat === "number" ? state.skillCardsPlayedThisCombat : 0,
    blockedThisTurn: typeof state.blockedThisTurn === "boolean" ? state.blockedThisTurn : false,
    enemy: {
      ...enemy,
      statuses: Array.isArray(enemy.statuses) ? enemy.statuses : [],
      intents: Array.isArray(enemy.intents) && enemy.intents.length > 0 ? enemy.intents : [
        { type: "attack", label: "攻撃", value: 8 },
        { type: "block", label: "防御", value: 8 },
        { type: "bigAttack", label: "強攻撃", value: 15 }
      ]
    }
  } as GameState;
}
