import { SpotlightCard } from "@/components/ui/SpotlightCard";

export function FixCard({ item, finding }) {
  const missing = finding ? finding.max_points - finding.points : 0;
  return (
    <SpotlightCard as="li" className="p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-xl font-extrabold">{item.area}</h3>
        {missing > 0 && (
          <span className="shrink-0 rounded-full bg-accent-soft px-3 py-1 text-sm font-semibold text-accent-deep tabular-nums">
            {missing} {missing === 1 ? "point" : "points"} to gain
          </span>
        )}
      </div>
      <p className="mt-2 text-muted wrap-anywhere">{item.why_it_matters}</p>
      <ol className="mt-4 list-decimal space-y-2 pl-5 marker:font-semibold marker:text-accent">
        {item.fix_steps.map((step, index) => (
          <li key={index} className="pl-1.5 wrap-anywhere">{step}</li>
        ))}
      </ol>
    </SpotlightCard>
  );
}
