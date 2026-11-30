import { useEffect, type MutableRefObject } from 'react';

type Options = {
  userId: string | null;
  messId: string | null;
  loadedScopeRef: MutableRefObject<string | null>;
  hasLoadedDataRef: MutableRefObject<boolean>;
  setHasLoadedData: (loaded: boolean) => void;
  setLoading: (loading: boolean) => void;
  clearError: () => void;
  load: () => void;
};

/** Resets and hydrates normalized meal data whenever the account scope changes. */
export function useMealScopeLoader({ userId, messId, loadedScopeRef, hasLoadedDataRef, setHasLoadedData, setLoading, clearError, load }: Options) {
  useEffect(() => {
    if (!userId || !messId) return;
    const scope = `${userId}:${messId}`;
    if (loadedScopeRef.current !== scope) {
      loadedScopeRef.current = scope;
      hasLoadedDataRef.current = false;
      setHasLoadedData(false);
      setLoading(true);
      clearError();
    }
    load();
  }, [clearError, hasLoadedDataRef, load, loadedScopeRef, messId, setHasLoadedData, setLoading, userId]);
}
