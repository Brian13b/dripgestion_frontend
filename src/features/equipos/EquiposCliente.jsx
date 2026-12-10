import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { Modal, ModalHeader, ModalFooter } from '../../components/primitives/Modal';
import { Button } from '../../components/primitives/Button';
import { equiposService } from '../../api/equipoService';
import { notify } from '../../lib/notify';
import { textoCuota } from './textos';

const AsignarModal = ({ cliente, onClose, onHecho }) => {
  const [libres, setLibres] = useState(null);
  const [equipoId, setEquipoId] = useState('');
  const [cuota, setCuota] = useState('');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    let vigente = true;
    equiposService.getAll()
      .then((datos) => vigente && setLibres(datos.filter((e) => e.estado === 'deposito')))
      .catch((error) => vigente && notify.error(error, 'No se pudieron cargar los dispensers'));
    return () => { vigente = false; };
  }, []);

  const elegir = (id) => {
    setEquipoId(id);
    setCuota(libres.find((e) => String(e.id) === id)?.cuota ?? '');
  };

  const asignar = async (e) => {
    e.preventDefault();
    setGuardando(true);
    try {
      await equiposService.asignar(Number(equipoId), { cliente_id: cliente.id, cuota: Number(cuota || 0) });
      notify.success('Dispenser asignado');
      onHecho();
      onClose();
    } catch (error) {
      notify.error(error, 'No se pudo asignar el dispenser');
      setGuardando(false);
    }
  };

  return (
    <Modal onClose={onClose}>
      <ModalHeader title="Asignar dispenser" subtitle={cliente.nombre_negocio} onClose={onClose} />
      <div className="overflow-y-auto p-6">
        {libres?.length === 0 ? (
          <p className="text-secondary">No hay dispensers en depósito. Cargá uno en Productos y Envases → Dispensers.</p>
        ) : (
          <form id="asignar-form" onSubmit={asignar} className="space-y-4">
            <label className="block text-xs font-bold text-secondary uppercase">
              Dispenser
              <select required className="field mt-1" value={equipoId} onChange={(e) => elegir(e.target.value)}>
                <option value="">Elegir...</option>
                {(libres ?? []).map((e) => (
                  <option key={e.id} value={e.id}>{[e.codigo, e.descripcion].filter(Boolean).join(' · ')}</option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-bold text-secondary uppercase">
              Cuota mensual ($)
              <input type="number" min="0" step="0.01" className="field mt-1" placeholder="0 = comodato" value={cuota} onChange={(e) => setCuota(e.target.value)} />
            </label>
          </form>
        )}
      </div>
      <ModalFooter>
        <Button type="submit" form="asignar-form" size="lg" fullWidth disabled={guardando || !equipoId}>
          {guardando ? 'Guardando...' : 'Asignar'}
        </Button>
      </ModalFooter>
    </Modal>
  );
};

const RetirarModal = ({ equipo, onClose, onHecho }) => {
  const retirar = async (estado) => {
    try {
      await equiposService.cambiarEstado(equipo.id, estado);
      notify.success('Dispenser retirado');
      onHecho();
      onClose();
    } catch (error) {
      notify.error(error, 'No se pudo retirar el dispenser');
    }
  };

  return (
    <Modal onClose={onClose} size="sm">
      <ModalHeader title={`Retirar ${equipo.codigo}`} subtitle="¿A dónde va?" onClose={onClose} />
      <ModalFooter className="flex gap-2">
        <Button size="md" fullWidth onClick={() => retirar('deposito')}>Al depósito</Button>
        <Button size="md" variant="secondary" fullWidth onClick={() => retirar('reparacion')}>A reparación</Button>
      </ModalFooter>
    </Modal>
  );
};

/** Dispensers que tiene el cliente. Solo el administrador asigna o retira. */
export const EquiposCliente = ({ cliente, esAdmin }) => {
  const [equipos, setEquipos] = useState([]);
  const [version, setVersion] = useState(0);
  const [asignando, setAsignando] = useState(false);
  const [retirando, setRetirando] = useState(null);

  useEffect(() => {
    let vigente = true;
    equiposService.getAll({ cliente_id: cliente.id })
      .then((datos) => vigente && setEquipos(datos))
      .catch((error) => vigente && notify.error(error, 'No se pudieron cargar los dispensers'));
    return () => { vigente = false; };
  }, [cliente.id, version]);

  const recargar = () => setVersion((v) => v + 1);
  const cerrarAsignar = useCallback(() => setAsignando(false), []);
  const cerrarRetirar = useCallback(() => setRetirando(null), []);

  if (!esAdmin && equipos.length === 0) return null;

  return (
    <section className="bg-white rounded-3xl border border-sand-100 shadow-sm p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-primary-dark">Dispensers</h2>
        {esAdmin && <Button variant="secondary" size="sm" onClick={() => setAsignando(true)}><Plus size={16} /> Asignar</Button>}
      </div>
      {equipos.length === 0 ? (
        <p className="text-sm text-secondary mt-2">No tiene ninguno.</p>
      ) : (
        <ul className="divide-y divide-sand-100 mt-2">
          {equipos.map((e) => (
            <li key={e.id} className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="font-bold text-primary-dark truncate">{[e.codigo, e.descripcion].filter(Boolean).join(' · ')}</p>
                <p className="text-sm text-secondary">{textoCuota(e.cuota)}</p>
              </div>
              {esAdmin && <Button variant="ghost" size="sm" onClick={() => setRetirando(e)}>Retirar</Button>}
            </li>
          ))}
        </ul>
      )}

      {asignando && <AsignarModal cliente={cliente} onClose={cerrarAsignar} onHecho={recargar} />}
      {retirando && <RetirarModal equipo={retirando} onClose={cerrarRetirar} onHecho={recargar} />}
    </section>
  );
};
