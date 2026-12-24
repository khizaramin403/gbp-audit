import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

const VARIANTS = {
  primary: "bg-accent text-white hover:bg-accent-deep",
  secondary: "border border-field bg-white text-ink hover:border-accent hover:text-accent",
};

export function Button({ variant = "primary", icon: Icon, loading = false, className, children, ...props }) {
  const Glyph = loading ? LoaderCircle : Icon;
  return (
    <button
      type="button"
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-5 py-2.5 font-semibold whitespace-nowrap transition-colors active:translate-y-px disabled:cursor-not-allowed disabled:opacity-65",
        VARIANTS[variant],
        className,
      )}
      {...props}
    >
      {Glyph && <Glyph aria-hidden="true" className={cn("size-4.5 shrink-0", loading && "animate-spin")} />}
      {children}
    </button>
  );
}
