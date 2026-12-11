import * as React from "react";
import {
  Bot,
  Compass,
  Film,
  KeyRound,
  Layers,
  Mail,
  Music,
  Palette,
  Sparkles,
  Tv,
} from "lucide-react";
import { cn } from "~/lib/utils";

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Sparkles,
  Tv,
  Film,
  Palette,
  Layers,
  Bot,
  Music,
  Compass,
  Mail,
};

const COLOR_MAP: Record<string, string> = {
  emerald: "bg-emerald-100 text-emerald-700",
  rose: "bg-rose-100 text-rose-700",
  red: "bg-red-100 text-red-700",
  violet: "bg-violet-100 text-violet-700",
  orange: "bg-orange-100 text-orange-700",
  amber: "bg-amber-100 text-amber-700",
  green: "bg-green-100 text-green-700",
  sky: "bg-sky-100 text-sky-700",
  blue: "bg-blue-100 text-blue-700",
};

export function ServiceIcon({
  icon,
  brandColor,
  size = "md",
}: {
  icon: string;
  brandColor: string;
  size?: "sm" | "md" | "lg";
}) {
  const IconComp = ICON_MAP[icon] ?? KeyRound;
  const colorStyle = COLOR_MAP[brandColor] ?? "bg-blue-100 text-blue-700";

  const dims =
    size === "sm"
      ? "h-7 w-7 rounded-lg"
      : size === "lg"
        ? "h-11 w-11 rounded-xl"
        : "h-9 w-9 rounded-xl";

  const iconDims =
    size === "sm" ? "h-3.5 w-3.5" : size === "lg" ? "h-5 w-5" : "h-4 w-4";

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center",
        dims,
        colorStyle
      )}
    >
      <IconComp className={iconDims} />
    </span>
  );
}
