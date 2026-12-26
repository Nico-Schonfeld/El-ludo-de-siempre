"use client";

import { useEffect } from "react";

const BURST_CLASS: Record<string, string> = {
  "🤣": "burst-laugh",
  "😈": "burst-devil",
  "🤬": "burst-rage",
  "😡": "burst-angry",
  "😁": "burst-grin",
  "👍": "burst-like",
  "🤪": "burst-crazy",
  "🙄": "burst-roll",
};

export function EmojiBurst({
  emoji,
  burstKey,
  onDone,
}: {
  emoji: string;
  burstKey: string;
  onDone: () => void;
}) {
  useEffect(() => {
    const timer = window.setTimeout(onDone, 1800);
    return () => window.clearTimeout(timer);
    // The burst lifetime is tied to its key, not the parent callback identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [burstKey]);

  return (
    <div className="pointer-events-none absolute inset-0 z-50 grid place-items-center">
      <span
        key={burstKey}
        className={`emoji-burst text-[7.5rem] sm:text-[9rem] ${BURST_CLASS[emoji] ?? "burst-grin"}`}
      >
        {emoji}
      </span>
    </div>
  );
}
