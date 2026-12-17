"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "../auth";
import { getMedia, UploadError, updateMediaMeta } from "../media";
import { getSettings, saveSettings } from "../settings";
import { uploadFromForm } from "../uploads";
import type { SiteSettings, VerifiedField } from "@/lib/site-types";

export type SettingsState = { error?: string; ok?: boolean };

const VERIFIED_KEYS = ["whatsapp", "phone", "email", "address", "hours", "instagram", "shipping"] as const;

export async function saveSettingsAction(_: SettingsState, f: FormData): Promise<SettingsState> {
  await requireUser();
  const cur = await getSettings();
  const s = (k: string, max = 4000) => String(f.get(k) ?? "").trim().slice(0, max);
  const next: SiteSettings = { ...cur };
  next.storeName = s("storeName", 80) || cur.storeName;
  next.tagline = s("tagline", 140);
  next.heroTitle = s("heroTitle", 120) || cur.heroTitle;
  next.heroSubtitle = s("heroSubtitle", 220);
  next.aboutTitle = s("aboutTitle", 120) || cur.aboutTitle;
  next.aboutBody = s("aboutBody", 8000);
  next.aboutApproved = f.get("aboutApproved") === "on";

  for (const k of VERIFIED_KEYS) {
    const field: VerifiedField = { ...cur[k], value: s(`${k}.value`, 600), verified: f.get(`${k}.verified`) === "on" };
    next[k] = field;
  }
  const digits = next.whatsapp.value.replace(/\D/g, "");
  if (next.whatsapp.value && (digits.length < 12 || digits.length > 13)) {
    return { error: "WhatsApp: use DDI + DDD + número, só dígitos. Ex.: 5551999998888." };
  }
  next.whatsapp.value = digits;
  if (next.instagram.value && !/^https:\/\/(www\.)?instagram\.com\/[\w.]+\/?$/.test(next.instagram.value)) {
    return { error: "Instagram: use o endereço completo, ex.: https://www.instagram.com/carmellastaevie_oficial/" };
  }
  if (next.email.value && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(next.email.value)) return { error: "E-mail inválido." };

  // fotos (ids mantidos + novos uploads)
  const keep = async (name: string) => {
    const allowed = await getMedia(f.getAll(name).map(Number));
    return f
      .getAll(name)
      .map(Number)
      .filter((id) => allowed.has(id));
  };
  try {
    const hero = await uploadFromForm(f, "heroImage", "Foto de abertura da Carmella Boutique");
    const logo = await uploadFromForm(f, "logoImage", "Logotipo Carmella");
    const about = await uploadFromForm(f, "aboutImages", "Carmella Boutique");
    const store = await uploadFromForm(f, "storeImages", "Espaço da Carmella Boutique");
    next.heroMediaId = hero[0] ?? (await keep("heroKeep"))[0] ?? null;
    next.logoMediaId = logo[0] ?? (await keep("logoKeep"))[0] ?? null;
    next.aboutMediaIds = [...(await keep("aboutKeep")), ...about];
    next.storeMediaIds = [...(await keep("storeKeep")), ...store];
  } catch (e) {
    if (e instanceof UploadError) return { error: e.message };
    throw e;
  }
  await saveSettings(next);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updateMediaAction(_: SettingsState, f: FormData): Promise<SettingsState> {
  await requireUser();
  const id = Number(f.get("id"));
  if (!Number.isInteger(id)) return { error: "Foto inválida." };
  await updateMediaMeta(id, {
    alt: String(f.get("alt") ?? "").trim().slice(0, 200),
    source: String(f.get("source") ?? "").trim().slice(0, 200),
    license: String(f.get("license") ?? "").trim().slice(0, 200),
  });
  revalidatePath("/", "layout");
  return { ok: true };
}
