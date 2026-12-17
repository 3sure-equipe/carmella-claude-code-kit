"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "../auth";
import { deleteCategory, deleteLook, saveCategory, saveLook, saveProduct, setProductStatus, type ProductStatus } from "../catalog";
import { getDb } from "../db";
import { UploadError } from "../media";
import { uploadFromForm } from "../uploads";
import { parseMoneyToCents } from "@/lib/pricing";
import { OCCASIONS, STYLES } from "@/lib/site-types";

export type FormState = { error?: string; fieldErrors?: Record<string, string>; ok?: string };

const STATUSES: ProductStatus[] = ["draft", "published", "archived"];

const str = (f: FormData, k: string, max = 2000) => String(f.get(k) ?? "").trim().slice(0, max);
const list = (raw: string) =>
  [...new Set(raw.split(/[,;\n]/).map((x) => x.trim()).filter(Boolean))].slice(0, 30).map((x) => x.slice(0, 40));
const ids = (f: FormData, k: string) =>
  f
    .getAll(k)
    .map((x) => Number(x))
    .filter((x) => Number.isInteger(x) && x > 0);

export async function saveProductAction(_: FormState, f: FormData): Promise<FormState> {
  await requireUser();
  const id = Number(f.get("id")) || null;
  const fieldErrors: Record<string, string> = {};
  const name = str(f, "name", 120);
  if (!name) fieldErrors.name = "Informe o nome da peça.";
  const priceRaw = str(f, "price", 30);
  const priceCents = priceRaw ? parseMoneyToCents(priceRaw) : null;
  if (priceRaw && (priceCents == null || priceCents <= 0)) fieldErrors.price = "Preço inválido. Use o formato 299,90.";
  const status = STATUSES.includes(f.get("status") as ProductStatus) ? (f.get("status") as ProductStatus) : "draft";
  const categoryId = Number(f.get("categoryId")) || null;
  if (categoryId && !(await (await getDb()).get("SELECT id FROM categories WHERE id = ?", categoryId))) fieldErrors.categoryId = "Categoria inválida.";
  if (Object.keys(fieldErrors).length) return { error: "Revise os campos destacados.", fieldErrors };

  let newIds: number[] = [];
  try {
    newIds = await uploadFromForm(f, "newImages", name);
  } catch (e) {
    if (e instanceof UploadError) return { error: e.message };
    throw e;
  }
  const keep = ids(f, "imageIds");
  const occasionsAllowed = new Set<string>(OCCASIONS.map((o) => o.value));
  const stylesAllowed = new Set<string>(STYLES.map((o) => o.value));
  const pid = await saveProduct(id, {
    name,
    description: str(f, "description", 3000),
    categoryId,
    priceCents,
    showPrice: f.get("showPrice") === "on",
    colors: list(str(f, "colors")),
    sizes: list(str(f, "sizes")),
    occasions: f.getAll("occasions").map(String).filter((x) => occasionsAllowed.has(x)),
    styles: f.getAll("styles").map(String).filter((x) => stylesAllowed.has(x)),
    isNew: f.get("isNew") === "on",
    isFeatured: f.get("isFeatured") === "on",
    status,
    sort: Number(f.get("sort")) || 0,
    imageIds: [...keep, ...newIds],
  });
  revalidatePath("/", "layout");
  redirect(`/admin/pecas/${pid}?ok=1`);
}

export async function productStatusAction(id: number, status: ProductStatus) {
  await requireUser();
  if (!STATUSES.includes(status)) return;
  await setProductStatus(id, status);
  revalidatePath("/", "layout");
}

/* Categorias */
export async function saveCategoryAction(_: FormState, f: FormData): Promise<FormState> {
  await requireUser();
  const name = str(f, "name", 60);
  if (!name) return { error: "Informe o nome da categoria." };
  await saveCategory(Number(f.get("id")) || null, name, Number(f.get("sort")) || 0);
  revalidatePath("/", "layout");
  return { ok: "Categoria salva." };
}

export async function deleteCategoryAction(id: number) {
  await requireUser();
  await deleteCategory(id);
  revalidatePath("/", "layout");
}

/* Looks */
export async function saveLookAction(_: FormState, f: FormData): Promise<FormState> {
  await requireUser();
  const id = Number(f.get("id")) || null;
  const title = str(f, "title", 100);
  if (!title) return { error: "Dê um nome ao look.", fieldErrors: { title: "Obrigatório." } };
  const productIds = ids(f, "productIds");
  const status = STATUSES.includes(f.get("status") as ProductStatus) ? (f.get("status") as ProductStatus) : "draft";
  if (status === "published" && productIds.length < 2) return { error: "Um look publicado precisa de pelo menos duas peças." };
  let mediaId = Number(f.get("mediaId")) || null;
  if (f.get("removePhoto") === "on") mediaId = null;
  try {
    const up = await uploadFromForm(f, "newImages", title);
    if (up[0]) mediaId = up[0];
  } catch (e) {
    if (e instanceof UploadError) return { error: e.message };
    throw e;
  }
  const lid = await saveLook(id, { title, description: str(f, "description", 500), mediaId, status, sort: Number(f.get("sort")) || 0, productIds });
  revalidatePath("/", "layout");
  redirect(`/admin/looks/${lid}?ok=1`);
}

export async function deleteLookAction(id: number) {
  await requireUser();
  await deleteLook(id);
  revalidatePath("/", "layout");
  redirect("/admin/looks");
}
