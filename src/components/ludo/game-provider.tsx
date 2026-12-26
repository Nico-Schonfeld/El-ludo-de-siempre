"use client";

import { createContext, useContext, type ReactNode } from "react";
import { useGameSocket } from "@/hooks/use-game-socket";

const GameSocketContext = createContext<ReturnType<typeof useGameSocket> | null>(
  null,
);

export function GameProvider({ children }: { children: ReactNode }) {
  const socket = useGameSocket();
  return (
    <GameSocketContext.Provider value={socket}>
      {children}
    </GameSocketContext.Provider>
  );
}

export function useGame() {
  const value = useContext(GameSocketContext);
  if (!value) {
    throw new Error("useGame debe usarse dentro de GameProvider.");
  }
  return value;
}
