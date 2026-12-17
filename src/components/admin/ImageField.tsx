"use client";

import { useState } from "react";

export type ExistingImage = { id: number; url: string; alt: string };

/**
 * Fotos existentes (reordenar/remover) + envio de novas, com texto alternativo
 * e registro de origem/autorização (inventário de imagens).
 */
export function ImageField({
  existing = [],
  field = "newImages",
  keepName = "imageIds",
  multiple = true,
  label = "Fotos",
}: {
  existing?: ExistingImage[];
  field?: string;
  keepName?: string;
  multiple?: boolean;
  label?: string;
}) {
  const [items, setItems] = useState(existing);
  const [files, setFiles] = useState<File[]>([]);
  const move = (i: number, d: -1 | 1) =>
    setItems((xs) => {
      const j = i + d;
      if (j < 0 || j >= xs.length) return xs;
      const c = [...xs];
      [c[i], c[j]] = [c[j], c[i]];
      return c;
    });

  return (
    <fieldset className="field" style={{ border: 0, padding: 0, margin: 0, gap: "1rem" }}>
      <legend style={{ fontWeight: 600, marginBottom: ".5rem" }}>{label}</legend>
      {items.length ? (
        <div className="thumbs">
          {items.map((m, i) => (
            <div key={m.id} className="thumb">
              <input type="hidden" name={keepName} value={m.id} />
              <div className="ratio ratio-portrait">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={m.url} alt={m.alt} />
              </div>
              <span>{i === 0 ? "Capa" : `Foto ${i + 1}`}</span>
              <div className="tools">
                {multiple ? (
                  <>
                    <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Mover foto ${i + 1} para a esquerda`}>
                      ←
                    </button>
                    <button type="button" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label={`Mover foto ${i + 1} para a direita`}>
                      →
                    </button>
                  </>
                ) : null}
                <button type="button" onClick={() => setItems((xs) => xs.filter((x) => x.id !== m.id))} aria-label={`Remover foto ${i + 1}`}>
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : null}
      <div className="field">
        <label htmlFor={`${field}-input`}>{items.length ? "Adicionar fotos" : "Enviar fotos"}</label>
        <input
          id={`${field}-input`}
          type="file"
          name={field}
          accept="image/jpeg,image/png,image/webp,image/avif"
          multiple={multiple}
          onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
          aria-describedby={`${field}-hint`}
        />
        <p className="hint" id={`${field}-hint`}>
          JPG, PNG ou WebP até 12 MB. As fotos são otimizadas automaticamente, sem alterar cor ou proporção. Use apenas fotos da loja ou
          autorizadas.
        </p>
      </div>
      {files.length ? (
        <div style={{ display: "grid", gap: ".75rem" }}>
          {files.map((f, i) => (
            <div key={`${f.name}-${i}`} className="field">
              <label htmlFor={`${field}-alt-${i}`}>Descrição da foto “{f.name}” (para acessibilidade)</label>
              <input id={`${field}-alt-${i}`} name={`${field}Alt`} className="input" maxLength={200} placeholder="Ex.: Vestido midi verde-oliva em tecido leve, visto de frente" />
            </div>
          ))}
          <div className="grid-2">
            <div className="field">
              <label htmlFor={`${field}-src`}>Origem / fotógrafo</label>
              <input id={`${field}-src`} name={`${field}Source`} className="input" maxLength={200} placeholder="Ex.: Fotos da loja — celular da equipe" />
            </div>
            <div className="field">
              <label htmlFor={`${field}-lic`}>Autorização de uso</label>
              <input id={`${field}-lic`} name={`${field}License`} className="input" maxLength={200} placeholder="Ex.: Própria da loja / modelo autorizou" />
            </div>
          </div>
        </div>
      ) : null}
    </fieldset>
  );
}
