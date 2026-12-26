import { AVATARS, isAvatarId } from "@/lib/ludo/avatars";

export type PlayerProfile = {
  playerId: string;
  name: string;
  avatarId: string;
};

const PROFILE_KEY = "ludo.profile";
const PLAYER_KEY = "ludo.playerId";
const ROOM_KEY = "ludo.lastRoom";

const listeners = new Set<() => void>();
let cachedProfile: PlayerProfile | null = null;

function emitProfile() {
  for (const listener of listeners) listener();
}

export function subscribeProfile(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getProfileSnapshot() {
  if (!cachedProfile) cachedProfile = loadProfile();
  return cachedProfile;
}

export function getServerProfileSnapshot() {
  return null;
}

function randomName() {
  const names = ["Sol", "Luna", "Rio", "Nube", "Trueno", "Brisa", "Fuego", "Hoja"];
  return names[Math.floor(Math.random() * names.length)];
}

export function createPlayerId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `p_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
}

export function loadProfile(): PlayerProfile {
  const fallback: PlayerProfile = {
    playerId: createPlayerId(),
    name: randomName(),
    avatarId: AVATARS[Math.floor(Math.random() * AVATARS.length)].id,
  };

  if (typeof window === "undefined") return fallback;

  const playerId = window.localStorage.getItem(PLAYER_KEY) || fallback.playerId;
  window.localStorage.setItem(PLAYER_KEY, playerId);

  try {
    const raw = window.localStorage.getItem(PROFILE_KEY);
    if (!raw) {
      const profile = { ...fallback, playerId };
      saveProfile(profile);
      return profile;
    }
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    return {
      playerId,
      name: sanitizeName(parsed.name) || fallback.name,
      avatarId:
        parsed.avatarId && isAvatarId(parsed.avatarId)
          ? parsed.avatarId
          : fallback.avatarId,
    };
  } catch {
    const profile = { ...fallback, playerId };
    saveProfile(profile);
    return profile;
  }
}

export function saveProfile(profile: PlayerProfile) {
  cachedProfile = profile;
  window.localStorage.setItem(PLAYER_KEY, profile.playerId);
  window.localStorage.setItem(
    PROFILE_KEY,
    JSON.stringify({ name: profile.name, avatarId: profile.avatarId }),
  );
  emitProfile();
}

export function saveLastRoom(code: string | null) {
  if (!code) {
    window.localStorage.removeItem(ROOM_KEY);
    return;
  }
  window.localStorage.setItem(ROOM_KEY, code);
}

export function loadLastRoom() {
  return window.localStorage.getItem(ROOM_KEY);
}

export function sanitizeName(value: unknown) {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, 16);
}
