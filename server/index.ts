import { createServer } from "node:http";
import { Server } from "socket.io";
import { isAvatarId } from "../src/lib/ludo/avatars";
import {
  BLOW_ACCEPT_LINE,
  blowAskLine,
  isBlowReject,
  isChatEmoji,
  isTaunt,
  sanitizeChatText,
} from "../src/lib/ludo/chat";
import { attachBanter } from "../src/lib/ludo/banter";
import {
  BOT_AVATAR_ID,
  BOT_BLOW_MS,
  BOT_MOVE_MS,
  BOT_NAME,
  BOT_PLAYER_ID_PREFIX,
  BOT_ROLL_MS,
  BOT_SWAP_MS,
  chooseBotMove,
  chooseBotSwap,
} from "../src/lib/ludo/bot";
import {
  applyMove,
  applyRoll,
  applyTokenSwap,
  assignColors,
  createGame,
  resolveDice,
  settlePendingPass,
} from "../src/lib/ludo/engine";
import {
  applyBlow,
  askBlow,
  beginSpinIfReady,
  clearLuckRitual,
  connectedHelpers,
  expireLuckWait,
  finishLuckSpin,
  LUCK_RITUAL_SPIN_MS,
  LUCK_RITUAL_WAIT_MS,
  refuseBlow,
} from "../src/lib/ludo/luck-ritual";
import {
  applyActionHold,
  isHolding,
  syncTurnClock,
} from "../src/lib/ludo/turn-clock";
import {
  COLORS,
  DEFAULT_RULES,
  type ChatKind,
  type ChatMessage,
  type Color,
  type GameRules,
  type PlayerState,
  type RoomMode,
  type RoomState,
} from "../src/lib/ludo/types";
import { isBoardTheme } from "../src/lib/ludo/themes";
import { sanitizeName } from "../src/lib/profile-server";

const PORT = Number(process.env.GAME_PORT || 3001);
const ROOM_TTL_MS = 1000 * 60 * 60 * 6;
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

type Seat = PlayerState & { socketId: string | null };

type Room = {
  code: string;
  hostId: string;
  phase: RoomState["phase"];
  mode: RoomMode;
  rules: GameRules;
  boardTheme: string;
  players: Seat[];
  game: RoomState["game"];
  messages: ChatMessage[];
  updatedAt: number;
};

const lastChatAt = new Map<string, number>();
const ritualTimers = new Map<string, ReturnType<typeof setTimeout>>();
const rollTimers = new Map<string, ReturnType<typeof setTimeout>>();
const botTimers = new Map<string, ReturnType<typeof setTimeout>>();
const holdTimers = new Map<string, ReturnType<typeof setTimeout>>();

const rooms = new Map<string, Room>();
const socketRoom = new Map<string, string>();

function randomCode(): string {
  let code = "";
  for (let i = 0; i < 4; i += 1) {
    code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return rooms.has(code) ? randomCode() : code;
}

function publicRoom(room: Room): RoomState {
  const players = room.players.map((player) => ({
    id: player.id,
    name: player.name,
    avatarId: player.avatarId,
    color: player.color,
    connected: player.connected,
    tokens: player.tokens,
    isBot: Boolean(player.isBot),
  }));
  const game = room.game
    ? {
        ...room.game,
        players: room.game.players.map((player) => {
          const seat = players.find((entry) => entry.id === player.id);
          return seat
            ? {
                ...player,
                name: seat.name,
                avatarId: seat.avatarId,
                connected: seat.connected,
                isBot: Boolean(seat.isBot),
              }
            : player;
        }),
      }
    : null;

  return {
    code: room.code,
    hostId: room.hostId,
    phase: room.phase,
    mode: room.mode,
    rules: room.rules,
    boardTheme: room.boardTheme || "classic",
    players,
    game,
    messages: room.messages,
  };
}

function emitRoom(io: Server, room: Room) {
  room.updatedAt = Date.now();
  io.to(room.code).emit("room_state", publicRoom(room));
}

function clearRitualTimer(code: string) {
  const timer = ritualTimers.get(code);
  if (timer) clearTimeout(timer);
  ritualTimers.delete(code);
}

function clearRollTimer(code: string) {
  const timer = rollTimers.get(code);
  if (timer) clearTimeout(timer);
  rollTimers.delete(code);
}

function clearBotTimer(code: string) {
  const timer = botTimers.get(code);
  if (timer) clearTimeout(timer);
  botTimers.delete(code);
}

function clearHoldTimer(code: string) {
  const timer = holdTimers.get(code);
  if (timer) clearTimeout(timer);
  holdTimers.delete(code);
}

function clearRoomTimers(code: string) {
  clearRitualTimer(code);
  clearRollTimer(code);
  clearBotTimer(code);
  clearHoldTimer(code);
}

function firstFreeColor(players: { color: Color }[]): Color {
  return COLORS.find((color) => !players.some((player) => player.color === color)) ?? "green";
}

function colorsAreUnique(players: { color: Color }[]) {
  return new Set(players.map((player) => player.color)).size === players.length;
}

function assertNotHolding(room: Room) {
  if (room.game && isHolding(room.game)) {
    throw new Error("Esperá a que termine la jugada.");
  }
}

function botSeat(room: Room) {
  return room.players.find((player) => player.isBot);
}

function hostConnected(room: Room) {
  return Boolean(findSeat(room, room.hostId)?.connected);
}

function humansInRoom(room: Room) {
  return room.players.filter((player) => !player.isBot);
}

function applyCurrentRoll(room: Room) {
  if (!room.game || room.phase !== "playing") return;
  if (
    room.game.luckRitual ||
    room.game.awaitingMove ||
    room.game.winnerId ||
    room.game.pendingPass
  ) {
    return;
  }
  const playerId = room.game.currentPlayerId;
  const dice = resolveDice(room.game, playerId);
  room.game = attachBanter(
    applyRoll(clearLuckRitual(room.game), playerId, dice, room.rules),
    room.rules,
  );
}

function scheduleRollTimeout(io: Server, room: Room) {
  clearRollTimer(room.code);
  const deadline = room.game?.rollDeadline;
  if (!deadline || room.phase !== "playing") return;
  const wait = Math.max(0, deadline - Date.now());
  const timer = setTimeout(() => {
    rollTimers.delete(room.code);
    const current = rooms.get(room.code);
    if (!current?.game || current.game.rollDeadline !== deadline) return;
    applyCurrentRoll(current);
    if (current.game) {
      current.game = applyActionHold(
        current.game,
        "roll",
        Date.now(),
        current.rules.speed,
      );
    }
    commitPlay(io, current);
  }, wait);
  rollTimers.set(room.code, timer);
}

function scheduleHold(io: Server, room: Room) {
  clearHoldTimer(room.code);
  const holdUntil = room.game?.holdUntil;
  if (!holdUntil || room.phase !== "playing") return;
  const wait = holdUntil - Date.now();
  if (wait <= 0) return;
  const timer = setTimeout(() => {
    holdTimers.delete(room.code);
    const current = rooms.get(room.code);
    if (!current?.game || current.game.holdUntil !== holdUntil) return;
    commitPlay(io, current);
  }, wait);
  holdTimers.set(room.code, timer);
}

function commitPlay(io: Server, room: Room) {
  if (room.game && room.phase === "playing") {
    if (room.game.pendingPass && !isHolding(room.game) && !room.game.luckRitual) {
      room.game = settlePendingPass(room.game);
    }
    room.game = syncTurnClock(room.game);
  }
  scheduleHold(io, room);
  scheduleRollTimeout(io, room);
  emitRoom(io, room);
  scheduleBot(io, room);
}

function scheduleBot(io: Server, room: Room) {
  clearBotTimer(room.code);
  if (room.mode !== "bot" || room.phase !== "playing" || !room.game) return;
  if (room.game.winnerId || !hostConnected(room)) return;

  const bot = botSeat(room);
  if (!bot) return;

  const game = room.game;
  const ritual = game.luckRitual;
  let action: "blow" | "roll" | "move" | "swap" | null = null;
  let delay = 0;

  if (
    ritual?.status === "waiting" &&
    ritual.playerId !== bot.id &&
    !ritual.blowers.includes(bot.id)
  ) {
    action = "blow";
    delay = BOT_BLOW_MS;
  } else if (!ritual && game.currentPlayerId === bot.id && game.awaitingMove) {
    action = "move";
    delay = Math.max(BOT_MOVE_MS, (game.holdUntil ?? 0) - Date.now());
  } else if (
    !ritual &&
    game.currentPlayerId === bot.id &&
    !game.awaitingMove &&
    !game.pendingPass &&
    chooseBotSwap(game, room.rules)
  ) {
    action = "swap";
    delay = Math.max(BOT_SWAP_MS, (game.holdUntil ?? 0) - Date.now());
  } else if (
    !ritual &&
    game.currentPlayerId === bot.id &&
    !game.awaitingMove &&
    !game.pendingPass
  ) {
    action = "roll";
    delay = Math.max(BOT_ROLL_MS, (game.holdUntil ?? 0) - Date.now());
  }

  if (!action) return;

  const timer = setTimeout(() => {
    botTimers.delete(room.code);
    const current = rooms.get(room.code);
    const currentBot = current ? botSeat(current) : undefined;
    if (!current?.game || current.phase !== "playing" || !currentBot) return;
    if (!hostConnected(current) || current.game.winnerId) return;

    try {
      if (action === "blow") {
        const currentRitual = current.game.luckRitual;
        if (!currentRitual || currentRitual.status !== "waiting") return;
        const helpers = connectedHelpers(current.players, currentRitual.playerId);
        current.game = applyBlow(current.game, currentBot.id, helpers);
        pushRoomMessage(current, currentBot.id, "text", BLOW_ACCEPT_LINE);
        maybeAdvanceRitual(io, current);
        commitPlay(io, current);
        return;
      }

      if (action === "swap") {
        if (
          current.game.currentPlayerId !== currentBot.id ||
          current.game.awaitingMove ||
          current.game.pendingPass ||
          current.game.luckRitual
        ) {
          return;
        }
        const choice = chooseBotSwap(current.game, current.rules);
        if (!choice) return;
        current.game = applyTokenSwap(
          clearLuckRitual(current.game),
          currentBot.id,
          current.rules,
          choice.mode,
          choice.targetId,
        );
        current.game = applyActionHold(
          current.game,
          "swap",
          Date.now(),
          current.rules.speed,
        );
        if (current.game.winnerId) {
          current.phase = "finished";
        }
        clearRitualTimer(current.code);
        commitPlay(io, current);
        return;
      }

      if (action === "roll") {
        if (
          current.game.currentPlayerId !== currentBot.id ||
          current.game.awaitingMove ||
          current.game.pendingPass ||
          current.game.luckRitual
        ) {
          return;
        }
        applyCurrentRoll(current);
        if (current.game) {
          current.game = applyActionHold(
            current.game,
            "roll",
            Date.now(),
            current.rules.speed,
          );
        }
        clearRitualTimer(current.code);
        commitPlay(io, current);
        return;
      }

      if (
        current.game.currentPlayerId !== currentBot.id ||
        !current.game.awaitingMove
      ) {
        return;
      }
      const tokenId = chooseBotMove(current.game, current.rules);
      if (tokenId == null) return;
      current.game = attachBanter(
        applyMove(clearLuckRitual(current.game), currentBot.id, tokenId, current.rules),
        current.rules,
      );
      current.game = applyActionHold(
        current.game,
        "move",
        Date.now(),
        current.rules.speed,
      );
      if (current.game.winnerId) {
        current.phase = "finished";
      }
      clearRitualTimer(current.code);
      commitPlay(io, current);
    } catch {
      // Una jugada tardía del bot no debe cortar la partida.
    }
  }, delay);
  botTimers.set(room.code, timer);
}

function startBotMatch(room: Room) {
  const colors = assignColors(room.players.length);
  room.players = room.players.map((player, index) => ({
    ...player,
    color: colors[index],
    tokens: [],
  }));
  room.game = applyActionHold(
    attachBanter(createGame(room.players), room.rules),
    "roll",
    Date.now(),
    room.rules.speed,
  );
  room.phase = "playing";
}

function pushRoomMessage(
  room: Room,
  playerId: string,
  kind: ChatKind,
  text: string,
) {
  const seat = findSeat(room, playerId);
  if (!seat) return;
  const now = Date.now();
  room.messages = [
    ...room.messages,
    {
      id: `${now}-${playerId}-ritual`,
      playerId,
      name: seat.name,
      avatarId: seat.avatarId,
      kind,
      text,
      at: now,
    },
  ].slice(-40);
}

function scheduleRitual(io: Server, room: Room) {
  clearRitualTimer(room.code);
  const ritual = room.game?.luckRitual;
  if (!ritual) return;

  const wait = ritual.status === "waiting" ? LUCK_RITUAL_WAIT_MS : LUCK_RITUAL_SPIN_MS;
  const timer = setTimeout(() => {
    ritualTimers.delete(room.code);
    const current = rooms.get(room.code);
    if (!current?.game) return;
    current.game =
      ritual.status === "waiting"
        ? expireLuckWait(current.game, ritual.id)
        : applyActionHold(
            attachBanter(
              finishLuckSpin(current.game, ritual.id, current.rules),
              current.rules,
            ),
            "roll",
            Date.now(),
            current.rules.speed,
          );
    commitPlay(io, current);
  }, wait);
  ritualTimers.set(room.code, timer);
}

function maybeAdvanceRitual(io: Server, room: Room) {
  const ritual = room.game?.luckRitual;
  if (!room.game || !ritual || ritual.status !== "waiting") {
    scheduleRitual(io, room);
    return;
  }

  const helpers = connectedHelpers(room.players, ritual.playerId);
  room.game = beginSpinIfReady(room.game, helpers);
  scheduleRitual(io, room);
}

function findSeat(room: Room, playerId: string) {
  return room.players.find((player) => player.id === playerId);
}

function leaveSocket(io: Server, socketId: string, dropSeat = false) {
  const code = socketRoom.get(socketId);
  if (!code) return;
  socketRoom.delete(socketId);
  const room = rooms.get(code);
  if (!room) return;

  const seat = room.players.find((player) => player.socketId === socketId);
  if (!seat) return;

  seat.socketId = null;
  seat.connected = false;

  if (dropSeat) {
    room.players = room.players.filter((player) => player.id !== seat.id);
    if (room.hostId === seat.id) {
      room.hostId = room.players.find((player) => player.connected)?.id
        ?? room.players[0]?.id
        ?? "";
    }
  }

  if (humansInRoom(room).length === 0) {
    clearRoomTimers(code);
    rooms.delete(code);
    return;
  }

  maybeAdvanceRitual(io, room);
  commitPlay(io, room);
}

function parseProfile(payload: unknown) {
  const data = (payload ?? {}) as Record<string, unknown>;
  const playerId = typeof data.playerId === "string" ? data.playerId : "";
  const name = sanitizeName(data.name);
  const avatarId = typeof data.avatarId === "string" ? data.avatarId : "";

  if (!playerId || playerId.length > 80) {
    throw new Error("No se pudo identificar al jugador.");
  }
  if (!name) {
    throw new Error("Elegí un nombre.");
  }
  if (!isAvatarId(avatarId)) {
    throw new Error("Elegí un avatar.");
  }

  return { playerId, name, avatarId };
}

function parseRules(payload: unknown, current: GameRules): GameRules {
  const data = (payload ?? {}) as Partial<GameRules>;
  return {
    extraTurnOnSix:
      typeof data.extraTurnOnSix === "boolean"
        ? data.extraTurnOnSix
        : current.extraTurnOnSix,
    extraTurnOnCapture:
      typeof data.extraTurnOnCapture === "boolean"
        ? data.extraTurnOnCapture
        : current.extraTurnOnCapture,
    safeSquares:
      typeof data.safeSquares === "boolean"
        ? data.safeSquares
        : current.safeSquares,
    barriers:
      typeof data.barriers === "boolean" ? data.barriers : current.barriers,
    threeSixesForfeit:
      typeof data.threeSixesForfeit === "boolean"
        ? data.threeSixesForfeit
        : current.threeSixesForfeit,
    tokenSwap:
      typeof data.tokenSwap === "boolean" ? data.tokenSwap : current.tokenSwap,
    speed: data.speed === "fast" || data.speed === "normal" ? data.speed : current.speed,
  };
}

const httpServer = createServer((_req, res) => {
  res.writeHead(200, { "content-type": "text/plain; charset=utf-8" });
  res.end("Ludo en vivo");
});

const io = new Server(httpServer, {
  cors: { origin: true },
});

io.on("connection", (socket) => {
  socket.on("create_room", (payload, ack) => {
    try {
      const profile = parseProfile(payload);
      const code = randomCode();
      const room: Room = {
        code,
        hostId: profile.playerId,
        phase: "lobby",
        mode: "friends",
        rules: { ...DEFAULT_RULES },
        boardTheme: "classic",
        players: [
          {
            id: profile.playerId,
            name: profile.name,
            avatarId: profile.avatarId,
            color: "green",
            connected: true,
            tokens: [],
            socketId: socket.id,
          },
        ],
        game: null,
        messages: [],
        updatedAt: Date.now(),
      };
      rooms.set(code, room);
      socket.join(code);
      socketRoom.set(socket.id, code);
      emitRoom(io, room);
      ack?.({ ok: true, code });
    } catch (error) {
      ack?.({ ok: false, error: error instanceof Error ? error.message : "Error" });
    }
  });

  socket.on("create_bot_game", (payload, ack) => {
    try {
      const profile = parseProfile(payload);
      const previous = socketRoom.get(socket.id);
      if (previous) {
        leaveSocket(io, socket.id, true);
        socket.leave(previous);
      }

      const code = randomCode();
      const room: Room = {
        code,
        hostId: profile.playerId,
        phase: "playing",
        mode: "bot",
        rules: { ...DEFAULT_RULES },
        boardTheme: "classic",
        players: [
          {
            id: profile.playerId,
            name: profile.name,
            avatarId: profile.avatarId,
            color: "green",
            connected: true,
            tokens: [],
            socketId: socket.id,
          },
          {
            id: `${BOT_PLAYER_ID_PREFIX}${code}`,
            name: BOT_NAME,
            avatarId: BOT_AVATAR_ID,
            color: "blue",
            connected: true,
            tokens: [],
            socketId: null,
            isBot: true,
          },
        ],
        game: null,
        messages: [],
        updatedAt: Date.now(),
      };
      startBotMatch(room);
      rooms.set(code, room);
      socket.join(code);
      socketRoom.set(socket.id, code);
      commitPlay(io, room);
      ack?.({ ok: true, code });
    } catch (error) {
      ack?.({ ok: false, error: error instanceof Error ? error.message : "Error" });
    }
  });

  socket.on("join_room", (payload, ack) => {
    try {
      const profile = parseProfile(payload);
      const code = String((payload as { code?: string })?.code ?? "")
        .trim()
        .toUpperCase();
      const room = rooms.get(code);
      if (!room) {
        throw new Error("No existe una sala con esa clave.");
      }

      const existing = findSeat(room, profile.playerId);
      if (existing) {
        if (existing.socketId && existing.socketId !== socket.id) {
          io.sockets.sockets.get(existing.socketId)?.leave(code);
        }
        existing.socketId = socket.id;
        existing.connected = true;
        existing.name = profile.name;
        existing.avatarId = profile.avatarId;
        socket.join(code);
        socketRoom.set(socket.id, code);
        emitRoom(io, room);
        ack?.({ ok: true, code });
        return;
      }

      if (room.mode === "bot") {
        throw new Error("Esa sala es una partida contra el bot.");
      }
      if (room.phase !== "lobby") {
        throw new Error("La partida ya empezó.");
      }
      if (room.players.length >= 4) {
        throw new Error("La sala está llena.");
      }

      room.players.push({
        id: profile.playerId,
        name: profile.name,
        avatarId: profile.avatarId,
        color: firstFreeColor(room.players),
        connected: true,
        tokens: [],
        socketId: socket.id,
      });
      socket.join(code);
      socketRoom.set(socket.id, code);
      emitRoom(io, room);
      ack?.({ ok: true, code });
    } catch (error) {
      ack?.({ ok: false, error: error instanceof Error ? error.message : "Error" });
    }
  });

  socket.on("update_profile", (payload, ack) => {
    try {
      const code = socketRoom.get(socket.id);
      const room = code ? rooms.get(code) : undefined;
      if (!room) throw new Error("No estás en una sala.");
      const profile = parseProfile(payload);
      const seat = findSeat(room, profile.playerId);
      if (!seat || seat.socketId !== socket.id) {
        throw new Error("No estás en esta sala.");
      }
      seat.name = profile.name;
      seat.avatarId = profile.avatarId;
      if (room.game) {
        room.game = {
          ...room.game,
          players: room.game.players.map((player) =>
            player.id === seat.id
              ? { ...player, name: seat.name, avatarId: seat.avatarId }
              : player,
          ),
        };
      }
      emitRoom(io, room);
      ack?.({ ok: true });
    } catch (error) {
      ack?.({ ok: false, error: error instanceof Error ? error.message : "Error" });
    }
  });

  socket.on("set_theme", (payload, ack) => {
    try {
      const code = socketRoom.get(socket.id);
      const room = code ? rooms.get(code) : undefined;
      if (!room) throw new Error("No estás en una sala.");
      const data = (payload ?? {}) as { playerId?: string; boardTheme?: string };
      const playerId = String(data.playerId ?? "");
      const boardTheme = String(data.boardTheme ?? "");
      if (room.hostId !== playerId) throw new Error("Solo el anfitrión puede cambiar el tablero.");
      if (room.phase !== "lobby") throw new Error("El tablero se elige antes de empezar.");
      if (!isBoardTheme(boardTheme)) throw new Error("Ese tablero no está disponible.");
      room.boardTheme = boardTheme;
      emitRoom(io, room);
      ack?.({ ok: true });
    } catch (error) {
      ack?.({ ok: false, error: error instanceof Error ? error.message : "Error" });
    }
  });

  socket.on("set_color", (payload, ack) => {
    try {
      const code = socketRoom.get(socket.id);
      const room = code ? rooms.get(code) : undefined;
      if (!room) throw new Error("No estás en una sala.");
      const data = (payload ?? {}) as { playerId?: string; color?: string };
      const playerId = String(data.playerId ?? "");
      const color = String(data.color ?? "") as Color;
      const seat = findSeat(room, playerId);
      if (!seat || seat.socketId !== socket.id) {
        throw new Error("No estás en esta sala.");
      }
      if (room.phase !== "lobby") throw new Error("El color se elige antes de empezar.");
      if (!COLORS.includes(color)) throw new Error("Ese color no está disponible.");
      if (room.players.some((player) => player.id !== playerId && player.color === color)) {
        throw new Error("Ese color ya lo eligió otro jugador.");
      }
      seat.color = color;
      emitRoom(io, room);
      ack?.({ ok: true });
    } catch (error) {
      ack?.({ ok: false, error: error instanceof Error ? error.message : "Error" });
    }
  });

  socket.on("set_rules", (payload, ack) => {
    try {
      const code = socketRoom.get(socket.id);
      const room = code ? rooms.get(code) : undefined;
      if (!room) throw new Error("No estás en una sala.");
      const playerId = String((payload as { playerId?: string })?.playerId ?? "");
      if (room.hostId !== playerId) throw new Error("Solo el anfitrión puede cambiar las reglas.");
      if (room.phase !== "lobby") throw new Error("Las reglas se cambian antes de empezar.");
      room.rules = parseRules(payload, room.rules);
      emitRoom(io, room);
      ack?.({ ok: true });
    } catch (error) {
      ack?.({ ok: false, error: error instanceof Error ? error.message : "Error" });
    }
  });

  socket.on("start_game", (payload, ack) => {
    try {
      const code = socketRoom.get(socket.id);
      const room = code ? rooms.get(code) : undefined;
      if (!room) throw new Error("No estás en una sala.");
      const playerId = String((payload as { playerId?: string })?.playerId ?? "");
      if (room.hostId !== playerId) throw new Error("Solo el anfitrión puede empezar.");
      if (room.players.length < 2) throw new Error("Hacen falta al menos 2 jugadores.");
      if (room.phase !== "lobby") throw new Error("La partida ya empezó.");

      if (!colorsAreUnique(room.players)) {
        const colors = assignColors(room.players.length);
        room.players = room.players.map((player, index) => ({
          ...player,
          color: colors[index],
        }));
      }
      room.game = applyActionHold(
        attachBanter(createGame(room.players), room.rules),
        "roll",
        Date.now(),
        room.rules.speed,
      );
      room.phase = "playing";
      clearRitualTimer(room.code);
      commitPlay(io, room);
      ack?.({ ok: true });
    } catch (error) {
      ack?.({ ok: false, error: error instanceof Error ? error.message : "Error" });
    }
  });

  socket.on("roll", (payload, ack) => {
    try {
      const code = socketRoom.get(socket.id);
      const room = code ? rooms.get(code) : undefined;
      if (!room?.game || room.phase !== "playing") {
        throw new Error("La partida no está en curso.");
      }
      const playerId = String((payload as { playerId?: string })?.playerId ?? "");
      const seat = findSeat(room, playerId);
      if (!seat || seat.socketId !== socket.id) {
        throw new Error("No estás en esta sala.");
      }
      if (room.game.luckRitual) {
        throw new Error("Esperá a que terminen de soplar.");
      }
      assertNotHolding(room);
      if (room.game.pendingPass) {
        throw new Error("Esperá a que se vea el dado.");
      }
      if (room.game.currentPlayerId !== playerId) {
        throw new Error("No es tu turno.");
      }
      applyCurrentRoll(room);
      if (room.game) {
        room.game = applyActionHold(room.game, "roll", Date.now(), room.rules.speed);
      }
      clearRitualTimer(room.code);
      commitPlay(io, room);
      ack?.({ ok: true, dice: room.game?.dice ?? undefined });
    } catch (error) {
      ack?.({ ok: false, error: error instanceof Error ? error.message : "Error" });
    }
  });

  socket.on("move", (payload, ack) => {
    try {
      const code = socketRoom.get(socket.id);
      const room = code ? rooms.get(code) : undefined;
      if (!room?.game || room.phase !== "playing") {
        throw new Error("La partida no está en curso.");
      }
      const data = payload as { playerId?: string; tokenId?: number };
      const playerId = String(data.playerId ?? "");
      const tokenId = Number(data.tokenId);
      const seat = findSeat(room, playerId);
      if (!seat || seat.socketId !== socket.id) {
        throw new Error("No estás en esta sala.");
      }
      assertNotHolding(room);
      room.game = attachBanter(
        applyMove(clearLuckRitual(room.game), playerId, tokenId, room.rules),
        room.rules,
      );
      room.game = applyActionHold(room.game, "move", Date.now(), room.rules.speed);
      if (room.game.winnerId) {
        room.phase = "finished";
      }
      clearRitualTimer(room.code);
      commitPlay(io, room);
      ack?.({ ok: true });
    } catch (error) {
      ack?.({ ok: false, error: error instanceof Error ? error.message : "Error" });
    }
  });

  socket.on("token_swap", (payload, ack) => {
    try {
      const code = socketRoom.get(socket.id);
      const room = code ? rooms.get(code) : undefined;
      if (!room?.game || room.phase !== "playing") {
        throw new Error("La partida no está en curso.");
      }
      const data = payload as {
        playerId?: string;
        mode?: string;
        targetId?: string;
      };
      const playerId = String(data.playerId ?? "");
      const mode = data.mode === "rotate" ? "rotate" : "target";
      const seat = findSeat(room, playerId);
      if (!seat || seat.socketId !== socket.id) {
        throw new Error("No estás en esta sala.");
      }
      if (room.game.luckRitual) {
        throw new Error("Esperá a que terminen de soplar.");
      }
      assertNotHolding(room);
      room.game = applyTokenSwap(
        clearLuckRitual(room.game),
        playerId,
        room.rules,
        mode,
        data.targetId,
      );
      room.game = applyActionHold(room.game, "swap", Date.now(), room.rules.speed);
      if (room.game.winnerId) {
        room.phase = "finished";
      }
      clearRitualTimer(room.code);
      commitPlay(io, room);
      ack?.({ ok: true });
    } catch (error) {
      ack?.({ ok: false, error: error instanceof Error ? error.message : "Error" });
    }
  });

  socket.on("play_again", (payload, ack) => {
    try {
      const code = socketRoom.get(socket.id);
      const room = code ? rooms.get(code) : undefined;
      if (!room) throw new Error("No estás en una sala.");
      const playerId = String((payload as { playerId?: string })?.playerId ?? "");
      if (room.hostId !== playerId) throw new Error("Solo el anfitrión puede reiniciar.");
      clearRoomTimers(room.code);
      if (room.mode === "bot") {
        startBotMatch(room);
        commitPlay(io, room);
        ack?.({ ok: true });
        return;
      }
      room.phase = "lobby";
      room.game = null;
      room.players = room.players.map((player) => ({ ...player, tokens: [] }));
      emitRoom(io, room);
      ack?.({ ok: true });
    } catch (error) {
      ack?.({ ok: false, error: error instanceof Error ? error.message : "Error" });
    }
  });

  socket.on("chat", (payload, ack) => {
    try {
      const code = socketRoom.get(socket.id);
      const room = code ? rooms.get(code) : undefined;
      if (!room) throw new Error("No estás en una sala.");
      const data = (payload ?? {}) as {
        playerId?: string;
        kind?: ChatKind;
        text?: string;
      };
      const playerId = String(data.playerId ?? "");
      const seat = findSeat(room, playerId);
      if (!seat || seat.socketId !== socket.id) {
        throw new Error("No estás en esta sala.");
      }

      const now = Date.now();
      if (now - (lastChatAt.get(playerId) ?? 0) < 400) {
        throw new Error("Esperá un momento antes de mandar otro mensaje.");
      }

      const kind: ChatKind =
        data.kind === "emoji" || data.kind === "taunt" ? data.kind : "text";
      const text =
        kind === "text" ? sanitizeChatText(data.text) : String(data.text ?? "");

      if (kind === "text" && !text) throw new Error("Escribí un mensaje.");
      if (kind === "emoji" && !isChatEmoji(text)) {
        throw new Error("Esa reacción no está disponible.");
      }
      if (kind === "taunt" && !isTaunt(text)) {
        throw new Error("Esa burla no está disponible.");
      }

      lastChatAt.set(playerId, now);
      room.messages = [
        ...room.messages,
        {
          id: `${now}-${playerId}`,
          playerId,
          name: seat.name,
          avatarId: seat.avatarId,
          kind,
          text,
          at: now,
        },
      ].slice(-40);
      emitRoom(io, room);
      ack?.({ ok: true });
    } catch (error) {
      ack?.({ ok: false, error: error instanceof Error ? error.message : "Error" });
    }
  });

  socket.on("ask_blow", (payload, ack) => {
    try {
      const code = socketRoom.get(socket.id);
      const room = code ? rooms.get(code) : undefined;
      if (!room?.game || room.phase !== "playing") {
        throw new Error("La partida no está en curso.");
      }
      const data = payload as { playerId?: string; needed?: number };
      const playerId = String(data.playerId ?? "");
      const needed = Number(data.needed);
      const seat = findSeat(room, playerId);
      if (!seat || seat.socketId !== socket.id) {
        throw new Error("No estás en esta sala.");
      }
      assertNotHolding(room);
      const helpers = connectedHelpers(room.players, playerId);
      room.game = askBlow(room.game, playerId, needed, helpers);
      pushRoomMessage(room, playerId, "text", blowAskLine(needed, Date.now()));
      scheduleRitual(io, room);
      commitPlay(io, room);
      ack?.({ ok: true });
    } catch (error) {
      ack?.({ ok: false, error: error instanceof Error ? error.message : "Error" });
    }
  });

  socket.on("blow", (payload, ack) => {
    try {
      const code = socketRoom.get(socket.id);
      const room = code ? rooms.get(code) : undefined;
      if (!room?.game || room.phase !== "playing") {
        throw new Error("La partida no está en curso.");
      }
      const playerId = String((payload as { playerId?: string })?.playerId ?? "");
      const seat = findSeat(room, playerId);
      if (!seat || seat.socketId !== socket.id) {
        throw new Error("No estás en esta sala.");
      }
      const ritual = room.game.luckRitual;
      if (!ritual) throw new Error("Nadie está pidiendo que soplen.");
      const helpers = connectedHelpers(room.players, ritual.playerId);
      room.game = applyBlow(room.game, playerId, helpers);
      pushRoomMessage(room, playerId, "text", BLOW_ACCEPT_LINE);
      scheduleRitual(io, room);
      commitPlay(io, room);
      ack?.({ ok: true });
    } catch (error) {
      ack?.({ ok: false, error: error instanceof Error ? error.message : "Error" });
    }
  });

  socket.on("refuse_blow", (payload, ack) => {
    try {
      const code = socketRoom.get(socket.id);
      const room = code ? rooms.get(code) : undefined;
      if (!room?.game || room.phase !== "playing") {
        throw new Error("La partida no está en curso.");
      }
      const data = payload as { playerId?: string; text?: string };
      const playerId = String(data.playerId ?? "");
      const text = String(data.text ?? "");
      const seat = findSeat(room, playerId);
      if (!seat || seat.socketId !== socket.id) {
        throw new Error("No estás en esta sala.");
      }
      if (!isBlowReject(text)) {
        throw new Error("Esa respuesta no está disponible.");
      }
      const ritual = room.game.luckRitual;
      if (!ritual) throw new Error("Nadie está pidiendo que soplen.");
      const helpers = connectedHelpers(room.players, ritual.playerId);
      room.game = refuseBlow(room.game, playerId, helpers);
      pushRoomMessage(room, playerId, "text", text);
      clearRitualTimer(room.code);
      commitPlay(io, room);
      ack?.({ ok: true });
    } catch (error) {
      ack?.({ ok: false, error: error instanceof Error ? error.message : "Error" });
    }
  });

  socket.on("leave_room", () => {
    const code = socketRoom.get(socket.id);
    leaveSocket(io, socket.id, true);
    if (code) socket.leave(code);
  });

  socket.on("disconnect", () => {
    leaveSocket(io, socket.id, false);
  });
});

setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms) {
    if (now - room.updatedAt > ROOM_TTL_MS) {
      clearRoomTimers(code);
      rooms.delete(code);
    }
  }
}, 60_000).unref();

httpServer.listen(PORT, "0.0.0.0", () => {
  console.log(`Servidor de Ludo en http://localhost:${PORT}`);
});
