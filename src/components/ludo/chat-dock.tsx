"use client";

import { useState } from "react";
import { HiChatBubbleLeftRight, HiPaperAirplane, HiXMark } from "react-icons/hi2";
import { Button } from "@/components/ui/button";
import { CHAT_EMOJIS, TAUNTS } from "@/lib/ludo/chat";
import type { ChatKind, ChatMessage } from "@/lib/ludo/types";
import { playSound } from "@/lib/sounds";
import { cn } from "@/lib/utils";

export function ChatDock({
  messages,
  error,
  onSend,
  portrait = false,
}: {
  messages: ChatMessage[];
  error?: string | null;
  onSend: (kind: ChatKind, text: string) => void;
  portrait?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const latest = messages.slice(-6);

  function toggle() {
    setOpen((value) => {
      playSound(value ? "chatClose" : "chatOpen");
      return !value;
    });
  }

  const panel = open ? (
    <div className="pointer-events-auto w-[min(78vw,260px)] rounded-2xl bg-[#0d1d3a]/95 p-2 text-white shadow-xl ring-1 ring-white/10">
      <div className="mb-2 max-h-24 space-y-1 overflow-y-auto text-xs">
        {latest.length === 0 ? (
          <p className="text-white/60">Todavía no hay mensajes.</p>
        ) : (
          latest.map((message) => (
            <p key={message.id}>
              <span className="font-bold">{message.name}: </span>
              {message.text}
            </p>
          ))
        )}
      </div>
      {error ? (
        <p className="mb-2 text-[11px] font-semibold text-[#ffb4a8]">{error}</p>
      ) : null}
      {portrait ? (
        <div className="mb-2 grid grid-cols-4 gap-1">
          {CHAT_EMOJIS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              className="grid h-9 place-items-center rounded-xl bg-white/10 text-lg"
              onClick={() => onSend("emoji", emoji)}
              aria-label={`Enviar ${emoji}`}
            >
              {emoji}
            </button>
          ))}
        </div>
      ) : null}
      <div className="mb-2 flex flex-wrap gap-1">
        {TAUNTS.map((taunt) => (
          <button
            key={taunt}
            type="button"
            className="rounded-full bg-[#ffcf5a] px-2 py-1 text-[11px] font-black text-[#3b2a1a]"
            onClick={() => onSend("taunt", taunt)}
          >
            {taunt}
          </button>
        ))}
      </div>
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (!text.trim()) return;
          onSend("text", text);
          setText("");
        }}
      >
        <input
          value={text}
          maxLength={80}
          onChange={(event) => setText(event.target.value)}
          placeholder="Escribí un mensaje"
          className="h-9 flex-1 rounded-xl bg-white px-3 text-sm text-[#1b2b4a] outline-none"
        />
        <Button
          type="submit"
          size="icon"
          className="size-9 rounded-xl bg-[#ffcf5a] text-[#3b2a1a] hover:bg-[#f0c14a]"
          aria-label="Enviar"
        >
          <HiPaperAirplane />
        </Button>
      </form>
    </div>
  ) : null;

  return (
    <div
      className={cn(
        "pointer-events-none absolute z-30 flex gap-2",
        portrait
          ? "bottom-[max(0.6rem,env(safe-area-inset-bottom))] left-2 flex-row items-end"
          : "top-1/2 left-0 -translate-y-1/2 flex-row items-center pl-[max(0.2rem,env(safe-area-inset-left))]",
      )}
    >
      <div className={cn("flex gap-1.5", portrait ? "flex-row items-center" : "flex-col items-start")}>
        <Button
          type="button"
          size="icon-lg"
          onClick={toggle}
          className="pointer-events-auto size-11 rounded-full bg-white text-[#1b2b4a] shadow-lg hover:bg-white/90"
          aria-label={open ? "Cerrar chat" : "Abrir chat"}
        >
          {open ? <HiXMark className="size-5" /> : <HiChatBubbleLeftRight className="size-5" />}
        </Button>

        {!portrait ? (
          <div className="pointer-events-auto flex max-h-[58dvh] flex-col gap-1 overflow-y-auto">
            {CHAT_EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                className="grid size-8 place-items-center rounded-full bg-white/95 text-base shadow-md"
                onClick={() => onSend("emoji", emoji)}
                aria-label={`Enviar ${emoji}`}
              >
                {emoji}
              </button>
            ))}
          </div>
        ) : null}
      </div>
      {panel}
    </div>
  );
}
