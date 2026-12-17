import { saveUpload } from "./media";

/**
 * Sobe os arquivos do campo `field` (com textos alternativos/crédito).
 * Fica fora de arquivos "use server" para não virar endpoint público:
 * só é chamado por ações que já validaram a sessão.
 */
export async function uploadFromForm(f: FormData, field = "newImages", fallbackAlt = ""): Promise<number[]> {
  const files = f.getAll(field).filter((x): x is File => x instanceof File && x.size > 0);
  const alts = f.getAll(`${field}Alt`).map(String);
  const source = String(f.get(`${field}Source`) ?? "").trim().slice(0, 200);
  const license = String(f.get(`${field}License`) ?? "").trim().slice(0, 200);
  const out: number[] = [];
  for (let i = 0; i < files.length && i < 12; i++) {
    const m = await saveUpload(files[i], { alt: (alts[i] || fallbackAlt).slice(0, 200), source, license });
    out.push(m.id);
  }
  return out;
}
