import { CircleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

/** The live region stays mounted so screen readers announce a message as soon as it appears. */
export function ErrorBanner({ message, className }) {
  return (
    <div role="alert">
      {message && (
        <p className={cn("flex items-start gap-2.5 rounded-lg border border-weak/30 bg-weak-soft px-4 py-3 font-medium text-weak", className)}>
          <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
          {message}
        </p>
      )}
    </div>
  );
}
