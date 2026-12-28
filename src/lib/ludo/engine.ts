import { SAFE_INDEXES, STAR_INDEXES, trackIndex } from "./board";
import {
  type CapturedToken,
  type Color,
  type GameRules,
  type GameState,
  type PlayerLuck,
  type PlayerState,
  type TokenState,
  type TokenSwapMode,
  FINISH_PROGRESS,
  LAST_HOME_PROGRESS,
  LAST_TRACK_PROGRESS,
  PITY_THRESHOLD,
  START_PROGRESS,
  YARD_PROGRESS,
} from "./types";

export function createTokens(): TokenState[] {
  return [0, 1, 2, 3].map((id) => ({ id, progress: YARD_PROGRESS }));
}

export function createGame(players: PlayerState[]): GameState {
  const ordered = players.map((player) => ({
    ...player,
    tokens: createTokens(),
  }));

  return {
    players: ordered,
    currentPlayerId: ordered[0]?.id ?? "",
    dice: null,
    consecutiveSixes: 0,
    awaitingMove: false,
    winnerId: null,
    placements: [],
    lastAction: "Arrancó la partida. ¡A tirar el dado!",
    movableTokenIds: [],
    lastMove: null,
    lastSwap: null,
    swapUsed: Object.fromEntries(ordered.map((player) => [player.id, false])),
    luck: Object.fromEntries(
      ordered.map((player) => [player.id, emptyLuck()]),
    ),
    lastRoll: null,
    banter: null,
    luckRitual: null,
    rollDeadline: null,
    blowOffered: false,
    holdUntil: null,
    pendingPass: false,
  };
}

export function emptyLuck(): PlayerLuck {
  return { rollsWithoutSix: 0, pityArmed: false };
}

export function playerLuck(game: GameState, playerId: string): PlayerLuck {
  return game.luck[playerId] ?? emptyLuck();
}

export function isStuckInYard(player: PlayerState): boolean {
  const unfinished = player.tokens.filter(
    (token) => token.progress !== FINISH_PROGRESS,
  );
  return (
    unfinished.length > 0 &&
    unfinished.every((token) => token.progress === YARD_PROGRESS)
  );
}

export function resolveDice(
  game: GameState,
  playerId: string,
  random: () => number = Math.random,
): number {
  const player = game.players.find((entry) => entry.id === playerId);
  const luck = playerLuck(game, playerId);
  if (player && luck.pityArmed && isStuckInYard(player)) {
    return 6;
  }
  return 1 + Math.floor(random() * 6);
}

export function currentPlayer(game: GameState): PlayerState | undefined {
  return game.players.find((player) => player.id === game.currentPlayerId);
}

export function getLegalMoves(
  game: GameState,
  playerId: string,
  dice: number,
  rules: GameRules,
): number[] {
  const player = game.players.find((entry) => entry.id === playerId);
  if (!player) return [];

  return player.tokens
    .filter((token) => canMoveToken(game, player, token, dice, rules))
    .map((token) => token.id);
}

export function applyRoll(
  game: GameState,
  playerId: string,
  dice: number,
  rules: GameRules,
): GameState {
  if (game.winnerId) {
    throw new Error("La partida ya terminó.");
  }
  if (game.currentPlayerId !== playerId) {
    throw new Error("No es tu turno.");
  }
  if (playerHasFinished(game, playerId)) {
    throw new Error("Ya terminaste la partida.");
  }
  if (game.awaitingMove) {
    throw new Error("Primero tenés que mover una ficha.");
  }
  if (game.pendingPass) {
    throw new Error("Esperá a que se vea el dado.");
  }
  if (dice < 1 || dice > 6) {
    throw new Error("El dado no es válido.");
  }

  const player = currentPlayer(game);
  if (!player) {
    throw new Error("No hay jugador activo.");
  }

  const consecutiveSixes = dice === 6 ? game.consecutiveSixes + 1 : 0;
  const pityUsed =
    dice === 6 && playerLuck(game, playerId).pityArmed && isStuckInYard(player);
  const luck = updateLuck(game, player, dice);
  const lastRoll = { playerId, dice, pityUsed, at: Date.now() };

  if (rules.threeSixesForfeit && consecutiveSixes >= 3) {
    return {
      ...game,
      dice,
      consecutiveSixes: 0,
      awaitingMove: false,
      movableTokenIds: [],
      luck,
      lastRoll,
      pendingPass: true,
      lastAction: `${player.name} sacó tres seises seguidos y pierde el turno.`,
    };
  }

  const movableTokenIds = getLegalMoves(game, playerId, dice, rules);

  if (movableTokenIds.length === 0) {
    const rolled = {
      ...game,
      dice,
      consecutiveSixes,
      awaitingMove: false,
      movableTokenIds: [],
      luck,
      lastRoll,
      pendingPass: false,
      lastAction: pityUsed
        ? `${player.name} recibió una mano de la suerte y sacó un 6, pero no puede mover.`
        : `${player.name} sacó un ${dice} y no puede mover.`,
    };

    if (dice === 6 && rules.extraTurnOnSix) {
      return {
        ...rolled,
        lastAction: `${player.name} sacó un 6, pero no puede mover. Tira de nuevo.`,
      };
    }

    return {
      ...rolled,
      pendingPass: true,
    };
  }

  return {
    ...game,
    dice,
    consecutiveSixes,
    awaitingMove: true,
    movableTokenIds,
    luck,
    lastRoll,
    pendingPass: false,
    lastAction: pityUsed
      ? `${player.name} recibió una mano de la suerte y sacó un 6. Elegí una ficha.`
      : `${player.name} sacó un ${dice}. Elegí una ficha.`,
  };
}

export function applyMove(
  game: GameState,
  playerId: string,
  tokenId: number,
  rules: GameRules,
): GameState {
  if (game.winnerId) {
    throw new Error("La partida ya terminó.");
  }
  if (game.currentPlayerId !== playerId) {
    throw new Error("No es tu turno.");
  }
  if (playerHasFinished(game, playerId)) {
    throw new Error("Ya terminaste la partida.");
  }
  if (!game.awaitingMove || game.dice == null) {
    throw new Error("Primero tenés que tirar el dado.");
  }
  if (!game.movableTokenIds.includes(tokenId)) {
    throw new Error("Esa ficha no se puede mover.");
  }

  const dice = game.dice;
  const player = currentPlayer(game);
  if (!player) {
    throw new Error("No hay jugador activo.");
  }

  const token = player.tokens.find((entry) => entry.id === tokenId);
  if (!token) {
    throw new Error("La ficha no existe.");
  }

  const nextProgress =
    token.progress === YARD_PROGRESS ? START_PROGRESS : token.progress + dice;

  let captured = false;
  const capturedTokens: CapturedToken[] = [];
  const nextPlayers = game.players.map((entry) => {
    if (entry.id !== playerId) return entry;
    return {
      ...entry,
      tokens: entry.tokens.map((item) =>
        item.id === tokenId ? { ...item, progress: nextProgress } : item,
      ),
    };
  });

  if (nextProgress <= LAST_TRACK_PROGRESS) {
    const landing = trackIndex(player.color, nextProgress);
    if (landing != null && !(rules.safeSquares && SAFE_INDEXES.has(landing))) {
      for (let i = 0; i < nextPlayers.length; i += 1) {
        const other = nextPlayers[i];
        if (other.id === playerId) continue;
        const tokens = other.tokens.map((item) => {
          if (item.progress < 0 || item.progress > LAST_TRACK_PROGRESS) {
            return item;
          }
          if (trackIndex(other.color, item.progress) === landing) {
            captured = true;
            capturedTokens.push({
              playerId: other.id,
              tokenId: item.id,
              from: item.progress,
            });
            return { ...item, progress: YARD_PROGRESS };
          }
          return item;
        });
        nextPlayers[i] = { ...other, tokens };
      }
    }
  }

  const lastMove = {
    id: (game.lastMove?.id ?? 0) + 1,
    playerId,
    tokenId,
    from: token.progress,
    to: nextProgress,
    captured: capturedTokens,
  };

  const movedPlayer = nextPlayers.find((entry) => entry.id === playerId)!;
  const finished = movedPlayer.tokens.every(
    (item) => item.progress === FINISH_PROGRESS,
  );

  const actionParts = [
    token.progress === YARD_PROGRESS
      ? `${player.name} sacó una ficha de casa.`
      : `${player.name} avanzó ${dice} casilleros.`,
  ];
  if (captured) actionParts.push("¡Se comió una ficha rival!");
  if (nextProgress === FINISH_PROGRESS) {
    actionParts.push("Una ficha llegó a la meta.");
  }

  if (finished) {
    return settlePlacement(
      {
        ...game,
        players: nextPlayers,
        dice,
        awaitingMove: false,
        movableTokenIds: [],
        lastMove,
      },
      playerId,
    );
  }

  const extraTurn =
    (dice === 6 && rules.extraTurnOnSix) ||
    (captured && rules.extraTurnOnCapture);

  const nextState: GameState = {
    ...game,
    players: nextPlayers,
    dice,
    awaitingMove: false,
    movableTokenIds: [],
    lastAction: actionParts.join(" "),
    lastMove,
  };

  if (extraTurn) {
    return {
      ...nextState,
      lastAction: `${nextState.lastAction} Tiene otro turno.`,
    };
  }

  return passTurn({ ...nextState, consecutiveSixes: 0 }, playerId);
}

export function inspectMoveCapture(
  game: GameState,
  player: PlayerState,
  token: TokenState,
  dice: number,
  rules: GameRules,
): CapturedToken[] {
  if (!canMoveToken(game, player, token, dice, rules)) return [];

  const nextProgress =
    token.progress === YARD_PROGRESS ? START_PROGRESS : token.progress + dice;
  if (nextProgress > LAST_TRACK_PROGRESS) return [];

  const landing = trackIndex(player.color, nextProgress);
  if (landing == null) return [];
  if (rules.safeSquares && SAFE_INDEXES.has(landing)) return [];

  const captured: CapturedToken[] = [];
  for (const other of game.players) {
    if (other.id === player.id) continue;
    for (const item of other.tokens) {
      if (item.progress < 0 || item.progress > LAST_TRACK_PROGRESS) continue;
      if (trackIndex(other.color, item.progress) === landing) {
        captured.push({
          playerId: other.id,
          tokenId: item.id,
          from: item.progress,
        });
      }
    }
  }
  return captured;
}

export type CaptureThreat = {
  dice: number;
  tokenId: number;
  captured: CapturedToken[];
};

export function findCaptureThreats(
  game: GameState,
  playerId: string,
  rules: GameRules,
): CaptureThreat[] {
  const player = game.players.find((entry) => entry.id === playerId);
  if (!player) return [];

  const threats: CaptureThreat[] = [];
  for (let dice = 1; dice <= 6; dice += 1) {
    for (const tokenId of getLegalMoves(game, playerId, dice, rules)) {
      const token = player.tokens.find((entry) => entry.id === tokenId);
      if (!token) continue;
      const captured = inspectMoveCapture(game, player, token, dice, rules);
      if (captured.length > 0) {
        threats.push({ dice, tokenId, captured });
      }
    }
  }
  return threats;
}

function updateLuck(
  game: GameState,
  player: PlayerState,
  dice: number,
): Record<string, PlayerLuck> {
  const current = playerLuck(game, player.id);
  if (dice === 6 || !isStuckInYard(player)) {
    return { ...game.luck, [player.id]: emptyLuck() };
  }

  const rollsWithoutSix = current.rollsWithoutSix + 1;
  return {
    ...game.luck,
    [player.id]: {
      rollsWithoutSix,
      pityArmed: rollsWithoutSix >= PITY_THRESHOLD,
    },
  };
}

function canMoveToken(
  game: GameState,
  player: PlayerState,
  token: TokenState,
  dice: number,
  rules: GameRules,
): boolean {
  if (token.progress === FINISH_PROGRESS) return false;

  if (token.progress === YARD_PROGRESS) {
    if (dice !== 6) return false;
    return !isBlocked(game, player, START_PROGRESS, rules, true);
  }

  const destination = token.progress + dice;
  if (destination > FINISH_PROGRESS) return false;

  return !isPathBlocked(game, player, token.progress, destination, rules);
}

function isPathBlocked(
  game: GameState,
  player: PlayerState,
  from: number,
  to: number,
  rules: GameRules,
): boolean {
  for (let progress = from + 1; progress <= to; progress += 1) {
    if (progress > LAST_TRACK_PROGRESS) break;
    if (isBlocked(game, player, progress, rules, progress === to)) {
      return true;
    }
  }
  return false;
}

function isBlocked(
  game: GameState,
  player: PlayerState,
  progress: number,
  rules: GameRules,
  landing: boolean,
): boolean {
  if (!rules.barriers || progress > LAST_TRACK_PROGRESS) return false;
  const index = trackIndex(player.color, progress);
  if (index == null) return false;

  for (const other of game.players) {
    if (other.id === player.id) continue;
    const stacked = other.tokens.filter(
      (token) =>
        token.progress >= 0 &&
        token.progress <= LAST_TRACK_PROGRESS &&
        trackIndex(other.color, token.progress) === index,
    ).length;
    if (stacked >= 2) return true;
    if (landing && stacked >= 2) return true;
  }

  return false;
}

export function playerHasFinished(game: GameState, playerId: string): boolean {
  return (game.placements ?? []).includes(playerId);
}

export function placeOf(game: GameState, playerId: string): number | null {
  const index = (game.placements ?? []).indexOf(playerId);
  return index >= 0 ? index + 1 : null;
}

function nextActivePlayer(game: GameState, playerId: string): PlayerState {
  const index = game.players.findIndex((player) => player.id === playerId);
  for (let step = 1; step <= game.players.length; step += 1) {
    const candidate = game.players[(index + step) % game.players.length];
    if (!playerHasFinished(game, candidate.id)) return candidate;
  }
  return game.players[(index + 1) % game.players.length];
}

function settlePlacement(game: GameState, playerId: string): GameState {
  const player = game.players.find((entry) => entry.id === playerId);
  const placements = [...(game.placements ?? [])];
  if (!placements.includes(playerId)) placements.push(playerId);

  const remaining = game.players.filter(
    (entry) => !placements.includes(entry.id),
  );
  const place = placements.indexOf(playerId) + 1;
  const placed: GameState = {
    ...game,
    placements,
    awaitingMove: false,
    movableTokenIds: [],
    consecutiveSixes: 0,
    lastAction:
      place === 1
        ? `${player?.name ?? "Alguien"} llevó sus 4 fichas a la meta y queda 1°.`
        : `${player?.name ?? "Alguien"} llevó sus 4 fichas a la meta y queda ${place}°.`,
  };

  if (remaining.length <= 1) {
    const finalPlacements =
      remaining.length === 1 ? [...placements, remaining[0].id] : placements;
    const winnerId = finalPlacements[0] ?? playerId;
    const last = remaining[0];
    return {
      ...placed,
      placements: finalPlacements,
      winnerId,
      lastAction: last
        ? `${placed.lastAction} ${last.name} queda ${finalPlacements.length}°.`
        : placed.lastAction,
    };
  }

  return passTurn(
    {
      ...placed,
      lastAction: `${placed.lastAction} Sigue la partida.`,
    },
    playerId,
  );
}

function passTurn(game: GameState, playerId: string): GameState {
  const next = nextActivePlayer(game, playerId);
  return {
    ...game,
    currentPlayerId: next.id,
    awaitingMove: false,
    movableTokenIds: [],
    consecutiveSixes: 0,
    lastAction: `${game.lastAction} Turno de ${next.name}.`,
    pendingPass: false,
  };
}

export function settlePendingPass(game: GameState): GameState {
  if (!game.pendingPass) return game;
  if (game.winnerId) return { ...game, pendingPass: false };
  return passTurn(game, game.currentPlayerId);
}

export function tokenIsOnStar(player: PlayerState, token: TokenState): boolean {
  const index = trackIndex(player.color, token.progress);
  return index != null && STAR_INDEXES.has(index);
}

export function hasTokenOnStar(game: GameState, playerId: string): boolean {
  const player = game.players.find((entry) => entry.id === playerId);
  return Boolean(player?.tokens.some((token) => tokenIsOnStar(player, token)));
}

export function canUseTokenSwap(
  game: GameState,
  playerId: string,
  rules: GameRules,
): boolean {
  if (!rules.tokenSwap) return false;
  if (game.winnerId || game.awaitingMove || game.pendingPass || game.luckRitual) {
    return false;
  }
  if (game.currentPlayerId !== playerId) return false;
  if (playerHasFinished(game, playerId)) return false;
  if (game.swapUsed?.[playerId]) return false;
  return hasTokenOnStar(game, playerId);
}

function swapProgress(
  players: PlayerState[],
  fromId: string,
  toId: string,
): PlayerState[] {
  const from = players.find((player) => player.id === fromId);
  const to = players.find((player) => player.id === toId);
  if (!from || !to) return players;
  const fromProgress = from.tokens.map((token) => token.progress);
  const toProgress = to.tokens.map((token) => token.progress);
  return players.map((player) => {
    if (player.id === fromId) {
      return {
        ...player,
        tokens: player.tokens.map((token, index) => ({
          ...token,
          progress: toProgress[index] ?? token.progress,
        })),
      };
    }
    if (player.id === toId) {
      return {
        ...player,
        tokens: player.tokens.map((token, index) => ({
          ...token,
          progress: fromProgress[index] ?? token.progress,
        })),
      };
    }
    return player;
  });
}

function rotateProgressRight(
  players: PlayerState[],
  placements: string[],
): PlayerState[] {
  const active = players.filter((player) => !placements.includes(player.id));
  if (active.length < 2) return players;
  const snapshot = active.map((player) =>
    player.tokens.map((token) => token.progress),
  );
  const incomingById = Object.fromEntries(
    active.map((player, index) => [
      player.id,
      snapshot[(index - 1 + active.length) % active.length],
    ]),
  );
  return players.map((player) => {
    const incoming = incomingById[player.id];
    if (!incoming) return player;
    return {
      ...player,
      tokens: player.tokens.map((token, tokenIndex) => ({
        ...token,
        progress: incoming[tokenIndex] ?? token.progress,
      })),
    };
  });
}

export function applyTokenSwap(
  game: GameState,
  playerId: string,
  rules: GameRules,
  mode: TokenSwapMode,
  targetId?: string,
): GameState {
  if (!rules.tokenSwap) {
    throw new Error("El cambiazo no está activo en esta mesa.");
  }
  if (game.winnerId) {
    throw new Error("La partida ya terminó.");
  }
  if (game.currentPlayerId !== playerId) {
    throw new Error("No es tu turno.");
  }
  if (playerHasFinished(game, playerId)) {
    throw new Error("Ya terminaste la partida.");
  }
  if (game.awaitingMove) {
    throw new Error("Primero tenés que mover una ficha.");
  }
  if (game.pendingPass) {
    throw new Error("Esperá a que se vea el dado.");
  }
  if (game.luckRitual) {
    throw new Error("Esperá a que terminen de soplar.");
  }
  if (game.swapUsed?.[playerId]) {
    throw new Error("Ya usaste tu cambiazo en esta partida.");
  }
  if (!hasTokenOnStar(game, playerId)) {
    throw new Error("Para el cambiazo tenés que empezar el turno con una ficha en una estrella.");
  }

  const player = game.players.find((entry) => entry.id === playerId);
  if (!player) {
    throw new Error("No hay jugador activo.");
  }

  let nextPlayers = game.players;
  let resolvedTarget: string | null = null;
  let action = "";

  if (mode === "rotate") {
    nextPlayers = rotateProgressRight(game.players, game.placements ?? []);
    action = `${player.name} hizo la vuelta del cambiazo.`;
  } else {
    const rivalId = String(targetId ?? "");
    const rival = game.players.find((entry) => entry.id === rivalId);
    if (!rival || rival.id === playerId || playerHasFinished(game, rival.id)) {
      throw new Error("Elegí a un rival para el cambiazo.");
    }
    nextPlayers = swapProgress(game.players, playerId, rival.id);
    resolvedTarget = rival.id;
    action = `${player.name} hizo el cambiazo con ${rival.name}.`;
  }

  const newlyFinished = nextPlayers.find(
    (entry) =>
      !playerHasFinished(game, entry.id) &&
      entry.tokens.every((token) => token.progress === FINISH_PROGRESS),
  );

  const swapped: GameState = {
    ...game,
    players: nextPlayers,
    dice: null,
    awaitingMove: false,
    movableTokenIds: [],
    consecutiveSixes: 0,
    swapUsed: { ...game.swapUsed, [playerId]: true },
    lastSwap: {
      id: (game.lastSwap?.id ?? 0) + 1,
      playerId,
      mode,
      targetId: resolvedTarget,
      at: Date.now(),
    },
    lastAction: action,
  };

  if (newlyFinished) {
    return settlePlacement(swapped, newlyFinished.id);
  }
  return passTurn(swapped, playerId);
}

export function assignColors(count: number): Color[] {
  if (count <= 2) return ["green", "blue"];
  if (count === 3) return ["green", "yellow", "blue"];
  return ["green", "yellow", "blue", "red"];
}

export function tokensAtFinish(player: PlayerState): number {
  return player.tokens.filter((token) => token.progress === FINISH_PROGRESS)
    .length;
}

export function tokensInYard(player: PlayerState): number {
  return player.tokens.filter((token) => token.progress === YARD_PROGRESS)
    .length;
}

export { LAST_HOME_PROGRESS };
