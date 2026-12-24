import { useEffect, useRef } from "react";
import { Download, RotateCcw } from "lucide-react";
import { FixCard } from "@/components/report/FixCard";
import { ScoreBreakdown } from "@/components/report/ScoreBreakdown";
import { ScoreDial } from "@/components/report/ScoreDial";
import { Button } from "@/components/ui/Button";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { usePdfDownload } from "@/hooks/usePdfDownload";

export function ReportView({ report, onNewAudit }) {
  const headingRef = useRef(null);
  const pdf = usePdfDownload(report);
  const { advice, findings } = report;
  const findingByArea = Object.fromEntries(findings.map((finding) => [finding.area, finding]));

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-5">
        <div className="min-w-0">
          <h1 ref={headingRef} tabIndex={-1} className="text-3xl leading-tight font-extrabold tracking-tight wrap-anywhere sm:text-4xl">
            {report.business_name}
          </h1>
          <p className="mt-1 text-lg text-muted wrap-anywhere">Audit for {report.category} in {report.city}</p>
        </div>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <Button variant="secondary" icon={RotateCcw} onClick={onNewAudit}>New audit</Button>
          <Button icon={Download} loading={pdf.downloading} disabled={pdf.downloading} onClick={pdf.download}>
            {pdf.downloading ? "Preparing PDF" : "Download PDF"}
          </Button>
        </div>
      </div>
      <ErrorBanner className="mt-5" message={pdf.error && `PDF not downloaded. ${pdf.error.message}`} />

      <section aria-label="Overall result" className="mt-7 grid items-center gap-6 rounded-2xl border border-line bg-white p-5 sm:p-8 md:grid-cols-[auto_minmax(0,1fr)] md:gap-12">
        <ScoreDial score={report.score} label={report.label} />
        <div className="min-w-0">
          <h2 className="text-xl font-extrabold">Summary</h2>
          <p className="mt-2 max-w-prose text-lg leading-relaxed wrap-anywhere">{advice.summary}</p>
          {advice.top_priorities.length > 0 && (
            <>
              <h2 className="mt-6 text-xl font-extrabold">Top priorities</h2>
              <ol className="mt-3 max-w-prose list-decimal space-y-2 pl-6 marker:font-semibold marker:text-accent">
                {advice.top_priorities.map((priority, index) => (
                  <li key={index} className="pl-1.5 wrap-anywhere">{priority}</li>
                ))}
              </ol>
            </>
          )}
        </div>
      </section>

      <section aria-labelledby="breakdown" className="mt-5 rounded-2xl border border-line bg-white p-5 sm:p-8">
        <h2 id="breakdown" className="mb-2 text-xl font-extrabold">Score breakdown</h2>
        <ScoreBreakdown findings={findings} />
      </section>

      {advice.gap_advice.length > 0 && (
        <section aria-labelledby="fixes" className="mt-10">
          <h2 id="fixes" className="text-2xl font-extrabold">What to fix</h2>
          <ul className="mt-4 grid items-start gap-4 md:grid-cols-2">
            {advice.gap_advice.map((item, index) => (
              <FixCard key={index} item={item} finding={findingByArea[item.area]} />
            ))}
          </ul>
        </section>
      )}
      <p className="mt-8 text-sm text-muted">
        This audit is based on the profile details supplied. Results are not guaranteed.
      </p>
    </div>
  );
}
