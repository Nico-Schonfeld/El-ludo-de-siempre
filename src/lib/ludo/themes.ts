import type { Color } from "./types";

export const BOARD_THEMES = [
  "classic",
  "future",
  "wood",
  "winter",
  "summer",
  "candy",
  "jungle",
  "galaxy",
  "desert",
  "ocean",
  "retro",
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
  starFill: string;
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
    star: "#9a5b00",
    starFill: "#ffe08a",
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
    star: "#041018",
    starFill: "#7af0ff",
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
    star: "#5a2e08",
    starFill: "#f0c36a",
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
    star: "#1d4e73",
    starFill: "#b9e3ff",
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
    star: "#9a3f00",
    starFill: "#ffd27a",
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
  candy: {
    id: "candy",
    label: "Dulce",
    hint: "Caramelos y algodón",
    tableBg: "#5b1d4a",
    tablePattern: "candy",
    boardShell: "#ffe6f4",
    boardRing: "#ff8ad4",
    path: "#fff5fb",
    pathLine: "#f3bdd8",
    yardInner: "rgba(255,255,255,0.78)",
    star: "#8a1458",
    starFill: "#ffd0ea",
    tokenBorder: "#ffffff",
    tokenShadow: "0 2px 0 rgba(120,30,80,0.28)",
    tokenClass: "rounded-full",
    colors: {
      green: "#3ecf8e",
      yellow: "#ffd166",
      blue: "#6c8cff",
      red: "#ff5d8f",
    },
    preview: {
      path: "#fff5fb",
      yards: {
        green: "#3ecf8e",
        yellow: "#ffd166",
        blue: "#6c8cff",
        red: "#ff5d8f",
      },
    },
  },
  jungle: {
    id: "jungle",
    label: "Selva",
    hint: "Hojas y humedad",
    tableBg: "#12351f",
    tablePattern: "jungle",
    boardShell: "#e7f3d8",
    boardRing: "#7cb342",
    path: "#f4faea",
    pathLine: "#c5d9a4",
    yardInner: "rgba(255,255,255,0.72)",
    star: "#2f4d12",
    starFill: "#d4ef8a",
    tokenBorder: "#f4ffe4",
    tokenShadow: "0 2px 0 rgba(30,60,20,0.32)",
    tokenClass: "rounded-full",
    colors: {
      green: "#2e8b3a",
      yellow: "#d4b02a",
      blue: "#2f7d8a",
      red: "#c4472f",
    },
    preview: {
      path: "#f4faea",
      yards: {
        green: "#2e8b3a",
        yellow: "#d4b02a",
        blue: "#2f7d8a",
        red: "#c4472f",
      },
    },
  },
  galaxy: {
    id: "galaxy",
    label: "Galaxia",
    hint: "Estrellas y vacío",
    tableBg: "#090616",
    tablePattern: "galaxy",
    boardShell: "#16122b",
    boardRing: "#c9a6ff",
    path: "#221c3d",
    pathLine: "#3b3360",
    yardInner: "rgba(12,8,28,0.55)",
    star: "#1a1030",
    starFill: "#f0d48a",
    tokenBorder: "#f4e9ff",
    tokenShadow: "0 0 10px rgba(201,166,255,0.45)",
    tokenClass: "rounded-full",
    colors: {
      green: "#5dffb0",
      yellow: "#ffe27a",
      blue: "#7aa7ff",
      red: "#ff7aa2",
    },
    preview: {
      path: "#221c3d",
      yards: {
        green: "#5dffb0",
        yellow: "#ffe27a",
        blue: "#7aa7ff",
        red: "#ff7aa2",
      },
    },
  },
  desert: {
    id: "desert",
    label: "Desierto",
    hint: "Arena y atardecer",
    tableBg: "#6b3a1f",
    tablePattern: "desert",
    boardShell: "#f6e2c0",
    boardRing: "#d0892b",
    path: "#fff4de",
    pathLine: "#e0c08a",
    yardInner: "rgba(255,248,232,0.78)",
    star: "#8a3d08",
    starFill: "#ffcc80",
    tokenBorder: "#fff6e4",
    tokenShadow: "0 2px 0 rgba(110,60,20,0.3)",
    tokenClass: "rounded-full",
    colors: {
      green: "#5a8f3a",
      yellow: "#e0a020",
      blue: "#3d6f9a",
      red: "#c4512c",
    },
    preview: {
      path: "#fff4de",
      yards: {
        green: "#5a8f3a",
        yellow: "#e0a020",
        blue: "#3d6f9a",
        red: "#c4512c",
      },
    },
  },
  ocean: {
    id: "ocean",
    label: "Océano",
    hint: "Agua profunda",
    tableBg: "#063447",
    tablePattern: "ocean",
    boardShell: "#d9f3fb",
    boardRing: "#3db8d4",
    path: "#f2fbfe",
    pathLine: "#b7dce8",
    yardInner: "rgba(255,255,255,0.78)",
    star: "#0b4d66",
    starFill: "#9ee7f5",
    tokenBorder: "#ffffff",
    tokenShadow: "0 2px 0 rgba(10,60,80,0.28)",
    tokenClass: "rounded-full",
    colors: {
      green: "#1fa37a",
      yellow: "#e8c14a",
      blue: "#1f7fbf",
      red: "#e05a4f",
    },
    preview: {
      path: "#f2fbfe",
      yards: {
        green: "#1fa37a",
        yellow: "#e8c14a",
        blue: "#1f7fbf",
        red: "#e05a4f",
      },
    },
  },
  retro: {
    id: "retro",
    label: "Retro",
    hint: "Arcade de los 80",
    tableBg: "#1a1028",
    tablePattern: "retro",
    boardShell: "#2a1840",
    boardRing: "#ff4fd8",
    path: "#241536",
    pathLine: "#4a2d68",
    yardInner: "rgba(20,10,32,0.55)",
    star: "#2a1840",
    starFill: "#ffe14a",
    tokenBorder: "#fff4ff",
    tokenShadow: "0 0 8px rgba(255,79,216,0.45)",
    tokenClass: "rounded-[18%]",
    colors: {
      green: "#39ff14",
      yellow: "#ffe14a",
      blue: "#00e5ff",
      red: "#ff4fd8",
    },
    preview: {
      path: "#241536",
      yards: {
        green: "#39ff14",
        yellow: "#ffe14a",
        blue: "#00e5ff",
        red: "#ff4fd8",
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
