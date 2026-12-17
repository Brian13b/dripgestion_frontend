import { useEffect, useMemo, useState } from 'react';
import { Minus, Package, Plus } from 'lucide-react';
import { Modal, ModalHeader, ModalFooter } from '../../components/primitives/Modal';
import { Button } from '../../components/primitives/Button';
import { LoadingState } from '../../components/primitives/StateBlock';
import { Miniatura } from '../../components/ui/Miniatura';
import { portalService } from '../../api/portalService';
import { notify } from '../../lib/notify';
import { pesos } from '../../lib/dinero';
import { addDays, toISO } from '../../lib/fechas';

/** El cliente arma su pedido: elige productos, cantidades y para cuándo. Queda pendiente hasta que la distribuidora lo confirme. */
export const PedidoPortalModal = ({ onClose, onCreado }) => {
  const [catalogo, setCatalogo] = useState(null);
  const [cantidades, setCantidades] = useState({});
  const [fecha, setFecha] = useState(() => toISO(addDays(new Date(), 1)));
  const [nota, setNota] = useState('');
  const [enviando, setEnviando] = useState(false);
  const hoy = toISO(new Date());

  useEffect(() => {
    let vigente = true;
    (async () => {
      try {
        const datos = await portalService.getCatalogo();
        if (vigente) setCatalogo(datos);
      } catch (error) {
        if (!vigente) return;
        notify.error(error, 'No se pudo cargar el catálogo');
        onClose();
      }
    })();
    return () => {
      vigente = false;
    };
  }, [onClose]);

  const cambiar = (id, delta) =>
    setCantidades((c) => ({ ...c, [id]: Math.max(0, Math.min(999, (c[id] || 0) + delta)) }));

  const items = useMemo(
    () => (catalogo || []).filter((p) => cantidades[p.id] > 0).map((p) => ({ producto_id: p.id, cantidad: cantidades[p.id], precio: p.precio })),
    [catalogo, cantidades],
  );
  const total = items.reduce((s, i) => s + i.precio * i.cantidad, 0);

  const enviar = async () => {
    setEnviando(true);
    try {
      await portalService.crearPedido({
        fecha_entrega: fecha,
        nota: nota.trim() || null,
        items: items.map(({ producto_id, cantidad }) => ({ producto_id, cantidad })),
      });
      notify.success('Pedido enviado. Te avisamos cuando lo confirmen');
      onCreado();
    } catch (error) {
      notify.error(error, 'No se pudo enviar el pedido');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Modal size="md" onClose={onClose}>
      <ModalHeader title="Hacer un pedido" subtitle="Elegí qué necesitás y para cuándo" onClose={onClose} />
      <div className="overflow-y-auto p-5 space-y-5">
        {!catalogo ? (
          <LoadingState label="Cargando productos..." />
        ) : catalogo.length === 0 ? (
          <p className="text-center text-secondary py-8">Todavía no hay productos disponibles.</p>
        ) : (
          <ul className="space-y-2">
            {catalogo.map((p) => {
              const cant = cantidades[p.id] || 0;
              return (
                <li key={p.id} className={`flex items-center gap-3 rounded-2xl border-2 p-3 transition-colors ${cant > 0 ? 'border-primary bg-primary/5' : 'border-primary-light/20 bg-white'}`}>
                  <Miniatura src={p.imagen_miniatura} icon={Package} alt="" />
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-primary-dark truncate">{p.nombre}</p>
                    <p className="text-sm text-secondary font-medium">{pesos(p.precio)}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button variant="secondary" size="sm" iconOnly aria-label={`Quitar ${p.nombre}`} disabled={cant === 0} onClick={() => cambiar(p.id, -1)}><Minus size={16} /></Button>
                    <span className="w-8 text-center font-black tabular-nums text-primary-dark">{cant}</span>
                    <Button variant="soft" size="sm" iconOnly aria-label={`Agregar ${p.nombre}`} onClick={() => cambiar(p.id, 1)}><Plus size={16} /></Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <label className="block text-xs font-bold text-secondary uppercase tracking-widest">
          ¿Para qué día?
          <input type="date" min={hoy} className="field mt-1 normal-case tracking-normal" value={fecha} onChange={(e) => setFecha(e.target.value)} />
        </label>
        <label className="block text-xs font-bold text-secondary uppercase tracking-widest">
          Aclaración (opcional)
          <input maxLength={300} className="field mt-1 normal-case tracking-normal" placeholder="Ej: llamar al llegar" value={nota} onChange={(e) => setNota(e.target.value)} />
        </label>
      </div>
      <ModalFooter className="space-y-3">
        <div className="flex items-center justify-between font-bold text-primary-dark">
          <span>Total estimado</span>
          <span className="text-xl font-black tabular-nums">{pesos(total)}</span>
        </div>
        <Button size="lg" fullWidth isLoading={enviando} disabled={items.length === 0 || !fecha || fecha < hoy} onClick={enviar}>Enviar pedido</Button>
      </ModalFooter>
    </Modal>
  );
};
