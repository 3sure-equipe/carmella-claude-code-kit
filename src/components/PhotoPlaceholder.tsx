import { IconCamera } from "./icons";

/**
 * Espaço reservado elegante para fotos que ainda dependem de arquivo autorizado.
 * Nunca simula uma peça real.
 */
export function PhotoPlaceholder({
  title,
  hint,
  dark = false,
  compact = false,
}: {
  title: string;
  hint?: string;
  dark?: boolean;
  compact?: boolean;
}) {
  return (
    <div className={`ph${dark ? " dark" : ""}${compact ? " compact" : ""}`} role="img" aria-label={`Foto pendente: ${title}`}>
      <div className="ph-inner">
        <IconCamera />
        <span className="ph-label">Foto pendente</span>
        <span className="ph-title">{title}</span>
        {hint ? <span className="ph-hint">{hint}</span> : null}
      </div>
    </div>
  );
}
