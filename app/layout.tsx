import type { Metadata, Viewport } from 'next';
import { Geist } from 'next/font/google';
import { RegistrarSW } from '@/components/registrar-sw';
import { SesionDesdeEnlace } from '@/components/sesion-desde-enlace';
import './globals.css';
import { scriptTono } from '@/lib/tono';

// Tipografía de toda la app: Geist (desde 2027-01; antes Manrope)
const geist = Geist({ subsets: ['latin'], variable: '--font-geist', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'FinnApp · Finanzas personales y negocios', template: '%s · FinnApp' },
  description: 'Finanzas personales y negocios: presupuesto, gastos, deudas, metas y pedidos en un solo lugar.',
  applicationName: 'FinnApp',
  appleWebApp: { capable: true, title: 'FinnApp', statusBarStyle: 'default' },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#000000' },
  ],
};

// Aplica el tema guardado antes de pintar, para evitar el destello claro/oscuro.
// También ajusta el color de la barra del celular cuando el tema elegido no es el del sistema.
const temaInicial = `try{var t=localStorage.getItem('fh-tema'),r=document.documentElement;if(t==='claro'||t==='oscuro'){r.dataset.theme=t==='oscuro'?'dark':'light';var c=t==='oscuro'?'#000000':'#ffffff';document.addEventListener('DOMContentLoaded',function(){document.querySelectorAll('meta[name="theme-color"]').forEach(function(m){m.setAttribute('content',c)})})}}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-CO" className={geist.variable} suppressHydrationWarning>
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
