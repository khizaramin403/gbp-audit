import { GlowInput } from "@/components/ui/GlowInput";
import { cn } from "@/lib/utils";

const INPUT_MODES = { integer: "numeric", decimal: "decimal" };

export function Field({ field, value, error, onChange, onBlur }) {
  const { name, label, type, help, optional, placeholder, unit } = field;
  const noteId = `${name}-note`;

  return (
    <div>
      <label htmlFor={name} className="mb-1 block text-sm font-medium">
        {label}
        {optional && <span className="font-normal text-muted"> (optional)</span>}
      </label>
      <div className="relative">
        {/* Numbers use a text input: type="number" hides invalid text and changes on scroll. */}
        <GlowInput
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
          aria-describedby={noteId}
          invalid={Boolean(error)}
          className={cn(unit && "pr-18")}
        />
        {unit && (
          <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted">
            {unit}
          </span>
        )}
      </div>
      <p id={noteId} className={cn("mt-1 text-[0.8125rem] leading-snug text-muted", error && "font-medium text-weak")}>
        {error ?? help}
      </p>
    </div>
  );
}
