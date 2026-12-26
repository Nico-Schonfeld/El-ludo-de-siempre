import { hasTokenOutOfYard } from "./luck-ritual";
import type { GameState } from "./types";

export const ROLL_TIMEOUT_MS = 10_000;
export const BLOW_OFFER_CHANCE = 0.38;

export function syncTurnClock(
  game: GameState,
  now = Date.now(),
  random: () => number = Math.random,
): GameState {
  const waitingToRoll =
    !game.winnerId && !game.awaitingMove && !game.luckRitual;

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
