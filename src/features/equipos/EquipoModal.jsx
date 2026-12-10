import { useState } from 'react';
import { Modal, ModalHeader, ModalFooter } from '../../components/primitives/Modal';
import { Button } from '../../components/primitives/Button';
import { useConfirm } from '../../components/primitives/ConfirmContext';
import { equiposService } from '../../api/equipoService';
import { notify } from '../../lib/notify';
import { ESTADOS } from './textos';

// A dónde puede pasar un dispenser desde cada estado (la entrega a un cliente se hace en su ficha).
const CAMBIOS = {
  deposito: [['reparacion', 'Mandar a reparación'], ['baja', 'Dar de baja']],
  cliente: [['deposito', 'Retirar al depósito'], ['reparacion', 'Retirar a reparación']],
  reparacion: [['deposito', 'Volver al depósito'], ['baja', 'Dar de baja']],
  baja: [['deposito', 'Volver al depósito']],
};

/** Alta (sin `equipo`) o edición de un dispenser. Se monta solo mientras está abierto. */
export const EquipoModal = ({ equipo, onClose, onGuardado }) => {
  const confirm = useConfirm();
  const [datos, setDatos] = useState({
    codigo: equipo?.codigo ?? '',
    descripcion: equipo?.descripcion ?? '',
    cuota: equipo?.cuota ?? '',
    notas: equipo?.notas ?? '',
  });
  const [guardando, setGuardando] = useState(false);
  const campo = (nombre) => ({ value: datos[nombre], onChange: (e) => setDatos({ ...datos, [nombre]: e.target.value }) });

  const ejecutar = async (accion, mensaje) => {
    setGuardando(true);
    try {
      await accion();
      notify.success(mensaje);
      onGuardado();
      onClose();
    } catch (error) {
      notify.error(error, 'No se pudo guardar el dispenser');
    } finally {
      setGuardando(false);
    }
  };

  const guardar = (e) => {
    e.preventDefault();
    const cuerpo = { ...datos, cuota: Number(datos.cuota || 0) };
    ejecutar(
      () => (equipo ? equiposService.update(equipo.id, cuerpo) : equiposService.create(cuerpo)),
      equipo ? 'Dispenser actualizado' : 'Dispenser agregado',
    );
  };

  const cambiar = async (estado, etiqueta) => {
    if (!(await confirm({ title: etiqueta, message: `Dispenser ${equipo.codigo}`, confirmLabel: etiqueta }))) return;
    ejecutar(() => equiposService.cambiarEstado(equipo.id, estado), 'Dispenser actualizado');
  };

  return (
    <Modal onClose={onClose}>
      <ModalHeader
        title={equipo ? equipo.codigo : 'Nuevo dispenser'}
        subtitle={equipo && [ESTADOS[equipo.estado], equipo.cliente_nombre].filter(Boolean).join(' · ')}
        onClose={onClose}
      />
      <div className="overflow-y-auto p-6">
        <form id="equipo-form" onSubmit={guardar} className="space-y-4">
          <label className="block text-xs font-bold text-secondary uppercase">
            Código o número
            <input required maxLength={30} className="field mt-1" placeholder="Ej: D-001" {...campo('codigo')} />
          </label>
          <label className="block text-xs font-bold text-secondary uppercase">
            Descripción
            <input maxLength={100} className="field mt-1" placeholder="Ej: Frío/calor" {...campo('descripcion')} />
          </label>
          <label className="block text-xs font-bold text-secondary uppercase">
            Cuota mensual ($)
            <input type="number" min="0" step="0.01" className="field mt-1" placeholder="0 = comodato" {...campo('cuota')} />
          </label>
          <label className="block text-xs font-bold text-secondary uppercase">
            Notas
            <input maxLength={300} className="field mt-1" {...campo('notas')} />
          </label>
        </form>
        {equipo && (
          <div className="flex flex-wrap gap-2 mt-5 pt-5 border-t border-sand-100">
            {CAMBIOS[equipo.estado].map(([estado, etiqueta]) => (
              <Button key={estado} variant={estado === 'baja' ? 'dangerSoft' : 'secondary'} size="sm" disabled={guardando} onClick={() => cambiar(estado, etiqueta)}>
                {etiqueta}
              </Button>
            ))}
          </div>
        )}
      </div>
      <ModalFooter>
        <Button type="submit" form="equipo-form" size="lg" fullWidth disabled={guardando}>
          {guardando ? 'Guardando...' : 'Guardar'}
        </Button>
      </ModalFooter>
    </Modal>
  );
};
