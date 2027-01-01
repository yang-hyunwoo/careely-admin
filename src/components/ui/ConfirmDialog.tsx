"use client";

import { useEffect, useId, useRef } from "react";
import { Button } from "./Button";

export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  cancelLabel = "취소",
  confirmTone,
  primaryAction = "confirm",
  onCancel,
  onConfirm,
}: {
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  confirmTone?: "danger";
  primaryAction?: "confirm" | "cancel";
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    if (primaryAction === "cancel") cancelButton.current?.focus();
    return () => element?.close();
  }, [primaryAction]);

  const cancel = (
    <Button
      key="cancel"
      ref={cancelButton}
      variant={primaryAction === "cancel" ? "primary" : "secondary"}
      onClick={() => {
        dialog.current?.close();
        onCancel();
      }}
    >
      {cancelLabel}
    </Button>
  );
  const confirm = (
    <Button
      key="confirm"
      className={
        confirmTone === "danger" ? "ui-confirm-dialog__danger" : undefined
      }
      variant={primaryAction === "confirm" ? "primary" : "secondary"}
      onClick={() => {
        dialog.current?.close();
        onConfirm();
      }}
    >
      {confirmLabel}
    </Button>
  );

  return (
    <dialog
      ref={dialog}
      className="ui-confirm-dialog"
      aria-labelledby={id}
      aria-describedby={`${id}-description`}
      onCancel={(event) => {
        event.preventDefault();
        dialog.current?.close();
        onCancel();
      }}
    >
      <h2 id={id}>{title}</h2>
      <p id={`${id}-description`}>{description}</p>
      <div className="ui-confirm-dialog__actions">
        {primaryAction === "cancel" ? [confirm, cancel] : [cancel, confirm]}
      </div>
    </dialog>
  );
}
