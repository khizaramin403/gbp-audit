import { motion } from "motion/react";

/**
 * A light that travels around the parent's border. The parent must be `relative`.
 * Adapted from Magic UI "Border Beam" (MIT, https://magicui.design). Changes: JSX, fewer options.
 */
export function BorderBeam({ size = 90, duration = 5, borderWidth = 2 }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 rounded-[inherit] border-(length:--beam-width) border-transparent mask-[linear-gradient(transparent,transparent),linear-gradient(#000,#000)] mask-intersect [mask-clip:padding-box,border-box]"
      style={{ "--beam-width": `${borderWidth}px` }}
    >
      <motion.div
        className="absolute aspect-square bg-linear-to-l from-accent via-water to-transparent motion-reduce:hidden"
        style={{ width: size, offsetPath: `rect(0 auto auto 0 round ${size}px)` }}
        animate={{ offsetDistance: ["0%", "100%"] }}
        transition={{ repeat: Infinity, ease: "linear", duration }}
      />
    </div>
  );
}
