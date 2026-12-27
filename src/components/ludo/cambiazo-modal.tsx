"use client";

import { Button } from "@/components/ui/button";
import type { PlayerState } from "@/lib/ludo/types";

export function CambiazoModal({
  rivals,
  canRotate,
  onSwap,
  onRotate,
  onClose,
}: {
  rivals: PlayerState[];
  canRotate: boolean;
  onSwap: (targetId: string) => void;
  onRotate: () => void;
  onClose: () => void;
}) {
  return (
    <div className="absolute inset-0 z-40 grid place-items-center bg-[#061226]/55 px-4">
      <div className="game-modal w-full max-w-xs rounded-3xl bg-[#102448] p-4 text-white shadow-2xl ring-1 ring-white/15">
        <p className="text-center text-lg font-black">Cambiazo</p>
        <p className="mt-1 text-center text-sm text-white/75">
          Cambiás el avance de las fichas. Este turno se va en el cambiazo.
        </p>
        <div className="mt-4 grid gap-2">
          {rivals.map((rival) => (
            <Button
              key={rival.id}
              type="button"
              onClick={() => onSwap(rival.id)}
              className="h-11 w-full rounded-full bg-[#ffcf5a] text-sm font-black text-[#3b2a1a] hover:bg-[#f0c14a]"
            >
              Cambiar con {rival.name}
            </Button>
          ))}
          {canRotate ? (
            <Button
              type="button"
              onClick={onRotate}
              className="h-11 w-full rounded-full bg-white/12 text-sm font-black text-white hover:bg-white/20"
            >
              Vuelta a la derecha
            </Button>
          ) : null}
        </div>
        <Button
          type="button"
          variant="ghost"
          onClick={onClose}
          className="mt-2 h-9 w-full rounded-full text-white hover:bg-white/10 hover:text-white"
        >
          Cancelar
        </Button>
      </div>
    </div>
  );
}
