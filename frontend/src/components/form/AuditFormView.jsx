import { useEffect, useRef } from "react";
import { ArrowRight, WandSparkles } from "lucide-react";
import { useAccount } from "@/auth/context";
import { FormSection } from "@/components/form/FormSection";
import { ProfilePreview } from "@/components/form/ProfilePreview";
import { Hero } from "@/components/layout/Hero";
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
  const { enabled } = useAccount();
  const headingRef = useRef(null);
  const formRef = useRef(null);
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

  const startAudit = () => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    formRef.current.scrollIntoView({ behavior: reduceMotion ? "instant" : "smooth" });
    document.getElementById(FIELDS[0].name)?.focus({ preventScroll: true });
  };

  return (
    <>
      <Hero headingRef={headingRef} onStart={startAudit} />

      <main className="relative z-10 mx-auto -mt-16 grid max-w-7xl items-start gap-5 px-4 pb-14 sm:px-8 lg:-mt-24 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <form
          ref={formRef}
          onSubmit={handleSubmit}
          noValidate
          aria-label="Profile details"
          aria-busy={loading}
          className="scroll-mt-5 rounded-2xl border border-line bg-white shadow-xl shadow-panel/8"
        >
          <fieldset disabled={loading} className="min-w-0 transition-opacity disabled:opacity-50">
            <legend className="sr-only">Profile details</legend>
            <div className="flex items-center justify-between gap-3 border-b border-line py-3.5 pr-2 pl-5 sm:pr-5 sm:pl-8">
              <p className="font-display text-xl font-extrabold">Profile details</p>
              <Button variant="ghost" icon={WandSparkles} onClick={form.fillSample}>Fill sample data</Button>
            </div>
            <div className="divide-y divide-line">
              {SECTIONS.map((section) => <FormSection key={section.id} section={section} form={form} />)}
            </div>
          </fieldset>

          <div className="space-y-3 rounded-b-2xl border-t border-line bg-page/70 px-5 py-4 sm:px-8">
            <ErrorBanner message={error?.kind === "guest_limit" && enabled ? `${error.message}, or sign in for more` : error?.message} />
            <div className="flex flex-col gap-3 sm:flex-row-reverse sm:items-center">
              <Button type="submit" icon={ArrowRight} loading={loading} disabled={loading} className="min-h-11 sm:w-44">
                {loading ? "Analyzing" : "Run audit"}
              </Button>
              <div role="status" className="min-w-0 sm:flex-1">
                {loading && (
                  <div className="relative rounded-[10px] border border-line bg-white px-4 py-2.5">
                    <BorderBeam />
                    <TextShimmer className="text-sm font-medium">Analyzing profile, this can take up to 30 seconds</TextShimmer>
                  </div>
                )}
              </div>
            </div>
          </div>
        </form>
        <ProfilePreview values={form.values} />
      </main>
    </>
  );
}
