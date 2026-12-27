"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  BOARD_SIZE,
  cellForProgress,
  homeLaneColor,
  isCenterCell,
  isStarCell,
  isYardCell,
  startColorAt,
  YARD_ORIGIN,
} from "@/lib/ludo/board";
import { cellPercent, pathBetween } from "@/lib/ludo/motion";
import { getTheme, type BoardTheme } from "@/lib/ludo/themes";
import { TokenPiece } from "@/components/ludo/token-piece";
import {
  type Color,
  type GameSpeed,
  type GameState,
  type PlayerState,
} from "@/lib/ludo/types";
import { hopDurationMs } from "@/lib/ludo/turn-clock";
import { FaCaretDown } from "react-icons/fa6";
import { playSound, type CaptureSound } from "@/lib/sounds";
import { cn } from "@/lib/utils";
const CAPTURE_STYLES = ["slam", "spin", "burst", "yeet"] as const;
type CaptureStyle = (typeof CAPTURE_STYLES)[number];

type TokenMood = "idle" | "attack" | "hit" | "flee" | "spin" | "burst" | "yeet";

type TokenView = {
  key: string;
  player: PlayerState;
  tokenId: number;
  left: number;
  top: number;
  movable: boolean;
  hopping: boolean;
  mood: TokenMood;
};

type Cinematic = {
  left: number;
  top: number;
  phase: "zoom" | "impact" | "return";
};

export function LudoBoard({
  game,
  youId,
  themeId,
  speed = "normal",
  onMove,
  onAnimatingChange,
  onShake,
}: {
  game: GameState;
  youId: string;
  themeId?: string;
  speed?: GameSpeed;
  onMove: (tokenId: number) => void;
  onAnimatingChange?: (animating: boolean) => void;
  onShake?: () => void;
}) {
  const theme = getTheme(themeId);
  const hopMs = hopDurationMs(speed);
  const [views, setViews] = useState<TokenView[]>(() =>
    snapshotTokens(game, youId, false),
  );
  const [cinematic, setCinematic] = useState<Cinematic | null>(null);
  const lastMoveId = useRef<number | null>(game.lastMove?.id ?? null);
  const lastSwapId = useRef<number | null>(game.lastSwap?.id ?? null);
  const animatingRef = useRef(false);
  const gameRef = useRef(game);
  const youIdRef = useRef(youId);
  const runIdRef = useRef(0);
  const onAnimatingChangeRef = useRef(onAnimatingChange);
  const onShakeRef = useRef(onShake);

  useEffect(() => {
    gameRef.current = game;
  }, [game]);

  useEffect(() => {
    youIdRef.current = youId;
  }, [youId]);

  useEffect(() => {
    onAnimatingChangeRef.current = onAnimatingChange;
  }, [onAnimatingChange]);

  useEffect(() => {
    onShakeRef.current = onShake;
  }, [onShake]);

  useEffect(() => {
    if (animatingRef.current) return;
    const pending = game.lastMove;
    if (pending && pending.id !== lastMoveId.current) return;
    const pendingSwap = game.lastSwap;
    if (pendingSwap && pendingSwap.id !== lastSwapId.current) return;
    setViews(snapshotTokens(game, youId, false));
  }, [game, youId]);

  useEffect(() => {
    const move = game.lastMove;
    if (!move || move.id === lastMoveId.current) return;

    lastMoveId.current = move.id;
    const runId = ++runIdRef.current;
    animatingRef.current = true;
    onAnimatingChangeRef.current?.(true);

    const mover = game.players.find((player) => player.id === move.playerId);
    if (!mover) {
      animatingRef.current = false;
      onAnimatingChangeRef.current?.(false);
      setViews(snapshotTokens(gameRef.current, youIdRef.current, false));
      return;
    }

    const fromPoint = cellPercent(
      cellForProgress(mover.color, move.from, move.tokenId),
    );
    setViews((current) =>
      current.map((token) =>
        token.key === `${mover.id}-${move.tokenId}`
          ? { ...token, ...fromPoint, hopping: false, movable: false, mood: "idle" }
          : { ...token, movable: false, mood: "idle" },
      ),
    );

    const path = pathBetween(mover.color, move.tokenId, move.from, move.to);
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    async function run() {
      if (!move || !mover) return;
      if (move.from === -1) playSound("leave");

      for (let index = 1; index < path.length; index += 1) {
        if (runIdRef.current !== runId) return;
        const point = cellPercent(path[index]);
        setViews((current) =>
          current.map((token) =>
            token.key === `${mover.id}-${move.tokenId}`
              ? { ...token, ...point, hopping: true, movable: false }
              : { ...token, movable: false },
          ),
        );
        playSound("hop");
        await wait(reduced ? 80 : hopMs);
      }

      if (move.captured.length > 0) {
        const landing = cellPercent(path[path.length - 1] ?? path[0]);
        const captureStyle = CAPTURE_STYLES[move.id % CAPTURE_STYLES.length];
        setCinematic({ ...landing, phase: "zoom" });
        await wait(reduced ? 80 : 320);

        setViews((current) =>
          current.map((token) =>
            token.key === `${mover.id}-${move.tokenId}`
              ? { ...token, mood: attackMood(captureStyle), hopping: false }
              : token,
          ),
        );
        await wait(reduced ? 60 : 220);

        playSound(captureSound(captureStyle));
        playSound("impact");
        onShakeRef.current?.();
        setCinematic({ ...landing, phase: "impact" });
        setViews((current) =>
          current.map((token) =>
            move.captured.some(
              (captured) =>
                token.key === `${captured.playerId}-${captured.tokenId}`,
            )
              ? { ...token, mood: hitMood(captureStyle), hopping: false }
              : token,
          ),
        );
        await wait(reduced ? 80 : 340);

        setCinematic({ ...landing, phase: "return" });
        for (const captured of move.captured) {
          if (runIdRef.current !== runId) return;
          const victim = gameRef.current.players.find(
            (player) => player.id === captured.playerId,
          );
          if (!victim) continue;
          playSound("returnYard");
          const home = cellPercent(
            cellForProgress(victim.color, -1, captured.tokenId),
          );
          setViews((current) =>
            current.map((token) =>
              token.key === `${victim.id}-${captured.tokenId}`
                ? { ...token, ...home, hopping: true, mood: "flee" }
                : token,
            ),
          );
          await wait(reduced ? 120 : 560);
        }

        setCinematic(null);
        await wait(reduced ? 60 : 320);
      }

      if (move.to === 56) {
        playSound("home");
        await wait(reduced ? 80 : 280);
      }
    }

    void run().finally(() => {
      if (runIdRef.current !== runId) return;
      animatingRef.current = false;
      setCinematic(null);
      onAnimatingChangeRef.current?.(false);
      setViews(snapshotTokens(gameRef.current, youIdRef.current, false));
    });
  }, [game.lastMove?.id, hopMs]);

  useEffect(() => {
    const swap = game.lastSwap;
    if (!swap || swap.id === lastSwapId.current) return;

    lastSwapId.current = swap.id;
    const runId = ++runIdRef.current;
    animatingRef.current = true;
    onAnimatingChangeRef.current?.(true);

    const nextViews = snapshotTokens(gameRef.current, youIdRef.current, false);
    const previous = new Map(views.map((token) => [token.key, token]));
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    setViews(
      nextViews.map((token) => {
        const from = previous.get(token.key);
        return from
          ? { ...token, left: from.left, top: from.top, hopping: false, movable: false }
          : token;
      }),
    );

    async function run() {
      playSound("hop");
      onShakeRef.current?.();
      await wait(reduced ? 40 : 80);
      if (runIdRef.current !== runId) return;
      setViews(
        nextViews.map((token) => ({
          ...token,
          hopping: true,
          movable: false,
        })),
      );
      await wait(reduced ? 120 : 520);
    }

    void run().finally(() => {
      if (runIdRef.current !== runId) return;
      animatingRef.current = false;
      onAnimatingChangeRef.current?.(false);
      setViews(snapshotTokens(gameRef.current, youIdRef.current, false));
    });
  }, [game.lastSwap?.id]);

  useEffect(() => {
    return () => {
      runIdRef.current += 1;
    };
  }, []);

  const stacks = useMemo(() => {
    const groups = new Map<string, TokenView[]>();
    for (const token of views) {
      const key = stackKey(token);
      const group = groups.get(key) ?? [];
      group.push(token);
      groups.set(key, group);
    }
    return groups;
  }, [views]);

  return (
    <div
      className={cn(
        "board-shell relative mx-auto aspect-square size-full max-h-full max-w-full",
        cinematic && "is-cinematic",
      )}
    >
      <div
        className="board-camera relative h-full w-full rounded-[18px] p-1 shadow-[0_18px_50px_rgba(8,20,48,0.45)]"
        style={{
          background: theme.boardShell,
          boxShadow: `0 18px 50px rgba(8,20,48,0.45), 0 0 0 3px ${theme.boardRing}`,
          transformOrigin: cinematic
            ? `${cinematic.left}% ${cinematic.top}%`
            : "50% 50%",
          transform: cinematic ? "scale(1.38)" : "scale(1)",
        }}
      >
        <div
          className="grid h-full w-full overflow-hidden rounded-[14px]"
          style={{
            background: theme.pathLine,
            gridTemplateColumns: `repeat(${BOARD_SIZE}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${BOARD_SIZE}, minmax(0, 1fr))`,
          }}
        >
          {Array.from({ length: BOARD_SIZE * BOARD_SIZE }, (_, index) => {
            const row = Math.floor(index / BOARD_SIZE);
            const col = index % BOARD_SIZE;
            const yard = isYardCell(row, col);
            const lane = homeLaneColor(row, col);
            const start = startColorAt(row, col);
            const star = isStarCell(row, col);
            const center = isCenterCell(row, col);

            return (
              <div
                key={`${row}:${col}`}
                className={cn(
                  "relative flex items-center justify-center border",
                  yard && "border-transparent",
                  star && "star-cell",
                )}
                style={{
                  borderColor: `${theme.pathLine}b3`,
                  background: cellBackground({
                    yard,
                    lane,
                    start,
                    star,
                    center,
                    row,
                    col,
                    theme,
                  }),
                }}
              >
                {yard && isYardInner(row, col) ? (
                  <span
                    className="absolute inset-[8%] rounded-xl"
                    style={{ background: theme.yardInner }}
                  />
                ) : null}
                {star ? (
                  <span
                    className="star-mark text-[15px] font-black leading-none sm:text-xl"
                    style={{ color: theme.star }}
                  >
                    ★
                  </span>
                ) : null}
                {center && row === 7 && col === 7 ? (
                  <span className="text-[10px] font-black text-white drop-shadow">★</span>
                ) : null}
              </div>
            );
          })}
        </div>

        <div className="pointer-events-none absolute inset-1">
          {views.map((token) => {
            const group = stacks.get(stackKey(token)) ?? [token];
            const stackedCount = group.length;
            const stackIndex = group.findIndex((entry) => entry.key === token.key);
            const offset = stackOffset(stackIndex, stackedCount);
            return (
              <span key={token.key}>
                {token.movable ? (
                  <span
                    className="token-arrow pointer-events-none absolute z-40 text-[#3b2a1a] drop-shadow"
                    style={{
                      left: `${token.left + offset.dx}%`,
                      top: `${token.top + offset.dy}%`,
                    }}
                    aria-hidden
                  >
                    <FaCaretDown className="size-5 sm:size-6" />
                  </span>
                ) : null}
                <button
                  type="button"
                  disabled={!token.movable}
                  onClick={() => onMove(token.tokenId)}
                  className={cn(
                    "pointer-events-auto absolute border-0 bg-transparent p-0",
                    stackedCount > 1 ? "size-[4.6%]" : "size-[6%]",
                    token.movable && "z-10 animate-pulse",
                    token.hopping && "z-20 token-hop",
                    token.mood === "attack" && "z-30 token-attack",
                    token.mood === "hit" && "z-30 token-hit",
                    token.mood === "flee" && "z-30 token-flee",
                    token.mood === "spin" && "z-30 token-spin",
                    token.mood === "burst" && "z-30 token-burst",
                    token.mood === "yeet" && "z-30 token-yeet",
                  )}
                  style={{
                    left: `${token.left + offset.dx}%`,
                    top: `${token.top + offset.dy}%`,
                    transform: "translate(-50%, -50%)",
                    transition: token.hopping
                      ? `left ${token.mood === "flee" ? 520 : hopMs - 30}ms ease-out, top ${token.mood === "flee" ? 520 : hopMs - 30}ms ease-out`
                      : undefined,
                  }}
                  aria-label={
                    stackedCount > 1
                      ? `Ficha de ${token.player.name}, ${stackedCount} en esta casilla`
                      : `Ficha de ${token.player.name}`
                  }
                >
                  <TokenPiece
                    color={theme.colors[token.player.color]}
                    border={theme.tokenBorder}
                    shadow={theme.tokenShadow}
                    className={cn(
                      "size-full",
                      token.movable && "ring-2 ring-[#ffcf5a]",
                    )}
                  />
                </button>
              </span>
            );
          })}
          {[...stacks.entries()].map(([key, group]) => {
            if (group.length < 2) return null;
            const anchor = group[0];
            const movable = group.find((token) => token.movable);
            return (
              <button
                key={`count-${key}`}
                type="button"
                disabled={!movable}
                onClick={() => {
                  if (movable) onMove(movable.tokenId);
                }}
                className="token-count pointer-events-auto absolute z-30 grid min-w-[18px] place-items-center rounded-full bg-[#1b2b4a] px-1 text-[10px] font-black text-white shadow-md ring-2 ring-white disabled:pointer-events-none"
                style={{
                  left: `${anchor.left + 2.1}%`,
                  top: `${anchor.top - 2.1}%`,
                  transform: "translate(-50%, -50%)",
                }}
                aria-label={`${group.length} fichas en esta casilla`}
              >
                {group.length}
              </button>
            );
          })}

          {cinematic?.phase === "impact" ? (
            <div
              className="impact-burst pointer-events-none absolute z-40"
              style={{
                left: `${cinematic.left}%`,
                top: `${cinematic.top}%`,
              }}
            >
              {Array.from({ length: 10 }, (_, index) => (
                <span
                  key={index}
                  className="impact-spark"
                  style={{ ["--angle" as string]: `${index * 36}deg` }}
                />
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function stackKey(token: TokenView) {
  return `${token.left.toFixed(2)}:${token.top.toFixed(2)}`;
}

function stackOffset(index: number, count: number) {
  if (count < 2) return { dx: 0, dy: 0 };
  const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
  return {
    dx: Math.cos(angle) * 0.7,
    dy: Math.sin(angle) * 0.7,
  };
}

function snapshotTokens(game: GameState, youId: string, hopping: boolean): TokenView[] {
  return game.players.flatMap((player) =>
    player.tokens
      .filter((token) => token.progress !== 56)
      .map((token) => {
        const point = cellPercent(cellForProgress(player.color, token.progress, token.id));
        return {
          key: `${player.id}-${token.id}`,
          player,
          tokenId: token.id,
          left: point.left,
          top: point.top,
          movable:
            player.id === youId &&
            game.currentPlayerId === youId &&
            game.movableTokenIds.includes(token.id),
          hopping,
          mood: "idle" as const,
        };
      }),
  );
}

function wait(ms: number) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function isYardInner(row: number, col: number) {
  const yard = isYardCell(row, col);
  if (!yard) return false;
  const origin = YARD_ORIGIN[yard];
  const localRow = row - origin.row;
  const localCol = col - origin.col;
  return localRow >= 1 && localRow <= 4 && localCol >= 1 && localCol <= 4;
}

function captureSound(style: CaptureStyle): CaptureSound {
  if (style === "spin") return "captureSpin";
  if (style === "burst") return "captureBurst";
  if (style === "yeet") return "captureYeet";
  return "captureSlam";
}

function attackMood(style: CaptureStyle): TokenMood {
  if (style === "spin") return "spin";
  if (style === "burst") return "burst";
  if (style === "yeet") return "yeet";
  return "attack";
}

function hitMood(style: CaptureStyle): TokenMood {
  if (style === "spin") return "spin";
  if (style === "burst") return "burst";
  if (style === "yeet") return "yeet";
  return "hit";
}

function cellBackground({
  yard,
  lane,
  start,
  star,
  center,
  row,
  col,
  theme,
}: {
  yard: Color | null;
  lane: Color | null;
  start: Color | null;
  star: boolean;
  center: boolean;
  row: number;
  col: number;
  theme: BoardTheme;
}) {
  if (yard) return theme.colors[yard];
  if (center) {
    if (row === 7 && col === 6) return theme.colors.green;
    if (row === 6 && col === 7) return theme.colors.yellow;
    if (row === 7 && col === 8) return theme.colors.blue;
    if (row === 8 && col === 7) return theme.colors.red;
    return theme.path;
  }
  if (lane) return theme.colors[lane];
  if (start) return theme.colors[start];
  if (star) return theme.starFill;
  return theme.path;
}
