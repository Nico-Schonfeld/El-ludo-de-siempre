export const CHAT_EMOJIS = ["🤣", "😈", "🤬", "😡", "😁", "👍", "🤪", "🙄"] as const;

export const EMOJI_STREAK_MIN = 6;

export const TAUNTS = [
  "¡Jaja!",
  "¡Uy!",
  "¡Qué suerte!",
  "¡Te comí!",
  "¡Casi!",
  "¡Vamos!",
  "¡Miedo!",
  "¡Otra vez!",
] as const;

export const BLOW_ACCEPT_LINE = "A ver si te doy suerte";

export const BLOW_REJECT_LINES = [
  "Volaa ni loco",
  "Ni en pedo",
  "Sopla vos que te pensas",
  "Mi suerte no la comparto",
] as const;

export function blowAskLine(needed: number, seed: number) {
  const lines = [
    `¡Soplá, así me sale el ${needed}!`,
    "Soplá, así me sale mi número.",
    `Dale, soplá que necesito el ${needed}.`,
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
