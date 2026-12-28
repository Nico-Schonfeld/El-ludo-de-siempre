"use client";

import type { ReactNode } from "react";
import { FaWind } from "react-icons/fa6";
import { HiSparkles } from "react-icons/hi2";
import { AvatarBadge } from "@/components/ludo/avatar-badge";
import { Dice } from "@/components/ludo/dice";
import { TokenPiece } from "@/components/ludo/token-piece";
import { Button } from "@/components/ui/button";
import { finishedTokenIds } from "@/lib/ludo/score";
import { getTheme } from "@/lib/ludo/themes";
import { type PlayerState } from "@/lib/ludo/types";
import { ROLL_TIMEOUT_MS } from "@/lib/ludo/turn-clock";
import { cn } from "@/lib/utils";

function DiceTimer({
  deadline,
  children,
}: {
  deadline: number | null;
  children: ReactNode;
}) {
  if (deadline == null) return children;
  const remaining = Math.max(0, deadline - Date.now());
  const elapsed = Math.min(ROLL_TIMEOUT_MS, ROLL_TIMEOUT_MS - remaining);
  const perimeter = 176;

  return (
    <span className="relative inline-grid place-items-center p-[5px]">
      <svg
        className="pointer-events-none absolute inset-0 size-full"
        viewBox="0 0 58 58"
        aria-hidden
      >
        <rect
          x="3.5"
          y="3.5"
          width="51"
          height="51"
          rx="15"
          fill="none"
          stroke="rgba(255,80,80,0.28)"
          strokeWidth="6"
        />
        <rect
          className="dice-timer-progress"
          x="3.5"
          y="3.5"
          width="51"
          height="51"
          rx="15"
          fill="none"
          stroke="#ff2d2d"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={perimeter}
          strokeDashoffset={(elapsed / ROLL_TIMEOUT_MS) * perimeter}
          style={{
            animationDuration: `${remaining}ms`,
            ["--timer-from" as string]: `${(elapsed / ROLL_TIMEOUT_MS) * perimeter}`,
            ["--timer-to" as string]: `${perimeter}`,
          }}
        />
      </svg>
      {children}
    </span>
  );
}

export function PlayerSeat({
  player,
  youId,
  active,
  dice,
  rolling,
  speech,
  onRoll,
  canRoll,
  luckArmed = false,
  align = "left",
  compact = false,
  speechPlacement = "above",
  canAskBlow = false,
  onOpenBlow,
  canSwap = false,
  onOpenSwap,
  rollDeadline = null,
  themeId,
  place = null,
}: {
  player: PlayerState | null;
  youId: string;
  active: boolean;
  dice: number | null;
  rolling: boolean;
  speech: string | null;
  onRoll: () => void;
  canRoll: boolean;
  luckArmed?: boolean;
  align?: "left" | "right";
  compact?: boolean;
  speechPlacement?: "above" | "below";
  canAskBlow?: boolean;
  onOpenBlow?: () => void;
  canSwap?: boolean;
  onOpenSwap?: () => void;
  rollDeadline?: number | null;
  themeId?: string;
  place?: number | null;
}) {
  if (!player) {
    return (
      <div
        className={cn(
          "flex h-full items-center gap-2 px-1",
          align === "right" && "flex-row-reverse",
        )}
      >
        <div className="size-10 rounded-xl border border-dashed border-white/25 bg-white/5 sm:size-14" />
        <p className="text-[11px] font-semibold text-white/45">Libre</p>
      </div>
    );
  }

  const trophies = finishedTokenIds(player);
  const finished = trophies.length;
  const theme = getTheme(themeId);
  const color = theme.colors[player.color];

  return (
    <div
      className={cn(
        "relative flex h-full items-center gap-2 px-1",
        align === "right" && "flex-row-reverse text-right",
        compact && "gap-1.5",
      )}
    >
      {speech ? (
        <div
          className={cn(
            "speech-bubble absolute z-30 max-w-[min(72vw,240px)] rounded-2xl bg-white px-3 py-2 text-center text-sm font-black text-[#1b2b4a] shadow-lg sm:text-base",
            align === "left" ? "left-1 speech-left" : "right-1 speech-right",
            speechPlacement === "below"
              ? "speech-below top-[calc(100%+6px)]"
              : "bottom-[calc(100%+6px)]",
          )}
        >
          {speech}
        </div>
      ) : null}

      <div className="flex shrink-0 flex-col items-center gap-1">
        <div
          className={cn(
            "relative rounded-2xl bg-[#0d1d3a] p-1 shadow-lg",
            active && "ring-2 ring-[#ffd36a]",
          )}
          style={{ boxShadow: `0 0 0 3px ${color}` }}
        >
          <AvatarBadge
            avatarId={player.avatarId}
            size="lg"
            className={cn(
              "rounded-xl",
              compact ? "size-10 text-2xl" : "size-12 text-3xl sm:size-14 sm:text-4xl",
            )}
          />
        </div>
        {trophies.length > 0 ? (
          <div
            className="flex items-center justify-center gap-0.5"
            aria-label={`${finished} fichas en meta`}
          >
            {trophies.map((tokenId) => (
              <TokenPiece
                key={tokenId}
                color={color}
                border={theme.tokenBorder}
                shadow={theme.tokenShadow}
                className={cn("trophy-token", compact ? "size-3.5" : "size-4")}
              />
            ))}
          </div>
        ) : null}
      </div>

      <div className="min-w-0">
        <p className="truncate text-xs font-black sm:text-sm">
          {player.name}
          {player.id === youId ? " · vos" : player.isBot ? " · bot" : ""}
        </p>
        {place ? (
          <p className="text-[10px] font-black text-[#ffd36a]">{place}°</p>
        ) : null}
        {player.connected || player.isBot ? null : (
          <p className="text-[10px] text-white/70">reconectando</p>
        )}
        {active ? (
          <div className={cn("mt-1 flex items-center gap-1.5", align === "right" && "justify-end")}>
            <button
              type="button"
              disabled={!canRoll}
              onClick={onRoll}
              className="relative disabled:opacity-80"
              aria-label={canRoll ? "Tirar dado" : "Dado"}
            >
              <DiceTimer key={rollDeadline ?? "idle"} deadline={rollDeadline}>
                <Dice value={dice} rolling={rolling} compact />
              </DiceTimer>
              {luckArmed ? (
                <span className="luck-spark absolute -top-1 -right-1 grid size-4 place-items-center rounded-full bg-[#ffd36a] text-[#3b2a1a] shadow">
                  <HiSparkles className="size-3" />
                </span>
              ) : null}
            </button>
            {canAskBlow ? (
              <Button
                type="button"
                size="icon"
                onClick={onOpenBlow}
                className="size-10 rounded-full bg-[#ffcf5a] text-[#3b2a1a] hover:bg-[#f0c14a]"
                aria-label="Pedir que soplen"
              >
                <FaWind className="size-5" />
              </Button>
            ) : null}
            {canSwap ? (
              <Button
                type="button"
                onClick={onOpenSwap}
                className="h-10 rounded-full bg-[#ffcf5a] px-3 text-xs font-black text-[#3b2a1a] hover:bg-[#f0c14a]"
                aria-label="Hacer el cambiazo"
              >
                Cambiazo
              </Button>
            ) : null}
          </div>
        ) : null}
        {luckArmed ? (
          <p className="mt-0.5 text-[10px] font-bold text-[#ffd36a]">
            La suerte está de tu lado
          </p>
        ) : null}
      </div>
    </div>
  );
}
