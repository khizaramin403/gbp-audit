import { useEffect } from "react";

const SITE = "GBP Audit";

export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | ${SITE}` : `${SITE}: score a Google Business Profile`;
  }, [title]);
}
