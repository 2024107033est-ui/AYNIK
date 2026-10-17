"use client";
import { useEffect, useRef, type ReactNode } from "react";
export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="app-modal"
      aria-label={title}
      onCancel={onClose}
    >
      <div className="modal-header">
        <strong>{title}</strong>
        <button
          className="button secondary"
          type="button"
          onClick={onClose}
          autoFocus
        >
          Cerrar
        </button>
      </div>
      {children}
    </dialog>
  );
}
