import { useRef, useState } from "react";
import { useAccount } from "@/auth/context";
import { createAudit } from "@/lib/api";

const IDLE = { status: "idle", report: null, savedId: null, error: null };

export function useAudit({ onFieldErrors }) {
  const { getToken } = useAccount();
  const [state, setState] = useState(IDLE);
  const inFlight = useRef(false); // blocks a second submit before React re-renders

  const run = async (payload) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setState({ ...IDLE, status: "loading" });
    try {
      const { report, savedId } = await createAudit(payload, getToken);
      setState({ ...IDLE, status: "done", report, savedId });
    } catch (error) {
      // Same tick as setState, so the banner and the field messages render together.
      onFieldErrors(error.fieldErrors);
      setState({ ...IDLE, error });
    } finally {
      inFlight.current = false;
    }
  };

  const reset = () => setState(IDLE);

  return { ...state, run, reset };
}
