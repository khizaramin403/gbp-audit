import { createContext, useContext, useState } from "react";
import { useAudit } from "@/hooks/useAudit";
import { useAuditForm } from "@/hooks/useAuditForm";

const AuditSessionContext = createContext(null);

export const useAuditSession = () => useContext(AuditSessionContext);

/** Holds the form and the current result above the pages, so both survive navigation. */
export function AuditSessionProvider({ children }) {
  const form = useAuditForm();
  const audit = useAudit({ onFieldErrors: form.setErrors });
  const [returned, setReturned] = useState(false);

  const startNew = () => {
    if (audit.status === "loading") return;
    setReturned(audit.report !== null);
    audit.reset();
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  return <AuditSessionContext value={{ form, audit, returned, startNew }}>{children}</AuditSessionContext>;
}
