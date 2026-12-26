"use client";

import { FaCrown, FaStar, FaTrophy } from "react-icons/fa6";
import { HiSparkles } from "react-icons/hi2";
import { AvatarBadge } from "@/components/ludo/avatar-badge";
import { Button } from "@/components/ui/button";
import type { PlayerState } from "@/lib/ludo/types";

const PARTY = [FaTrophy, FaStar, HiSparkles, FaCrown, FaStar, HiSparkles];

export function WinModal({
  winner,
  youAreHost,
  againLabel = "Volver a la sala",
  onAgain,
}: {
  winner: PlayerState;
  youAreHost: boolean;
  againLabel?: string;
  onAgain: () => void;
}) {
  return (
    <div className="win-modal absolute inset-0 z-50 grid place-items-center bg-[#061226]/70 px-4">
      <div className="win-card relative w-full max-w-sm rounded-[28px] bg-[#10264d] px-5 py-6 text-center text-white shadow-2xl ring-2 ring-[#ffd36a]">
        <div className="mb-3 flex justify-center gap-2 text-2xl text-[#ffd36a]">
          {PARTY.map((Icon, index) => (
            <Icon
              key={index}
              className="win-emoji size-7"
              style={{ animationDelay: `${index * 0.08}s` }}
            />
          ))}
        </div>
        <div className="mx-auto mb-3 w-fit rounded-2xl bg-[#0d1d3a] p-1 ring-2 ring-[#ffd36a]">
          <AvatarBadge avatarId={winner.avatarId} size="lg" className="size-16 rounded-xl text-4xl" />
        </div>
        <p className="text-sm font-bold tracking-wide text-[#ffd36a] uppercase">¡Hay ganador!</p>
        <h2 className="mt-1 text-2xl font-black">¡{winner.name} ganó el Ludo!</h2>
        <p className="mt-2 text-sm text-white/75">Metió las 4 fichas y se llevó la partida.</p>
        {youAreHost ? (
          <Button
            type="button"
            onClick={onAgain}
            className="mt-5 h-10 rounded-full bg-[#ffcf5a] px-5 text-sm font-black text-[#3b2a1a] hover:bg-[#f0c14a]"
          >
            {againLabel}
          </Button>
        ) : (
          <p className="mt-5 text-xs font-bold text-white/70">Esperando al anfitrión...</p>
        )}
      </div>
    </div>
  );
}
