import { useEffect, useState } from 'react';
import { Modal, ModalHeader } from '../../components/primitives/Modal';
import { LoadingState } from '../../components/primitives/StateBlock';
import { pedidosService } from '../../api/pedidoService';
import { notify } from '../../lib/notify';
import { Package } from 'lucide-react';
import { Miniatura } from '../../components/ui/Miniatura';
import { diaSemanaApi, fromISO, toISO, DIAS_LARGOS } from '../../lib/fechas';

/** Cuánto hay que subir al camión: suma de los pedidos confirmados de un día y una ruta. */
export const CargaModal = ({ recorridos, onClose }) => {
  const [fecha, setFecha] = useState(() => toISO(new Date()));
  const [recorridoId, setRecorridoId] = useState('');
  const [carga, setCarga] = useState(null);

  useEffect(() => {
    if (!fecha) return undefined;
    let vigente = true;
    pedidosService.carga({ fecha, ...(recorridoId && { recorrido_id: recorridoId }) })
      .then((datos) => vigente && setCarga(datos))
      .catch((error) => vigente && notify.error(error, 'No se pudo calcular la carga'));
    return () => { vigente = false; };
  }, [fecha, recorridoId]);

  const delDia = fecha ? recorridos.filter((r) => r.dia_semana === diaSemanaApi(fromISO(fecha))) : [];

  return (
    <Modal onClose={onClose}>
      <ModalHeader title="Carga del camión" subtitle="Pedidos confirmados, con los atrasados" onClose={onClose} />
      <div className="overflow-y-auto flex-1 p-6 space-y-4">
        <label className="block text-xs font-bold text-secondary uppercase">
          Día
          <input type="date" className="field mt-1" value={fecha} onChange={(e) => { setFecha(e.target.value); setRecorridoId(''); }} />
        </label>
        <label className="block text-xs font-bold text-secondary uppercase">
          Ruta
          <select className="field mt-1" value={recorridoId} onChange={(e) => setRecorridoId(e.target.value)}>
            <option value="">Todos los clientes</option>
            {delDia.map((r) => <option key={r.id} value={r.id}>{r.nombre} ({DIAS_LARGOS[r.dia_semana]})</option>)}
          </select>
        </label>
        {!carga ? (
          <LoadingState label="Calculando..." />
        ) : carga.length === 0 ? (
          <p className="py-4 text-center text-secondary">No hay pedidos para cargar.</p>
        ) : (
          <ul className="divide-y divide-sand-100">
            {carga.map((i) => (
              <li key={i.producto_id} className="flex items-center justify-between gap-3 py-2">
                <span className="flex items-center gap-3 font-bold text-primary-dark">
                  <Miniatura src={i.imagen_miniatura} icon={Package} size="sm" alt="" />
                  {i.nombre}
                </span>
                <span className="font-black tabular-nums text-primary-dark">{i.cantidad}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  );
};
