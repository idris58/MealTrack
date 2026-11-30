import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

export type QuickAction = 'expense' | 'meal';

type QuickActionsContextValue = {
  pendingAction: QuickAction | null;
  requestAction: (action: QuickAction) => void;
  clearAction: () => void;
};

const QuickActionsContext = createContext<QuickActionsContextValue | null>(null);

export function QuickActionsProvider({ children }: { children: ReactNode }) {
  const [pendingAction, setPendingAction] = useState<QuickAction | null>(null);
  const requestAction = useCallback((action: QuickAction) => setPendingAction(action), []);
  const clearAction = useCallback(() => setPendingAction(null), []);
  const value = useMemo(() => ({ pendingAction, requestAction, clearAction }), [pendingAction, requestAction, clearAction]);

  return <QuickActionsContext.Provider value={value}>{children}</QuickActionsContext.Provider>;
}

export function useQuickActions() {
  const context = useContext(QuickActionsContext);
  if (!context) throw new Error('useQuickActions must be used within QuickActionsProvider');
  return context;
}
