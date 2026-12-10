import { useEffect, useState } from 'react';
import { Undo2 } from 'lucide-react';
import { Modal, ModalHeader, ModalFooter } from '../../components/primitives/Modal';
import { Button } from '../../components/primitives/Button';
import { useConfirm } from '../../components/primitives/ConfirmContext';
import { turnoService } from '../../api/turnoService';
import { notify } from '../../lib/notify';
import { addDays, addMonths, formatear, fromISO, hhmm, toISO } from '../../lib/fechas';

const MAX_DIAS_CONSULTA = 93; // tope de GET /logistica/turnos
const MAX_MESES = 24;

/** El listado acepta tramos cortos: se pide el rango de a partes. */
const listarRango = async (recorridoId, desde, hasta) => {
  const pedidos = [];
  for (let ini = fromISO(desde); toISO(ini) <= hasta; ini = addDays(ini, MAX_DIAS_CONSULTA)) {
    const fin = toISO(addDays(ini, MAX_DIAS_CONSULTA - 1));
    pedidos.push(turnoService.listar(toISO(ini), fin < hasta ? fin : hasta, { recorrido_id: recorridoId }));
  }
  return (await Promise.all(pedidos)).flat();
};

const Etiqueta = ({ children }) => (
  <label className="block text-xs font-bold text-secondary uppercase mb-2 ml-1 tracking-widest">{children}</label>
);

/** Borra los turnos futuros de una ruta entre dos fechas, mostrando antes cuáles son. */
export const DeshacerModal = ({ recorridos, recorridoInicial, onClose, onSaved }) => {
  const confirm = useConfirm();
  const hoy = toISO(new Date());
  const tope = toISO(addMonths(new Date(), MAX_MESES));

  const [recorridoId, setRecorridoId] = useState(Number(recorridoInicial) || recorridos[0]?.id);
  const [desde, setDesde] = useState(hoy);
  const [hasta, setHasta] = useState(toISO(addDays(addMonths(new Date(), 3), -1)));
  const [consulta, setConsulta] = useState({ clave: '', turnos: [] });
  const [borrando, setBorrando] = useState(false);

  const rangoValido = desde >= hoy && hasta >= desde && hasta <= tope;
  const clave = `${recorridoId}|${desde}|${hasta}`;
  const cargando = rangoValido && consulta.clave !== clave;
  const turnos = rangoValido && !cargando ? consulta.turnos : [];

  useEffect(() => {
    if (!rangoValido) return undefined;
    let vigente = true;
    listarRango(recorridoId, desde, hasta)
      .then((lista) => vigente && setConsulta({ clave, turnos: lista }))
      .catch((e) => {
        if (!vigente) return;
        notify.error(e, 'No se pudieron consultar los turnos');
        setConsulta({ clave, turnos: [] });
      });
    return () => {
      vigente = false;
    };
  }, [clave, rangoValido, recorridoId, desde, hasta]);

  const cantidad = turnos.length;
  const plural = cantidad === 1 ? 'turno' : 'turnos';
  const ruta = recorridos.find((r) => r.id === recorridoId)?.nombre;

  const borrar = async () => {
    const ok = await confirm({
      title: `Borrar ${cantidad} ${plural}`,
      message: `Se borran los turnos de "${ruta}" entre el ${formatear(fromISO(desde), { day: 'numeric', month: 'short', year: 'numeric' })} y el ${formatear(fromISO(hasta), { day: 'numeric', month: 'short', year: 'numeric' })}. No se puede deshacer.`,
      confirmLabel: 'Borrar',
    });
    if (!ok) return;
    setBorrando(true);
    try {
      const { eliminados } = await turnoService.eliminarRango(recorridoId, desde, hasta);
      notify.success(`Se ${eliminados === 1 ? 'borró 1 turno' : `borraron ${eliminados} turnos`}`);
      onSaved();
      onClose();
    } catch (e) {
      notify.error(e, 'No se pudo deshacer la programación');
    } finally {
      setBorrando(false);
    }
  };

  return (
    <Modal sheet onClose={onClose}>
      <ModalHeader title="Deshacer programación" subtitle="Borra turnos de hoy en adelante" onClose={onClose} />

      <div className="p-5 md:p-6 overflow-y-auto flex-1 space-y-5">
        <div>
          <Etiqueta>Ruta</Etiqueta>
          <select className="field cursor-pointer" value={recorridoId} onChange={(e) => setRecorridoId(Number(e.target.value))}>
            {recorridos.map((r) => <option key={r.id} value={r.id}>{r.nombre}</option>)}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Etiqueta>Desde</Etiqueta>
            <input type="date" className="field" min={hoy} max={tope} value={desde} onChange={(e) => setDesde(e.target.value)} />
          </div>
          <div>
            <Etiqueta>Hasta</Etiqueta>
            <input type="date" className="field" min={desde} max={tope} value={hasta} onChange={(e) => setHasta(e.target.value)} />
          </div>
        </div>

        <div className="bg-sand-50 border border-sand-100 rounded-2xl px-4 py-3" aria-live="polite">
          {!rangoValido && <p className="text-sm font-semibold text-danger">Elegí un rango desde hoy y de hasta {MAX_MESES / 12} años.</p>}
          {cargando && <p className="text-sm font-semibold text-secondary">Buscando turnos...</p>}
          {rangoValido && !cargando && (
            <>
              <p className="text-sm font-bold text-primary-dark">
                {cantidad === 0 ? 'No hay turnos en ese rango' : `Se van a borrar ${cantidad} ${plural}, incluidos los cargados a mano`}
              </p>
              {cantidad > 0 && (
                <ul className="mt-2 max-h-40 overflow-y-auto space-y-1">
                  {turnos.map((t) => (
                    <li key={t.id} className="text-sm text-secondary font-medium capitalize">
                      {formatear(fromISO(t.fecha), { weekday: 'short', day: 'numeric', month: 'short' })} · {hhmm(t.hora_desde)} – {hhmm(t.hora_hasta)}
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      </div>

      <ModalFooter>
        <Button variant="danger" size="lg" fullWidth disabled={borrando || cantidad === 0} onClick={borrar}>
          <Undo2 size={18} />
          {borrando ? 'Borrando...' : cantidad === 0 ? 'Borrar turnos' : `Borrar ${cantidad} ${plural}`}
        </Button>
      </ModalFooter>
    </Modal>
  );
};
