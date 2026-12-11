import * as React from "react";
import { cn } from "~/lib/utils";

type ButtonTone = "primary" | "secondary" | "outline" | "ghost" | "danger";
type ButtonScale = "sm" | "md" | "lg" | "icon";

const TONE_MAP: Record<ButtonTone, string> = {
  primary:
    "bg-blue-600 text-white shadow-sm hover:bg-blue-700 active:bg-blue-800",
  secondary:
    "bg-slate-100 text-slate-900 hover:bg-slate-200 active:bg-slate-300",
  outline:
    "border border-slate-200 bg-white text-slate-800 hover:bg-slate-50 active:bg-slate-100",
  ghost: "text-slate-700 hover:bg-slate-100 active:bg-slate-200",
  danger: "bg-rose-600 text-white shadow-sm hover:bg-rose-700",
};

const SCALE_MAP: Record<ButtonScale, string> = {
  sm: "h-8 px-3 text-xs rounded-lg",
  md: "h-10 px-4 text-sm rounded-xl",
  lg: "h-12 px-6 text-base rounded-xl",
  icon: "h-9 w-9 rounded-lg p-0",
};

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonTone;
  size?: ButtonScale;
}

export function Button({
  className,
  variant = "primary",
  size = "md",
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-2 font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 disabled:pointer-events-none disabled:opacity-50",
        TONE_MAP[variant],
        SCALE_MAP[size],
        className
      )}
      {...rest}
    />
  );
}
