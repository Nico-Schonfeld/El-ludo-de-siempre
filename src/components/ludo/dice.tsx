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

function Pips({ value }: { value: number }) {
  return (
    <>
      {Array.from({ length: 9 }, (_, index) => (
        <span
          key={index}
          className={cn("dice-pip", PIPS[value].includes(index) && "is-on")}
        />
      ))}
    </>
  );
}

function Face({ value }: { value: number }) {
  return (
    <span className={`dice-face dice-face-${value}`}>
      <Pips value={value} />
    </span>
  );
}

export function Dice({
  value,
  rolling,
  compact,
  giant,
}: {
  value: number | null;
  rolling?: boolean;
  compact?: boolean;
  giant?: boolean;
}) {
  const face = value ?? 1;
  const showCube = Boolean(rolling);
  return (
    <div
      className={cn(
        "dice-scene",
        compact ? "is-compact" : giant ? "is-giant" : "is-large",
      )}
      aria-label={value ? `Dado: ${value}` : "Dado sin tirar"}
    >
      {value == null && !rolling ? (
        <span className="dice-unknown">?</span>
      ) : showCube ? (
        <span className="dice-tilt">
          <span
            className={cn(
              "dice-cube",
              rolling && "is-rolling",
              rolling && giant && "is-looping",
            )}
          >
            <Face value={1} />
            <Face value={2} />
            <Face value={3} />
            <Face value={4} />
            <Face value={5} />
            <Face value={6} />
          </span>
        </span>
      ) : (
        <span className="dice-flat">
          <Pips value={face} />
        </span>
      )}
    </div>
  );
}
