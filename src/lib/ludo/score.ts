import { tokensAtFinish } from "./engine";
import type { PlayerState } from "./types";

export function playerScore(player: PlayerState) {
  return tokensAtFinish(player);
}

export function scoreLabel(players: PlayerState[]) {
  if (players.length === 2) {
    return `${playerScore(players[0])} a ${playerScore(players[1])}`;
  }
  return players
    .map((player) => `${player.name} ${playerScore(player)}`)
    .join(" · ");
}

export function finishedTokenIds(player: PlayerState) {
  return player.tokens
    .filter((token) => token.progress === 56)
    .map((token) => token.id);
}
