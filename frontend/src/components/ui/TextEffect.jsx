import { motion } from "motion/react";

/**
 * Reveals text word by word. Adapted from Motion Primitives "Text Effect"
 * (MIT, https://motion-primitives.com). Changes: JSX, only the per-word blur preset.
 */
export function TextEffect({ children }) {
  return children.split(" ").map((word, index) => (
    <span key={index}>
      <motion.span
        className="inline-block"
        initial={{ opacity: 0, y: 10, filter: "blur(8px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={{ duration: 0.45, delay: index * 0.07 }}
      >
        {word}
      </motion.span>{" "}
    </span>
  ));
}
