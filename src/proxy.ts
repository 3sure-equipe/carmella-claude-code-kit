import { NextResponse, type NextRequest } from "next/server";

/**
 * Barreira otimista: sem cookie de sessão, nem renderiza o painel.
 * A verificação real (sessão válida no banco) acontece no servidor em cada
 * página e em cada Server Action via requireUser().
 */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith("/admin") && !pathname.startsWith("/admin/login")) {
    if (!req.cookies.get("carmella_session")?.value) {
      return NextResponse.redirect(new URL("/admin/login", req.url));
    }
  }
  const res = NextResponse.next();
  if (pathname.startsWith("/admin")) {
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
    res.headers.set("Cache-Control", "no-store");
  }
  return res;
}

export const config = { matcher: ["/admin/:path*"] };
