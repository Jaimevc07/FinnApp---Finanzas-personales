// Lo que abre un QR impreso: cuenta el escaneo y lleva a la carta. Como el QR guarda el código y no la
// dirección de la carta, sigue sirviendo aunque el local cambie esa dirección. Pública (sin sesión).
import { NextResponse } from 'next/server';
import { contarEscaneo } from '@/lib/servidor/carta';

export const dynamic = 'force-dynamic';

export async function GET(req: Request, ctx: { params: Promise<{ codigo: string }> }) {
  const { codigo } = await ctx.params;
  const slug = await contarEscaneo(String(codigo).toLowerCase()).catch(() => null);
  const destino = new URL(`/carta/${slug ?? 'no-disponible'}`, req.url);
  return NextResponse.redirect(destino, { status: 302, headers: { 'Cache-Control': 'no-store' } });
}
