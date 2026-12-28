export const COLORS = ["green", "yellow", "blue", "red"] as const;

export type Color = (typeof COLORS)[number];

export type RoomPhase = "lobby" | "playing" | "finished";

export type RoomMode = "friends" | "bot";

export type GameSpeed = "normal" | "fast";

export type GameRules = {
  extraTurnOnSix: boolean;
  extraTurnOnCapture: boolean;
  safeSquares: boolean;
  barriers: boolean;
  threeSixesForfeit: boolean;
  tokenSwap: boolean;
  speed: GameSpeed;
};

export type TokenState = {
  id: number;
  progress: number;
};

export type PlayerState = {
  id: string;
  name: string;
  avatarId: string;
  color: Color;
  connected: boolean;
  tokens: TokenState[];
  isBot?: boolean;
};

export type CapturedToken = {
  playerId: string;
  tokenId: number;
  from: number;
};

export type LastMove = {
  id: number;
  playerId: string;
  tokenId: number;
  from: number;
  to: number;
  captured: CapturedToken[];
};

export type PlayerLuck = {
  rollsWithoutSix: number;
  pityArmed: boolean;
};

export type LastRoll = {
  playerId: string;
  dice: number;
  pityUsed: boolean;
  at: number;
};

export type BanterKind =
  | "capture"
  | "needSix"
  | "nearWin"
  | "six"
  | "captured"
  | "luck"
  | "win";

export type BanterEvent = {
  id: number;
  playerId: string;
  kind: BanterKind;
  text: string;
  at: number;
  moveId: number | null;
};

export type LuckRitual = {
  id: number;
  playerId: string;
  needed: number;
  blowers: string[];
  status: "waiting" | "spinning";
  shownDice: number | null;
  at: number;
};

export type TokenSwapMode = "target" | "rotate";

export type LastSwap = {
  id: number;
  playerId: string;
  mode: TokenSwapMode;
  targetId: string | null;
  at: number;
};

export type GameState = {
  players: PlayerState[];
  currentPlayerId: string;
  dice: number | null;
  consecutiveSixes: number;
  awaitingMove: boolean;
  winnerId: string | null;
  placements: string[];
  lastAction: string;
  movableTokenIds: number[];
  lastMove: LastMove | null;
  lastSwap: LastSwap | null;
  swapUsed: Record<string, boolean>;
  luck: Record<string, PlayerLuck>;
  lastRoll: LastRoll | null;
  banter: BanterEvent | null;
  luckRitual: LuckRitual | null;
  rollDeadline: number | null;
  blowOffered: boolean;
  holdUntil: number | null;
  pendingPass: boolean;
};

export const PITY_THRESHOLD = 5;

export type ChatKind = "text" | "emoji" | "taunt";

export type ChatMessage = {
  id: string;
  playerId: string;
  name: string;
  avatarId: string;
  kind: ChatKind;
  text: string;
  at: number;
};

export type RoomState = {
  code: string;
  hostId: string;
  phase: RoomPhase;
  mode: RoomMode;
  rules: GameRules;
  boardTheme: string;
  players: PlayerState[];
  game: GameState | null;
  messages: ChatMessage[];
};

export const DEFAULT_RULES: GameRules = {
  extraTurnOnSix: true,
  extraTurnOnCapture: true,
  safeSquares: true,
  barriers: false,
  threeSixesForfeit: true,
  tokenSwap: false,
  speed: "normal",
};

export const COLOR_LABEL: Record<Color, string> = {
  green: "Verde",
  yellow: "Amarillo",
  blue: "Azul",
  red: "Rojo",
};

export const COLOR_HEX: Record<Color, string> = {
  green: "#2f9e44",
  yellow: "#f0b429",
  blue: "#2f6fed",
  red: "#e03131",
};

export const YARD_PROGRESS = -1;
export const START_PROGRESS = 0;
export const LAST_TRACK_PROGRESS = 50;
export const FIRST_HOME_PROGRESS = 51;
export const LAST_HOME_PROGRESS = 55;
export const FINISH_PROGRESS = 56;
