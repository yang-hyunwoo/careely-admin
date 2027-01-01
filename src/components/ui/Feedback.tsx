import type { ReactNode } from "react";
import { Button } from "./Button";

export function RequestError({
  title,
  message,
  onRetry,
  variant = "inline",
}: {
  title: string;
  message?: string;
  onRetry?: () => void;
  variant?: "inline" | "panel";
}) {
  return (
    <div className="ui-request-error" data-variant={variant}>
      {variant === "panel" && (
        <span className="ui-request-error__icon" aria-hidden="true">
          !
        </span>
      )}
      <div className="ui-request-error__message" role="alert">
        <strong>{title}</strong>
        {message && <p>{message}</p>}
      </div>
      {onRetry && <Button onClick={onRetry}>다시 시도</Button>}
    </div>
  );
}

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
