import { scoreLabel } from "@/lib/ludo/score";
import type { PlayerState } from "@/lib/ludo/types";

export function ScorePlaque({ players }: { players: PlayerState[] }) {
  return (
    <div className="score-plaque pointer-events-none flex flex-col items-center justify-center text-center text-white">
      <p className="text-[8px] font-black tracking-[0.22em] text-[#ffd36a]/90 uppercase">
        Marcador
      </p>
      <p className="score-value mt-0.5 text-[1.05rem] leading-none font-black tracking-[0.06em] text-white/95 sm:text-[1.2rem]">
        {scoreLabel(players)}
      </p>
    </div>
  );
}
