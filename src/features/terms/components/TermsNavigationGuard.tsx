"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

type NavigationGuard = {
  setDirty: (dirty: boolean) => void;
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
  const [destination, setDestination] = useState<string>();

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
    confirmNavigation(event, href) {
      if (!dirty) return;
      event.preventDefault();
      setDestination(href);
    },
  };

  return (
    <TermsNavigationContext.Provider value={guard}>
      {children}
      {destination && (
        <ConfirmDialog
          title="저장하지 않고 나갈까요?"
          description="저장하지 않은 변경 사항은 사라지며 복구할 수 없습니다."
          cancelLabel="계속 작성"
          confirmLabel="저장하지 않고 나가기"
          primaryAction="cancel"
          onCancel={() => setDestination(undefined)}
          onConfirm={() => {
            setDirty(false);
            setDestination(undefined);
            router.push(destination);
          }}
        />
      )}
    </TermsNavigationContext.Provider>
  );
}
