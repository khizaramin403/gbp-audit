import { useEffect, useRef } from "react";
import { Download, RotateCcw } from "lucide-react";
import { Brand } from "@/components/layout/Brand";
import { FixCard } from "@/components/report/FixCard";
import { ScoreBreakdown } from "@/components/report/ScoreBreakdown";
import { ScoreDial } from "@/components/report/ScoreDial";
import { Button } from "@/components/ui/Button";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { usePdfDownload } from "@/hooks/usePdfDownload";
import { cn } from "@/lib/utils";

export function ReportView({ report, onNewAudit }) {
  const headingRef = useRef(null);
  const pdf = usePdfDownload(report);
  const { advice, findings } = report;
  const findingByArea = Object.fromEntries(findings.map((finding) => [finding.area, finding]));

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  const hasFixes = advice.gap_advice.length > 0;

  return (
    <>
      <header className="on-dark bg-panel text-white">
        <div className="mx-auto max-w-6xl px-5 pt-5 pb-10 sm:px-8 sm:pb-12">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Brand />
            <div className="flex gap-2.5 max-sm:w-full max-sm:*:flex-1">
              <Button variant="ghostDark" icon={RotateCcw} onClick={onNewAudit}>New audit</Button>
              <Button variant="light" icon={Download} loading={pdf.downloading} disabled={pdf.downloading} onClick={pdf.download}>
                {pdf.downloading ? "Preparing PDF" : "Download PDF"}
              </Button>
            </div>
          </div>
          <ErrorBanner className="mt-4" message={pdf.error && `PDF not downloaded. ${pdf.error.message}`} />

          <div className="mt-9 grid gap-x-14 gap-y-8 md:grid-cols-[auto_minmax(0,1fr)]">
            <div className="min-w-0 md:col-start-2">
              <h1 ref={headingRef} tabIndex={-1} className="text-3xl leading-tight font-extrabold tracking-tight wrap-anywhere sm:text-4xl">
                {report.business_name}
              </h1>
              <p className="mt-1 text-panel-muted wrap-anywhere">Audit for {report.category} in {report.city}</p>
            </div>
            <div className="md:col-start-1 md:row-span-2 md:row-start-1">
              <ScoreDial score={report.score} label={report.label} />
            </div>
            <div className={cn("grid gap-x-10 gap-y-6", advice.top_priorities.length > 0 && "lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]")}>
              <section aria-labelledby="summary" className="min-w-0">
                <h2 id="summary" className="text-lg font-extrabold">Summary</h2>
                <p className="mt-1.5 max-w-prose leading-relaxed text-[#dbe9ec] wrap-anywhere">{advice.summary}</p>
              </section>
              {advice.top_priorities.length > 0 && (
                <section aria-labelledby="priorities" className="min-w-0">
                  <h2 id="priorities" className="text-lg font-extrabold">Top priorities</h2>
                  <ol className="mt-1.5 list-decimal space-y-1 pl-5 text-[#dbe9ec] marker:font-semibold marker:text-glow">
                    {advice.top_priorities.map((priority, index) => (
                      <li key={index} className="pl-1 wrap-anywhere">{priority}</li>
                    ))}
                  </ol>
                </section>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
        <div className={cn("grid items-start gap-x-8 gap-y-9", hasFixes && "lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]")}>
          <section aria-labelledby="breakdown" className="rounded-xl border border-line bg-white p-5">
            <h2 id="breakdown" className="mb-1.5 text-xl font-extrabold">Score breakdown</h2>
            <ScoreBreakdown findings={findings} />
          </section>

          {hasFixes && (
            <section aria-labelledby="fixes">
              <h2 id="fixes" className="mb-3 text-xl font-extrabold lg:pt-5">What to fix</h2>
              <ul className="space-y-3">
                {advice.gap_advice.map((item, index) => (
                  <FixCard key={index} item={item} finding={findingByArea[item.area]} />
                ))}
              </ul>
            </section>
          )}
        </div>
        <p className="mt-8 text-sm text-muted">
          This audit is based on the profile details supplied. Results are not guaranteed.
        </p>
      </main>
    </>
  );
}
