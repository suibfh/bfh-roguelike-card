import { GameState } from "@/features/game/types";

const key = "bfh-roguelike-card-mvp-state";

export function loadGame(): GameState | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as GameState;
  } catch {
    return null;
  }
}

export function saveGame(state: GameState) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(state));
}

export function clearGame() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(key);
}
