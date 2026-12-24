import { cn } from "@/lib/utils";

export function Brand({ className }) {
  return (
    <p className={cn("flex items-center gap-2.5 font-display text-lg font-extrabold text-white", className)}>
      <img src="/favicon.svg" alt="" className="size-6" />
      GBP Audit
    </p>
  );
}
