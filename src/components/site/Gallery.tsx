"use client";

import { useState } from "react";
import type { Media } from "@/server/media";
import { ResponsiveImage } from "../ResponsiveImage";

export function Gallery({ images, name }: { images: Media[]; name: string }) {
  const [i, setI] = useState(0);
  const current = images[i] ?? images[0];
  return (
    <div className="gallery">
      <div className="ratio ratio-portrait">
        <ResponsiveImage media={current} alt={current.alt || name} sizes="(min-width: 960px) 55vw, 100vw" priority={i === 0} />
      </div>
      {images.length > 1 ? (
        <div className="gallery-thumbs" role="group" aria-label="Fotos da peça">
          {images.map((m, idx) => (
            <button key={m.id} type="button" aria-current={idx === i} aria-label={`Ver foto ${idx + 1} de ${images.length}`} onClick={() => setI(idx)}>
              <div className="ratio ratio-portrait">
                <ResponsiveImage media={m} alt="" sizes="72px" />
              </div>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
