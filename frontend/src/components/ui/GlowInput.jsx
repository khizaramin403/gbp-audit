import { cn } from "@/lib/utils";

/**
 * Text input whose border lights up around the pointer.
 * Adapted from Aceternity UI "Input" (https://ui.aceternity.com). Changes: JSX, CSS variables
 * instead of motion values, a border that is visible without hover, and an error state.
 */
export function GlowInput({ invalid, className, ...props }) {
  const followPointer = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--x", `${event.clientX - box.left}px`);
    event.currentTarget.style.setProperty("--y", `${event.clientY - box.top}px`);
  };

  return (
    <div
      onPointerMove={followPointer}
      className={cn(
        "rounded-lg bg-field/60 p-px transition-colors focus-within:bg-accent focus-within:ring-3 focus-within:ring-accent/20",
        "not-focus-within:hover:bg-[radial-gradient(90px_circle_at_var(--x,50%)_var(--y,50%),var(--color-accent),color-mix(in_srgb,var(--color-field)_60%,transparent))]",
        invalid && "bg-weak focus-within:bg-weak focus-within:ring-weak/20",
      )}
    >
      <input
        className={cn("block h-9.5 w-full rounded-[7px] bg-white px-3 text-[0.9375rem] placeholder:text-[#74868b] focus:outline-none", className)}
        aria-invalid={invalid}
        {...props}
      />
    </div>
  );
}
