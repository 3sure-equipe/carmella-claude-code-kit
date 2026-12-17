/* eslint-disable @next/next/no-img-element -- imagens já otimizadas no upload (WebP em várias larguras) */
import type { Media } from "@/server/media";

export function mediaSrc(m: Pick<Media, "key">, w: number) {
  return `/media/${m.key}-${w}.webp`;
}

export function ResponsiveImage({
  media,
  sizes = "100vw",
  priority = false,
  alt,
  className,
}: {
  media: Pick<Media, "key" | "widths" | "width" | "height" | "alt">;
  sizes?: string;
  priority?: boolean;
  alt?: string;
  className?: string;
}) {
  const widths = [...media.widths].sort((a, b) => a - b);
  const largest = widths[widths.length - 1];
  const fallback = widths.find((w) => w >= 960) ?? largest;
  return (
    <img
      src={mediaSrc(media, fallback)}
      srcSet={widths.map((w) => `${mediaSrc(media, w)} ${w}w`).join(", ")}
      sizes={sizes}
      width={media.width}
      height={media.height}
      alt={alt ?? media.alt}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
      className={className}
    />
  );
}
