export const CHAT_EMOJIS = [
  "🤣",
  "😈",
  "🤬",
  "😡",
  "😁",
  "👍",
  "🤪",
  "🙄",
] as const;

export const EMOJI_STREAK_MIN = 6;

export const TAUNTS = [
  "¡Jaja qué hacé!",
  "¡Uh mirá vos!",
  "¡Qué potra!",
  "¡Te comí!",
  "¡Casi!",
  "¡Vamos de una!",
  "¡Miedo!",
  "¡Otra vez!",
] as const;

export const BLOW_ACCEPT_LINE = "A ver si te doy suerte";

export const BLOW_REJECT_LINES = [
  "Ni en pedo, loco",
  "Volaaa ni en pedo",
  "JAJAJA no.",
  "Soplá vos",
  "Mi suerte no la presto",
  "Andá a pedirle a otro",
] as const;

export function blowAskLine(needed: number, seed: number) {
  const lines = [
    `¡Soplá che así me sale el ${needed}!`,
    "Soplá loco así me sale mi número.",
    `Dale soplá que necesito el ${needed}.`,
  ];
  return lines[Math.abs(seed) % lines.length];
}

export function isBlowReject(value: string) {
  return (BLOW_REJECT_LINES as readonly string[]).includes(value);
}

export function isChatEmoji(value: string) {
  return (CHAT_EMOJIS as readonly string[]).includes(value);
}

export function isTaunt(value: string) {
  return (TAUNTS as readonly string[]).includes(value);
}

export function isBlowLine(value: string) {
  return value === BLOW_ACCEPT_LINE || isBlowReject(value);
}

export function sanitizeChatText(value: unknown) {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, 80);
}
