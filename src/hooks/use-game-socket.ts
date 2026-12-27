"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { getGameServerUrl } from "@/lib/game-url";
import type { ChatKind, Color, GameRules, RoomState } from "@/lib/ludo/types";
import type { PlayerProfile } from "@/lib/profile";

type Ack = { ok: boolean; error?: string; code?: string; dice?: number };

export function useGameSocket() {
  const socketRef = useRef<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [room, setRoom] = useState<RoomState | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const socket = io(getGameServerUrl(), {
      transports: ["websocket", "polling"],
    });
    socketRef.current = socket;

    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));
    socket.on("room_state", (state: RoomState) => {
      setRoom(state);
      setError(null);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  const emitAck = useCallback((event: string, payload: unknown) => {
    return new Promise<Ack>((resolve) => {
      const socket = socketRef.current;
      if (!socket) {
        resolve({ ok: false, error: "Sin conexión con el servidor." });
        return;
      }
      socket.timeout(5000).emit(event, payload, (err: Error | null, response: Ack) => {
        if (err) {
          resolve({ ok: false, error: "El servidor no respondió." });
          return;
        }
        resolve(response ?? { ok: false, error: "Respuesta vacía." });
      });
    });
  }, []);

  const createRoom = useCallback(
    (profile: PlayerProfile) => emitAck("create_room", profile),
    [emitAck],
  );
  const createBotGame = useCallback(
    (profile: PlayerProfile) => emitAck("create_bot_game", profile),
    [emitAck],
  );
  const joinRoom = useCallback(
    (profile: PlayerProfile, code: string) =>
      emitAck("join_room", { ...profile, code }),
    [emitAck],
  );
  const updateProfile = useCallback(
    (profile: PlayerProfile) => emitAck("update_profile", profile),
    [emitAck],
  );
  const setRules = useCallback(
    (playerId: string, rules: GameRules) =>
      emitAck("set_rules", { playerId, ...rules }),
    [emitAck],
  );
  const setTheme = useCallback(
    (playerId: string, boardTheme: string) =>
      emitAck("set_theme", { playerId, boardTheme }),
    [emitAck],
  );
  const setColor = useCallback(
    (playerId: string, color: Color) =>
      emitAck("set_color", { playerId, color }),
    [emitAck],
  );
  const startGame = useCallback(
    (playerId: string) => emitAck("start_game", { playerId }),
    [emitAck],
  );
  const roll = useCallback(
    (playerId: string) => emitAck("roll", { playerId }),
    [emitAck],
  );
  const askBlow = useCallback(
    (playerId: string, needed: number) => emitAck("ask_blow", { playerId, needed }),
    [emitAck],
  );
  const blow = useCallback(
    (playerId: string) => emitAck("blow", { playerId }),
    [emitAck],
  );
  const refuseBlow = useCallback(
    (playerId: string, text: string) =>
      emitAck("refuse_blow", { playerId, text }),
    [emitAck],
  );
  const move = useCallback(
    (playerId: string, tokenId: number) =>
      emitAck("move", { playerId, tokenId }),
    [emitAck],
  );
  const tokenSwap = useCallback(
    (playerId: string, mode: "target" | "rotate", targetId?: string) =>
      emitAck("token_swap", { playerId, mode, targetId }),
    [emitAck],
  );
  const playAgain = useCallback(
    (playerId: string) => emitAck("play_again", { playerId }),
    [emitAck],
  );
  const sendChat = useCallback(
    (playerId: string, kind: ChatKind, text: string) =>
      emitAck("chat", { playerId, kind, text }),
    [emitAck],
  );
  const leaveRoom = useCallback(() => {
    socketRef.current?.emit("leave_room");
    setRoom(null);
  }, []);

  return {
    connected,
    room,
    error,
    setError,
    createRoom,
    createBotGame,
    joinRoom,
    updateProfile,
    setRules,
    setTheme,
    setColor,
    startGame,
    roll,
    askBlow,
    blow,
    refuseBlow,
    move,
    tokenSwap,
    playAgain,
    sendChat,
    leaveRoom,
  };
}
