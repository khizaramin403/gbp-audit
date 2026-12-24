import { ArrowRight } from "lucide-react";
import { Link } from "react-router";
import { PageShell } from "@/components/layout/PageShell";
import { usePageTitle } from "@/hooks/usePageTitle";

export default function NotFoundPage() {
  usePageTitle("Page not found");
  return (
    <PageShell title="This page is not on the map" intro="The link may be old, or the audit was deleted.">
      <Link to="/" className="inline-flex items-center gap-1.5 rounded-md text-lg font-semibold text-accent hover:text-accent-deep">
        Go to the start page <ArrowRight aria-hidden="true" className="size-5" />
      </Link>
    </PageShell>
  );
}
