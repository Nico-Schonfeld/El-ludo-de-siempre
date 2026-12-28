"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { HiSpeakerWave, HiSpeakerXMark } from "react-icons/hi2";
import { AskBlowModal, AnswerBlowModal } from "@/components/ludo/blow-modals";
import { CambiazoModal } from "@/components/ludo/cambiazo-modal";
import { ChatDock } from "@/components/ludo/chat-dock";
import { Confetti } from "@/components/ludo/confetti";
import { EmojiBurst } from "@/components/ludo/emoji-burst";
import {
  FloatingEmojis,
  type FloatingEmoji,
} from "@/components/ludo/floating-emojis";
import { GiantDice } from "@/components/ludo/giant-dice";
import { LudoBoard } from "@/components/ludo/ludo-board";
import { PlayerSeat } from "@/components/ludo/player-seat";
import { ScorePlaque } from "@/components/ludo/score-plaque";
import { WinModal } from "@/components/ludo/win-modal";
import { Button } from "@/components/ui/button";
import { EMOJI_STREAK_MIN } from "@/lib/ludo/chat";
import { canUseTokenSwap, placeOf } from "@/lib/ludo/engine";
import { getTheme } from "@/lib/ludo/themes";
import { isHolding } from "@/lib/ludo/turn-clock";
import type {
  ChatKind,
  ChatMessage,
  GameState,
  PlayerState,
  RoomState,
} from "@/lib/ludo/types";
import { YARD_PROGRESS } from "@/lib/ludo/types";
import {
  getMutedSnapshot,
  getServerMutedSnapshot,
  getServerVolumeSnapshot,
  getVolumeSnapshot,
  playSound,
  setMuted,
  setVolume,
  startDiceSpinSound,
  stopDiceSpinSound,
  subscribeMuted,
  unlockAudio,
} from "@/lib/sounds";

function subscribePortrait(listener: () => void) {
  window.addEventListener("resize", listener);
  window.addEventListener("orientationchange", listener);
  return () => {
    window.removeEventListener("resize", listener);
    window.removeEventListener("orientationchange", listener);
  };
}

function getPortraitSnapshot() {
  return window.innerHeight > window.innerWidth && window.innerWidth < 900;
}

function visibleDice(
  game: GameState,
  rolling: boolean,
  holding: boolean,
): number | null {
  if (rolling || game.awaitingMove) return game.dice;
  if (
    (holding || game.pendingPass) &&
    game.lastRoll &&
    game.lastRoll.playerId === game.currentPlayerId
  ) {
    return game.dice;
  }
  return null;
}

function emojiStreak(messages: ChatMessage[], latest: ChatMessage) {
  if (latest.kind !== "emoji") return 0;
  let count = 0;
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index];
    if (
      message.playerId !== latest.playerId ||
      message.kind !== "emoji" ||
      message.text !== latest.text
    ) {
      break;
    }
    count += 1;
  }
  return count;
}

const OTHER_SEATS = [
  "top-3 right-2",
  "top-3 left-2",
  "right-2 bottom-[7.5rem]",
] as const;

export function PlayTable({
  room,
  youId,
  youAreHost,
  error,
  onRoll,
  onMove,
  onAgain,
  onLeave,
  onChat,
  onAskBlow,
  onBlow,
  onRefuseBlow,
  onTokenSwap,
}: {
  room: RoomState;
  youId: string;
  youAreHost: boolean;
  error?: string | null;
  onRoll: () => void;
  onMove: (tokenId: number) => void;
  onAgain: () => void;
  onLeave: () => void;
  onChat: (kind: ChatKind, text: string) => void;
  onAskBlow: (needed: number) => void;
  onBlow: () => void;
  onRefuseBlow: (text: string) => void;
  onTokenSwap: (mode: "target" | "rotate", targetId?: string) => void;
}) {
  const game = room.game;
  const [animating, setAnimating] = useState(false);
  const [rolling, setRolling] = useState(false);
  const [shake, setShake] = useState(false);
  const [emojis, setEmojis] = useState<FloatingEmoji[]>([]);
  const [burst, setBurst] = useState<{ emoji: string; key: string } | null>(null);
  const [scoreBurst, setScoreBurst] = useState(0);
  const [scoreConfetti, setScoreConfetti] = useState(false);
  const [showWin, setShowWin] = useState(false);
  const [diceReveal, setDiceReveal] = useState<{
    needed: number;
    shownDice: number;
  } | null>(null);
  const [needed, setNeeded] = useState(6);
  const [askOpen, setAskOpen] = useState(false);
  const [swapOpen, setSwapOpen] = useState(false);
  const muted = useSyncExternalStore(
    subscribeMuted,
    getMutedSnapshot,
    getServerMutedSnapshot,
  );
  const volume = useSyncExternalStore(
    subscribeMuted,
    getVolumeSnapshot,
    getServerVolumeSnapshot,
  );
  const portrait = useSyncExternalStore(subscribePortrait, getPortraitSnapshot, () => false);
  const [now, setNow] = useState(() => Date.now());
  const lastDiceKey = useRef("");
  const lastMessageId = useRef<string | null>(null);
  const lastBanterId = useRef<number | null>(null);
  const lastScoreMoveId = useRef<number | null>(null);
  const lastRitualId = useRef<number | null>(null);
  const lastRevealDice = useRef<number | null>(null);
  const boardSlotRef = useRef<HTMLDivElement | null>(null);
  const tableRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const tick = window.setInterval(() => setNow(Date.now()), 200);
    return () => window.clearInterval(tick);
  }, []);

  useEffect(() => {
    const lastRoll = game?.lastRoll;
    if (!lastRoll) return;
    const key = `${lastRoll.playerId}-${lastRoll.dice}-${lastRoll.at}`;
    if (key === lastDiceKey.current) return;
    lastDiceKey.current = key;
    setRolling(true);
    if (!diceReveal) {
      playSound("dice");
      window.setTimeout(() => playSound("result"), 520);
    }
    if (lastRoll.dice === 6) playSound("six");
    const timer = window.setTimeout(() => setRolling(false), 780);
    return () => window.clearTimeout(timer);
  }, [game?.lastRoll, diceReveal]);

  useEffect(() => {
    const latest = room.messages.at(-1);
    if (!latest || latest.id === lastMessageId.current) return;
    lastMessageId.current = latest.id;
    if (latest.kind === "emoji") {
      playSound("emoji");
      setEmojis((current) => [
        ...current,
        {
          id: latest.id,
          emoji: latest.text,
          drift: ((latest.at % 70) - 35) * 1.4,
        },
      ]);
      if (emojiStreak(room.messages, latest) >= EMOJI_STREAK_MIN) {
        playSound("burst");
        setBurst({ emoji: latest.text, key: latest.id });
      }
    } else if (latest.playerId !== youId) {
      playSound(latest.kind === "text" ? "chat" : "taunt");
    }
  }, [room.messages, youId]);

  useEffect(() => {
    if (!game?.banter || game.banter.id === lastBanterId.current) return;
    lastBanterId.current = game.banter.id;
    playSound("banter");
  }, [game?.banter]);

  useEffect(() => {
    const move = game?.lastMove;
    if (!move || move.to !== 56 || move.id === lastScoreMoveId.current) return;
    lastScoreMoveId.current = move.id;
    playSound("score");
    setScoreBurst((value) => value + 1);
    setScoreConfetti(true);
    const timer = window.setTimeout(() => setScoreConfetti(false), 2600);
    return () => window.clearTimeout(timer);
  }, [game?.lastMove]);

  useEffect(() => {
    if (game?.winnerId && !animating) {
      playSound("win");
      setShowWin(true);
    }
    if (!game?.winnerId) setShowWin(false);
  }, [game?.winnerId, animating]);

  useEffect(() => {
    const ritual = game?.luckRitual;
    if (ritual?.status === "spinning" && ritual.shownDice != null) {
      setDiceReveal({ needed: ritual.needed, shownDice: ritual.shownDice });
    }
    if (ritual?.status === "spinning") {
      startDiceSpinSound();
      return () => stopDiceSpinSound();
    }
    stopDiceSpinSound();
    if (!ritual || ritual.id === lastRitualId.current) return;
    lastRitualId.current = ritual.id;
    if (ritual.status === "waiting") playSound("blow");
  }, [game?.luckRitual]);

  useEffect(() => {
    if (game?.luckRitual?.status === "spinning" || !diceReveal) return;
    if (lastRevealDice.current !== diceReveal.shownDice) {
      lastRevealDice.current = diceReveal.shownDice;
      playSound("result");
    }
    const timer = window.setTimeout(() => setDiceReveal(null), 2200);
    return () => window.clearTimeout(timer);
  }, [game?.luckRitual, diceReveal]);

  useEffect(() => {
    const slot = boardSlotRef.current;
    const table = tableRef.current;
    if (!slot || !table) return;

    const syncBoardSize = () => {
      const board = slot.querySelector(".board-shell");
      const size = Math.floor(board?.getBoundingClientRect().width ?? 0);
      table.style.setProperty("--board-size", `${Math.max(size, 0)}px`);
    };

    syncBoardSize();
    const observer = new ResizeObserver(syncBoardSize);
    observer.observe(slot);
    const board = slot.querySelector(".board-shell");
    if (board) observer.observe(board);
    return () => observer.disconnect();
  }, [portrait, game]);

  const speeches = useMemo(() => {
    const map = new Map<string, string>();
    for (const message of room.messages) {
      if (now - message.at < 7000 && message.kind !== "emoji") {
        map.set(message.playerId, message.text);
      }
    }
    if (game?.banter && now - game.banter.at < 7200) {
      map.set(game.banter.playerId, game.banter.text);
    }
    if (game?.luckRitual?.status === "waiting") {
      map.set(
        game.luckRitual.playerId,
        `¡Soplá, así me sale el ${game.luckRitual.needed}!`,
      );
    }
    return map;
  }, [room.messages, game, now]);

  if (!game) return null;

  const currentGame = game;
  const current = currentGame.players.find((player) => player.id === currentGame.currentPlayerId);
  const you = currentGame.players.find((player) => player.id === youId) ?? null;
  const others = currentGame.players.filter((player) => player.id !== youId);
  const yourTurn = currentGame.currentPlayerId === youId;
  const winner = currentGame.players.find((player) => player.id === currentGame.winnerId);
  const ranking = (currentGame.placements ?? [])
    .map((playerId) => currentGame.players.find((player) => player.id === playerId))
    .filter((player): player is PlayerState => Boolean(player));
  const ritual = currentGame.luckRitual;
  const ritualBusy = Boolean(ritual);
  const holding = isHolding(currentGame, now) || currentGame.pendingPass;
  const canAskBlow =
    yourTurn &&
    !currentGame.awaitingMove &&
    !animating &&
    !holding &&
    room.phase === "playing" &&
    !ritualBusy &&
    Boolean(you?.tokens.some((token) => token.progress !== YARD_PROGRESS)) &&
    currentGame.blowOffered;
  const canSwap =
    yourTurn &&
    !animating &&
    !holding &&
    room.phase === "playing" &&
    !ritualBusy &&
    canUseTokenSwap(currentGame, youId, room.rules);
  const canBlow =
    Boolean(ritual?.status === "waiting") &&
    ritual?.playerId !== youId &&
    !ritual?.blowers.includes(youId);
  const asker = ritual
    ? currentGame.players.find((player) => player.id === ritual.playerId)
    : null;
  const theme = getTheme(room.boardTheme);
  const hint =
    currentGame.winnerId
      ? null
      : holding
        ? "Miren la jugada..."
        : yourTurn && currentGame.awaitingMove && !animating
          ? "Tocá la ficha marcada para mover"
          : ritual?.status === "waiting" && ritual.playerId === youId
            ? "Esperando que soplen..."
            : current && !yourTurn
              ? `Turno de ${current.name}`
              : yourTurn && canSwap
              ? "Estás en una estrella: podés hacer el cambiazo"
              : yourTurn
                ? "¡Te toca tirar!"
                : null;

  async function handleRoll() {
    await unlockAudio();
    onRoll();
  }

  function renderPlayer(
    player: PlayerState | null,
    align: "left" | "right",
    speechPlacement: "above" | "below" = "above",
  ) {
    const active = player?.id === currentGame.currentPlayerId;
    return (
      <PlayerSeat
        player={player}
        youId={youId}
        active={Boolean(active)}
        dice={visibleDice(currentGame, rolling, holding)}
        rolling={rolling}
        speech={player ? speeches.get(player.id) ?? null : null}
        canRoll={Boolean(
          active &&
            yourTurn &&
            !currentGame.awaitingMove &&
            !animating &&
            !ritualBusy &&
            !holding,
        )}
        luckArmed={Boolean(
          player &&
            active &&
            !currentGame.awaitingMove &&
            currentGame.luck?.[player.id]?.pityArmed,
        )}
        onRoll={() => void handleRoll()}
        align={align}
        compact={portrait}
        speechPlacement={speechPlacement}
        canAskBlow={Boolean(player && player.id === youId && active && canAskBlow)}
        onOpenBlow={() => setAskOpen(true)}
        canSwap={Boolean(player && player.id === youId && active && canSwap)}
        onOpenSwap={() => setSwapOpen(true)}
        rollDeadline={
          active && !currentGame.awaitingMove && !ritualBusy && !player?.isBot
            ? currentGame.rollDeadline
            : null
        }
        themeId={theme.id}
        place={player ? placeOf(currentGame, player.id) : null}
      />
    );
  }

  const board = (
    <LudoBoard
      game={currentGame}
      youId={youId}
      themeId={theme.id}
      speed={room.rules.speed ?? "normal"}
      onMove={(tokenId) => {
        if (!animating && !holding) onMove(tokenId);
      }}
      onAnimatingChange={setAnimating}
      onShake={() => {
        setShake(true);
        window.setTimeout(() => setShake(false), 320);
      }}
    />
  );

  return (
    <div
      ref={tableRef}
      className={`play-table relative h-dvh overflow-hidden text-white ${shake ? "screen-shake" : ""}`}
      style={{ background: theme.tableBg }}
      onPointerDown={() => void unlockAudio()}
    >
      <div className={`play-table-pattern play-table-${theme.tablePattern} pointer-events-none absolute inset-0`} />
      <Confetti
        active={Boolean(currentGame.winnerId) || scoreConfetti}
        burstKey={currentGame.winnerId ? 1000 + scoreBurst : scoreBurst}
      />
      <FloatingEmojis
        items={emojis}
        onDone={(id) => setEmojis((current) => current.filter((item) => item.id !== id))}
      />
      {burst ? (
        <EmojiBurst
          emoji={burst.emoji}
          burstKey={burst.key}
          onDone={() => setBurst(null)}
        />
      ) : null}
      {ritual?.status === "spinning" || diceReveal ? (
        <GiantDice
          needed={ritual?.needed ?? diceReveal?.needed ?? 6}
          shownDice={ritual?.shownDice ?? diceReveal?.shownDice ?? null}
          spinning={ritual?.status === "spinning"}
        />
      ) : null}

      <div className="relative z-10 flex h-full flex-col pt-[max(0.35rem,env(safe-area-inset-top))] pb-[max(0.35rem,env(safe-area-inset-bottom))]">
        <div className="z-20 flex items-center gap-2 px-3 py-1">
          <p className="shrink-0 text-[11px] font-black">
            {room.mode === "bot" ? "Vs Bot" : `Sala ${room.code}`}
          </p>
          <p className="min-w-0 flex-1 truncate text-[12px] font-black text-[#ffd36a] sm:text-sm">
            {winner
              ? ranking.length > 2
                ? `Top: ${ranking.map((player, index) => `${index + 1}° ${player.name}`).join(" · ")}`
                : `Ganó ${winner.name}`
              : currentGame.lastAction}
          </p>
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            className="size-8 rounded-full bg-white/10 text-white hover:bg-white/20 hover:text-white"
            onClick={() => setMuted(!muted)}
            aria-label={muted || volume === 0 ? "Activar sonido" : "Silenciar"}
          >
            {muted || volume === 0 ? <HiSpeakerXMark /> : <HiSpeakerWave />}
          </Button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={muted ? 0 : volume}
            aria-label="Volumen"
            className="volume-slider hidden w-16 sm:block"
            onChange={(event) => setVolume(Number(event.target.value))}
          />
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-8 rounded-full bg-white/10 px-3 text-xs font-black text-white hover:bg-white/20 hover:text-white"
            onClick={onLeave}
          >
            Salir
          </Button>
        </div>

        <div className="flex h-9 shrink-0 items-center justify-center px-3">
          {hint ? (
            <p className="game-toast pointer-events-none max-w-[min(90vw,320px)] rounded-full bg-black/70 px-4 py-1.5 text-center text-sm font-black text-[#ffd36a] shadow-lg">
              {hint}
            </p>
          ) : null}
        </div>

        {portrait ? (
          <div className="relative flex min-h-0 flex-1 flex-col px-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))]">
            <div className="flex min-h-[4.6rem] shrink-0 items-start justify-between gap-1">
              {others.map((player, index) => (
                <div key={player.id} className="min-w-0 flex-1">
                  {renderPlayer(player, index === others.length - 1 ? "right" : "left", "below")}
                </div>
              ))}
            </div>
            <div ref={boardSlotRef} className="play-board-slot min-h-0 flex-1 py-2">
              <div className="board-stage">
                {board}
                <ScorePlaque players={currentGame.players} />
              </div>
            </div>
            <div className="flex min-h-[5.4rem] shrink-0 items-end justify-start pb-16 pr-14">
              {renderPlayer(you, "left", "above")}
            </div>
          </div>
        ) : (
          <div className="relative min-h-0 flex-1">
            <div className="absolute inset-0 flex flex-col items-center justify-center px-[max(18vw,1.25rem)] py-3">
              <div ref={boardSlotRef} className="play-board-slot min-h-0 w-full flex-1">
                <div className="board-stage">
                  {board}
                  <ScorePlaque players={currentGame.players} />
                </div>
              </div>
            </div>

            {others.map((player, index) => (
              <div
                key={player.id}
                className={`absolute z-20 w-[min(30vw,240px)] ${OTHER_SEATS[index] ?? OTHER_SEATS[0]}`}
              >
                {renderPlayer(player, index === 0 || index === 2 ? "right" : "left")}
              </div>
            ))}

            <div className="absolute bottom-2 left-2 z-20 w-[min(34vw,260px)]">
              {renderPlayer(you, "left", "above")}
            </div>
          </div>
        )}

        {game.banter && now - game.banter.at < 7200 ? (
          <p className="banter-toast pointer-events-none absolute top-[max(5.6rem,calc(env(safe-area-inset-top)+5rem))] left-1/2 z-40 max-w-[min(92vw,420px)] -translate-x-1/2 rounded-3xl bg-[#fff4dc] px-4 py-2.5 text-center text-base font-black text-[#3b2a1a] shadow-xl ring-2 ring-[#ffd36a] sm:text-lg">
            {game.banter.text}
          </p>
        ) : null}

        {!yourTurn && room.phase === "playing" && !currentGame.winnerId ? (
          <p className="sr-only">Turno de {current?.name}</p>
        ) : null}
      </div>

      {askOpen && canAskBlow ? (
        <AskBlowModal
          needed={needed}
          onNeededChange={setNeeded}
          onConfirm={() => {
            setAskOpen(false);
            onAskBlow(needed);
          }}
          onClose={() => setAskOpen(false)}
        />
      ) : null}

      {swapOpen && canSwap ? (
        <CambiazoModal
          rivals={currentGame.players.filter(
            (player) =>
              player.id !== youId &&
              !(currentGame.placements ?? []).includes(player.id),
          )}
          canRotate={currentGame.players.length > 2}
          onSwap={(targetId) => {
            setSwapOpen(false);
            onTokenSwap("target", targetId);
          }}
          onRotate={() => {
            setSwapOpen(false);
            onTokenSwap("rotate");
          }}
          onClose={() => setSwapOpen(false)}
        />
      ) : null}

      {canBlow && asker && ritual ? (
        <AnswerBlowModal
          askerName={asker.name}
          needed={ritual.needed}
          onAccept={() => {
            playSound("blow");
            onBlow();
          }}
          onReject={(text) => onRefuseBlow(text)}
        />
      ) : null}

      {showWin && winner ? (
        <WinModal
          winner={winner}
          ranking={ranking.length > 0 ? ranking : [winner]}
          youAreHost={youAreHost}
          againLabel={room.mode === "bot" ? "Jugar de nuevo" : "Volver a la sala"}
          onAgain={onAgain}
        />
      ) : null}

      <ChatDock
        messages={room.messages}
        error={error}
        onSend={(kind, text) => {
          playSound(kind === "text" ? "chat" : kind === "emoji" ? "emoji" : "taunt");
          onChat(kind, text);
        }}
      />
    </div>
  );
}