import Link from "next/link";
import { AdminNav } from "@/components/admin/AdminNav";
import { logoutAction } from "@/server/actions/auth";
import { requireUser } from "@/server/auth";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="admin">
      <aside className="admin-side on-dark">
        <Link href="/admin" className="wordmark" aria-label="Painel Carmella — início">
          Carmella<small>Painel</small>
        </Link>
        <AdminNav />
        <div className="side-foot">
          <a href="/" target="_blank" rel="noopener" className="who" style={{ color: "inherit" }}>
            Ver o site ↗
          </a>
          <span className="who">{user.name}</span>
          <form action={logoutAction}>
            <button type="submit">Sair</button>
          </form>
        </div>
      </aside>
      <main className="admin-main" id="conteudo">
        {children}
      </main>
    </div>
  );
}
