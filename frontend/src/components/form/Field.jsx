import { cn } from "@/lib/utils";

const INPUT_MODES = { integer: "numeric", decimal: "decimal" };

export function Field({ field, value, error, onChange, onBlur }) {
  const { name, label, type, help, optional, placeholder, unit, wide } = field;
  const noteId = `${name}-note`;
  const note = error ?? help;

  return (
    <div className={cn(wide && "sm:col-span-full")}>
      <label htmlFor={name} className="mb-1.5 block font-semibold">
        {label}
        {optional && <span className="font-normal text-muted"> (optional)</span>}
      </label>
      <div className="relative">
        {/* Numbers use a text input: type="number" hides invalid text and changes on scroll. */}
        <input
          id={name}
          name={name}
          type="text"
          inputMode={INPUT_MODES[type]}
          autoComplete="off"
          placeholder={placeholder}
          value={value}
          onChange={(event) => onChange(name, event.target.value)}
          onBlur={(event) => onBlur(name, event.target.value)}
          aria-required={!optional}
          aria-invalid={Boolean(error)}
          aria-describedby={note ? noteId : undefined}
          className={cn(
            "h-11 w-full rounded-lg border border-field bg-white px-3.5 placeholder:text-[#6f7d78] hover:border-ink focus:border-accent focus:outline-2 focus:outline-offset-0 focus:outline-accent",
            unit && "pr-20",
            error && "border-weak bg-weak-soft/40",
          )}
        />
        {unit && (
          <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-muted">
            {unit}
          </span>
        )}
      </div>
      {note && (
        <p id={noteId} className={cn("mt-1.5 text-sm text-muted", error && "font-medium text-weak")}>
          {note}
        </p>
      )}
    </div>
  );
}
