import { useEffect, useState } from 'react';
import { Bell, BellOff } from 'lucide-react';
import { Button } from '../../components/primitives/Button';
import { activarPush, desactivarPush, estadoPush } from '../../lib/push';
import { notify } from '../../lib/notify';

const AYUDA = {
  instalar: 'En iPhone, primero agregá la app a la pantalla de inicio (Compartir → Agregar a inicio) y abrila desde ahí.',
  bloqueado: 'Los avisos están bloqueados en este navegador. Habilitalos desde los permisos del sitio y volvé a intentar.',
  'no-soportado': 'Este navegador no permite recibir avisos.',
};

/** Tarjeta para que el repartidor active el aviso en el celular cuando le asignan o le cambian un turno. */
export const AvisosTurnos = () => {
  const [estado, setEstado] = useState(null);
  const [trabajando, setTrabajando] = useState(false);

  useEffect(() => {
    let vivo = true;
    estadoPush().then((e) => vivo && setEstado(e)).catch(() => vivo && setEstado('no-soportado'));
    return () => { vivo = false; };
  }, []);

  if (!estado) return null;

  const alternar = async () => {
    setTrabajando(true);
    try {
      setEstado(estado === 'activo' ? await desactivarPush() : await activarPush());
    } catch (error) {
      notify.error(error, 'No se pudieron activar los avisos');
    } finally {
      setTrabajando(false);
    }
  };

  const activo = estado === 'activo';
  const puede = estado === 'activo' || estado === 'inactivo';

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-3xl border border-primary-light/20 bg-white p-4 shadow-sm">
      <div className="flex items-start gap-3 min-w-0">
        <span className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-2xl bg-primary-light/20 text-primary-dark">
          {activo ? <Bell size={20} /> : <BellOff size={20} />}
        </span>
        <div className="min-w-0">
          <p className="font-bold text-primary-dark">{activo ? 'Avisos de turnos activados' : 'Avisos de turnos'}</p>
          <p className="text-sm text-secondary">
            {puede
              ? activo
                ? 'Te avisamos en este celular cuando te asignen, cambien o cancelen un turno.'
                : 'Activalos para enterarte en el celular cuando te asignen, cambien o cancelen un turno.'
              : AYUDA[estado]}
          </p>
        </div>
      </div>
      {puede && (
        <Button variant={activo ? 'secondary' : 'primary'} size="md" onClick={alternar} disabled={trabajando} className="shrink-0">
          {activo ? 'Desactivar' : 'Activar avisos'}
        </Button>
      )}
    </div>
  );
};
