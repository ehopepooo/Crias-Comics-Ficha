import Link from "next/link";
import { ShieldAlert } from "lucide-react";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-comic-ink px-4">
      <div className="comic-panel w-full max-w-md overflow-hidden text-center shadow-comic-red">
        <div className="comic-banner-red justify-center">
          <h1 className="comic-banner-title text-lg">
            PÁGINA NÃO LOCALIZADA!
          </h1>
        </div>
        <div className="p-7">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center border-2 border-comic-ink bg-comic-yellow text-comic-ink shadow-comic-xs">
            <ShieldAlert className="h-8 w-8" />
          </div>
          <p className="font-display text-xl font-bold italic uppercase text-comic-ink">
            Arquivo Desaparecido
          </p>
          <p className="mt-2 text-sm text-comic-muted">
            A ficha ou rota solicitada não existe ou você não possui autorização
            para acessá-la.
          </p>
          <Link href="/" className="comic-btn-red mt-6 inline-flex">
            Retornar à Página Inicial
          </Link>
        </div>
      </div>
    </main>
  );
}
