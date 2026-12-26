import {
  type Color,
  FINISH_PROGRESS,
  LAST_TRACK_PROGRESS,
  YARD_PROGRESS,
} from "./types";

export type Cell = { row: number; col: number };

export const BOARD_SIZE = 15;

export const START_INDEX: Record<Color, number> = {
  green: 1,
  yellow: 14,
  blue: 27,
  red: 40,
};

export const SAFE_INDEXES = new Set([1, 9, 14, 22, 27, 35, 40, 48]);
export const STAR_INDEXES = new Set([9, 22, 35, 48]);

export const MAIN_PATH: Cell[] = [
  { row: 6, col: 0 },
  { row: 6, col: 1 },
  { row: 6, col: 2 },
  { row: 6, col: 3 },
  { row: 6, col: 4 },
  { row: 6, col: 5 },
  { row: 5, col: 6 },
  { row: 4, col: 6 },
  { row: 3, col: 6 },
  { row: 2, col: 6 },
  { row: 1, col: 6 },
  { row: 0, col: 6 },
  { row: 0, col: 7 },
  { row: 0, col: 8 },
  { row: 1, col: 8 },
  { row: 2, col: 8 },
  { row: 3, col: 8 },
  { row: 4, col: 8 },
  { row: 5, col: 8 },
  { row: 6, col: 9 },
  { row: 6, col: 10 },
  { row: 6, col: 11 },
  { row: 6, col: 12 },
  { row: 6, col: 13 },
  { row: 6, col: 14 },
  { row: 7, col: 14 },
  { row: 8, col: 14 },
  { row: 8, col: 13 },
  { row: 8, col: 12 },
  { row: 8, col: 11 },
  { row: 8, col: 10 },
  { row: 8, col: 9 },
  { row: 9, col: 8 },
  { row: 10, col: 8 },
  { row: 11, col: 8 },
  { row: 12, col: 8 },
  { row: 13, col: 8 },
  { row: 14, col: 8 },
  { row: 14, col: 7 },
  { row: 14, col: 6 },
  { row: 13, col: 6 },
  { row: 12, col: 6 },
  { row: 11, col: 6 },
  { row: 10, col: 6 },
  { row: 9, col: 6 },
  { row: 8, col: 5 },
  { row: 8, col: 4 },
  { row: 8, col: 3 },
  { row: 8, col: 2 },
  { row: 8, col: 1 },
  { row: 8, col: 0 },
  { row: 7, col: 0 },
];

export const HOME_LANE: Record<Color, Cell[]> = {
  green: [
    { row: 7, col: 1 },
    { row: 7, col: 2 },
    { row: 7, col: 3 },
    { row: 7, col: 4 },
    { row: 7, col: 5 },
  ],
  yellow: [
    { row: 1, col: 7 },
    { row: 2, col: 7 },
    { row: 3, col: 7 },
    { row: 4, col: 7 },
    { row: 5, col: 7 },
  ],
  blue: [
    { row: 7, col: 13 },
    { row: 7, col: 12 },
    { row: 7, col: 11 },
    { row: 7, col: 10 },
    { row: 7, col: 9 },
  ],
  red: [
    { row: 13, col: 7 },
    { row: 12, col: 7 },
    { row: 11, col: 7 },
    { row: 10, col: 7 },
    { row: 9, col: 7 },
  ],
};

export const YARD_ORIGIN: Record<Color, Cell> = {
  green: { row: 0, col: 0 },
  yellow: { row: 0, col: 9 },
  red: { row: 9, col: 0 },
  blue: { row: 9, col: 9 },
};

export const YARD_SLOTS: Cell[] = [
  { row: 1, col: 1 },
  { row: 1, col: 4 },
  { row: 4, col: 1 },
  { row: 4, col: 4 },
];

export const FINISH_SLOTS: Record<Color, Cell> = {
  green: { row: 7, col: 6 },
  yellow: { row: 6, col: 7 },
  blue: { row: 7, col: 8 },
  red: { row: 8, col: 7 },
};

export function trackIndex(color: Color, progress: number): number | null {
  if (progress < 0 || progress > LAST_TRACK_PROGRESS) return null;
  return (START_INDEX[color] + progress) % MAIN_PATH.length;
}

export function cellForProgress(
  color: Color,
  progress: number,
  tokenId: number,
): Cell {
  if (progress === YARD_PROGRESS) {
    const origin = YARD_ORIGIN[color];
    const slot = YARD_SLOTS[tokenId] ?? YARD_SLOTS[0];
    return { row: origin.row + slot.row, col: origin.col + slot.col };
  }

  if (progress <= LAST_TRACK_PROGRESS) {
    const index = trackIndex(color, progress);
    return MAIN_PATH[index ?? 0];
  }

  if (progress < FINISH_PROGRESS) {
    return HOME_LANE[color][progress - 51];
  }

  return FINISH_SLOTS[color];
}

export function cellKey(cell: Cell): string {
  return `${cell.row}:${cell.col}`;
}

export function isYardCell(row: number, col: number): Color | null {
  if (row <= 5 && col <= 5) return "green";
  if (row <= 5 && col >= 9) return "yellow";
  if (row >= 9 && col <= 5) return "red";
  if (row >= 9 && col >= 9) return "blue";
  return null;
}

export function homeLaneColor(row: number, col: number): Color | null {
  for (const color of Object.keys(HOME_LANE) as Color[]) {
    if (HOME_LANE[color].some((cell) => cell.row === row && cell.col === col)) {
      return color;
    }
  }
  return null;
}

export function startColorAt(row: number, col: number): Color | null {
  for (const color of Object.keys(START_INDEX) as Color[]) {
    const cell = MAIN_PATH[START_INDEX[color]];
    if (cell.row === row && cell.col === col) return color;
  }
  return null;
}

export function isStarCell(row: number, col: number): boolean {
  return MAIN_PATH.some(
    (cell, index) =>
      STAR_INDEXES.has(index) && cell.row === row && cell.col === col,
  );
}

export function isCenterCell(row: number, col: number): boolean {
  return row >= 6 && row <= 8 && col >= 6 && col <= 8;
}
