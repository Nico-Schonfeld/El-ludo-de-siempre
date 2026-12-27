"use client";

import { Dice } from "@/components/ludo/dice";

export function GiantDice({
  needed,
  shownDice,
  spinning,
}: {
  needed: number;
  shownDice: number | null;
  spinning: boolean;
}) {
  const landed = !spinning && shownDice != null;

  return (
    <div className="pointer-events-none absolute inset-0 z-50 grid place-items-center bg-[#061226]/45">
      <div className="flex flex-col items-center">
        <p className="mb-8 rounded-full bg-black/50 px-4 py-1.5 text-base font-black text-[#ffd36a] sm:text-lg">
          {spinning ? `A ver si sale el ${needed}...` : "El dado ya habló"}
        </p>
        <div className={spinning ? "giant-dice-spin" : "giant-dice-land"}>
          <Dice value={shownDice} rolling={spinning} giant />
        </div>
        {landed ? (
          <p className="mt-12 text-center text-4xl font-black tracking-tight text-white drop-shadow sm:text-5xl">
            Salió un {shownDice}
          </p>
        ) : (
          <p className="mt-12 text-sm font-bold text-white/80">La suerte está girando</p>
        )}
      </div>
    </div>
  );
}
