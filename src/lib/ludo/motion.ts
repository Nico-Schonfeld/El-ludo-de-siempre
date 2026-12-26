import { cellForProgress, type Cell } from "./board";
import type { Color } from "./types";
import { YARD_PROGRESS } from "./types";

export function pathBetween(
  color: Color,
  tokenId: number,
  from: number,
  to: number,
): Cell[] {
  if (from === to) return [cellForProgress(color, to, tokenId)];

  if (to === YARD_PROGRESS) {
    return [
      cellForProgress(color, from, tokenId),
      cellForProgress(color, YARD_PROGRESS, tokenId),
    ];
  }

  const cells: Cell[] = [cellForProgress(color, from, tokenId)];
  const start = from === YARD_PROGRESS ? 0 : from + 1;
  for (let progress = start; progress <= to; progress += 1) {
    cells.push(cellForProgress(color, progress, tokenId));
  }
  return cells;
}

export function cellPercent(cell: Cell) {
  return {
    left: ((cell.col + 0.5) / 15) * 100,
    top: ((cell.row + 0.5) / 15) * 100,
  };
}
