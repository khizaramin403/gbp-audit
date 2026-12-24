import { useState } from "react";
import { ArrowRight, Trash2 } from "lucide-react";
import { Link } from "react-router";
import { SignIn } from "@/auth/clerk";
import { useAccount } from "@/auth/context";
import { PageShell } from "@/components/layout/PageShell";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useSavedAudits } from "@/hooks/useSavedAudits";
import { formatDate } from "@/lib/format";
import { TONES } from "@/lib/score";
import { cn } from "@/lib/utils";
import NotFoundPage from "@/pages/NotFoundPage";

function AuditRow({ audit, onDelete }) {
  return (
    <li className="group relative flex items-center gap-4 px-4 py-3.5 transition-colors hover:bg-page sm:px-5">
      <span className={cn("grid size-12 shrink-0 place-items-center rounded-full font-display text-lg font-extrabold tabular-nums", TONES[audit.label].badge)}>
        <span className="sr-only">Score </span>{audit.score}
      </span>
      <div className="min-w-0 flex-1">
        {/* The link covers the whole row; the delete button sits above it */}
        <Link to={`/audits/${audit.id}`} className="font-semibold wrap-anywhere after:absolute after:inset-0">{audit.business_name}</Link>
        <p className="text-sm text-muted wrap-anywhere">{audit.category} in {audit.city}, {formatDate(audit.created_at)}</p>
      </div>
      <button
        type="button"
        onClick={onDelete}
        aria-label={`Delete the audit for ${audit.business_name}`}
        className="relative z-10 grid size-10 place-items-center rounded-lg text-muted transition-colors hover:bg-weak-soft hover:text-weak"
      >
        <Trash2 aria-hidden="true" className="size-4.5" />
      </button>
    </li>
  );
}

function SavedAudits() {
  const audits = useSavedAudits();
  const [deleting, setDeleting] = useState(null); // an audit, "all", or null
  const { items, loading, error, hasMore } = audits;

  if (items.length === 0) {
    if (loading) return <p role="status" className="text-muted">Loading your audits</p>;
    if (error) {
      return (
        <div className="max-w-xl space-y-4">
          <ErrorBanner message={error.message} />
          <Button onClick={audits.retry}>Try again</Button>
        </div>
      );
    }
    return (
      <>
        <h2 className="text-xl font-extrabold">No saved audits yet</h2>
        <p className="mt-1 mb-5 text-muted">Audits you run while signed in show up here.</p>
        <Link to="/" className="inline-flex items-center gap-1.5 rounded-md font-semibold text-accent hover:text-accent-deep">
          Run an audit <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </>
    );
  }

  return (
    <>
      <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-white">
        {items.map((audit) => <AuditRow key={audit.id} audit={audit} onDelete={() => setDeleting(audit)} />)}
      </ul>
      <ErrorBanner className="mt-4" message={error?.message} />
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        {hasMore ? <Button onClick={audits.loadMore} loading={loading} disabled={loading}>Show more</Button> : <span />}
        <Button variant="ghost" icon={Trash2} onClick={() => setDeleting("all")}>Delete all</Button>
      </div>

      {deleting && (
        <ConfirmDialog
          title={deleting === "all" ? "Delete all saved audits?" : "Delete this audit?"}
          confirmLabel={deleting === "all" ? "Delete all" : "Delete"}
          onConfirm={() => (deleting === "all" ? audits.removeAll() : audits.remove(deleting))}
          onClose={() => setDeleting(null)}
        >
          {deleting === "all"
            ? "Every audit in your account will be removed. This cannot be undone."
            : `The audit for ${deleting.business_name} will be removed. This cannot be undone.`}
        </ConfirmDialog>
      )}
    </>
  );
}

export default function AuditsPage() {
  const { enabled, isLoaded, isSignedIn } = useAccount();
  usePageTitle(enabled ? "My audits" : "Page not found");
  if (!enabled) return <NotFoundPage />;

  return (
    <PageShell title="My audits" intro="Reopen, download or delete the audits you ran while signed in.">
      {!isLoaded && <p role="status" className="text-muted">Loading your account</p>}
      {isLoaded && !isSignedIn && (
        <>
          <p className="mb-5 text-lg">Sign in to see your saved audits.</p>
          <SignIn />
        </>
      )}
      {isLoaded && isSignedIn && <SavedAudits />}
    </PageShell>
  );
}
