"use client";

import { useEffect, useState } from "react";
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
  const [face, setFace] = useState(shownDice ?? 1);
  const landed = !spinning && shownDice != null;

  useEffect(() => {
    if (!spinning) {
      setFace(shownDice ?? 1);
      return;
    }
    const timer = window.setInterval(() => {
      setFace((current) => (current % 6) + 1);
    }, 90);
    return () => window.clearInterval(timer);
  }, [spinning, shownDice]);

  return (
    <div className="pointer-events-none absolute inset-0 z-50 grid place-items-center bg-[#061226]/45">
      <div className="flex flex-col items-center">
        <p className="mb-8 rounded-full bg-black/50 px-4 py-1.5 text-base font-black text-[#ffd36a] sm:text-lg">
          {spinning ? `Buscando el ${needed}...` : "El dado ya decidió"}
        </p>
        <div className={spinning ? "giant-dice-spin" : "giant-dice-land"}>
          <Dice value={face} rolling={spinning} />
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
