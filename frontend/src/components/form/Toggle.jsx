import { cn } from "@/lib/utils";

export function Toggle({ field, checked, error, onChange }) {
  const { name, label } = field;
  const errorId = `${name}-note`;

  return (
    <div>
      <label
        htmlFor={name}
        className={cn(
          "flex min-h-13 cursor-pointer items-center justify-between gap-3 rounded-lg border border-line px-4 py-2.5 font-medium transition-colors hover:border-field has-checked:border-accent/40 has-checked:bg-accent-soft/60 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent",
          error && "border-weak",
        )}
      >
        {label}
        <span className="relative inline-flex shrink-0">
          <input
            id={name}
            name={name}
            type="checkbox"
            role="switch"
            checked={checked}
            onChange={(event) => onChange(name, event.target.checked)}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : undefined}
            className="peer absolute inset-0 size-full cursor-pointer opacity-0"
          />
          <span aria-hidden="true" className="h-6 w-11 rounded-full bg-field transition-colors peer-checked:bg-accent" />
          <span aria-hidden="true" className="pointer-events-none absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow-sm transition-transform peer-checked:translate-x-5" />
        </span>
      </label>
      {error && <p id={errorId} className="mt-1.5 text-sm font-medium text-weak">{error}</p>}
    </div>
  );
}
