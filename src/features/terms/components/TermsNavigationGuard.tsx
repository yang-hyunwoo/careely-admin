"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

type NavigationGuard = {
  setDirty: (dirty: boolean) => void;
  confirmAction: (action: () => void) => void;
  confirmNavigation: (
    event: { preventDefault: () => void },
    href: string,
  ) => void;
};
const TermsNavigationContext = createContext<NavigationGuard | null>(null);

export function useTermsNavigationGuard() {
  return useContext(TermsNavigationContext);
}

export function TermsNavigationGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [dirty, setDirty] = useState(false);
  const [pendingAction, setPendingAction] = useState<() => void>();
  const historyGuard = useRef<string | null>(null);

  useEffect(() => {
    if (!dirty || historyGuard.current) return;
    const state = window.history.state;
    if (typeof state?.termsGuardEntry === "string") {
      historyGuard.current = state.termsGuardEntry;
      return;
    }
    // Forward navigation can land on the original editor entry. Reuse
    // its marker so the new guard replaces any remaining forward entry.
    const id =
      typeof state?.termsGuardBase === "string"
        ? state.termsGuardBase
        : crypto.randomUUID();
    historyGuard.current = id;
    window.history.replaceState({ ...state, termsGuardBase: id }, "");
    const entryState = { ...state };
    delete entryState.termsGuardBase;
    window.history.pushState({ ...entryState, termsGuardEntry: id }, "");
  }, [dirty]);

  useEffect(() => {
    function onPopState(event: PopStateEvent) {
      const id = historyGuard.current;
      if (!id || event.state?.termsGuardBase !== id) return;

      // This is the same editor entry. Keep Next.js from restoring it
      // while the confirmation is open.
      event.stopImmediatePropagation();
      if (!dirty) {
        window.history.back();
        return;
      }

      const { termsGuardBase: previousGuard, ...state } = event.state;
      window.history.pushState(
        { ...state, termsGuardEntry: previousGuard },
        "",
      );
      setPendingAction(() => () => window.history.go(-2));
    }

    window.addEventListener("popstate", onPopState, true);
    return () => window.removeEventListener("popstate", onPopState, true);
  }, [dirty]);

  useEffect(() => {
    if (!dirty) return;
    function beforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [dirty]);

  const guard: NavigationGuard = {
    setDirty,
    confirmAction(action) {
      if (dirty) setPendingAction(() => action);
      else action();
    },
    confirmNavigation(event, href) {
      if (!dirty) return;
      event.preventDefault();
      setPendingAction(() => () => router.push(href));
    },
  };

  return (
    <TermsNavigationContext.Provider value={guard}>
      {children}
      {pendingAction && (
        <ConfirmDialog
          title="저장하지 않고 나갈까요?"
          description="저장하지 않은 변경 사항은 사라지며 복구할 수 없습니다."
          cancelLabel="계속 작성"
          confirmLabel="저장하지 않고 나가기"
          primaryAction="cancel"
          onCancel={() => setPendingAction(undefined)}
          onConfirm={() => {
            setDirty(false);
            setPendingAction(undefined);
            pendingAction();
          }}
        />
      )}
    </TermsNavigationContext.Provider>
  );
}
