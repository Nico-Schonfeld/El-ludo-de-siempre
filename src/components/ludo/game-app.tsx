"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { FaGlobe, FaRobot, FaUserFriends } from "react-icons/fa";
import { HiChevronLeft, HiShare } from "react-icons/hi2";
import { Button } from "@/components/ui/button";
import { useGame } from "@/components/ludo/game-provider";
import {
  COLOR_HEX,
  COLOR_LABEL,
  type Color,
  type GameRules,
  type GameSpeed,
} from "@/lib/ludo/types";
import type { BoardThemeId } from "@/lib/ludo/themes";
import {
  getProfileSnapshot,
  getServerProfileSnapshot,
  loadLastRoom,
  saveLastRoom,
  saveProfile,
  sanitizeName,
  subscribeProfile,
  type PlayerProfile,
} from "@/lib/profile";
import { InstallAppButton } from "@/components/install-app-button";
import { GAME_VERSION, SITE_NAME } from "@/lib/site";
import { AvatarBadge } from "./avatar-badge";
import { BoardCarousel } from "./board-carousel";
import { ColorPicker } from "./color-picker";
import { PlayTable } from "./play-table";
import { ProfileEditor } from "./profile-editor";

const RULE_LABELS: {
  key: Exclude<keyof GameRules, "speed">;
  label: string;
  hint: string;
}[] = [
  {
    key: "extraTurnOnSix",
    label: "El 6 da otro turno",
    hint: "Después de sacar un 6, volvés a tirar.",
  },
  {
    key: "extraTurnOnCapture",
    label: "Comer da otro turno",
    hint: "Si mandás una ficha rival a casa, jugás de nuevo.",
  },
  {
    key: "safeSquares",
    label: "Casillas seguras",
    hint: "En salidas y estrellas no te pueden comer.",
  },
  {
    key: "barriers",
    label: "Barreras",
    hint: "Dos fichas del mismo color bloquean el paso.",
  },
  {
    key: "threeSixesForfeit",
    label: "Tres seises pierden el turno",
    hint: "Evita turnos infinitos.",
  },
  {
    key: "tokenSwap",
    label: "Cambiazo",
    hint: "Una vez por partida, si empezás el turno con una ficha en una estrella, podés cambiar el avance de las fichas.",
  },
];

type HomeView = "menu" | "friends";
type FriendsTab = "invite" | "join";

export function GameApp({
  roomCode,
  version,
}: {
  roomCode?: string;
  version?: string;
}) {
  const router = useRouter();
  const socket = useGame();
  const joinRoomSocket = socket.joinRoom;
  const setSocketError = socket.setError;
  const profile = useSyncExternalStore(
    subscribeProfile,
    getProfileSnapshot,
    getServerProfileSnapshot,
  );
  const [joinCode, setJoinCode] = useState(roomCode ?? "");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [homeView, setHomeView] = useState<HomeView>(roomCode ? "friends" : "menu");
  const [friendsTab, setFriendsTab] = useState<FriendsTab>(roomCode ? "join" : "invite");
  const [profileOpen, setProfileOpen] = useState(false);
  const leftRoomCode = useRef<string | null>(null);
  const joining = Boolean(
    roomCode &&
      socket.connected &&
      !socket.room &&
      !socket.error &&
      leftRoomCode.current !== roomCode.toUpperCase(),
  );

  useEffect(() => {
    if (!profile || !socket.connected) return;
    const code = roomCode?.toUpperCase();
    if (!code || leftRoomCode.current === code) return;

    let cancelled = false;
    joinRoomSocket(profile, code).then((result) => {
      if (cancelled) return;
      if (!result.ok) {
        setSocketError(result.error ?? "No se pudo entrar a la sala.");
        return;
      }
      saveLastRoom(code);
    });

    return () => {
      cancelled = true;
    };
  }, [profile, roomCode, socket.connected, joinRoomSocket, setSocketError]);

  function updateProfile(next: PlayerProfile) {
    const clean = { ...next, name: next.name };
    saveProfile(clean);
    if (socket.room) {
      void socket.updateProfile({
        ...clean,
        name: sanitizeName(clean.name) || "Jugador",
      });
    }
  }

  async function createRoom() {
    if (!profile) return;
    setBusy(true);
    const result = await socket.createRoom({
      ...profile,
      name: sanitizeName(profile.name) || "Jugador",
    });
    setBusy(false);
    if (!result.ok || !result.code) {
      socket.setError(result.error ?? "No se pudo crear la sala.");
      return;
    }
    leftRoomCode.current = null;
    saveLastRoom(result.code);
    router.push(`/sala/${result.code}`);
  }

  async function createBotGame() {
    if (!profile) return;
    setBusy(true);
    const result = await socket.createBotGame({
      ...profile,
      name: sanitizeName(profile.name) || "Jugador",
    });
    setBusy(false);
    if (!result.ok || !result.code) {
      socket.setError(result.error ?? "No se pudo empezar la partida contra el bot.");
      return;
    }
    leftRoomCode.current = null;
    saveLastRoom(result.code);
    router.push(`/sala/${result.code}`);
  }

  async function joinRoom() {
    if (!profile) return;
    const code = joinCode.trim().toUpperCase();
    if (code.length !== 4) {
      socket.setError("La clave tiene 4 caracteres.");
      return;
    }
    leftRoomCode.current = null;
    router.push(`/sala/${code}`);
  }

  async function copyInvite() {
    if (!socket.room) return;
    const url = `${window.location.origin}/sala/${socket.room.code}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: SITE_NAME,
          text: `Entrá a mi sala de ${SITE_NAME}: ${socket.room.code}`,
          url,
        });
        return;
      } catch {
        // Si cancela el menú de compartir, copiamos el enlace.
      }
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }

  if (!profile) {
    return (
      <main className="home-menu grid min-h-screen place-items-center text-white">
        Cargando mesa...
      </main>
    );
  }

  const room = socket.room;
  const lastRoom = typeof window !== "undefined" ? loadLastRoom() : null;

  if (room && room.phase !== "lobby") {
    return (
      <PlayTable
        room={{
          ...room,
          mode: room.mode ?? "friends",
          messages: room.messages ?? [],
          boardTheme: room.boardTheme ?? "classic",
        }}
        youId={profile.playerId}
        youAreHost={room.hostId === profile.playerId}
        onRoll={() => void socket.roll(profile.playerId)}
        onMove={(tokenId) => void socket.move(profile.playerId, tokenId)}
        onTokenSwap={(mode, targetId) => {
          void socket.tokenSwap(profile.playerId, mode, targetId).then((result) => {
            if (!result.ok) socket.setError(result.error ?? "No se pudo hacer el cambiazo.");
            else socket.setError(null);
          });
        }}
        onAgain={() => void socket.playAgain(profile.playerId)}
        onLeave={() => {
          leftRoomCode.current = room.code;
          socket.leaveRoom();
          saveLastRoom(null);
          router.push("/");
        }}
        error={socket.error}
        onChat={(kind, text) => {
          void socket.sendChat(profile.playerId, kind, text).then((result) => {
            if (!result.ok) socket.setError(result.error ?? "No se pudo enviar.");
            else socket.setError(null);
          });
        }}
        onAskBlow={(needed) => {
          void socket.askBlow(profile.playerId, needed).then((result) => {
            if (!result.ok) socket.setError(result.error ?? "No se pudo pedir suerte.");
            else socket.setError(null);
          });
        }}
        onBlow={() => {
          void socket.blow(profile.playerId).then((result) => {
            if (!result.ok) socket.setError(result.error ?? "No se pudo soplar.");
            else socket.setError(null);
          });
        }}
        onRefuseBlow={(text) => {
          void socket.refuseBlow(profile.playerId, text).then((result) => {
            if (!result.ok) socket.setError(result.error ?? "No se pudo rechazar.");
            else socket.setError(null);
          });
        }}
      />
    );
  }

  return (
    <main className="home-menu flex min-h-dvh flex-col px-4 pt-[max(1.35rem,calc(env(safe-area-inset-top)+0.95rem))] pb-[max(0.7rem,env(safe-area-inset-bottom))] text-white sm:px-6">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-3">
        <header className="home-rise flex items-center justify-between gap-3">
          {room || homeView === "friends" ? (
            <button
              type="button"
              onClick={() => {
                if (room) {
                  leftRoomCode.current = room.code;
                  socket.leaveRoom();
                  saveLastRoom(null);
                  router.push("/");
                  return;
                }
                setHomeView("menu");
                socket.setError(null);
              }}
              className="grid size-10 place-items-center rounded-2xl bg-[#1aa7c9] text-white shadow-lg"
              aria-label="Volver"
            >
              <HiChevronLeft className="size-6" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              className="flex min-w-0 items-center gap-2 rounded-2xl bg-white/10 px-2 py-1 ring-1 ring-white/10"
            >
              <AvatarBadge avatarId={profile.avatarId} size="sm" />
              <span className="min-w-0 text-left">
                <span className="block truncate text-sm font-black">{profile.name}</span>
                <span className="block text-[10px] font-semibold text-white/60">
                  Tocá para cambiar
                </span>
              </span>
            </button>
          )}
          <p className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold text-white/70">
            {socket.connected ? "En línea" : "Reconectando..."}
          </p>
        </header>

        {socket.error ? (
          <div className="rounded-2xl bg-[#ffe1d6] px-4 py-3 text-sm font-semibold text-[#9b2c2c]">
            {socket.error}
          </div>
        ) : null}

        {!room && homeView === "menu" ? (
          <HomeMenu
            lastRoom={lastRoom}
            busy={busy}
            connected={socket.connected}
            onFriends={() => {
              setHomeView("friends");
              setFriendsTab("invite");
              socket.setError(null);
            }}
            onBot={() => void createBotGame()}
            onResume={(code) => router.push(`/sala/${code}`)}
          />
        ) : null}

        {!room && homeView === "friends" ? (
          <FriendsPanel
            tab={friendsTab}
            joinCode={joinCode}
            busy={busy}
            connected={socket.connected}
            joining={joining}
            roomCode={roomCode}
            onTab={setFriendsTab}
            onJoinCode={setJoinCode}
            onCreate={() => void createRoom()}
            onJoin={() => void joinRoom()}
          />
        ) : null}

        {room?.phase === "lobby" ? (
          <Lobby
            room={room}
            profile={profile}
            youAreHost={room.hostId === profile.playerId}
            copied={copied}
            onCopy={() => void copyInvite()}
            onOpenProfile={() => setProfileOpen(true)}
            onTheme={(theme) => void socket.setTheme(profile.playerId, theme)}
            onColor={(color) => {
              void socket.setColor(profile.playerId, color).then((result) => {
                if (!result.ok) socket.setError(result.error ?? "No se pudo elegir el color.");
                else socket.setError(null);
              });
            }}
            onRules={(rules) => void socket.setRules(profile.playerId, rules)}
            onStart={() => void socket.startGame(profile.playerId)}
          />
        ) : null}
      </div>

      <p className="home-version mx-auto mt-auto w-full max-w-md pt-3 text-center text-[10px] font-semibold tracking-[0.16em] text-white/45 uppercase">
        Versión {version ?? GAME_VERSION}
      </p>

      {profileOpen ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 px-4">
          <ProfileEditor
            profile={profile}
            onChange={updateProfile}
            onClose={() => setProfileOpen(false)}
          />
        </div>
      ) : null}
    </main>
  );
}

function HomeMenu({
  lastRoom,
  busy,
  connected,
  onFriends,
  onBot,
  onResume,
}: {
  lastRoom: string | null;
  busy: boolean;
  connected: boolean;
  onFriends: () => void;
  onBot: () => void;
  onResume: (code: string) => void;
}) {
  return (
    <section className="flex flex-col items-center gap-3 pt-1">
      <div className="home-rise home-rise-delay-1 text-center">
        <h1 className="home-title">{SITE_NAME}</h1>
        <p className="home-subtitle">Jugá online con amigos</p>
      </div>

      <div className="home-rise home-rise-delay-2 w-full">
        <div className="home-hero relative overflow-hidden rounded-[22px] shadow-[0_14px_28px_rgba(0,0,0,0.32)] ring-2 ring-white/10">
          <Image
            src="/home-hero.jpg"
            alt="Tablero de El ludo de siempre con fichas y un dado"
            width={1280}
            height={720}
            className="h-auto w-full object-cover"
            preload
          />
        </div>
      </div>

      <div className="grid w-full gap-2">
        <button
          type="button"
          onClick={onFriends}
          className="home-play-btn home-rise home-rise-delay-3 flex h-[3.55rem] items-center gap-3 rounded-[18px] bg-gradient-to-br from-[#3dcf6a] to-[#1f9a45] px-3 text-left shadow-[0_5px_0_#147233]"
        >
          <span className="grid size-10 place-items-center rounded-xl bg-white/20">
            <FaUserFriends className="size-5" />
          </span>
          <span className="min-w-0">
            <span className="block text-[15px] leading-tight font-black">Jugar con amigos</span>
            <span className="block truncate text-[11px] font-semibold text-white/85">
              Creá una sala o unite con una clave
            </span>
          </span>
        </button>

        <button
          type="button"
          disabled={!connected || busy}
          onClick={onBot}
          className="home-play-btn home-rise home-rise-delay-4 flex h-[3.55rem] items-center gap-3 rounded-[18px] bg-gradient-to-br from-[#5b8def] to-[#2f5fbf] px-3 text-left shadow-[0_5px_0_#1d3f86] disabled:opacity-70"
        >
          <span className="grid size-10 place-items-center rounded-xl bg-white/20">
            <FaRobot className="size-5" />
          </span>
          <span className="min-w-0">
            <span className="block text-[15px] leading-tight font-black">Jugar contra un Bot</span>
            <span className="block truncate text-[11px] font-semibold text-white/85">
              Partida rápida 1 vs 1, sin esperar a nadie
            </span>
          </span>
        </button>

        <button
          type="button"
          disabled
          className="home-play-btn home-rise home-rise-delay-5 flex h-[3.55rem] items-center gap-3 rounded-[18px] bg-gradient-to-br from-[#f0b429] to-[#d0892b] px-3 text-left opacity-70 shadow-[0_5px_0_#9a6418]"
        >
          <span className="grid size-10 place-items-center rounded-xl bg-white/20">
            <FaGlobe className="size-5" />
          </span>
          <span className="min-w-0">
            <span className="block text-[15px] leading-tight font-black">Multijugador</span>
            <span className="mt-0.5 inline-block rounded-full bg-black/25 px-2 py-0.5 text-[10px] font-black tracking-wide uppercase">
              Próximamente
            </span>
          </span>
        </button>
      </div>

      {lastRoom ? (
        <Button
          size="lg"
          variant="outline"
          className="home-rise home-rise-delay-5 h-10 w-full rounded-2xl border-white/20 bg-white/10 text-sm text-white hover:bg-white/15 hover:text-white"
          onClick={() => onResume(lastRoom)}
        >
          Volver a {lastRoom}
        </Button>
      ) : null}

      <div className="home-rise home-rise-delay-5 w-full">
        <InstallAppButton />
      </div>
    </section>
  );
}

function FriendsPanel({
  tab,
  joinCode,
  busy,
  connected,
  joining,
  roomCode,
  onTab,
  onJoinCode,
  onCreate,
  onJoin,
}: {
  tab: FriendsTab;
  joinCode: string;
  busy: boolean;
  connected: boolean;
  joining: boolean;
  roomCode?: string;
  onTab: (tab: FriendsTab) => void;
  onJoinCode: (code: string) => void;
  onCreate: () => void;
  onJoin: () => void;
}) {
  return (
    <section className="overflow-hidden rounded-[28px] bg-[#c9843a] p-2 shadow-[0_18px_40px_rgba(0,0,0,0.28)]">
      <div className="rounded-[22px] bg-[#e8b56a] px-3 pt-3 pb-4">
        <p className="text-center text-sm font-black tracking-[0.18em] text-[#6b3d12] uppercase">
          Jugar con amigos
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onTab("invite")}
            className={`h-11 rounded-2xl text-sm font-black ${
              tab === "invite" ? "bg-[#fff4dc] text-[#6b3d12]" : "bg-[#b56d2b] text-white"
            }`}
          >
            Invitar
          </button>
          <button
            type="button"
            onClick={() => onTab("join")}
            className={`h-11 rounded-2xl text-sm font-black ${
              tab === "join" ? "bg-[#fff4dc] text-[#6b3d12]" : "bg-[#b56d2b] text-white"
            }`}
          >
            Unirse
          </button>
        </div>

        <div className="mt-3 rounded-[20px] bg-[#fff4dc] px-4 py-5 text-[#5a3414]">
          {tab === "invite" ? (
            <>
              <ol className="space-y-2 text-sm font-bold">
                <li>1. Creá la sala</li>
                <li>2. Compartí la clave con tus amigos</li>
                <li>3. Elegí el tablero y empezá</li>
              </ol>
              <Button
                size="lg"
                className="mt-5 h-12 w-full rounded-2xl bg-[#1aa7c9] text-base font-black text-white hover:bg-[#168eab]"
                disabled={!connected || busy}
                onClick={onCreate}
              >
                Crear sala
              </Button>
            </>
          ) : (
            <>
              <p className="text-center text-sm font-black tracking-wide uppercase">
                Ingresá la clave de la sala
              </p>
              <input
                value={joinCode}
                maxLength={4}
                onChange={(event) => onJoinCode(event.target.value.toUpperCase())}
                className="mt-4 h-14 w-full rounded-2xl border-2 border-[#e2c48a] bg-white px-4 text-center text-3xl font-black tracking-[0.4em] uppercase outline-none focus:border-[#1aa7c9]"
                placeholder="ABCD"
              />
              <Button
                size="lg"
                className="mt-4 h-12 w-full rounded-2xl bg-[#1aa7c9] text-base font-black text-white hover:bg-[#168eab]"
                disabled={!connected || busy}
                onClick={onJoin}
              >
                Unirme
              </Button>
            </>
          )}
          {roomCode && joining ? (
            <p className="mt-4 text-center text-sm font-semibold">
              Entrando a la sala {roomCode.toUpperCase()}...
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function Lobby({
  room,
  profile,
  youAreHost,
  copied,
  onCopy,
  onOpenProfile,
  onTheme,
  onColor,
  onRules,
  onStart,
}: {
  room: NonNullable<ReturnType<typeof useGame>["room"]>;
  profile: PlayerProfile;
  youAreHost: boolean;
  copied: boolean;
  onCopy: () => void;
  onOpenProfile: () => void;
  onTheme: (theme: BoardThemeId) => void;
  onColor: (color: Color) => void;
  onRules: (rules: GameRules) => void;
  onStart: () => void;
}) {
  const [rulesOpen, setRulesOpen] = useState(false);

  return (
    <section className="flex flex-col gap-4">
      <div className="rounded-[28px] bg-[#c9843a] p-2 shadow-[0_18px_40px_rgba(0,0,0,0.28)]">
        <div className="rounded-[22px] bg-[#e8b56a] px-4 py-4 text-[#5a3414]">
          <p className="text-center text-xs font-black tracking-[0.18em] uppercase">
            Esperando amigos...
          </p>
          <p className="mt-2 text-center text-sm font-semibold">Clave de la sala</p>
          <p className="text-center text-5xl font-black tracking-[0.28em]">{room.code}</p>
          <div className="mt-4 flex gap-2">
            <Button
              className="h-11 flex-1 rounded-2xl bg-[#1aa7c9] font-black text-white hover:bg-[#168eab]"
              onClick={onCopy}
            >
              <HiShare className="size-5" />
              {copied ? "Copiado" : "Compartir"}
            </Button>
            <button
              type="button"
              onClick={onOpenProfile}
              className="flex h-11 items-center gap-2 rounded-2xl bg-[#fff4dc] px-3"
            >
              <AvatarBadge avatarId={profile.avatarId} size="sm" />
              <span className="max-w-20 truncate text-sm font-black">{profile.name}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {room.players.map((player) => (
          <div
            key={player.id}
            className="flex items-center gap-2 rounded-2xl bg-white/10 px-2 py-2 ring-1 ring-white/10"
          >
            <AvatarBadge avatarId={player.avatarId} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-black">{player.name}</p>
              <p className="text-[11px] text-white/65">
                {player.id === room.hostId ? "Anfitrión" : "Jugador"}
                {player.connected ? "" : " · reconectando"}
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-[11px] font-black">
                <span
                  className="size-3 rounded-full ring-2 ring-white/40"
                  style={{ background: COLOR_HEX[player.color] }}
                />
                {COLOR_LABEL[player.color]}
                {player.id === profile.playerId ? " · tuyo" : ""}
              </p>
            </div>
          </div>
        ))}
        {Array.from({ length: 4 - room.players.length }, (_, index) => (
          <div
            key={`empty-${index}`}
            className="rounded-2xl border border-dashed border-white/20 px-3 py-4 text-center text-xs font-semibold text-white/50"
          >
            Lugar libre
          </div>
        ))}
      </div>

      <ColorPicker
        value={
          room.players.find((player) => player.id === profile.playerId)?.color ??
          "green"
        }
        taken={room.players
          .filter((player) => player.id !== profile.playerId)
          .map((player) => ({ color: player.color, name: player.name }))}
        onChange={onColor}
      />

      <BoardCarousel
        value={room.boardTheme ?? "classic"}
        disabled={!youAreHost}
        onChange={onTheme}
      />

      <button
        type="button"
        onClick={() => setRulesOpen((value) => !value)}
        className="rounded-2xl bg-white/10 px-4 py-3 text-left text-sm font-black ring-1 ring-white/10"
      >
        Reglas de esta mesa {rulesOpen ? "▴" : "▾"}
      </button>
      {rulesOpen ? (
        <div className="grid gap-2">
          <div className="rounded-2xl bg-white/10 px-3 py-3 ring-1 ring-white/10">
            <p className="font-semibold">Velocidad</p>
            <p className="text-sm text-white/65">
              Normal deja el ritmo de ahora. Rápida mueve las fichas un poco más
              rápido entre casillas.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {(
                [
                  { id: "normal", label: "Normal" },
                  { id: "fast", label: "Rápida" },
                ] as { id: GameSpeed; label: string }[]
              ).map((option) => {
                const selected = (room.rules.speed ?? "normal") === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    disabled={!youAreHost}
                    onClick={() => onRules({ ...room.rules, speed: option.id })}
                    className={`h-10 rounded-xl text-sm font-black ${
                      selected
                        ? "bg-[#ffd36a] text-[#3b2a1a]"
                        : "bg-white/10 text-white"
                    } disabled:opacity-70`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>
          {RULE_LABELS.map((rule) => (
            <label
              key={rule.key}
              className="flex items-start gap-3 rounded-2xl bg-white/10 px-3 py-3 ring-1 ring-white/10"
            >
              <input
                type="checkbox"
                className="mt-1 size-4"
                checked={Boolean(room.rules[rule.key])}
                disabled={!youAreHost}
                onChange={(event) =>
                  onRules({ ...room.rules, [rule.key]: event.target.checked })
                }
              />
              <span>
                <span className="block font-semibold">{rule.label}</span>
                <span className="text-sm text-white/65">{rule.hint}</span>
              </span>
            </label>
          ))}
        </div>
      ) : null}

      {youAreHost ? (
        <Button
          size="lg"
          className="h-12 w-full rounded-2xl bg-[#3dcf6a] text-base font-black text-white hover:bg-[#34b85c]"
          disabled={room.players.length < 2}
          onClick={onStart}
        >
          Empezar partida
        </Button>
      ) : (
        <p className="text-center text-sm font-semibold text-white/75">
          Esperando a que el anfitrión empiece. Mínimo 2 jugadores.
        </p>
      )}
    </section>
  );
}
