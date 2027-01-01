"use client";

import { useEffect, useId, useRef } from "react";
import { Button } from "./Button";

export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  onCancel,
  onConfirm,
}: {
  title: string;
  description: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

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
        <Button
          onClick={() => {
            dialog.current?.close();
            onCancel();
          }}
        >
          취소
        </Button>
        <Button
          variant="primary"
          onClick={() => {
            dialog.current?.close();
            onConfirm();
          }}
        >
          {confirmLabel}
        </Button>
      </div>
    </dialog>
  );
}
