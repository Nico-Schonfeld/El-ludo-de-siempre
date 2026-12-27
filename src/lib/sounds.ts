export type CaptureSound =
  | "captureSlam"
  | "captureSpin"
  | "captureBurst"
  | "captureYeet";

type SoundName =
  | "dice"
  | "result"
  | "hop"
  | "leave"
  | "six"
  | "capture"
  | "captureSlam"
  | "captureSpin"
  | "captureBurst"
  | "captureYeet"
  | "impact"
  | "returnYard"
  | "home"
  | "win"
  | "chat"
  | "chatOpen"
  | "chatClose"
  | "taunt"
  | "banter"
  | "emoji"
  | "burst"
  | "blow"
  | "score"
  | "spin"
  | "turn";

const MUTE_KEY = "ludo.muted";
const VOLUME_KEY = "ludo.volume";

let context: AudioContext | null = null;
let master: GainNode | null = null;
let muted = false;
let volume = 0.7;
const muteListeners = new Set<() => void>();
const lastPlayed = new Map<SoundName, number>();
let spinTimer: number | null = null;

const MIN_GAP: Partial<Record<SoundName, number>> = {
  hop: 70,
  dice: 180,
  chat: 120,
  emoji: 80,
  banter: 200,
  spin: 70,
};

function getContext() {
  if (typeof window === "undefined") return null;
  if (!context) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
    master = context.createGain();
    master.gain.value = muted ? 0 : volume;
    master.connect(context.destination);
  }
  return context;
}

function applyGain() {
  if (!master || !context) return;
  master.gain.setTargetAtTime(muted ? 0 : volume, context.currentTime, 0.02);
}

export function loadMuted() {
  if (typeof window === "undefined") return false;
  muted = window.localStorage.getItem(MUTE_KEY) === "1";
  return muted;
}

export function loadVolume() {
  if (typeof window === "undefined") return 0.7;
  const stored = window.localStorage.getItem(VOLUME_KEY);
  if (stored == null) {
    volume = 0.7;
    return volume;
  }
  const raw = Number(stored);
  volume = Number.isFinite(raw) ? Math.min(1, Math.max(0, raw)) : 0.7;
  return volume;
}

export function setMuted(next: boolean) {
  muted = next;
  window.localStorage.setItem(MUTE_KEY, next ? "1" : "0");
  applyGain();
  for (const listener of muteListeners) listener();
}

export function setVolume(next: number) {
  volume = Math.min(1, Math.max(0, next));
  window.localStorage.setItem(VOLUME_KEY, String(volume));
  if (volume > 0 && muted) {
    muted = false;
    window.localStorage.setItem(MUTE_KEY, "0");
  }
  applyGain();
  for (const listener of muteListeners) listener();
}

export function isMuted() {
  return muted;
}

export function subscribeMuted(listener: () => void) {
  muteListeners.add(listener);
  return () => {
    muteListeners.delete(listener);
  };
}

export function getMutedSnapshot() {
  return loadMuted();
}

export function getServerMutedSnapshot() {
  return false;
}

export function getVolumeSnapshot() {
  return loadVolume();
}

export function getServerVolumeSnapshot() {
  return 0.7;
}

export async function unlockAudio() {
  const ctx = getContext();
  if (ctx?.state === "suspended") {
    await ctx.resume();
  }
}

export function startDiceSpinSound() {
  stopDiceSpinSound();
  playSound("spin");
  spinTimer = window.setInterval(() => playSound("spin"), 110);
}

export function stopDiceSpinSound() {
  if (spinTimer == null) return;
  window.clearInterval(spinTimer);
  spinTimer = null;
}

function tone(
  ctx: AudioContext,
  frequency: number,
  duration: number,
  type: OscillatorType,
  gainValue: number,
  delay = 0,
) {
  if (!master) return;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0.0001, ctx.currentTime + delay);
  gain.gain.exponentialRampToValueAtTime(
    gainValue,
    ctx.currentTime + delay + 0.02,
  );
  gain.gain.exponentialRampToValueAtTime(
    0.0001,
    ctx.currentTime + delay + duration,
  );
  oscillator.connect(gain);
  gain.connect(master);
  oscillator.start(ctx.currentTime + delay);
  oscillator.stop(ctx.currentTime + delay + duration + 0.02);
}

export function playSound(name: SoundName) {
  if (muted || volume <= 0) return;
  const ctx = getContext();
  if (!ctx) return;
  void unlockAudio();

  const now = performance.now();
  const gap = MIN_GAP[name] ?? 40;
  if (now - (lastPlayed.get(name) ?? 0) < gap) return;
  lastPlayed.set(name, now);

  if (name === "dice") {
    for (let i = 0; i < 6; i += 1) {
      tone(ctx, 180 + Math.random() * 220, 0.06, "square", 0.035, i * 0.05);
    }
    return;
  }
  if (name === "result") {
    tone(ctx, 640, 0.08, "triangle", 0.05);
    tone(ctx, 820, 0.1, "triangle", 0.04, 0.06);
    return;
  }
  if (name === "hop") {
    tone(ctx, 520, 0.08, "triangle", 0.05);
    tone(ctx, 740, 0.07, "triangle", 0.035, 0.04);
    return;
  }
  if (name === "leave") {
    tone(ctx, 392, 0.1, "sine", 0.05);
    tone(ctx, 523, 0.12, "sine", 0.05, 0.08);
    tone(ctx, 659, 0.14, "sine", 0.05, 0.16);
    return;
  }
  if (name === "six") {
    tone(ctx, 523, 0.12, "sine", 0.06);
    tone(ctx, 659, 0.12, "sine", 0.06, 0.1);
    tone(ctx, 784, 0.16, "sine", 0.07, 0.2);
    return;
  }
  if (name === "capture" || name === "captureSlam") {
    tone(ctx, 420, 0.12, "sawtooth", 0.045);
    tone(ctx, 220, 0.18, "sawtooth", 0.045, 0.08);
    tone(ctx, 110, 0.2, "square", 0.04, 0.12);
    return;
  }
  if (name === "captureSpin") {
    tone(ctx, 520, 0.08, "triangle", 0.04);
    tone(ctx, 390, 0.08, "triangle", 0.04, 0.07);
    tone(ctx, 260, 0.12, "sawtooth", 0.045, 0.14);
    tone(ctx, 160, 0.16, "sawtooth", 0.04, 0.22);
    return;
  }
  if (name === "captureBurst") {
    tone(ctx, 180, 0.08, "square", 0.05);
    tone(ctx, 720, 0.1, "triangle", 0.04, 0.04);
    tone(ctx, 240, 0.18, "sawtooth", 0.045, 0.1);
    return;
  }
  if (name === "captureYeet") {
    tone(ctx, 300, 0.08, "sine", 0.045);
    tone(ctx, 480, 0.1, "sine", 0.04, 0.06);
    tone(ctx, 180, 0.2, "triangle", 0.05, 0.14);
    return;
  }
  if (name === "impact") {
    tone(ctx, 140, 0.16, "square", 0.06);
    tone(ctx, 90, 0.22, "sawtooth", 0.04, 0.04);
    return;
  }
  if (name === "returnYard") {
    tone(ctx, 480, 0.1, "triangle", 0.045);
    tone(ctx, 300, 0.16, "triangle", 0.04, 0.1);
    tone(ctx, 220, 0.18, "sine", 0.035, 0.22);
    return;
  }
  if (name === "home") {
    tone(ctx, 660, 0.1, "sine", 0.055);
    tone(ctx, 880, 0.16, "sine", 0.055, 0.1);
    return;
  }
  if (name === "win") {
    tone(ctx, 523, 0.14, "triangle", 0.06);
    tone(ctx, 659, 0.14, "triangle", 0.06, 0.12);
    tone(ctx, 784, 0.14, "triangle", 0.06, 0.24);
    tone(ctx, 1046, 0.28, "triangle", 0.07, 0.36);
    return;
  }
  if (name === "chat" || name === "chatOpen") {
    tone(ctx, 880, 0.08, "sine", 0.035);
    return;
  }
  if (name === "chatClose") {
    tone(ctx, 520, 0.08, "sine", 0.03);
    return;
  }
  if (name === "taunt" || name === "banter") {
    tone(ctx, 300, 0.1, "square", 0.03);
    tone(ctx, 480, 0.12, "square", 0.03, 0.08);
    return;
  }
  if (name === "emoji") {
    tone(ctx, 760, 0.08, "sine", 0.04);
    tone(ctx, 980, 0.1, "sine", 0.03, 0.07);
    return;
  }
  if (name === "burst") {
    tone(ctx, 420, 0.1, "triangle", 0.05);
    tone(ctx, 640, 0.12, "triangle", 0.05, 0.08);
    tone(ctx, 880, 0.16, "sine", 0.055, 0.16);
    return;
  }
  if (name === "blow") {
    tone(ctx, 240, 0.18, "sine", 0.04);
    tone(ctx, 180, 0.22, "triangle", 0.03, 0.08);
    return;
  }
  if (name === "spin") {
    tone(ctx, 160 + Math.random() * 90, 0.05, "square", 0.028);
    tone(ctx, 420 + Math.random() * 80, 0.04, "triangle", 0.018, 0.02);
    return;
  }
  if (name === "score") {
    tone(ctx, 587, 0.1, "sine", 0.055);
    tone(ctx, 740, 0.12, "sine", 0.055, 0.09);
    tone(ctx, 988, 0.18, "sine", 0.06, 0.18);
    return;
  }
  tone(ctx, 600, 0.1, "sine", 0.045);
}

declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext;
  }
}
