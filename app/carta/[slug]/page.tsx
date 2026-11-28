// Carta pública de un local: el título y las imágenes de la carta, una debajo de otra. Sin sesión,
// sin navegación y sin enlaces al resto de la app: no deja ver nada más del negocio.
import type { Metadata } from 'next';
import { UtensilsCrossed } from 'lucide-react';
import { cartaPublica } from '@/lib/servidor/carta';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const carta = await cartaPublica((await params).slug).catch(() => null);
  return { title: carta ? `Carta · ${carta.titulo}` : 'Carta no disponible', robots: { index: false } };
}

export default async function CartaPublica({ params }: Props) {
  const carta = await cartaPublica((await params).slug).catch(() => null);

  if (!carta || !carta.paginas.length) {
    return (
      <main className="grid min-h-dvh place-items-center px-6 text-center">
        <div>
          <span className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-surface-2 text-muted">
            <UtensilsCrossed className="size-6" strokeWidth={1.8} />
          </span>
          <h1 className="text-[20px] font-bold tracking-tight">Esta carta no está disponible</h1>
          <p className="mt-1 text-[14px] text-muted">Pídele al local que te la muestre o vuelve a escanear el código más tarde.</p>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-dvh w-full max-w-[760px] pb-10">
      <header className="sticky top-0 z-10 flex items-center gap-3 bg-bg/85 px-4 pt-[max(env(safe-area-inset-top),14px)] pb-3 backdrop-blur-xl">
        <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-ink text-on-ink">
          <UtensilsCrossed className="size-5" strokeWidth={2} />
        </span>
        <div className="min-w-0">
          <p className="text-[11px] font-semibold tracking-[0.12em] text-muted uppercase">Carta</p>
          <h1 className="truncate text-[20px] leading-tight font-bold tracking-tight">{carta.titulo}</h1>
        </div>
      </header>
      <div className="flex flex-col gap-2 sm:gap-3 sm:px-4">
        {carta.paginas.map((p, i) => (
          // Imagen normal (no next/image): viene de Supabase Storage ya reducida, y así no pasa por el optimizador
          // eslint-disable-next-line @next/next/no-img-element
          <img key={p.id} src={p.url} alt={`${carta.titulo}: página ${i + 1} de ${carta.paginas.length}`}
            width={p.ancho || undefined} height={p.alto || undefined}
            loading={i === 0 ? 'eager' : 'lazy'} decoding="async"
            className="h-auto w-full bg-surface-2 sm:rounded-2xl sm:shadow-card" />
        ))}
      </div>
      <p className="mt-6 px-4 text-center text-[11px] text-muted">Los precios y la disponibilidad los confirma el local.</p>
    </main>
  );
}
