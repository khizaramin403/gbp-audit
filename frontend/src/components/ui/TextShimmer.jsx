import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * Text with a moving highlight, for loading messages.
 * Adapted from Motion Primitives "Text Shimmer" (MIT, https://motion-primitives.com).
 * Changes: JSX, theme colors, plain text when the user prefers reduced motion.
 */
export function TextShimmer({ children, className, duration = 2.2 }) {
  const reduceMotion = useReducedMotion();
  if (reduceMotion) return <p className={className}>{children}</p>;

  return (
    <motion.p
      className={cn(
        "bg-[length:250%_100%,auto] bg-clip-text text-transparent [background-repeat:no-repeat,padding-box]",
        className,
      )}
      style={{
        backgroundImage:
          "linear-gradient(90deg, #0000 calc(50% - 90px), var(--color-accent), #0000 calc(50% + 90px)), linear-gradient(var(--color-muted), var(--color-muted))",
      }}
      initial={{ backgroundPosition: "100% center" }}
      animate={{ backgroundPosition: "0% center" }}
      transition={{ repeat: Infinity, duration, ease: "linear" }}
    >
      {children}
    </motion.p>
  );
}
