import { useEffect, useState } from 'react';
import { Modal, ModalHeader, ModalFooter } from '../../components/primitives/Modal';
import { Button } from '../../components/primitives/Button';
import { LoadingState } from '../../components/primitives/StateBlock';
import { equiposService } from '../../api/equipoService';
import { notify } from '../../lib/notify';
import { pesos } from '../../lib/dinero';
import { mesDe } from './textos';

/** Vista previa de las cuotas del mes: se destilda lo que no se quiera cobrar. */
export const CuotasModal = ({ onClose }) => {
  const [previa, setPrevia] = useState(null);
  const [excluidos, setExcluidos] = useState(new Set());
  const [generando, setGenerando] = useState(false);

  useEffect(() => {
    let vigente = true;
    equiposService.vistaPrevia()
      .then((datos) => vigente && setPrevia(datos))
      .catch((error) => vigente && notify.error(error, 'No se pudieron calcular las cuotas'));
    return () => { vigente = false; };
  }, []);

  const elegidos = previa?.items.filter((i) => !excluidos.has(i.equipo_id)) ?? [];
  const total = elegidos.reduce((suma, i) => suma + Math.round(i.monto * 100), 0) / 100;

  const alternar = (id) => setExcluidos((previos) => {
    const nuevos = new Set(previos);
    if (!nuevos.delete(id)) nuevos.add(id);
    return nuevos;
  });

  const generar = async () => {
    setGenerando(true);
    try {
      const res = await equiposService.generar({ periodo: previa.periodo, equipo_ids: elegidos.map((i) => i.equipo_id) });
      notify.success(`${res.generados} ${res.generados === 1 ? 'cuota generada' : 'cuotas generadas'} por ${pesos(res.total)}`);
      onClose();
    } catch (error) {
      notify.error(error, 'No se pudieron generar las cuotas');
      setGenerando(false);
    }
  };

  return (
    <Modal onClose={onClose}>
      <ModalHeader title={previa ? `Cuotas de ${mesDe(previa.periodo)}` : 'Cuotas del mes'} subtitle="Se suman al saldo de cada cliente" onClose={onClose} />
      <div className="overflow-y-auto flex-1">
        {!previa ? (
          <LoadingState label="Calculando..." />
        ) : previa.items.length === 0 ? (
          <p className="px-6 py-8 text-center text-secondary">No quedan cuotas por generar este mes.</p>
        ) : (
          <ul className="divide-y divide-sand-100">
            {previa.items.map((i) => (
              <li key={i.equipo_id}>
                <label className="flex items-center gap-3 px-5 py-3 cursor-pointer">
                  <input type="checkbox" className="h-5 w-5 accent-primary" checked={!excluidos.has(i.equipo_id)} onChange={() => alternar(i.equipo_id)} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold text-primary-dark truncate">{i.cliente_nombre}</span>
                    <span className="block text-xs text-secondary">{i.codigo}</span>
                  </span>
                  <span className="font-black tabular-nums text-primary-dark">{pesos(i.monto)}</span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </div>
      {previa?.items.length > 0 && (
        <ModalFooter>
          <Button size="lg" fullWidth disabled={generando || elegidos.length === 0} onClick={generar}>
            {generando ? 'Generando...' : `Cobrar ${elegidos.length} · ${pesos(total)}`}
          </Button>
        </ModalFooter>
      )}
    </Modal>
  );
};
