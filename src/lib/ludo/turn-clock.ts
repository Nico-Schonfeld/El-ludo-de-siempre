import { hasTokenOutOfYard } from "./luck-ritual";
import type { GameState } from "./types";

export const ROLL_TIMEOUT_MS = 15_000;
export const BLOW_OFFER_CHANCE = 0.38;
export const HOLD_AFTER_ROLL_MS = 1_200;
export const HOLD_AFTER_PASS_MS = 2_000;
export const HOP_HOLD_MS = 280;

export function isHolding(game: GameState, now = Date.now()) {
  return Boolean(game.holdUntil && game.holdUntil > now);
}

export function moveHoldMs(game: GameState) {
  const move = game.lastMove;
  if (!move) return 1_400;
  const steps = move.from < 0 ? 1 : Math.max(1, move.to - move.from);
  const capture = move.captured.length > 0 ? 2_400 : 700;
  return 400 + steps * HOP_HOLD_MS + capture;
}

export function applyActionHold(
  game: GameState,
  kind: "roll" | "move",
  now = Date.now(),
): GameState {
  if (game.winnerId) return { ...game, holdUntil: null };
  const ms =
    kind === "move"
      ? moveHoldMs(game)
      : game.awaitingMove
        ? HOLD_AFTER_ROLL_MS
        : HOLD_AFTER_PASS_MS;
  return { ...game, holdUntil: now + ms };
}

export function syncTurnClock(
  game: GameState,
  now = Date.now(),
  random: () => number = Math.random,
): GameState {
  const waitingToRoll =
    !game.winnerId &&
    !game.awaitingMove &&
    !game.luckRitual &&
    !isHolding(game, now);

  if (!waitingToRoll) {
    if (game.rollDeadline == null && !game.blowOffered) return game;
    return { ...game, rollDeadline: null, blowOffered: false };
  }

  if (game.rollDeadline != null) return game;

  const canOffer = hasTokenOutOfYard(game, game.currentPlayerId);
  return {
    ...game,
    rollDeadline: now + ROLL_TIMEOUT_MS,
    blowOffered: canOffer && random() < BLOW_OFFER_CHANCE,
  };
}
