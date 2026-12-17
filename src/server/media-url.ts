import type { Media } from "./media";

export function mediaUrl(m: Pick<Media, "key" | "widths">, prefer: number) {
  const w = [...m.widths].sort((a, b) => a - b).find((x) => x >= prefer) ?? m.widths[m.widths.length - 1];
  return `/media/${m.key}-${w}.webp`;
}
