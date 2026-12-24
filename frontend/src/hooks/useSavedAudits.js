import { useCallback, useEffect, useRef, useState } from "react";
import { useAccount } from "@/auth/context";
import { deleteAllAudits, deleteAudit, listAudits } from "@/lib/api";

const EMPTY = { items: [], hasMore: false, loading: true, error: null };

export function useSavedAudits() {
  const { isSignedIn, userId, getToken } = useAccount();
  const [state, setState] = useState(EMPTY);
  const request = useRef(0); // answers to older requests are ignored

  const load = useCallback(async (offset) => {
    const id = ++request.current;
    setState((s) => ({ ...(offset === 0 ? EMPTY : s), loading: true, error: null }));
    try {
      const page = await listAudits(getToken, offset);
      if (id !== request.current) return;
      setState((s) => ({ items: offset === 0 ? page.items : [...s.items, ...page.items], hasMore: page.has_more, loading: false, error: null }));
    } catch (error) {
      if (id === request.current) setState((s) => ({ ...s, loading: false, error }));
    }
  }, [getToken]);

  // Clerk may hand out a new getToken on each render, so only the user decides when to load.
  const loadRef = useRef(load);
  useEffect(() => {
    loadRef.current = load;
  });
  useEffect(() => {
    if (isSignedIn) loadRef.current(0);
    return () => {
      request.current += 1;
    };
  }, [isSignedIn, userId]);

  const remove = async (audit) => {
    await deleteAudit(getToken, audit.id);
    setState((s) => ({ ...s, items: s.items.filter((item) => item.id !== audit.id) }));
  };

  const removeAll = async () => {
    await deleteAllAudits(getToken);
    setState({ ...EMPTY, loading: false });
  };

  return { ...state, loadMore: () => load(state.items.length), retry: () => load(0), remove, removeAll };
}
