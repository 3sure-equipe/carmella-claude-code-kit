"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/admin", label: "Início", exact: true },
  { href: "/admin/promocoes", label: "Promoções" },
  { href: "/admin/pecas", label: "Peças" },
  { href: "/admin/looks", label: "Looks" },
  { href: "/admin/categorias", label: "Categorias" },
  { href: "/admin/loja", label: "Dados da loja" },
  { href: "/admin/fotos", label: "Fotos" },
  { href: "/admin/conta", label: "Minha conta" },
];

export function AdminNav() {
  const path = usePathname();
  return (
    <nav aria-label="Painel">
      <ul>
        {ITEMS.map((i) => {
          const current = i.exact ? path === i.href : path === i.href || path.startsWith(`${i.href}/`);
          return (
            <li key={i.href}>
              <Link href={i.href} aria-current={current ? "page" : undefined}>
                {i.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
