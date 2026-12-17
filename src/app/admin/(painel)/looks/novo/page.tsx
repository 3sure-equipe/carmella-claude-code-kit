import type { Metadata } from "next";
import Link from "next/link";
import { LookForm } from "@/components/admin/LookForm";
import { pickableProducts } from "@/server/admin-data";
import { requireUser } from "@/server/auth";

export const metadata: Metadata = { title: "Novo look" };

export default async function NewLook() {
  await requireUser();
  return (
    <>
      <div className="admin-head">
        <div>
          <p className="breadcrumbs">
            <Link href="/admin/looks">Looks</Link> / Novo
          </p>
          <h1>Novo look</h1>
        </div>
      </div>
      <LookForm products={(await pickableProducts())} v={{ id: null, title: "", description: "", status: "draft", sort: 0, productIds: [], photo: null }} />
    </>
  );
}
