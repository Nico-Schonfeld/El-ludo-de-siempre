"use client";

const COLORS = ["#ffcf5a", "#2f9e44", "#2f6fed", "#e03131", "#f0b429", "#ffffff"];

export function Confetti({
  active,
  burstKey = 0,
}: {
  active: boolean;
  burstKey?: number;
}) {
  if (!active) return null;

  return (
    <div
      key={burstKey}
      className="pointer-events-none absolute inset-0 z-40 overflow-hidden"
      aria-hidden
    >
      {Array.from({ length: 42 }, (_, index) => {
        const left = (index * 17) % 100;
        const delay = (index % 9) * 0.08;
        const duration = 2.4 + (index % 5) * 0.18;
        const size = 7 + (index % 4) * 2;
        return (
          <span
            key={index}
            className="confetti-piece absolute top-[-12px] rounded-[2px]"
            style={{
              left: `${left}%`,
              width: size,
              height: size * 0.55,
              background: COLORS[index % COLORS.length],
              animationDelay: `${delay}s`,
              animationDuration: `${duration}s`,
              transform: `rotate(${index * 24}deg)`,
            }}
          />
        );
      })}
    </div>
  );
}
