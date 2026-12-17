import type { Metadata } from "next";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { requireUser } from "@/server/auth";
import { getMedia } from "@/server/media";
import { mediaUrl } from "@/server/media-url";
import { getSettings } from "@/server/settings";

export const metadata: Metadata = { title: "Dados da loja" };

export default async function StoreSettings() {
  await requireUser();
  const s = (await getSettings());
  const all = (await getMedia([s.heroMediaId, s.logoMediaId, ...s.aboutMediaIds, ...s.storeMediaIds]));
  const toImg = (ids: (number | null)[]) =>
    ids
      .map((id) => (id == null ? undefined : all.get(id)))
      .filter((m) => !!m)
      .map((m) => ({ id: m.id, url: mediaUrl(m, 480), alt: m.alt }));
  return (
    <>
      <div className="admin-head">
        <div>
          <h1>Dados da loja</h1>
          <p>Contato, textos e fotos institucionais. Alterações aparecem no site imediatamente.</p>
        </div>
      </div>
      <SettingsForm
        s={s}
        images={{ hero: toImg([s.heroMediaId]), logo: toImg([s.logoMediaId]), about: toImg(s.aboutMediaIds), store: toImg(s.storeMediaIds) }}
      />
    </>
  );
}
