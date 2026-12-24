import { Check, Minus, Star } from "lucide-react";
import { FIELDS } from "@/config/profileForm";
import { validateField } from "@/lib/validation";
import { cn } from "@/lib/utils";

const FIELD = Object.fromEntries(FIELDS.map((field) => [field.name, field]));
const CHECKS = FIELDS.filter((field) => field.type === "boolean");

function Stars({ rating }) {
  return (
    <span aria-hidden="true" className="relative inline-flex">
      <span className="flex text-line">
        {[1, 2, 3, 4, 5].map((n) => <Star key={n} className="size-4 fill-current" />)}
      </span>
      <span className="absolute inset-0 flex overflow-hidden text-average-mark" style={{ width: `${(rating / 5) * 100}%` }}>
        {[1, 2, 3, 4, 5].map((n) => <Star key={n} className="size-4 shrink-0 fill-current" />)}
      </span>
    </span>
  );
}

/** Echoes the entered values so they can be compared with the real listing at a glance. */
export function ProfilePreview({ values }) {
  const valid = (name) => values[name].trim() !== "" && !validateField(FIELD[name], values[name]);
  const place = [values.category, values.city].map((text) => text.trim()).filter(Boolean).join(" in ");

  return (
    <aside aria-label="Profile preview" className="sticky top-5 rounded-2xl border border-line bg-white p-6 shadow-xl shadow-panel/8 max-lg:hidden">
      <p className="font-display text-xl leading-tight font-extrabold wrap-anywhere">
        {values.business_name.trim() || "Your profile preview"}
      </p>
      <p className="mt-1 text-muted wrap-anywhere">{place || "Fills in as you type"}</p>
      <div className="mt-3 flex min-h-6 flex-wrap items-center gap-x-2">
        {valid("rating") ? (
          <>
            <span className="font-semibold tabular-nums">{values.rating.trim()}</span>
            <Stars rating={Number(values.rating)} />
          </>
        ) : (
          <span className="text-muted">No rating yet</span>
        )}
        {valid("review_count") && (
          <span className="text-muted tabular-nums">({Number(values.review_count).toLocaleString("en-US")})</span>
        )}
      </div>
      <ul className="mt-4 space-y-2.5 border-t border-line pt-4 text-sm">
        {CHECKS.map(({ name, label }) => {
          const Icon = values[name] ? Check : Minus;
          return (
            <li key={name} className={cn("flex items-start gap-2 transition-colors", values[name] ? "font-medium" : "text-muted")}>
              <Icon aria-hidden="true" className={cn("mt-0.5 size-4 shrink-0", values[name] && "text-strong")} />
              <span>
                {label}
                {!values[name] && <span className="sr-only">: missing</span>}
              </span>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
