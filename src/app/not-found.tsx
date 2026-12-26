import Link from "next/link";
import { SITE_NAME } from "@/lib/site";

export default function NotFound() {
  return (
    <main className="home-menu grid min-h-dvh place-items-center px-4 text-center text-white">
      <div className="max-w-md">
        <p className="text-xs font-black tracking-[0.28em] text-[#ffd36a] uppercase">
          {SITE_NAME}
        </p>
        <h1 className="mt-2 text-4xl font-black">Esta sala no existe</h1>
        <p className="mt-3 text-sm font-semibold text-white/70">
          Volvé al menú para crear una partida o unirte con una clave.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex h-12 items-center justify-center rounded-2xl bg-[#1aa7c9] px-6 text-base font-black text-white"
        >
          Ir al inicio
        </Link>
      </div>
    </main>
  );
}
