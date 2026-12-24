import { Check, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

/** A switch drawn as a pill, so six of them fit in two short rows. */
export function Toggle({ field, checked, error, onChange }) {
  const { name, label } = field;
  const errorId = `${name}-note`;
  const Icon = checked ? Check : Plus;

  return (
    <div>
      <label
        htmlFor={name}
        className={cn(
          "relative inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-field/60 bg-white py-1.5 pr-3.5 pl-2.5 text-sm font-medium transition-colors select-none hover:border-accent",
          "has-checked:border-accent has-checked:bg-accent has-checked:text-white has-disabled:cursor-not-allowed",
          "has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent",
          error && "border-weak",
        )}
      >
        <input
          id={name}
          name={name}
          type="checkbox"
          role="switch"
          checked={checked}
          onChange={(event) => onChange(name, event.target.checked)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className="absolute inset-0 size-full cursor-[inherit] opacity-0"
        />
        <Icon aria-hidden="true" className="size-4" />
        {label}
      </label>
      {error && <p id={errorId} className="mt-1 text-[0.8125rem] font-medium text-weak">{error}</p>}
    </div>
  );
}
