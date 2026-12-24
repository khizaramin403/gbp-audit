import { ArrowUp } from "lucide-react";
import { Link } from "react-router";
import { Brand } from "@/components/layout/Brand";
import { StreetMap } from "@/components/layout/StreetMap";
import { Button } from "@/components/ui/Button";

function backToTop() {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: 0, behavior: reduceMotion ? "instant" : "smooth" });
}

export function Footer() {
  return (
    <footer className="relative isolate overflow-hidden bg-land">
      <div className="absolute inset-y-0 right-0 -z-10 w-full opacity-45 mask-l-from-40% mask-l-to-95% sm:w-3/4 sm:opacity-100 lg:w-3/5">
        <StreetMap />
      </div>
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
        <Brand className="text-ink" />
        <p className="mt-4 max-w-sm text-ink/80">
          Scores are based on the profile details you enter. Results are not guaranteed.
        </p>
        <Button variant="light" icon={ArrowUp} onClick={backToTop} className="mt-6">Back to top</Button>
        <p className="mt-8 max-w-sm text-sm text-ink/75">
          © {new Date().getFullYear()} GBP Audit. Not affiliated with Google.{" "}
          <Link to="/privacy" className="rounded-sm font-medium text-ink underline underline-offset-4">Privacy</Link>
        </p>
      </div>
    </footer>
  );
}
