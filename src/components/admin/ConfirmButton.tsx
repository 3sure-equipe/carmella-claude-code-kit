"use client";

import { useRef } from "react";

/** Botão que pede confirmação num <dialog> acessível antes de executar. */
export function ConfirmButton({
  label,
  title,
  body,
  confirmLabel,
  onConfirm,
  className = "btn btn-ghost btn-sm",
  danger = false,
  disabled,
}: {
  label: string;
  title: string;
  body: string;
  confirmLabel: string;
  onConfirm: () => void;
  className?: string;
  danger?: boolean;
  disabled?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className={className} disabled={disabled} onClick={() => ref.current?.showModal()}>
        {label}
      </button>
      <dialog ref={ref} className="confirm" aria-labelledby={`dlg-${label}`}>
        <h2 id={`dlg-${label}`}>{title}</h2>
        <p>{body}</p>
        <div className="actions">
          <button type="button" className="btn btn-ghost" onClick={() => ref.current?.close()} autoFocus>
            Voltar
          </button>
          <button
            type="button"
            className="btn"
            style={danger ? { background: "var(--ember)", borderColor: "var(--ember)" } : undefined}
            onClick={() => {
              ref.current?.close();
              onConfirm();
            }}
          >
            {confirmLabel}
          </button>
        </div>
      </dialog>
    </>
  );
}
