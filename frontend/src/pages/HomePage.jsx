import { motion } from "motion/react";
import { Link } from "react-router";
import { useAccount } from "@/auth/context";
import { AuditFormView } from "@/components/form/AuditFormView";
import { ReportView } from "@/components/report/ReportView";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useAuditSession } from "@/session/AuditSession";

function useSaveNote(savedId) {
  const { enabled, isSignedIn } = useAccount();
  if (savedId) return <>Saved to <Link to="/audits" className="rounded-sm font-medium text-white underline underline-offset-4">My audits</Link>.</>;
  if (isSignedIn) return "This audit could not be saved to your account. Download the PDF to keep it.";
  return enabled ? "Sign in before your next audit to keep it in My audits." : null;
}

export default function HomePage() {
  const { form, audit, returned, startNew } = useAuditSession();
  const note = useSaveNote(audit.savedId);
  usePageTitle(audit.report?.business_name);

  if (!audit.report) {
    return <AuditFormView form={form} loading={audit.status === "loading"} error={audit.error} onSubmit={audit.run} focusHeading={returned} />;
  }
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <ReportView report={audit.report} note={note} onNewAudit={startNew} />
    </motion.div>
  );
}
