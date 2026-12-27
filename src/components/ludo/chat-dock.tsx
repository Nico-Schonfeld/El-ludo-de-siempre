"use client";

import { useState } from "react";
import { HiChatBubbleLeftRight, HiPaperAirplane, HiXMark } from "react-icons/hi2";
import { Button } from "@/components/ui/button";
import { CHAT_EMOJIS, TAUNTS } from "@/lib/ludo/chat";
import type { ChatKind, ChatMessage } from "@/lib/ludo/types";
import { playSound } from "@/lib/sounds";

export function ChatDock({
  messages,
  error,
  onSend,
}: {
  messages: ChatMessage[];
  error?: string | null;
  onSend: (kind: ChatKind, text: string) => void;
  portrait?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const latest = messages.slice(-8);

  function toggle() {
    setOpen((value) => {
      playSound(value ? "chatClose" : "chatOpen");
      return !value;
    });
  }

  return (
    <div className="pointer-events-none absolute right-[max(0.55rem,env(safe-area-inset-right))] bottom-[max(3.4rem,calc(env(safe-area-inset-bottom)+2.6rem))] z-30 flex flex-col items-end gap-2">
      {open ? (
        <div className="pointer-events-auto max-h-[min(62dvh,420px)] w-[min(86vw,300px)] overflow-y-auto rounded-2xl bg-[#0d1d3a]/96 p-2.5 text-white shadow-xl ring-1 ring-white/10">
          <div className="mb-2 max-h-28 space-y-1 overflow-y-auto text-xs">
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
      ) : null}

      <Button
        type="button"
        size="icon-lg"
        onClick={toggle}
        className="pointer-events-auto size-11 rounded-full bg-white text-[#1b2b4a] shadow-lg hover:bg-white/90"
        aria-label={open ? "Cerrar chat" : "Abrir chat"}
      >
        {open ? <HiXMark className="size-5" /> : <HiChatBubbleLeftRight className="size-5" />}
      </Button>
    </div>
  );
}
