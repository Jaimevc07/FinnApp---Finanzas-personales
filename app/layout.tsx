import type { Metadata, Viewport } from 'next';
import { Manrope } from 'next/font/google';
import { RegistrarSW } from '@/components/registrar-sw';
import { SesionDesdeEnlace } from '@/components/sesion-desde-enlace';
import './globals.css';
import { scriptTono } from '@/lib/tono';

const manrope = Manrope({ subsets: ['latin'], variable: '--font-manrope', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'Finanzas Hogar', template: '%s · Finanzas Hogar' },
  description: 'Presupuesto, plan de deudas, metas y registro de movimientos del hogar.',
  applicationName: 'Finanzas Hogar',
  appleWebApp: { capable: true, title: 'Finanzas', statusBarStyle: 'default' },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f4f3f0' },
    { media: '(prefers-color-scheme: dark)', color: '#000000' },
  ],
};

// Aplica el tema guardado antes de pintar, para evitar el destello claro/oscuro.
// También ajusta el color de la barra del celular cuando el tema elegido no es el del sistema.
const temaInicial = `try{var t=localStorage.getItem('fh-tema'),r=document.documentElement;if(t==='claro'||t==='oscuro'){r.dataset.theme=t==='oscuro'?'dark':'light';var c=t==='oscuro'?'#000000':'#f4f3f0';document.addEventListener('DOMContentLoaded',function(){document.querySelectorAll('meta[name="theme-color"]').forEach(function(m){m.setAttribute('content',c)})})}}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-CO" className={manrope.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: temaInicial + scriptTono }} />
      </head>
      <body className="min-h-dvh bg-bg font-sans text-ink antialiased">
        {children}
        <SesionDesdeEnlace />
        <RegistrarSW />
      </body>
    </html>
  );
}
