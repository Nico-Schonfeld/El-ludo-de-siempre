"use client";

export type FloatingEmoji = {
  id: string;
  emoji: string;
  drift: number;
};

export function FloatingEmojis({
  items,
  onDone,
}: {
  items: FloatingEmoji[];
  onDone: (id: string) => void;
}) {
  return (
    <div className="pointer-events-none absolute inset-0 z-40 overflow-hidden">
      {items.map((item) => (
        <span
          key={item.id}
          className="float-emoji absolute bottom-6 left-1/2 text-6xl sm:text-7xl"
          style={{ ["--drift" as string]: `${item.drift}px` }}
          onAnimationEnd={() => onDone(item.id)}
        >
          {item.emoji}
        </span>
      ))}
    </div>
  );
}
