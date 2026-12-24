import { useRef, useState } from "react";
import { fetchReportPdf } from "@/lib/api";
import { downloadBlob } from "@/lib/download";

export function usePdfDownload(report) {
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState(null);
  const inFlight = useRef(false);

  const download = async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setDownloading(true);
    setError(null);
    try {
      const { blob, filename } = await fetchReportPdf(report);
      downloadBlob(blob, filename);
    } catch (caught) {
      setError(caught);
    } finally {
      inFlight.current = false;
      setDownloading(false);
    }
  };

  return { downloading, error, download };
}
