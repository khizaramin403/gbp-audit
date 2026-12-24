import { useEffect, useRef } from "react";
import { animate, stagger, svg } from "animejs";
import { useInView, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

const MAIN_ROADS = [
  "M-20 210 C 160 190 250 120 420 130 S 700 210 940 120",
  "M300 -20 C 320 90 380 180 360 340",
  "M640 -20 C 620 80 690 190 660 340",
];
const SIDE_ROADS = [
  "M-20 70 L 310 40", "M120 -20 L 170 340", "M325 60 L 640 40", "M480 -20 L 500 340",
  "M365 250 L 670 260", "M650 60 L 940 20", "M790 -20 L 800 340", "M670 250 L 940 240",
];

/** Decorative street map. When it scrolls into view the roads draw in, then the pin drops. */
export function StreetMap({ className }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (reduceMotion || !inView) return undefined;
    const roads = animate(svg.createDrawable(ref.current.querySelectorAll("[data-road]")), {
      draw: ["0 0", "0 1"],
      duration: 1100,
      delay: stagger(60),
      ease: "inOutQuad",
    });
    const pin = animate(ref.current.querySelector("[data-pin]"), {
      translateY: [-60, 0],
      opacity: [0, 1],
      duration: 650,
      delay: 900,
      ease: "outBounce",
    });
    return () => {
      roads.revert();
      pin.revert();
    };
  }, [reduceMotion, inView]);

  return (
    <svg
      ref={ref}
      aria-hidden="true"
      viewBox="0 0 920 320"
      preserveAspectRatio="xMaxYMid slice"
      className={cn("size-full", className)}
    >
      <path d="M700 340 C 720 280 800 290 850 250 S 900 170 960 180 V 340 Z" fill="var(--color-water)" />
      <path d="M512 150 Q 580 172 640 180 L 648 244 L 508 238 Z" fill="var(--color-park)" />
      <path d="M182 52 L 296 44 L 322 130 L 200 172 Z" fill="var(--color-park)" />
      <g fill="none" stroke="#fff" strokeLinecap="round">
        {SIDE_ROADS.map((d) => <path key={d} data-road d={d} strokeWidth="6" />)}
        {MAIN_ROADS.map((d) => <path key={d} data-road d={d} strokeWidth="15" />)}
      </g>
      <g transform="translate(654 158)" className="max-sm:hidden">
        <ellipse rx="13" ry="4.5" fill="var(--color-ink)" opacity=".22" />
        <g data-pin>
          <path d="M0 0 C -8 -14 -27 -30 -27 -49 A 27 27 0 1 1 27 -49 C 27 -30 8 -14 0 0 Z" fill="var(--color-accent)" />
          <path d="m-11 -49 8 8 15 -16" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </g>
    </svg>
  );
}
