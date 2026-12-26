"use client";

import { FaWind } from "react-icons/fa6";
import { Button } from "@/components/ui/button";
import { BLOW_ACCEPT_LINE, BLOW_REJECT_LINES } from "@/lib/ludo/chat";
import { cn } from "@/lib/utils";

export function AskBlowModal({
  needed,
  onNeededChange,
  onConfirm,
  onClose,
}: {
  needed: number;
  onNeededChange: (value: number) => void;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <div className="absolute inset-0 z-40 grid place-items-center bg-[#061226]/55 px-4">
      <div className="game-modal w-full max-w-xs rounded-3xl bg-[#102448] p-4 text-white shadow-2xl ring-1 ring-white/15">
        <p className="text-center text-lg font-black">Pedí que soplen</p>
        <p className="mt-1 text-center text-sm text-white/75">
          Elegí el número y pedí que soplen. El dado que salga es tu tirada.
        </p>
        <div className="mt-4 flex justify-center gap-1.5">
          {[1, 2, 3, 4, 5, 6].map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => onNeededChange(value)}
              className={cn(
                "grid size-9 place-items-center rounded-full text-sm font-black",
                needed === value ? "bg-[#ffcf5a] text-[#3b2a1a]" : "bg-white/12 text-white",
              )}
            >
              {value}
            </button>
          ))}
        </div>
        <Button
          type="button"
          onClick={onConfirm}
          className="mt-4 h-11 w-full rounded-full bg-[#ffcf5a] text-sm font-black text-[#3b2a1a] hover:bg-[#f0c14a]"
        >
          <FaWind data-icon="inline-start" />
          Sopla {needed}
        </Button>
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

export function AnswerBlowModal({
  askerName,
  needed,
  onAccept,
  onReject,
}: {
  askerName: string;
  needed: number;
  onAccept: () => void;
  onReject: (text: string) => void;
}) {
  return (
    <div className="absolute inset-0 z-40 grid place-items-center bg-[#061226]/55 px-4">
      <div className="game-modal w-full max-w-sm rounded-3xl bg-[#102448] p-4 text-white shadow-2xl ring-1 ring-white/15">
        <p className="text-center text-lg font-black">{askerName} pide que soples</p>
        <p className="mt-1 text-center text-sm text-white/75">
          Quiere que le salga el {needed}. Si soplás, ese dado cuenta como su tirada.
        </p>
        <Button
          type="button"
          onClick={onAccept}
          className="mt-4 h-11 w-full rounded-full bg-[#7dffb3] text-sm font-black text-[#12351f] hover:bg-[#63e89c]"
        >
          <FaWind data-icon="inline-start" />
          {BLOW_ACCEPT_LINE}
        </Button>
        <div className="mt-3 grid gap-1.5">
          {BLOW_REJECT_LINES.map((line) => (
            <Button
              key={line}
              type="button"
              variant="ghost"
              onClick={() => onReject(line)}
              className="h-9 rounded-full bg-white/8 text-xs font-black text-white hover:bg-white/15 hover:text-white"
            >
              {line}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
