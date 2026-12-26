import {
  findCaptureThreats,
  isStuckInYard,
  playerLuck,
  tokensAtFinish,
} from "./engine";
import type { BanterEvent, BanterKind, GameRules, GameState } from "./types";

const CAPTURE_LINES = [
  "¡Ahora me sale un {dice} y te como!",
  "Andá despidiéndote de esa ficha. 😈",
  "Hoy no te salvás.",
  "¡Tengo una cuenta pendiente con vos!",
  "Esa ficha ya tiene los días contados.",
  "¡Prepará las valijas que volvés a casa!",
  "Si sale un {dice}, esa ficha se va de viaje.",
];

const NEED_SIX_LINES = [
  "Necesito un 6 y vuelvo a la cancha.",
  "Un 6 y salgo. ¿Me lo prestás?",
  "La casa ya me queda chica.",
  "Estoy calentando el dado para el 6.",
];

const NEAR_WIN_LINES = [
  "Ya casi llego. No se pongan nerviosos.",
  "La meta me está haciendo ojitos.",
  "Un par de casillas y se termina el cuento.",
];

const SIX_LINES = [
  "¡Seis! Hoy el dado me quiere.",
  "Salió el 6. Que nadie se relaje.",
  "El 6 llegó justo a tiempo.",
];

const CAPTURED_LINES = [
  "¡Te mandé de vuelta a casa!",
  "Esa ficha ya extrañaba el patio.",
  "Captura limpia. ¿Otra?",
];

const LUCK_LINES = [
  "La suerte me debe un 6...",
  "Este dado me está debiendo una.",
  "Si no sale ahora, sale en la próxima.",
];

const WIN_LINES = [
  "¡A casa las cuatro! Esta mesa es mía.",
  "Fin de la historia. Gracias por jugar.",
];

function pick<T>(items: T[], random: () => number): T {
  return items[Math.floor(random() * items.length)] ?? items[0];
}

function fillDice(text: string, dice: number | null) {
  if (dice == null) return text.replaceAll("{dice}", "número justo");
  return text.replaceAll("{dice}", String(dice));
}

function nextBanterId(game: GameState) {
  return (game.banter?.id ?? 0) + 1;
}

function makeBanter(
  game: GameState,
  playerId: string,
  kind: BanterKind,
  text: string,
  now: number,
): BanterEvent {
  return {
    id: nextBanterId(game),
    playerId,
    kind,
    text,
    at: now,
    moveId: game.lastMove?.id ?? null,
  };
}

function uniqueDice(values: number[]) {
  return [...new Set(values)].sort((a, b) => a - b);
}

export function attachBanter(
  game: GameState,
  rules: GameRules,
  random: () => number = Math.random,
  now = Date.now(),
): GameState {
  if (game.winnerId) {
    if (game.banter?.kind === "win" && game.banter.playerId === game.winnerId) {
      return game;
    }
    return {
      ...game,
      banter: makeBanter(
        game,
        game.winnerId,
        "win",
        pick(WIN_LINES, random),
        now,
      ),
    };
  }

  const capturedNow =
    Boolean(game.lastMove?.captured.length) &&
    game.banter?.moveId !== game.lastMove?.id;

  if (capturedNow && game.lastMove && random() < 0.72) {
    return {
      ...game,
      banter: makeBanter(
        game,
        game.lastMove.playerId,
        "captured",
        pick(CAPTURED_LINES, random),
        now,
      ),
    };
  }

  if (game.awaitingMove) {
    if (game.dice === 6 && random() < 0.38) {
      return {
        ...game,
        banter: makeBanter(
          game,
          game.currentPlayerId,
          "six",
          pick(SIX_LINES, random),
          now,
        ),
      };
    }
    return { ...game, banter: null };
  }

  const player = game.players.find((entry) => entry.id === game.currentPlayerId);
  if (!player) return { ...game, banter: null };

  const luck = playerLuck(game, player.id);
  if (luck.pityArmed && isStuckInYard(player) && random() < 0.85) {
    return {
      ...game,
      banter: makeBanter(game, player.id, "luck", pick(LUCK_LINES, random), now),
    };
  }

  const threats = findCaptureThreats(game, player.id, rules);
  if (threats.length > 0 && random() < 0.9) {
    const diceOptions = uniqueDice(threats.map((threat) => threat.dice));
    const dice = pick(diceOptions, random);
    const line =
      random() < 0.55
        ? pick(
            CAPTURE_LINES.filter((entry) => entry.includes("{dice}")),
            random,
          )
        : pick(CAPTURE_LINES, random);
    return {
      ...game,
      banter: makeBanter(
        game,
        player.id,
        "capture",
        fillDice(line, dice),
        now,
      ),
    };
  }

  if (isStuckInYard(player) && luck.rollsWithoutSix >= 2 && random() < 0.42) {
    return {
      ...game,
      banter: makeBanter(
        game,
        player.id,
        "needSix",
        pick(NEED_SIX_LINES, random),
        now,
      ),
    };
  }

  const finished = tokensAtFinish(player);
  const closingIn = player.tokens.some((token) => token.progress >= 50);
  if ((finished >= 2 || closingIn) && random() < 0.4) {
    return {
      ...game,
      banter: makeBanter(
        game,
        player.id,
        "nearWin",
        pick(NEAR_WIN_LINES, random),
        now,
      ),
    };
  }

  return { ...game, banter: null };
}
