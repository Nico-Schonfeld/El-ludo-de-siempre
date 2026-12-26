import type { Metadata } from "next";
import { GameApp } from "@/components/ludo/game-app";

export const metadata: Metadata = {
  title: "Sala",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function RoomPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  return <GameApp roomCode={code.toUpperCase()} />;
}
