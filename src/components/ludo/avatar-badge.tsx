import Image from "next/image";
import { getAvatar } from "@/lib/ludo/avatars";
import { cn } from "@/lib/utils";

export function AvatarBadge({
  avatarId,
  size = "md",
  className,
}: {
  avatarId: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const avatar = getAvatar(avatarId);
  const pixels = size === "sm" ? 32 : size === "lg" ? 64 : 44;
  return (
    <span
      className={cn(
        "relative inline-flex overflow-hidden rounded-full bg-white shadow-sm ring-2 ring-white/80",
        size === "sm" && "size-8",
        size === "md" && "size-11",
        size === "lg" && "size-16",
        className,
      )}
      title={avatar.label}
    >
      <Image
        src={avatar.src}
        alt={avatar.label}
        width={pixels}
        height={pixels}
        className="size-full object-cover"
      />
    </span>
  );
}
