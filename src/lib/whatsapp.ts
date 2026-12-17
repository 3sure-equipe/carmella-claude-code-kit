/** Monta link wa.me com mensagem pré-preenchida. Nunca envia nada automaticamente. */
export function waLink(number: string | null | undefined, message?: string): string | null {
  const digits = (number ?? "").replace(/\D/g, "");
  if (digits.length < 10) return null;
  const q = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${digits}${q}`;
}

export function productMessage(opts: { name: string; ref: string; url: string; size?: string; color?: string }): string {
  const lines = [`Olá, Carmella! Vi no site e me interessei por esta peça:`, `• ${opts.name} (ref. ${opts.ref})`];
  if (opts.color) lines.push(`• Cor: ${opts.color}`);
  if (opts.size) lines.push(`• Tamanho: ${opts.size}`);
  lines.push("", "Ela está disponível?", opts.url);
  return lines.join("\n");
}

export function lookMessage(opts: { title?: string; items: { name: string; ref: string; size?: string }[]; url?: string }): string {
  const lines = [opts.title ? `Olá, Carmella! Montei um look no site (${opts.title}):` : "Olá, Carmella! Montei um look no site:"];
  for (const i of opts.items) lines.push(`• ${i.name} (ref. ${i.ref})${i.size ? ` — tam. ${i.size}` : ""}`);
  lines.push("", "Vocês têm essas peças disponíveis? Gostaria de provar.");
  if (opts.url) lines.push(opts.url);
  return lines.join("\n");
}
