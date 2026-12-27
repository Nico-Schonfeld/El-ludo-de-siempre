import {
  findCaptureThreats,
  isStuckInYard,
  playerLuck,
  tokensAtFinish,
} from "./engine";
import type { BanterEvent, BanterKind, GameRules, GameState } from "./types";

const CAPTURE_LINES = [
  "Si me sale un {dice} te como la ficha.",
  "Andá despidiéndote, esa ficha ya fue.",
  "Hoy no zafás.",
  "Tengo una cuenta pendiente con vos.",
  "Esa ficha ya tiene los días contados.",
  "Armá el bolso que te vas.",
  "Si sale un {dice}, esa ficha se va a casa.",
  "Ojo con esa fichaa que me la como.",
  "Tengo el {dice} en la mira. Cuidado.",
];

const NEED_SIX_LINES = [
  "Necesito un 6 y vuelvo a la cancha.",
  "Un 6 y salgo. ¿Me lo prestás?",
  "La casa ya me queda chica.",
  "Estoy calentando el dado para el 6.",
  "¿Alguien vio mi 6? Lo dejé por acá nomás.",
  "Sin 6 no hay joda.",
  "Daaaleeee, necesito un 6.",
  "No juego más, tengo que salir.",
];

const NEAR_WIN_LINES = [
  "Ya casi llego. No se pongan nerviosos.",
  "La meta me está haciendo ojitos.",
  "Un par de casillas y se termina.",
  "¿Huelen eso? Es olor a victoria.",
  "Abran paso que ya estoy llegando.",
  "Que malos que son.",
  "Parece que la suerte está de mi lado.",
];

const SIX_LINES = [
  "¡Seis! Hoy el dado me quiere.",
  "Salió el 6. Que nadie se relaje.",
  "El 6 llegó justo a tiempo.",
  "¡Seis! Abran paso.",
  "El dado dijo 6 y yo obedezco.",
  "D10, me salió un 6.",
];

const CAPTURED_LINES = [
  "¡Te mandé de vuelta a casa!",
  "Esa ficha ya extrañaba el patio.",
  "Captura limpia. ¿Otra?",
  "¡Pa' casa, sin escalas!",
  "Tu ficha pidió vacaciones.",
  "Volvé a empezar.",
];

const LUCK_LINES = [
  "La suerte me debe un 6...",
  "Este dado me está debiendo una.",
  "Si no sale ahora, sale en la próxima.",
  "Ya pedí el 6 por delivery.",
  "Qué sé yo, este 6 tiene que salir.",
];

const WIN_LINES = [
  "¡A casa las cuatro! Esta mesa es mía.",
  "Fin de la historia. Gracias por jugar.",
  "Las cuatro adentro. ¡Qué manera de ganar!",
  "Está de 10, me quedé con la mesa.",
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

  if (capturedNow && game.lastMove && random() < 0.88) {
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
    if (game.dice === 6 && random() < 0.55) {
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
    return { ...game, banter: game.banter };
  }

  const player = game.players.find(
    (entry) => entry.id === game.currentPlayerId,
  );
  if (!player) return { ...game, banter: null };

  const luck = playerLuck(game, player.id);
  if (luck.pityArmed && isStuckInYard(player) && random() < 0.9) {
    return {
      ...game,
      banter: makeBanter(
        game,
        player.id,
        "luck",
        pick(LUCK_LINES, random),
        now,
      ),
    };
  }

  const threats = findCaptureThreats(game, player.id, rules);
  if (threats.length > 0 && random() < 0.92) {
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
      banter: makeBanter(game, player.id, "capture", fillDice(line, dice), now),
    };
  }

  if (isStuckInYard(player) && luck.rollsWithoutSix >= 2 && random() < 0.55) {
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
  if ((finished >= 2 || closingIn) && random() < 0.55) {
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
