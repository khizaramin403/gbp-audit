// Tailwind needs whole class names in the source, so each tone lists its own.
export const TONES = {
  weak: { badge: "bg-weak-soft text-weak", bar: "bg-weak", stroke: "var(--color-weak)" },
  average: { badge: "bg-average-soft text-average", bar: "bg-average-mark", stroke: "var(--color-average-mark)" },
  strong: { badge: "bg-strong-soft text-strong", bar: "bg-strong-mark", stroke: "var(--color-strong-mark)" },
};

/** Same cut-offs as the bars in the PDF, so both reports show the same colors. */
export function toneForRatio(ratio) {
  if (ratio >= 0.8) return "strong";
  return ratio >= 0.5 ? "average" : "weak";
}
