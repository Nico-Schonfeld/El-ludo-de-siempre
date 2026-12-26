"use client";

import { cn } from "@/lib/utils";

const PIPS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

export function Dice({
  value,
  rolling,
  compact,
}: {
  value: number | null;
  rolling?: boolean;
  compact?: boolean;
}) {
  const face = value ?? 0;
  return (
    <div
      className={cn(
        "grid grid-cols-3 grid-rows-3 rounded-2xl bg-white shadow-[0_6px_0_#d7c4a3] ring-2 ring-[#ead9b8]",
        compact ? "size-12 gap-0.5 p-1.5" : "size-20 gap-1 p-2",
        rolling && "dice-roll",
      )}
      aria-label={value ? `Dado: ${value}` : "Tirar dado"}
    >
      {value == null ? (
        <span className="col-span-3 row-span-3 grid place-items-center text-lg font-black text-[#3b2a1a]">
          ?
        </span>
      ) : (
        Array.from({ length: 9 }, (_, index) => (
          <span
            key={index}
            className={cn(
              "m-auto rounded-full",
              compact ? "size-1.5" : "size-3",
              PIPS[face].includes(index) ? "bg-[#3b2a1a]" : "bg-transparent",
            )}
          />
        ))
      )}
    </div>
  );
}
