import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

const VARIANTS = {
  primary: {
    outer: "bg-linear-to-b from-[#4a9db0] to-accent-deep shadow-sm shadow-accent-deep/30",
    inner: "bg-linear-to-b from-[#0f7488] to-accent-deep text-white group-hover/button:from-accent-deep",
  },
  light: {
    outer: "bg-linear-to-b from-white to-[#bcd6db]",
    inner: "bg-linear-to-b from-white to-[#e4f1f3] text-ink group-hover/button:to-white",
  },
  danger: { outer: "bg-weak", inner: "bg-weak text-white group-hover/button:bg-[#8f1d17]" },
  ghost: { outer: "", inner: "text-accent group-hover/button:bg-accent-soft" },
  ghostDark: { outer: "bg-panel-line", inner: "bg-panel text-white group-hover/button:bg-panel-line" },
};

/**
 * Button with a fine two-layer gradient edge. Adapted from Cult UI "Texture Button"
 * (https://www.cult-ui.com). Changes: JSX, theme colors, loading state, no extra dependencies.
 */
export function Button({ variant = "primary", icon: Icon, loading = false, className, children, ...props }) {
  const Glyph = loading ? LoaderCircle : Icon;
  const { outer, inner } = VARIANTS[variant];
  return (
    <button
      type="button"
      className={cn(
        "group/button inline-flex min-h-10 rounded-[10px] p-px transition-transform active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70",
        outer,
        className,
      )}
      {...props}
    >
      <span className={cn("flex w-full items-center justify-center gap-2 rounded-[9px] px-4 py-2 text-[0.9375rem] font-semibold whitespace-nowrap transition-colors", inner)}>
        {Glyph && <Glyph aria-hidden="true" className={cn("size-4 shrink-0", loading && "animate-spin")} />}
        {children}
      </span>
    </button>
  );
}
