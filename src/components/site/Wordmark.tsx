/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import type { Media } from "@/server/media";
import { mediaSrc } from "../ResponsiveImage";

/** Usa o logotipo oficial enviado no painel; até lá, wordmark tipográfico provisório. */
export function Wordmark({ logo, onDark = false }: { logo?: Media | null; onDark?: boolean }) {
  return (
    <Link href="/" className="wordmark" aria-label="Carmella Boutique — página inicial">
      {logo ? (
        <img src={mediaSrc(logo, logo.widths[0])} alt="" className="wordmark-img" width={logo.width} height={logo.height} />
      ) : (
        <>
          Carmella
          <small style={onDark ? undefined : undefined}>Boutique</small>
        </>
      )}
    </Link>
  );
}
