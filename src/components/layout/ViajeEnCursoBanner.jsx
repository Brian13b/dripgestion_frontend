import { Link, useLocation } from 'react-router-dom';
import { Route, ArrowRight } from 'lucide-react';
import { useTenant } from '../../context/TenantContext';

// Mismo vencimiento que usa RepartoView para el viaje guardado.
const TIEMPO_EXPIRACION = 20 * 60 * 60 * 1000;

const leerViajeActivo = (tenantId) => {
  try {
    const guardado = localStorage.getItem(`t_${tenantId || 'default'}_viaje_activo`);
    if (!guardado) return null;
    const viaje = JSON.parse(guardado);
    if (Date.now() - (viaje.timestamp || 0) > TIEMPO_EXPIRACION) return null;
    if (!viaje.recorridoId || !viaje.clientesRuta?.length) return null;
    return viaje;
  } catch {
    return null;
  }
};

/**
 * Aviso fijo para volver al recorrido que quedó a medias. Se ve en cualquier pantalla de la
 * empresa menos en el propio reparto. Lee el viaje guardado en cada cambio de pantalla.
 */
export const ViajeEnCursoBanner = () => {
  const { tenant } = useTenant();
  const { pathname } = useLocation();

  if (pathname.startsWith('/reparto')) return null;

  const viaje = leerViajeActivo(tenant?.id);
  if (!viaje) return null;

  const total = viaje.clientesRuta.length;
  const parada = Math.min((viaje.indiceActual || 0) + 1, total);

  return (
    <div className="sticky top-0 z-30 bg-primary-dark text-white shadow-md">
      <Link
        to={`/reparto/${viaje.recorridoId}`}
        className="mx-auto flex max-w-[120rem] items-center gap-3 px-5 py-2.5 md:px-12 lg:px-16 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-white"
      >
        <Route className="h-5 w-5 shrink-0" aria-hidden="true" />
        <span className="min-w-0 flex-1 text-sm font-semibold leading-tight">
          Tenés un recorrido en curso
          <span className="block text-xs font-normal opacity-80">Parada {parada} de {total}</span>
        </span>
        <span className="flex shrink-0 items-center gap-1 text-sm font-bold">
          Volver <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </span>
      </Link>
    </div>
  );
};
