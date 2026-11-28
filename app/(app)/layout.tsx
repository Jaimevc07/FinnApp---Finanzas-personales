import { ProveedorPedidos } from '@/components/negocio/pedidos';
import { ProveedorFinanzas } from '@/components/proveedor';
import { Shell } from '@/components/shell';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProveedorFinanzas>
      <ProveedorPedidos>
        <Shell>{children}</Shell>
      </ProveedorPedidos>
    </ProveedorFinanzas>
  );
}
