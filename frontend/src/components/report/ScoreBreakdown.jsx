import { motion } from "motion/react";
import { TONES, toneForRatio } from "@/lib/score";
import { cn } from "@/lib/utils";

export function ScoreBreakdown({ findings }) {
  return (
    <ul className="divide-y divide-line">
      {findings.map(({ area, points, max_points: max, note }, index) => {
        const ratio = max ? points / max : 0;
        return (
          <li key={area} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 py-3.5 sm:grid-cols-[8.5rem_minmax(0,1fr)_3.5rem_minmax(0,1.2fr)]">
            <span className="font-semibold">{area}</span>
            <div
              role="meter"
              aria-label={`${area} score`}
              aria-valuemin={0}
              aria-valuemax={max}
              aria-valuenow={points}
              aria-valuetext={`${points} of ${max} points`}
              className="col-span-2 row-start-2 h-2.5 overflow-hidden rounded-full bg-line sm:col-span-1 sm:row-start-auto"
            >
              <motion.div
                className={cn("h-full origin-left rounded-full", TONES[toneForRatio(ratio)].bar)}
                style={{ width: `${ratio * 100}%` }}
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.6, delay: 0.2 + index * 0.04, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>
            <span className="text-right font-semibold tabular-nums">{points}/{max}</span>
            <span className="col-span-2 text-sm text-muted sm:col-span-1">{note}</span>
          </li>
        );
      })}
    </ul>
  );
}
