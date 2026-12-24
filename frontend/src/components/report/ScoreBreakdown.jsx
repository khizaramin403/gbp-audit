import { motion } from "motion/react";
import { HighlightList } from "@/components/ui/HighlightList";
import { TONES, toneForRatio } from "@/lib/score";
import { cn } from "@/lib/utils";

function Row({ finding, index }) {
  const { area, points, max_points: max, note } = finding;
  const ratio = max ? points / max : 0;
  return (
    <div className="px-3 py-2.5">
      <div className="flex items-baseline justify-between gap-3 text-[0.9375rem]">
        <span className="font-semibold">{area}</span>
        <span className="font-semibold tabular-nums">{points}/{max}</span>
      </div>
      <div
        role="meter"
        aria-label={`${area} score`}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={points}
        aria-valuetext={`${points} of ${max} points`}
        className="my-1.5 h-1.5 overflow-hidden rounded-full bg-line"
      >
        <motion.div
          className={cn("h-full origin-left rounded-full", TONES[toneForRatio(ratio)].bar)}
          style={{ width: `${ratio * 100}%` }}
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.6, delay: 0.2 + index * 0.04, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>
      <p className="text-[0.8125rem] text-muted">{note}</p>
    </div>
  );
}

export function ScoreBreakdown({ findings }) {
  return (
    <HighlightList
      className="-mx-3 sm:max-lg:grid sm:max-lg:grid-cols-2 sm:max-lg:gap-x-6"
      items={findings}
      getKey={(finding) => finding.area}
      renderItem={(finding, index) => <Row finding={finding} index={index} />}
    />
  );
}
