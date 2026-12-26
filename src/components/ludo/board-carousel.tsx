"use client";

import { BOARD_THEMES, THEMES, type BoardThemeId } from "@/lib/ludo/themes";
import { cn } from "@/lib/utils";

export function BoardCarousel({
  value,
  disabled,
  onChange,
}: {
  value: string;
  disabled?: boolean;
  onChange: (theme: BoardThemeId) => void;
}) {
  const current = (BOARD_THEMES as readonly string[]).includes(value)
    ? (value as BoardThemeId)
    : "classic";
  const index = BOARD_THEMES.indexOf(current);
  const theme = THEMES[current];

  function shift(step: number) {
    const next = BOARD_THEMES[(index + step + BOARD_THEMES.length) % BOARD_THEMES.length];
    onChange(next);
  }

  return (
    <div className="rounded-[24px] bg-[#10264d]/80 p-3 ring-1 ring-white/10">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div>
          <p className="text-sm font-black text-white">Elegí el tablero</p>
          <p className="text-xs text-white/70">{theme.hint}</p>
        </div>
        <p className="text-sm font-black text-[#ffd36a]">{theme.label}</p>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={disabled}
          onClick={() => shift(-1)}
          className="grid size-10 shrink-0 place-items-center rounded-full bg-white/15 text-2xl font-black text-white disabled:opacity-40"
          aria-label="Tablero anterior"
        >
          ‹
        </button>
        <div
          className="relative mx-auto aspect-square w-[min(100%,188px)] overflow-hidden rounded-2xl p-2 shadow-lg"
          style={{ background: theme.boardShell, boxShadow: `0 0 0 3px ${theme.boardRing}` }}
        >
          <div className="grid h-full w-full grid-cols-3 grid-rows-3 gap-1">
            <span className="rounded-lg" style={{ background: theme.preview.yards.green }} />
            <span className="rounded-md" style={{ background: theme.preview.path }} />
            <span className="rounded-lg" style={{ background: theme.preview.yards.yellow }} />
            <span className="rounded-md" style={{ background: theme.preview.path }} />
            <span className="rounded-md" style={{ background: theme.colors.yellow }} />
            <span className="rounded-md" style={{ background: theme.preview.path }} />
            <span className="rounded-lg" style={{ background: theme.preview.yards.red }} />
            <span className="rounded-md" style={{ background: theme.preview.path }} />
            <span className="rounded-lg" style={{ background: theme.preview.yards.blue }} />
          </div>
        </div>
        <button
          type="button"
          disabled={disabled}
          onClick={() => shift(1)}
          className="grid size-10 shrink-0 place-items-center rounded-full bg-white/15 text-2xl font-black text-white disabled:opacity-40"
          aria-label="Tablero siguiente"
        >
          ›
        </button>
      </div>
      <div className="mt-2 flex justify-center gap-1.5">
        {BOARD_THEMES.map((id) => (
          <button
            key={id}
            type="button"
            disabled={disabled}
            onClick={() => onChange(id)}
            className={cn(
              "h-2 rounded-full transition-all",
              id === theme.id ? "w-5 bg-[#ffd36a]" : "w-2 bg-white/30",
            )}
            aria-label={THEMES[id].label}
          />
        ))}
      </div>
      {disabled ? (
        <p className="mt-2 text-center text-[11px] font-semibold text-white/60">
          El anfitrión elige el tablero de esta sala.
        </p>
      ) : (
        <p className="mt-2 text-center text-[11px] font-semibold text-white/60">
          Cambia el tablero, las fichas y la mesa. Las reglas siguen iguales.
        </p>
      )}
    </div>
  );
}
