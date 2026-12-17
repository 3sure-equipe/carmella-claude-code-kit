"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { IconClose, IconHeart, IconMenu, IconWhats } from "../icons";
import { FavoritesCount } from "./FavoriteButton";
import { NAV } from "./nav";

function isCurrent(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function HeaderNav({ whatsHref, wordmark }: { whatsHref: string | null; wordmark: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    const toggle = toggleRef.current;
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
      toggle?.focus();
    };
  }, [open]);

  return (
    <>
      <nav className="main-nav" aria-label="Principal">
        <ul>
          {NAV.map((n) => (
            <li key={n.href}>
              <Link
                href={n.href}
                aria-current={isCurrent(pathname, n.href) ? "page" : undefined}
                className={"promo" in n ? "nav-promo" : undefined}
              >
                {n.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="header-actions">
        <Link href="/favoritos" className="icon-btn" aria-label="Favoritos">
          <IconHeart />
          <FavoritesCount />
        </Link>
        {whatsHref ? (
          <a className="btn btn-whats btn-sm header-whats" href={whatsHref} target="_blank" rel="noopener noreferrer">
            <IconWhats /> WhatsApp
          </a>
        ) : null}
        <button
          ref={toggleRef}
          type="button"
          className="icon-btn menu-toggle"
          aria-expanded={open}
          aria-controls="menu-mobile"
          aria-label="Abrir menu"
          onClick={() => setOpen(true)}
        >
          <IconMenu />
        </button>
      </div>
      {open && typeof document !== "undefined" ? createPortal(
        <div id="menu-mobile" className="mobile-menu on-dark" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="top">
            {wordmark}
            <button ref={closeRef} type="button" className="icon-btn" aria-label="Fechar menu" onClick={() => setOpen(false)}>
              <IconClose />
            </button>
          </div>
          <nav aria-label="Principal (celular)">
            <ul>
              {NAV.map((n) => (
                <li key={n.href}>
                  <Link href={n.href} aria-current={isCurrent(pathname, n.href) ? "page" : undefined}>
                    {n.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/favoritos" aria-current={isCurrent(pathname, "/favoritos") ? "page" : undefined}>
                  Favoritos
                </Link>
              </li>
            </ul>
          </nav>
          <div className="foot">
            {whatsHref ? (
              <a className="btn btn-whats btn-block" href={whatsHref} target="_blank" rel="noopener noreferrer">
                <IconWhats /> Conversar pelo WhatsApp
              </a>
            ) : null}
          </div>
        </div>,
        document.body,
      ) : null}
    </>
  );
}
