"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { centsToInput, computePrice, formatBRL, formatPercent, parseMoneyToCents, parsePercent } from "@/lib/pricing";
import { validatePromotion, type PromotionDraft } from "@/lib/promotion-input";
import { REASONS, reasonLabel } from "@/lib/promotion-rules";
import { dateToStoreLocal, formatDateTime, storeLocalToDate } from "@/lib/time";
import { savePromotionAction, type SavePromotionResult } from "@/server/actions/promotions";

export type PickableProduct = {
  id: number;
  name: string;
  ref: string;
  priceCents: number | null;
  status: string;
  category: string | null;
  thumb: string | null;
};

import type { ItemState, PromotionFormInitial } from "@/lib/promotion-form";

export function PromotionForm({
  id,
  initial,
  products,
  currentStatus,
}: {
  id: number | null;
  initial: PromotionFormInitial;
  products: PickableProduct[];
  currentStatus: string | null;
}) {
  const [f, setF] = useState(initial);
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<SavePromotionResult | null>(null);
  const [touched, setTouched] = useState(false);
  const [pending, startTransition] = useTransition();
  const [openedAt] = useState(() => Date.now());
  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  const set = <K extends keyof PromotionFormInitial>(k: K, v: PromotionFormInitial[K]) => setF((s) => ({ ...s, [k]: v }));

  const draft: PromotionDraft = {
    title: f.title,
    reason: f.reason,
    reasonOther: f.reasonOther,
    showReason: f.showReason,
    discountType: f.discountType,
    percent: parsePercent(f.percent),
    conditions: f.conditions,
    startsLocal: f.startsLocal,
    endsLocal: f.endsLocal,
    items: f.items.map((i) => ({
      productId: i.productId,
      originalCents: parseMoneyToCents(i.original),
      promoCents: parseMoneyToCents(i.promo),
    })),
  };
  const live = validatePromotion(draft);
  const errors = touched && !live.ok ? live.errors : (result?.errors ?? {});
  const itemErrors = touched && !live.ok ? live.itemErrors : (result?.itemErrors ?? {});

  const selected = new Set(f.items.map((i) => i.productId));
  const toggle = (p: PickableProduct) => {
    setF((s) =>
      selected.has(p.id)
        ? { ...s, items: s.items.filter((i) => i.productId !== p.id) }
        : { ...s, items: [...s.items, { productId: p.id, original: centsToInput(p.priceCents), promo: "" }] },
    );
  };
  const setItem = (pid: number, patch: Partial<ItemState>) =>
    setF((s) => ({ ...s, items: s.items.map((i) => (i.productId === pid ? { ...i, ...patch } : i)) }));

  const filtered = products.filter((p) => {
    const q = query.trim().toLowerCase();
    return !q || p.name.toLowerCase().includes(q) || p.ref.toLowerCase().includes(q) || (p.category ?? "").toLowerCase().includes(q);
  });

  const startDate = storeLocalToDate(f.startsLocal);
  const endDate = storeLocalToDate(f.endsLocal);
  const startsInFuture = !!startDate && startDate.getTime() > openedAt;
  const isPublished = currentStatus === "published";

  const submit = (publish: boolean) => {
    setTouched(true);
    if (!live.ok) {
      setResult({ ok: false, message: "Revise os campos destacados." });
      requestAnimationFrame(() => document.getElementById("form-alert")?.focus());
      return;
    }
    startTransition(async () => {
      const r = await savePromotionAction(id, draft, publish);
      if (r) {
        setResult(r);
        requestAnimationFrame(() => document.getElementById("form-alert")?.focus());
      }
    });
  };

  // primeira peça válida para a prévia
  const previewItem = f.items
    .map((i) => {
      const r = computePrice({
        originalCents: parseMoneyToCents(i.original) ?? NaN,
        type: f.discountType,
        percent: parsePercent(f.percent),
        promoCents: parseMoneyToCents(i.promo),
      });
      return r.ok ? { p: byId.get(i.productId), r } : null;
    })
    .find(Boolean);

  const err = (k: string) =>
    errors[k] ? (
      <p className="error" id={`err-${k}`}>
        {errors[k]}
      </p>
    ) : null;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit(false);
      }}
      noValidate
    >
      {result && !result.ok ? (
        <div id="form-alert" tabIndex={-1} className="alert alert-error" role="alert" style={{ marginBottom: "1.5rem" }}>
          <strong>{result.message ?? "Não foi possível salvar."}</strong>
          {result.conflicts?.length ? (
            <ul>
              {result.conflicts.map((c) => (
                <li key={c.promotionId}>
                  <Link href={`/admin/promocoes/${c.promotionId}`}>{c.title}</Link>: {c.productNames.join(", ")}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      {/* 1. Sobre */}
      <section className="panel" aria-labelledby="s1">
        <h2 id="s1">
          1. Sobre a promoção<small>O nome aparece no site; o motivo só aparece se você marcar.</small>
        </h2>
        <div className="field">
          <label htmlFor="title">Nome da promoção *</label>
          <input
            id="title"
            className="input"
            value={f.title}
            maxLength={90}
            placeholder="Ex.: Últimas peças do verão"
            onChange={(e) => set("title", e.target.value)}
            aria-invalid={!!errors.title}
            aria-describedby={errors.title ? "err-title" : undefined}
          />
          {err("title")}
        </div>
        <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className="label" style={{ fontWeight: 600, marginBottom: ".5rem" }}>
            Motivo *
          </legend>
          <div className="radio-cards">
            {REASONS.map((r) => (
              <label key={r.value} className="radio-card">
                <input type="radio" name="reason" value={r.value} checked={f.reason === r.value} onChange={() => set("reason", r.value)} />
                <strong>{r.label}</strong>
              </label>
            ))}
          </div>
          {err("reason")}
        </fieldset>
        {f.reason === "outro" ? (
          <div className="field">
            <label htmlFor="reasonOther">Qual o motivo? *</label>
            <input
              id="reasonOther"
              className="input"
              maxLength={60}
              value={f.reasonOther}
              onChange={(e) => set("reasonOther", e.target.value)}
              aria-invalid={!!errors.reasonOther}
            />
            {err("reasonOther")}
          </div>
        ) : null}
        <label className="check-row">
          <input type="checkbox" checked={f.showReason} onChange={(e) => set("showReason", e.target.checked)} />
          <span>
            Mostrar o motivo para as clientes
            <br />
            <span className="note">Aparece como “{reasonLabel(f.reason, f.reasonOther)}” acima do nome. Desmarcado, fica só no painel.</span>
          </span>
        </label>
        <div className="field">
          <label htmlFor="conditions">Condições (opcional)</label>
          <textarea
            id="conditions"
            className="textarea"
            maxLength={400}
            value={f.conditions}
            placeholder="Ex.: Válido para pagamento à vista. Não cumulativo com outras ofertas."
            onChange={(e) => set("conditions", e.target.value)}
            aria-describedby="hint-cond"
          />
          <p className="hint" id="hint-cond">
            Aparece para as clientes. {400 - f.conditions.length} caracteres restantes.
          </p>
          {err("conditions")}
        </div>
      </section>

      {/* 2. Desconto */}
      <section className="panel" aria-labelledby="s2">
        <h2 id="s2">
          2. Tipo de desconto<small>Escolha uma forma. O sistema calcula a outra automaticamente.</small>
        </h2>
        <div className="radio-cards" role="radiogroup" aria-label="Tipo de desconto">
          <label className="radio-card">
            <input type="radio" name="dtype" value="percent" checked={f.discountType === "percent"} onChange={() => set("discountType", "percent")} />
            <strong>Porcentagem</strong>
            <span>Ex.: 30% em todas as peças selecionadas</span>
          </label>
          <label className="radio-card">
            <input type="radio" name="dtype" value="fixed" checked={f.discountType === "fixed"} onChange={() => set("discountType", "fixed")} />
            <strong>Preço promocional fixo</strong>
            <span>Você digita o novo preço de cada peça</span>
          </label>
        </div>
        {f.discountType === "percent" ? (
          <div className="field" style={{ maxWidth: 260 }}>
            <label htmlFor="percent">Desconto *</label>
            <div className="input-affix">
              <input
                id="percent"
                className="input"
                inputMode="decimal"
                value={f.percent}
                placeholder="30"
                onChange={(e) => set("percent", e.target.value)}
                aria-invalid={!!errors.percent}
                aria-describedby="hint-pct"
              />
              <span>%</span>
            </div>
            <p className="hint" id="hint-pct">
              Maior que 0 e até 100.
            </p>
            {err("percent")}
          </div>
        ) : null}
      </section>

      {/* 3. Peças */}
      <section className="panel" aria-labelledby="s3">
        <h2 id="s3">
          3. Peças da promoção<small>Selecione uma ou várias. O preço original vem do cadastro e pode ser ajustado aqui.</small>
        </h2>
        {products.length ? (
          <>
            <div className="field">
              <label htmlFor="q">Buscar peça</label>
              <input id="q" className="input" type="search" placeholder="Nome, referência ou categoria" value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
            <div className="picker" role="group" aria-label="Peças do catálogo">
              {filtered.map((p) => (
                <label key={p.id}>
                  <input type="checkbox" checked={selected.has(p.id)} onChange={() => toggle(p)} />
                  {p.thumb ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.thumb} alt="" width={44} height={55} style={{ objectFit: "cover", width: 44, height: 55 }} />
                  ) : (
                    <span className="ph" style={{ width: 44, height: 55, padding: 0 }} aria-hidden="true" />
                  )}
                  <span>
                    <strong>{p.name}</strong>
                    <br />
                    <span className="note">
                      {p.ref}
                      {p.category ? ` · ${p.category}` : ""}
                      {p.status !== "published" ? " · não publicada no site" : ""}
                    </span>
                  </span>
                  <span className="note">{p.priceCents != null ? formatBRL(p.priceCents) : "sem preço"}</span>
                </label>
              ))}
              {!filtered.length ? <p style={{ padding: "1rem" }}>Nenhuma peça encontrada.</p> : null}
            </div>
          </>
        ) : (
          <div className="alert alert-warn">
            Cadastre peças antes de criar uma promoção. <Link href="/admin/pecas/nova">Cadastrar peça</Link>
          </div>
        )}
        {err("items")}

        {f.items.length ? (
          <>
            {f.discountType === "fixed" && f.items.length > 1 ? (
              <FixedForAll onApply={(v) => setF((s) => ({ ...s, items: s.items.map((i) => ({ ...i, promo: v })) }))} />
            ) : null}
            <div className="table-scroll">
            <table className="items-table">
              <caption className="sr-only">Peças selecionadas e preços calculados</caption>
              <thead>
                <tr>
                  <th scope="col">Peça</th>
                  <th scope="col">Preço original</th>
                  <th scope="col">Preço promocional</th>
                  <th scope="col">Desconto</th>
                  <th scope="col">
                    <span className="sr-only">Remover</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {f.items.map((i) => {
                  const p = byId.get(i.productId);
                  const r = computePrice({
                    originalCents: parseMoneyToCents(i.original) ?? NaN,
                    type: f.discountType,
                    percent: parsePercent(f.percent),
                    promoCents: parseMoneyToCents(i.promo),
                  });
                  const e = itemErrors[i.productId];
                  return (
                    <tr key={i.productId}>
                      <td>
                        {p?.name ?? `Peça #${i.productId}`}
                        <br />
                        <span className="note">{p?.ref}</span>
                        {e ? <p className="error">{e}</p> : null}
                      </td>
                      <td data-label="Original">
                        <div className="input-affix">
                          <span>R$</span>
                          <input
                            className="input"
                            inputMode="decimal"
                            aria-label={`Preço original de ${p?.name}`}
                            value={i.original}
                            onChange={(ev) => setItem(i.productId, { original: ev.target.value })}
                            aria-invalid={!!e}
                          />
                        </div>
                      </td>
                      <td data-label="Promocional" className="num">
                        {f.discountType === "fixed" ? (
                          <div className="input-affix">
                            <span>R$</span>
                            <input
                              className="input"
                              inputMode="decimal"
                              aria-label={`Preço promocional de ${p?.name}`}
                              value={i.promo}
                              onChange={(ev) => setItem(i.productId, { promo: ev.target.value })}
                              aria-invalid={!!e}
                            />
                          </div>
                        ) : r.ok ? (
                          <strong>{formatBRL(r.promoCents)}</strong>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td data-label="Desconto" className="num">
                        {r.ok ? (
                          <strong style={{ color: "var(--ember)" }}>
                            −{formatPercent(r.percent)} <span className="note">({formatBRL(r.originalCents - r.promoCents)})</span>
                          </strong>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td>
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => p && toggle(p)} aria-label={`Remover ${p?.name}`}>
                          Remover
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
          </>
        ) : null}
      </section>

      {/* 4. Período */}
      <section className="panel" aria-labelledby="s4">
        <h2 id="s4">
          4. Período<small>Horário de Brasília. A promoção sai do ar sozinha no fim do período.</small>
        </h2>
        <div className="grid-2">
          <div className="field">
            <label htmlFor="starts">Começa em *</label>
            <input
              id="starts"
              type="datetime-local"
              className="input"
              value={f.startsLocal}
              onChange={(e) => set("startsLocal", e.target.value)}
              aria-invalid={!!errors.startsLocal}
            />
            <button type="button" className="text-link" style={{ background: "none", border: 0, cursor: "pointer", justifySelf: "start" }} onClick={() => set("startsLocal", dateToStoreLocal(new Date()))}>
              Começar agora
            </button>
            {err("startsLocal")}
          </div>
          <div className="field">
            <label htmlFor="ends">Termina em *</label>
            <input
              id="ends"
              type="datetime-local"
              className="input"
              value={f.endsLocal}
              min={f.startsLocal || undefined}
              onChange={(e) => set("endsLocal", e.target.value)}
              aria-invalid={!!errors.endsLocal}
            />
            {err("endsLocal")}
          </div>
        </div>
      </section>

      {/* 5. Prévia */}
      <section className="panel" aria-labelledby="s5">
        <h2 id="s5">
          5. Prévia<small>Assim a promoção aparece no site.</small>
        </h2>
        <div className="preview">
          {f.showReason ? <p className="eyebrow">{reasonLabel(f.reason, f.reasonOther)}</p> : null}
          <p style={{ fontFamily: "var(--font-display)", fontSize: "var(--step-3)", lineHeight: 1.05 }}>{f.title || "Nome da promoção"}</p>
          {startDate && endDate && endDate > startDate ? (
            <p className="note">
              No ar de {formatDateTime(startDate)} até {formatDateTime(endDate)}.
              {startsInFuture ? " Ficará agendada até o início." : ""}
            </p>
          ) : null}
          {f.conditions ? <p>{f.conditions}</p> : null}
          {previewItem?.p ? (
            <div className="card preview-card">
              <div className="card-media ratio ratio-portrait">
                {previewItem.p.thumb ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={previewItem.p.thumb} alt="" />
                ) : (
                  <div className="ph" aria-hidden="true" />
                )}
                <div className="card-badges">
                  <span className="badge badge-promo">−{formatPercent(previewItem.r.percent)}</span>
                </div>
              </div>
              <p className="card-title">{previewItem.p.name}</p>
              <p className="price is-promo">
                <span className="now">{formatBRL(previewItem.r.promoCents)}</span>
                <s className="was">{formatBRL(previewItem.r.originalCents)}</s>
                <span className="off">−{formatPercent(previewItem.r.percent)}</span>
              </p>
            </div>
          ) : (
            <p className="note">Selecione peças e informe o desconto para ver o cartão.</p>
          )}
        </div>
      </section>

      <div className="sticky-actions">
        <Link href="/admin/promocoes" className="btn btn-ghost">
          Cancelar
        </Link>
        {!isPublished ? (
          <button type="submit" className="btn btn-ghost" disabled={pending}>
            {pending ? "Salvando…" : currentStatus === "paused" ? "Salvar (continua pausada)" : "Salvar rascunho"}
          </button>
        ) : null}
        <button type="button" className="btn btn-whats" disabled={pending} onClick={() => submit(true)}>
          {pending ? "Salvando…" : isPublished ? "Salvar alterações no ar" : startsInFuture ? "Agendar publicação" : "Publicar agora"}
        </button>
      </div>
    </form>
  );
}

function FixedForAll({ onApply }: { onApply: (v: string) => void }) {
  const [v, setV] = useState("");
  return (
    <div style={{ display: "flex", gap: ".75rem", alignItems: "end", flexWrap: "wrap" }}>
      <div className="field" style={{ maxWidth: 220 }}>
        <label htmlFor="fixall">Mesmo preço para todas</label>
        <div className="input-affix">
          <span>R$</span>
          <input id="fixall" className="input" inputMode="decimal" value={v} onChange={(e) => setV(e.target.value)} />
        </div>
      </div>
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => onApply(v)} disabled={!v}>
        Aplicar
      </button>
    </div>
  );
}
