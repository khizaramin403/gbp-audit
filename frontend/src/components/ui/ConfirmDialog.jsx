import { useId, useLayoutEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { ErrorBanner } from "@/components/ui/ErrorBanner";

/** Asks before deleting. Stays open and shows the message if `onConfirm` fails. */
export function ConfirmDialog({ title, children, confirmLabel, onConfirm, onClose }) {
  const ref = useRef(null);
  const titleId = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  // A layout effect closes the dialog before React removes it, so the focus returns to the button
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog.showModal(); // keeps focus inside and closes on Escape
    return () => dialog.close();
  }, []);

  const confirm = async () => {
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
      onClose();
    } catch (caught) {
      setError(caught);
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-2xl border border-line bg-white p-6 text-ink shadow-2xl backdrop:bg-panel/60"
    >
      <h2 id={titleId} className="text-xl font-extrabold">{title}</h2>
      <p className="mt-2 text-muted wrap-anywhere">{children}</p>
      <ErrorBanner className="mt-4" message={error?.message} />
      <div className="mt-6 flex justify-end gap-2.5">
        <Button variant="ghost" onClick={onClose} disabled={busy}>Cancel</Button>
        <Button variant="danger" onClick={confirm} loading={busy} disabled={busy}>{confirmLabel}</Button>
      </div>
    </dialog>
  );
}
