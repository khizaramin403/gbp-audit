import { useId, useState } from "react";
import { AnimatePresence, motion } from "motion/react";

/**
 * List whose hover highlight glides from row to row. Adapted from Motion Primitives
 * "Animated Background" (MIT, https://motion-primitives.com). Changes: JSX, hover only, list markup.
 */
export function HighlightList({ items, getKey, renderItem, className }) {
  const id = useId();
  const [active, setActive] = useState(null);

  return (
    <ul className={className} onPointerLeave={() => setActive(null)}>
      {items.map((item, index) => {
        const key = getKey(item);
        return (
          <li key={key} className="relative isolate" onPointerEnter={() => setActive(key)}>
            <AnimatePresence>
              {active === key && (
                <motion.div
                  layoutId={id}
                  aria-hidden="true"
                  className="absolute inset-0 -z-10 rounded-lg bg-page"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ type: "spring", bounce: 0.1, duration: 0.35 }}
                />
              )}
            </AnimatePresence>
            {renderItem(item, index)}
          </li>
        );
      })}
    </ul>
  );
}
