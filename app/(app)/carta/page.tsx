'use client';
// Gestión de la carta por QR del negocio (con sesión). La carta pública es /carta/[slug].
import { PantallaCarta } from '@/components/negocio/pantalla-carta';
import { ConDatos } from '@/components/shell';

export default function Carta() {
  return (
    <ConDatos>
      <PantallaCarta />
    </ConDatos>
  );
}
