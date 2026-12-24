import { cn } from "@/lib/utils";

/**
 * Card with a soft glow that follows the pointer.
 * A small version of the React Bits "Spotlight Card" idea (https://reactbits.dev).
 */
export function SpotlightCard({ as: Component = "div", className, children, ...props }) {
  const followPointer = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--x", `${event.clientX - box.left}px`);
    event.currentTarget.style.setProperty("--y", `${event.clientY - box.top}px`);
  };

  return (
    <Component
      onPointerMove={followPointer}
      className={cn("group relative isolate overflow-hidden rounded-2xl border border-line bg-white", className)}
      {...props}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(180px_circle_at_var(--x,50%)_var(--y,50%),var(--color-accent-soft),transparent)] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
      />
      {children}
    </Component>
  );
}
