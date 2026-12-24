import { useEffect, useRef } from "react";
import { useReducedMotion, useSpring } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * Counts up to `value`. Adapted from Magic UI "Number Ticker" (MIT, https://magicui.design).
 * Changes: JSX, reduced-motion support, and screen readers get the final number, not the count.
 */
export function NumberTicker({ value, className }) {
  const ref = useRef(null);
  const reduceMotion = useReducedMotion();
  const spring = useSpring(0, { damping: 40, stiffness: 120 });

  useEffect(() => {
    if (reduceMotion) return undefined;
    const unsubscribe = spring.on("change", (latest) => {
      if (ref.current) ref.current.textContent = String(Math.round(latest));
    });
    spring.set(value);
    return unsubscribe;
  }, [spring, value, reduceMotion]);

  return (
    <span className={cn("tabular-nums", className)}>
      <span className="sr-only">{value}</span>
      <span ref={ref} aria-hidden="true">{reduceMotion ? value : 0}</span>
    </span>
  );
}
