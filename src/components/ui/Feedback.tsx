import type { ReactNode } from "react";

export function Alert({ children }: { children: ReactNode }) {
  return (
    <div className="ui-alert" role="alert">
      {children}
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="ui-empty-state">{children}</p>;
}

export function LoadingStatus({ label }: { label: string }) {
  return (
    <div className="ui-loading-status" role="status">
      <span>{label}</span>
      <progress aria-hidden="true" />
    </div>
  );
}
