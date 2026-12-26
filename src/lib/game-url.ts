export function getGameServerUrl() {
  if (process.env.NEXT_PUBLIC_GAME_URL) {
    return process.env.NEXT_PUBLIC_GAME_URL;
  }

  if (typeof window === "undefined") {
    return "http://localhost:3001";
  }

  const protocol = window.location.protocol === "https:" ? "https:" : "http:";
  return `${protocol}//${window.location.hostname}:3001`;
}
