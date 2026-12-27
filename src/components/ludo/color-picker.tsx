"use client";

import { COLOR_HEX, COLOR_LABEL, COLORS, type Color } from "@/lib/ludo/types";
import { cn } from "@/lib/utils";

export function ColorPicker({
  value,
  taken,
  onChange,
}: {
  value: Color;
  taken: { color: Color; name: string }[];
  onChange: (color: Color) => void;
}) {
  const takenBy = new Map(taken.map((entry) => [entry.color, entry.name]));

  return (
    <div className="rounded-[24px] bg-[#10264d]/80 p-3 ring-1 ring-white/10">
      <div className="mb-3">
        <p className="text-sm font-black text-white">Elegí tu color</p>
        <p className="text-xs text-white/70">Cada color lo usa una sola persona en la mesa.</p>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {COLORS.map((color) => {
          const owner = takenBy.get(color);
          const selected = color === value;
          const blocked = Boolean(owner) && !selected;
          return (
            <button
              key={color}
              type="button"
              disabled={blocked}
              onClick={() => onChange(color)}
              className={cn(
                "flex min-h-[5.4rem] flex-col items-center justify-center gap-1.5 rounded-2xl px-1 py-2 text-center ring-2 transition",
                selected
                  ? "bg-white/15 ring-[#ffd36a]"
                  : "bg-white/5 ring-transparent",
                blocked && "cursor-not-allowed opacity-45",
              )}
              aria-label={
                blocked
                  ? `${COLOR_LABEL[color]} ocupado por ${owner}`
                  : `Elegir ${COLOR_LABEL[color]}`
              }
              aria-pressed={selected}
            >
              <span
                className={cn(
                  "grid size-10 place-items-center rounded-full shadow-md ring-2",
                  selected ? "ring-white" : "ring-white/30",
                )}
                style={{ background: COLOR_HEX[color] }}
              >
                {selected ? (
                  <span className="text-sm font-black text-white">✓</span>
                ) : blocked ? (
                  <span className="text-[10px] font-black text-white/90">✕</span>
                ) : null}
              </span>
              <span className="text-[11px] font-black text-white">{COLOR_LABEL[color]}</span>
              <span className="max-w-full truncate text-[10px] font-semibold text-white/65">
                {selected ? "Tuyo" : blocked ? owner : "Libre"}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
