import type { Metadata } from "next";
import { PasswordForm } from "@/components/admin/PasswordForm";
import { requireUser } from "@/server/auth";

export const metadata: Metadata = { title: "Minha conta" };

export default async function Account() {
  const user = await requireUser();
  return (
    <>
      <div className="admin-head">
        <div>
          <h1>Minha conta</h1>
          <p>
            {user.name} · {user.email} · {user.role === "owner" ? "Proprietária" : "Equipe"}
          </p>
        </div>
      </div>
      <PasswordForm />
    </>
  );
}
