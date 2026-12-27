import { cn } from "@/lib/utils";

export function TokenPiece({
  color,
  border,
  shadow,
  className,
}: {
  color: string;
  border: string;
  shadow: string;
  className?: string;
}) {
  return (
    <span
      className={cn("token-piece", className)}
      style={{
        ["--token-color" as string]: color,
        ["--token-border" as string]: border,
        ["--token-shadow" as string]: shadow,
      }}
    />
  );
}
