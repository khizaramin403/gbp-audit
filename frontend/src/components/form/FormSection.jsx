import { Field } from "@/components/form/Field";
import { Toggle } from "@/components/form/Toggle";

export function FormSection({ section, form }) {
  const headingId = `section-${section.id}`;
  const isToggles = section.fields[0].type === "boolean";
  return (
    <section aria-labelledby={headingId} className="grid gap-x-8 gap-y-4 px-5 py-6 sm:px-8 xl:grid-cols-[11rem_minmax(0,1fr)]">
      <div>
        <h2 id={headingId} className="text-lg font-extrabold">{section.title}</h2>
        <p className="mt-0.5 text-sm text-muted">{section.description}</p>
      </div>
      <div className={isToggles ? "flex flex-wrap gap-2" : "grid gap-x-4 gap-y-3 sm:grid-cols-3"}>
        {section.fields.map((field) => {
          const Control = isToggles ? Toggle : Field;
          const value = form.values[field.name];
          return (
            <Control
              key={field.name}
              field={field}
              error={form.errors[field.name]}
              onChange={form.change}
              {...(isToggles ? { checked: value } : { value, onBlur: form.blur })}
            />
          );
        })}
      </div>
    </section>
  );
}
