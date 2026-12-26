"use client";

import { AVATARS } from "@/lib/ludo/avatars";
import type { PlayerProfile } from "@/lib/profile";
import { sanitizeName } from "@/lib/profile";
import { AvatarBadge } from "./avatar-badge";

export function ProfileEditor({
  profile,
  onChange,
  onClose,
}: {
  profile: PlayerProfile;
  onChange: (profile: PlayerProfile) => void;
  onClose?: () => void;
}) {
  return (
    <section className="w-full max-w-md rounded-[28px] bg-[#10264d] p-5 text-white shadow-2xl ring-1 ring-white/10">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <AvatarBadge avatarId={profile.avatarId} size="lg" />
          <div>
            <p className="text-xs font-black tracking-[0.18em] text-[#ffd36a] uppercase">
              Tu perfil
            </p>
            <p className="text-lg font-black">{profile.name || "Jugador"}</p>
          </div>
        </div>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="grid size-9 place-items-center rounded-full bg-white/10 text-lg font-black"
            aria-label="Cerrar perfil"
          >
            ×
          </button>
        ) : null}
      </div>

      <label className="mb-4 block">
        <span className="mb-1.5 block text-sm font-semibold text-white/80">Nombre</span>
        <input
          value={profile.name}
          maxLength={16}
          onChange={(event) =>
            onChange({ ...profile, name: event.target.value.slice(0, 16) })
          }
          onBlur={() =>
            onChange({
              ...profile,
              name: sanitizeName(profile.name) || "Jugador",
            })
          }
          className="h-11 w-full rounded-2xl border border-white/15 bg-[#0b1c3d] px-4 text-white outline-none focus:border-[#ffd36a]"
          placeholder="Cómo te van a ver"
        />
      </label>

      <p className="mb-2 text-sm font-semibold text-white/80">Avatar</p>
      <div className="grid grid-cols-4 gap-2">
        {AVATARS.map((avatar) => (
          <button
            key={avatar.id}
            type="button"
            onClick={() => onChange({ ...profile, avatarId: avatar.id })}
            className={`rounded-2xl p-1 transition ${
              profile.avatarId === avatar.id
                ? "bg-[#ffd36a]/20 ring-2 ring-[#ffd36a]"
                : "bg-white/5 hover:bg-white/10"
            }`}
            aria-label={avatar.label}
          >
            <AvatarBadge avatarId={avatar.id} size="md" className="mx-auto" />
          </button>
        ))}
      </div>
      <p className="mt-3 text-xs leading-5 text-white/60">
        El nombre y el avatar se guardan en este navegador. Si recargás la
        página, seguís siendo vos y podés volver a tu sala.
      </p>
    </section>
  );
}
