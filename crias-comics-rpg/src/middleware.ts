import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/session";

const PUBLIC_PATHS = ["/login", "/registro"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname === "/favicon.ico"
  ) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;

  const isPublic = PUBLIC_PATHS.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );

  // Usuário autenticado tentando acessar login/registro -> redirecionar ao destino certo
  if (isPublic && session) {
    if (session.role === "GM") {
      return NextResponse.redirect(new URL("/gm", request.url));
    }
    if (session.characterId) {
      return NextResponse.redirect(
        new URL(`/personagem/${session.characterId}`, request.url)
      );
    }
    return NextResponse.redirect(new URL("/", request.url));
  }

  // Rotas protegidas sem sessão válida
  if (!isPublic && !session) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // Regra estrita: /gm é exclusivo para o Mestre
  if (pathname.startsWith("/gm") && session && session.role !== "GM") {
    if (session.characterId) {
      return NextResponse.redirect(
        new URL(`/personagem/${session.characterId}`, request.url)
      );
    }
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // Regra estrita: jogador só pode acessar /personagem/[seuProprioId]
  if (
    pathname.startsWith("/personagem/") &&
    session &&
    session.role !== "GM"
  ) {
    const segmentId = pathname.split("/")[2];
    if (segmentId && session.characterId && segmentId !== session.characterId) {
      return NextResponse.redirect(
        new URL(`/personagem/${session.characterId}`, request.url)
      );
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
