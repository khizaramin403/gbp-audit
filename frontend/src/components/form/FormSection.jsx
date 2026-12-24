import { Field } from "@/components/form/Field";
import { Toggle } from "@/components/form/Toggle";
import { cn } from "@/lib/utils";

const COLUMNS = {
  business: "sm:grid-cols-2",
  trust: "sm:grid-cols-3",
  activity: "sm:grid-cols-3",
  completeness: "gap-y-3 sm:grid-cols-2",
};

export function FormSection({ section, form }) {
  const headingId = `section-${section.id}`;
  return (
    <section aria-labelledby={headingId} className="p-5 sm:p-7">
      <h2 id={headingId} className="text-xl font-extrabold">{section.title}</h2>
      <p className="mt-0.5 text-muted">{section.description}</p>
      <div className={cn("mt-5 grid gap-x-4 gap-y-5", COLUMNS[section.id])}>
        {section.fields.map((field) =>
          field.type === "boolean" ? (
            <Toggle key={field.name} field={field} checked={form.values[field.name]} error={form.errors[field.name]} onChange={form.change} />
          ) : (
            <Field key={field.name} field={field} value={form.values[field.name]} error={form.errors[field.name]} onChange={form.change} onBlur={form.blur} />
          ),
        )}
      </div>
    </section>
  );
}
