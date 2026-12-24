import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { SignIn } from "@/auth/clerk";
import { useAccount } from "@/auth/context";
import { PageShell } from "@/components/layout/PageShell";
import { ReportView } from "@/components/report/ReportView";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { usePageTitle } from "@/hooks/usePageTitle";
import { fetchAudit } from "@/lib/api";
import { formatDate } from "@/lib/format";
import NotFoundPage from "@/pages/NotFoundPage";
import { useAuditSession } from "@/session/AuditSession";

export default function SavedAuditPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { startNew } = useAuditSession();
  const { enabled, isLoaded, isSignedIn, userId, getToken } = useAccount();
  const [result, setResult] = useState({ key: null, saved: null, error: null });
  const tokenRef = useRef(getToken);
  const key = `${userId}/${id}`;
  const { saved, error } = result.key === key ? result : { saved: null, error: null };

  useEffect(() => {
    tokenRef.current = getToken;
  });
  useEffect(() => {
    if (!isSignedIn) return undefined;
    let current = true;
    fetchAudit(tokenRef.current, id).then(
      (audit) => current && setResult({ key, saved: audit, error: null }),
      (caught) => current && setResult({ key, saved: null, error: caught }),
    );
    return () => {
      current = false;
    };
  }, [isSignedIn, id, key]);

  const missing = !enabled || error?.kind === "not_found";
  usePageTitle(missing ? "Page not found" : (saved?.report.business_name ?? "Saved audit"));

  if (missing) return <NotFoundPage />;
  if (isSignedIn && saved) {
    return (
      <ReportView
        report={saved.report}
        note={<>Saved on {formatDate(saved.created_at)}. <Link to="/audits" className="rounded-sm font-medium text-white underline underline-offset-4">Back to My audits</Link></>}
        onNewAudit={() => {
          startNew();
          navigate("/");
        }}
      />
    );
  }
  return (
    <PageShell title="Saved audit" className="max-w-xl">
      {isLoaded && !isSignedIn ? (
        <>
          <p className="mb-5 text-lg">Sign in to open this audit.</p>
          <SignIn />
        </>
      ) : error ? (
        <ErrorBanner message={error.message} />
      ) : (
        <p role="status" className="text-muted">Loading the audit</p>
      )}
    </PageShell>
  );
}
