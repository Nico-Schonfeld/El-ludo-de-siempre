import packageJson from "../../package.json";

export const SITE_NAME = "El ludo de siempre";
export const SITE_SHORT_NAME = "Ludo";
export const GAME_VERSION = packageJson.version;

export const SITE_TITLE = "El ludo de siempre | Ludo juego online gratis";
export const SITE_DESCRIPTION =
  "Jugá al Ludo online gratis con amigos. Creá una sala, compartí la clave y disfrutá El ludo de siempre, el clásico juego de mesa en vivo desde el celular o la computadora.";

export const SITE_KEYWORDS = [
  "ludo",
  "ludo juego",
  "juego de ludo",
  "ludo online",
  "jugar ludo",
  "ludo gratis",
  "ludo con amigos",
  "ludo en vivo",
  "el ludo de siempre",
  "juego de mesa",
  "parchís",
  "parchis online",
  "ludo multijugador",
];

export function getSiteUrl() {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  if (configured) return configured;

  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }

  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }

  return "http://localhost:3000";
}
