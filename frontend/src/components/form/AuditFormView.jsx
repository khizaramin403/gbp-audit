import { useEffect, useRef } from "react";
import { ClipboardList, Search } from "lucide-react";
import { FormSection } from "@/components/form/FormSection";
import { ProfilePreview } from "@/components/form/ProfilePreview";
import { StreetMap } from "@/components/layout/StreetMap";
import { BorderBeam } from "@/components/ui/BorderBeam";
import { Button } from "@/components/ui/Button";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { TextShimmer } from "@/components/ui/TextShimmer";
import { FIELDS, SECTIONS } from "@/config/profileForm";

function focusFirstError(errors) {
  const first = FIELDS.find((field) => errors[field.name]);
  if (first) document.getElementById(first.name)?.focus();
}

export function AuditFormView({ form, loading, error, onSubmit, focusHeading }) {
  const headingRef = useRef(null);
  const needsErrorFocus = useRef(false);

  useEffect(() => {
    if (focusHeading) headingRef.current?.focus();
  }, [focusHeading]);

  // Runs after the messages render, so the focused input is already described by its error.
  useEffect(() => {
    if (!needsErrorFocus.current || loading) return;
    needsErrorFocus.current = false;
    focusFirstError(form.errors);
  }, [form.errors, loading]);

  const handleSubmit = (event) => {
    event.preventDefault();
    if (loading) return;
    needsErrorFocus.current = true;
    const payload = form.validate();
    if (payload) onSubmit(payload);
  };

  return (
    <>
      <div className="relative isolate overflow-hidden bg-land">
        <div className="absolute inset-y-0 right-0 -z-10 w-full opacity-45 mask-l-from-40% mask-l-to-95% sm:w-3/4 sm:opacity-100 lg:w-3/5">
          <StreetMap />
        </div>
        <div className="mx-auto max-w-6xl px-4 pt-12 pb-24 sm:px-6 sm:pt-16 sm:pb-28">
          <h1 ref={headingRef} tabIndex={-1} className="max-w-lg text-4xl leading-[1.05] font-extrabold tracking-tight sm:text-5xl">
            Audit a Google Business Profile
          </h1>
          <p className="mt-4 max-w-md text-lg text-ink/80">
            Enter what you see on the listing. You get a score out of 100, the fixes that matter most, and a PDF to share.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        aria-label="Profile details"
        aria-busy={loading}
        className="relative z-10 mx-auto -mt-14 grid max-w-6xl items-start gap-5 px-4 pb-16 sm:px-6 lg:grid-cols-[minmax(0,1fr)_20rem]"
      >
        <fieldset disabled={loading} className="min-w-0 rounded-2xl border border-line bg-white transition-opacity disabled:opacity-60">
          <legend className="sr-only">Profile details</legend>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-7">
            <p className="text-muted">Just looking around? Try it with an example.</p>
            <Button variant="secondary" icon={ClipboardList} onClick={form.fillSample}>Fill sample data</Button>
          </div>
          <div className="divide-y divide-line">
            {SECTIONS.map((section) => <FormSection key={section.id} section={section} form={form} />)}
          </div>
        </fieldset>

        <aside aria-label="Preview and submit" className="relative rounded-2xl border border-line bg-white p-5 sm:p-6 lg:sticky lg:top-5">
          {loading && <BorderBeam />}
          <ProfilePreview values={form.values} />
          <div className="mt-5 space-y-3">
            <ErrorBanner message={error?.message} />
            <Button type="submit" icon={Search} loading={loading} disabled={loading} className="w-full">
              {loading ? "Analyzing" : "Run audit"}
            </Button>
            <div role="status">
              {loading && (
                <TextShimmer className="text-center text-sm font-medium">
                  Analyzing profile, this can take up to 30 seconds
                </TextShimmer>
              )}
            </div>
          </div>
        </aside>
      </form>
    </>
  );
}
