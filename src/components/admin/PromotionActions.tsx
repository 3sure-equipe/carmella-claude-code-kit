"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import type { EffectiveStatus } from "@/lib/promotion-rules";
import { promotionStatusAction, type StatusResult } from "@/server/actions/promotions";
import { ConfirmButton } from "./ConfirmButton";

export function PromotionActions({ id, effective, title }: { id: number; effective: EffectiveStatus; title: string }) {
  const [pending, start] = useTransition();
  const [res, setRes] = useState<StatusResult | null>(null);
  const run = (a: Parameters<typeof promotionStatusAction>[1]) =>
    start(async () => {
      const r = await promotionStatusAction(id, a);
      if (r) setRes(r);
    });

  return (
    <div style={{ display: "grid", gap: ".5rem", justifyItems: "end" }}>
      <div className="row-actions" aria-busy={pending}>
        {effective !== "ended" ? (
          <Link href={`/admin/promocoes/${id}`} className="btn btn-ghost btn-sm">
            Editar
          </Link>
        ) : null}
        <button type="button" className="btn btn-ghost btn-sm" disabled={pending} onClick={() => run("duplicate")}>
          Duplicar
        </button>
        {effective === "draft" ? (
          <button type="button" className="btn btn-whats btn-sm" disabled={pending} onClick={() => run("publish")}>
            Publicar
          </button>
        ) : null}
        {effective === "active" || effective === "scheduled" ? (
          <button type="button" className="btn btn-ghost btn-sm" disabled={pending} onClick={() => run("pause")}>
            Pausar
          </button>
        ) : null}
        {effective === "paused" ? (
          <button type="button" className="btn btn-whats btn-sm" disabled={pending} onClick={() => run("resume")}>
            Retomar
          </button>
        ) : null}
        {effective !== "ended" && effective !== "draft" ? (
          <ConfirmButton
            label="Encerrar"
            title="Encerrar esta promoção?"
            body={`“${title}” sai do site imediatamente e não poderá voltar ao ar. O histórico fica guardado e você pode duplicá-la depois.`}
            confirmLabel="Encerrar promoção"
            danger
            disabled={pending}
            onConfirm={() => run("end")}
          />
        ) : null}
        {effective === "draft" ? (
          <ConfirmButton
            label="Apagar"
            title="Apagar este rascunho?"
            body={`O rascunho “${title}” será apagado definitivamente.`}
            confirmLabel="Apagar rascunho"
            danger
            disabled={pending}
            onConfirm={() => run("delete")}
          />
        ) : null}
      </div>
      {res && !res.ok ? (
        <div className="alert alert-error" role="alert" style={{ maxWidth: 460 }}>
          <span>{res.message}</span>
          {res.conflicts?.length ? (
            <ul>
              {res.conflicts.map((c) => (
                <li key={c.promotionId}>
                  {c.title}: {c.productNames.join(", ")}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
