'use client';
// Red de seguridad para los enlaces de los correos de Supabase. Si la plantilla del correo es la de
// Supabase ({{ .ConfirmationURL }}) en vez de la nuestra, el enlace pasa por el /verify de Supabase y
// vuelve con la sesión en el fragmento (#access_token=…&refresh_token=…&type=signup). El servidor no ve
// el fragmento, así que aquí se toma la sesión, se guarda en las cookies y se sigue a la pantalla que toca.
import { useEffect } from 'react';
import { supabaseNavegador } from '@/lib/supabase/cliente';

export function SesionDesdeEnlace() {
  useEffect(() => {
    const hash = window.location.hash.slice(1);
    if (!hash || !/(^|&)(access_token|error_code|error)=/.test(hash)) return;
    const p = new URLSearchParams(hash);
    const limpiar = () => history.replaceState(null, '', window.location.pathname + window.location.search);

    if (p.get('error') || p.get('error_code')) {
      limpiar();
      if (window.location.pathname !== '/login') window.location.replace('/login?error=enlace');
      return;
    }
    const access_token = p.get('access_token');
    const refresh_token = p.get('refresh_token');
    if (!access_token || !refresh_token) return;
    const tipo = p.get('type');
    limpiar();
    supabaseNavegador().auth.setSession({ access_token, refresh_token }).then(({ error }) => {
      if (error) return window.location.replace('/login?error=enlace');
      window.location.replace(tipo === 'recovery' ? '/restablecer' : '/cuadernos?confirmada=1');
    });
  }, []);
  return null;
}
