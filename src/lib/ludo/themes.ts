import type { Color } from "./types";

export const BOARD_THEMES = [
  "classic",
  "future",
  "wood",
  "winter",
  "summer",
] as const;

export type BoardThemeId = (typeof BOARD_THEMES)[number];

export type BoardTheme = {
  id: BoardThemeId;
  label: string;
  hint: string;
  tableBg: string;
  tablePattern: string;
  boardShell: string;
  boardRing: string;
  path: string;
  pathLine: string;
  yardInner: string;
  star: string;
  tokenBorder: string;
  tokenShadow: string;
  tokenClass: string;
  colors: Record<Color, string>;
  preview: {
    path: string;
    yards: Record<Color, string>;
  };
};

export const THEMES: Record<BoardThemeId, BoardTheme> = {
  classic: {
    id: "classic",
    label: "Clásico",
    hint: "El tablero de siempre",
    tableBg: "#0b1c3d",
    tablePattern: "classic",
    boardShell: "#fffaf1",
    boardRing: "#f0d48a",
    path: "#fffdf8",
    pathLine: "#e6d3ad",
    yardInner: "rgba(255,255,255,0.8)",
    star: "#c48a1a",
    tokenBorder: "#ffffff",
    tokenShadow: "0 2px 0 rgba(59,42,26,0.35)",
    tokenClass: "rounded-full",
    colors: {
      green: "#2f9e44",
      yellow: "#f0b429",
      blue: "#2f6fed",
      red: "#e03131",
    },
    preview: {
      path: "#fff8ea",
      yards: {
        green: "#2f9e44",
        yellow: "#f0b429",
        blue: "#2f6fed",
        red: "#e03131",
      },
    },
  },
  future: {
    id: "future",
    label: "Futurista",
    hint: "Neón y noche",
    tableBg: "#070b1a",
    tablePattern: "future",
    boardShell: "#10182e",
    boardRing: "#4de2ff",
    path: "#17203a",
    pathLine: "#2b3c66",
    yardInner: "rgba(8,16,36,0.55)",
    star: "#7af0ff",
    tokenBorder: "#d7fbff",
    tokenShadow: "0 0 10px rgba(77,226,255,0.55)",
    tokenClass: "rounded-[22%]",
    colors: {
      green: "#3dff9a",
      yellow: "#ffe14a",
      blue: "#4dc3ff",
      red: "#ff5d8f",
    },
    preview: {
      path: "#17203a",
      yards: {
        green: "#3dff9a",
        yellow: "#ffe14a",
        blue: "#4dc3ff",
        red: "#ff5d8f",
      },
    },
  },
  wood: {
    id: "wood",
    label: "Madera",
    hint: "Mesa de roble",
    tableBg: "#3b2414",
    tablePattern: "wood",
    boardShell: "#e8c89a",
    boardRing: "#8a5a2b",
    path: "#f3e0c0",
    pathLine: "#c9a36e",
    yardInner: "rgba(255,244,224,0.72)",
    star: "#8a4b12",
    tokenBorder: "#f6e2c0",
    tokenShadow: "0 3px 0 rgba(74,42,16,0.4)",
    tokenClass: "rounded-[42%]",
    colors: {
      green: "#3d7a3a",
      yellow: "#d4a017",
      blue: "#2c5f8a",
      red: "#a33b2b",
    },
    preview: {
      path: "#f3e0c0",
      yards: {
        green: "#3d7a3a",
        yellow: "#d4a017",
        blue: "#2c5f8a",
        red: "#a33b2b",
      },
    },
  },
  winter: {
    id: "winter",
    label: "Invierno",
    hint: "Hielo y nieve",
    tableBg: "#16324a",
    tablePattern: "winter",
    boardShell: "#eef6fb",
    boardRing: "#9ec9e6",
    path: "#f7fbfe",
    pathLine: "#c5d9e8",
    yardInner: "rgba(255,255,255,0.78)",
    star: "#4d86b0",
    tokenBorder: "#ffffff",
    tokenShadow: "0 2px 0 rgba(40,80,110,0.28)",
    tokenClass: "rounded-full",
    colors: {
      green: "#3aa38a",
      yellow: "#e0c15a",
      blue: "#3d7fbf",
      red: "#d4656a",
    },
    preview: {
      path: "#f7fbfe",
      yards: {
        green: "#3aa38a",
        yellow: "#e0c15a",
        blue: "#3d7fbf",
        red: "#d4656a",
      },
    },
  },
  summer: {
    id: "summer",
    label: "Verano",
    hint: "Sol y playa",
    tableBg: "#0f6f86",
    tablePattern: "summer",
    boardShell: "#fff3d2",
    boardRing: "#ffb347",
    path: "#fffaf0",
    pathLine: "#f0d7a2",
    yardInner: "rgba(255,255,255,0.82)",
    star: "#ef8a17",
    tokenBorder: "#fff7e8",
    tokenShadow: "0 2px 0 rgba(180,90,20,0.28)",
    tokenClass: "rounded-full",
    colors: {
      green: "#2fbf71",
      yellow: "#ffc53d",
      blue: "#2f8dff",
      red: "#ff6b4a",
    },
    preview: {
      path: "#fffaf0",
      yards: {
        green: "#2fbf71",
        yellow: "#ffc53d",
        blue: "#2f8dff",
        red: "#ff6b4a",
      },
    },
  },
};

export function isBoardTheme(value: string): value is BoardThemeId {
  return (BOARD_THEMES as readonly string[]).includes(value);
}

export function getTheme(themeId: string | undefined) {
  return THEMES[themeId && isBoardTheme(themeId) ? themeId : "classic"];
}
