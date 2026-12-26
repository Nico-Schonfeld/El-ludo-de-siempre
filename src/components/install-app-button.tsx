"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { HiArrowDownTray } from "react-icons/hi2";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

function subscribeStandalone(onStoreChange: () => void) {
  const media = window.matchMedia("(display-mode: standalone)");
  media.addEventListener("change", onStoreChange);
  window.addEventListener("appinstalled", onStoreChange);
  return () => {
    media.removeEventListener("change", onStoreChange);
    window.removeEventListener("appinstalled", onStoreChange);
  };
}

function getStandaloneSnapshot() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone)
  );
}

function subscribeNoop() {
  return () => {};
}

function getIosSnapshot() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent);
}

export function InstallAppButton() {
  const installed = useSyncExternalStore(
    subscribeStandalone,
    getStandaloneSnapshot,
    () => false,
  );
  const iosHint = useSyncExternalStore(subscribeNoop, getIosSnapshot, () => false);
  const [installEvent, setInstallEvent] =
    useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setInstallEvent(null);

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed) return null;

  if (installEvent) {
    return (
      <button
        type="button"
        onClick={() => {
          void installEvent
            .prompt()
            .then(() => installEvent.userChoice)
            .then(() => {
              setInstallEvent(null);
            });
        }}
        className="flex h-10 w-full items-center justify-center gap-2 rounded-2xl bg-white/10 text-sm font-black text-white ring-1 ring-white/15 hover:bg-white/15"
      >
        <HiArrowDownTray className="size-5" />
        Instalar en el dispositivo
      </button>
    );
  }

  if (iosHint) {
    return (
      <p className="text-center text-xs font-semibold text-white/60">
        En iPhone o iPad: tocá Compartir y después Agregar a inicio.
      </p>
    );
  }

  return null;
}
