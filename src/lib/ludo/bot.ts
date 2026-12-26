import { SAFE_INDEXES, trackIndex } from "./board";
import { getLegalMoves, inspectMoveCapture } from "./engine";
import type { GameRules, GameState, PlayerState, TokenState } from "./types";
import {
  FINISH_PROGRESS,
  LAST_TRACK_PROGRESS,
  START_PROGRESS,
  YARD_PROGRESS,
} from "./types";

export const BOT_PLAYER_ID_PREFIX = "bot-";
export const BOT_NAME = "Bot";
export const BOT_AVATAR_ID = "dragon";
export const BOT_ROLL_MS = 1100;
export const BOT_MOVE_MS = 1500;
export const BOT_BLOW_MS = 1300;

export function isBotPlayerId(playerId: string) {
  return playerId.startsWith(BOT_PLAYER_ID_PREFIX);
}

export function chooseBotMove(
  game: GameState,
  rules: GameRules,
): number | null {
  if (!game.awaitingMove || game.dice == null) return null;

  const player = game.players.find((entry) => entry.id === game.currentPlayerId);
  if (!player) return null;

  const legal = getLegalMoves(game, player.id, game.dice, rules);
  if (legal.length === 0) return null;
  if (legal.length === 1) return legal[0];

  let bestId = legal[0];
  let bestScore = Number.NEGATIVE_INFINITY;

  for (const tokenId of legal) {
    const token = player.tokens.find((entry) => entry.id === tokenId);
    if (!token) continue;
    const score = scoreMove(game, player, token, game.dice, rules);
    if (score > bestScore) {
      bestScore = score;
      bestId = tokenId;
    }
  }

  return bestId;
}

function scoreMove(
  game: GameState,
  player: PlayerState,
  token: TokenState,
  dice: number,
  rules: GameRules,
) {
  const nextProgress =
    token.progress === YARD_PROGRESS ? START_PROGRESS : token.progress + dice;
  const captures = inspectMoveCapture(game, player, token, dice, rules);
  let score = nextProgress * 3;

  if (nextProgress === FINISH_PROGRESS) score += 1000;
  if (token.progress <= LAST_TRACK_PROGRESS && nextProgress > LAST_TRACK_PROGRESS) {
    score += 90;
  }
  if (token.progress === YARD_PROGRESS) score += 140;
  score += captures.length * 420;
  for (const captured of captures) {
    const rival = game.players.find((entry) => entry.id === captured.playerId);
    const rivalToken = rival?.tokens.find((entry) => entry.id === captured.tokenId);
    score += (rivalToken?.progress ?? 0) * 2;
  }

  if (nextProgress <= LAST_TRACK_PROGRESS) {
    const landing = trackIndex(player.color, nextProgress);
    if (landing != null) {
      if (rules.safeSquares && SAFE_INDEXES.has(landing)) score += 45;
      else if (isLandingThreatened(game, player, landing, rules)) score -= 70;
    }
  }

  return score;
}

function isLandingThreatened(
  game: GameState,
  player: PlayerState,
  landing: number,
  rules: GameRules,
) {
  if (rules.safeSquares && SAFE_INDEXES.has(landing)) return false;

  for (const other of game.players) {
    if (other.id === player.id) continue;
    for (const token of other.tokens) {
      if (token.progress < 0 || token.progress > LAST_TRACK_PROGRESS) continue;
      const from = trackIndex(other.color, token.progress);
      if (from == null) continue;
      const distance = (landing - from + 52) % 52;
      if (distance >= 1 && distance <= 6) return true;
    }
  }

  return false;
}
