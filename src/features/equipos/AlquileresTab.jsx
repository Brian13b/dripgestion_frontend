import { useCallback, useEffect, useState } from 'react';
import { clsx } from 'clsx';
import { PackageOpen } from 'lucide-react';
import { Button } from '../../components/primitives/Button';
import { LoadingState, EmptyState } from '../../components/primitives/StateBlock';
import { equiposService } from '../../api/equipoService';
import { notify } from '../../lib/notify';
import { EquipoModal } from './EquipoModal';
import { CuotasModal } from './CuotasModal';
import { ESTADOS, nombreEquipo, textoCuota } from './textos';

export const AlquileresTab = ({ creando, onCerrarAlta }) => {
  const [equipos, setEquipos] = useState(null);
  const [version, setVersion] = useState(0);
  const [editando, setEditando] = useState(null);
  const [verCuotas, setVerCuotas] = useState(false);

  useEffect(() => {
    let vigente = true;
    equiposService.getAll()
      .then((datos) => vigente && setEquipos(datos))
      .catch((error) => vigente && notify.error(error, 'No se pudieron cargar los alquileres'));
    return () => { vigente = false; };
  }, [version]);

  const recargar = () => setVersion((v) => v + 1);
  const cerrarEdicion = useCallback(() => setEditando(null), []);
  const cerrarCuotas = useCallback(() => setVerCuotas(false), []);

  if (!equipos) return <LoadingState label="Cargando alquileres..." />;

  const cuantos = (estado) => equipos.filter((e) => e.estado === estado).length;

  return (
    <div className="max-w-4xl space-y-3">
      {equipos.length === 0 ? (
        <EmptyState icon={PackageOpen} title="Todavía no cargaste equipos para alquilar o prestar" />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-semibold text-secondary">
              {cuantos('cliente')} en clientes · {cuantos('deposito')} en depósito · {cuantos('reparacion')} en reparación
            </p>
            <Button size="md" onClick={() => setVerCuotas(true)}>Generar cuotas del mes</Button>
          </div>
          <ul className="bg-white rounded-3xl border border-sand-100 shadow-sm overflow-hidden divide-y divide-sand-100">
            {equipos.map((e) => (
              <li key={e.id}>
                <button type="button" onClick={() => setEditando(e)} className={clsx('w-full flex items-center justify-between gap-3 px-5 py-3 text-left cursor-pointer hover:bg-sand-100/60', e.estado === 'baja' && 'opacity-50')}>
                  <span className="min-w-0">
                    <span className="block font-bold text-primary-dark truncate">{nombreEquipo(e)}</span>
                    <span className="block text-sm text-secondary truncate">{e.cliente_nombre ?? ESTADOS[e.estado]}</span>
                  </span>
                  <span className="shrink-0 text-sm font-bold tabular-nums text-primary-dark">{textoCuota(e.cuota)}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {creando && <EquipoModal onClose={onCerrarAlta} onGuardado={recargar} />}
      {editando && <EquipoModal equipo={editando} onClose={cerrarEdicion} onGuardado={recargar} />}
      {verCuotas && <CuotasModal onClose={cerrarCuotas} />}
    </div>
  );
};
