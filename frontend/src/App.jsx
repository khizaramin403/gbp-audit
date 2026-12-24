import { useState } from "react";
import { MotionConfig, motion } from "motion/react";
import { AuditFormView } from "@/components/form/AuditFormView";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { ReportView } from "@/components/report/ReportView";
import { useAudit } from "@/hooks/useAudit";
import { useAuditForm } from "@/hooks/useAuditForm";

export default function App() {
  const form = useAuditForm(); // lives here so the values survive the results view
  const audit = useAudit({ onFieldErrors: form.setErrors });
  const [returned, setReturned] = useState(false);

  const newAudit = () => {
    setReturned(true);
    audit.reset();
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  return (
    <MotionConfig reducedMotion="user">
      <SiteHeader />
      <main>
        {audit.report ? (
          <motion.div key="report" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
            <ReportView report={audit.report} onNewAudit={newAudit} />
          </motion.div>
        ) : (
          <AuditFormView form={form} loading={audit.status === "loading"} error={audit.error} onSubmit={audit.run} focusHeading={returned} />
        )}
      </main>
    </MotionConfig>
  );
}
