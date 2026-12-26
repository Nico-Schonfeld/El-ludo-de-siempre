import { applyRoll, resolveDice } from "./engine";
import type { GameRules, GameState, LuckRitual } from "./types";
import { YARD_PROGRESS } from "./types";

export const LUCK_RITUAL_WAIT_MS = 12_000;
export const LUCK_RITUAL_SPIN_MS = 2_800;

export function connectedHelpers(
  players: { id: string; connected: boolean }[],
  askerId: string,
) {
  return players
    .filter((player) => player.id !== askerId && player.connected)
    .map((player) => player.id);
}

export function hasTokenOutOfYard(game: GameState, playerId: string) {
  const player = game.players.find((entry) => entry.id === playerId);
  return Boolean(player?.tokens.some((token) => token.progress !== YARD_PROGRESS));
}

function startSpin(
  game: GameState,
  ritual: LuckRitual,
  random: () => number,
  now: number,
  lastAction: string,
): GameState {
  return {
    ...game,
    luckRitual: {
      ...ritual,
      status: "spinning",
      shownDice: resolveDice(game, ritual.playerId, random),
      at: now,
    },
    lastAction,
  };
}

export function askBlow(
  game: GameState,
  playerId: string,
  needed: number,
  helperIds: string[],
  now = Date.now(),
  random: () => number = Math.random,
): GameState {
  if (game.winnerId) {
    throw new Error("La partida ya terminó.");
  }
  if (game.currentPlayerId !== playerId) {
    throw new Error("Solo puede pedir suerte quien tiene el turno.");
  }
  if (game.awaitingMove) {
    throw new Error("Primero tenés que mover una ficha.");
  }
  if (game.luckRitual) {
    throw new Error("Ya hay un pedido para soplar en curso.");
  }
  if (!Number.isInteger(needed) || needed < 1 || needed > 6) {
    throw new Error("Elegí un número del 1 al 6.");
  }
  if (!hasTokenOutOfYard(game, playerId)) {
    throw new Error("Primero tenés que sacar una ficha de casa.");
  }
  if (!game.blowOffered) {
    throw new Error("Ahora no se puede pedir que soplen.");
  }

  const ritual: LuckRitual = {
    id: now,
    playerId,
    needed,
    blowers: [],
    status: helperIds.length === 0 ? "spinning" : "waiting",
    shownDice: null,
    at: now,
  };

  const player = game.players.find((entry) => entry.id === playerId);
  if (helperIds.length === 0) {
    return startSpin(
      game,
      ritual,
      random,
      now,
      `${player?.name ?? "El jugador"} sopla y tira el dado.`,
    );
  }

  return {
    ...game,
    luckRitual: ritual,
    lastAction: `${player?.name ?? "El jugador"} pide que soplen para que salga un ${needed}.`,
  };
}

export function applyBlow(
  game: GameState,
  playerId: string,
  helperIds: string[],
  random: () => number = Math.random,
  now = Date.now(),
): GameState {
  const ritual = game.luckRitual;
  if (!ritual || ritual.status !== "waiting") {
    throw new Error("Nadie está pidiendo que soplen.");
  }
  if (ritual.playerId === playerId) {
    throw new Error("No podés soplar por vos mismo.");
  }
  if (!helperIds.includes(playerId)) {
    throw new Error("No estás en esta partida.");
  }
  if (ritual.blowers.includes(playerId)) {
    return game;
  }

  const blowers = [...ritual.blowers, playerId];
  const allBlew = helperIds.every((id) => blowers.includes(id));
  const player = game.players.find((entry) => entry.id === ritual.playerId);

  if (!allBlew) {
    return {
      ...game,
      luckRitual: { ...ritual, blowers },
      lastAction: `${player?.name ?? "El jugador"} espera que soplen todos.`,
    };
  }

  return startSpin(
    game,
    { ...ritual, blowers },
    random,
    now,
    `Todos soplaron. El dado gira para ${player?.name ?? "el jugador"}.`,
  );
}

export function refuseBlow(
  game: GameState,
  playerId: string,
  helperIds: string[],
): GameState {
  const ritual = game.luckRitual;
  if (!ritual || ritual.status !== "waiting") {
    throw new Error("Nadie está pidiendo que soplen.");
  }
  if (ritual.playerId === playerId) {
    throw new Error("No podés rechazar tu propio pedido.");
  }
  if (!helperIds.includes(playerId)) {
    throw new Error("No estás en esta partida.");
  }

  const helper = game.players.find((entry) => entry.id === playerId);
  return {
    ...game,
    luckRitual: null,
    lastAction: `${helper?.name ?? "Un rival"} no quiso soplar. El turno sigue igual.`,
  };
}

export function beginSpinIfReady(
  game: GameState,
  helperIds: string[],
  random: () => number = Math.random,
  now = Date.now(),
): GameState {
  const ritual = game.luckRitual;
  if (!ritual || ritual.status !== "waiting") return game;
  const pending = helperIds.filter((id) => !ritual.blowers.includes(id));
  if (pending.length > 0) return game;
  return startSpin(
    game,
    ritual,
    random,
    now,
    "Todos soplaron. El dado gira.",
  );
}

export function clearLuckRitual(game: GameState): GameState {
  if (!game.luckRitual) return game;
  return { ...game, luckRitual: null };
}

export function finishLuckSpin(
  game: GameState,
  ritualId: number,
  rules: GameRules,
): GameState {
  if (!game.luckRitual || game.luckRitual.id !== ritualId) return game;
  if (game.luckRitual.status !== "spinning") return game;
  const dice = game.luckRitual.shownDice;
  const playerId = game.luckRitual.playerId;
  const cleared = { ...game, luckRitual: null };
  if (dice == null) return cleared;
  return applyRoll(cleared, playerId, dice, rules);
}

export function expireLuckWait(game: GameState, ritualId: number): GameState {
  if (!game.luckRitual || game.luckRitual.id !== ritualId) return game;
  if (game.luckRitual.status !== "waiting") return game;
  return {
    ...game,
    luckRitual: null,
    lastAction: "Nadie sopló a tiempo. El turno sigue igual.",
  };
}
