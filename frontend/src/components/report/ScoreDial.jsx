import { useEffect, useRef } from "react";
import { animate, stagger } from "animejs";
import { useReducedMotion } from "motion/react";
import { NumberTicker } from "@/components/ui/NumberTicker";
import { TONES } from "@/lib/score";
import { cn } from "@/lib/utils";

const TICKS = 50; // one tick per 2 points
const SWEEP = 270;

export function ScoreDial({ score, label }) {
  const ref = useRef(null);
  const reduceMotion = useReducedMotion();
  const tone = TONES[label];
  const lit = Math.round((score / 100) * TICKS);

  useEffect(() => {
    const ticks = ref.current.querySelectorAll("[data-lit]");
    if (reduceMotion || ticks.length === 0) return undefined;
    const sweep = animate(ticks, { opacity: [0, 1], duration: 250, delay: stagger(22, { start: 150 }), ease: "outQuad" });
    return () => sweep.revert();
  }, [reduceMotion, score]);

  return (
    <div className="relative mx-auto size-52 shrink-0">
      <svg ref={ref} viewBox="0 0 200 200" aria-hidden="true" className="size-full">
        {Array.from({ length: TICKS }, (_, i) => {
          const transform = `rotate(${-SWEEP / 2 + (i * SWEEP) / (TICKS - 1)} 100 100)`;
          const line = { x1: 100, x2: 100, y1: 8, y2: 26, strokeWidth: 5, strokeLinecap: "round", transform };
          return (
            <g key={i}>
              <line {...line} stroke="var(--color-panel-line)" />
              {i < lit && <line {...line} data-lit stroke={tone.stroke} />}
            </g>
          );
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <p className="font-display leading-none font-extrabold">
          <NumberTicker value={score} className="text-6xl tracking-tight" />
          <span className="text-xl text-panel-muted">/100</span>
        </p>
        <p className={cn("mt-2 rounded-full px-3.5 py-0.5 text-sm font-semibold capitalize", tone.badge)}>{label}</p>
      </div>
    </div>
  );
}
