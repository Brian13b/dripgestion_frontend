import { useCallback, useEffect, useState } from 'react';
import { clsx } from 'clsx';
import { ClipboardList, Package, Pencil, Truck } from 'lucide-react';
import { Miniatura } from '../../components/ui/Miniatura';
import { Button } from '../../components/primitives/Button';
import { SegmentedControl } from '../../components/primitives/SegmentedControl';
import { LoadingState, EmptyState } from '../../components/primitives/StateBlock';
import { useConfirm } from '../../components/primitives/ConfirmContext';
import { pedidosService } from '../../api/pedidoService';
import { notify } from '../../lib/notify';
import { pesos } from '../../lib/dinero';
import { formatear, fromISO } from '../../lib/fechas';
import { stagger } from '../../lib/motion';
import { PedidoModal } from './PedidoModal';
import { CargaModal } from './CargaModal';

const VISTAS = {
  pendiente: { estado: 'pendiente', vacio: 'No hay pedidos pendientes' },
  confirmado: { estado: 'confirmado', vacio: 'No hay pedidos confirmados' },
  historial: { estado: ['entregado', 'rechazado', 'cancelado'], vacio: 'Todavía no hay historial' },
};

const dia = (f) => formatear(fromISO(f), { weekday: 'short', day: 'numeric', month: 'short' });

export const PedidosTab = ({ esAdmin, recorridos, creando, onCerrarAlta }) => {
  const confirm = useConfirm();
  const [vista, setVista] = useState(esAdmin ? 'pendiente' : 'confirmado');
  const [lista, setLista] = useState(null);
  const [version, setVersion] = useState(0);
  const [editando, setEditando] = useState(null);
  const [verCarga, setVerCarga] = useState(false);

  useEffect(() => {
    let vigente = true;
    pedidosService.getAll({ estado: VISTAS[vista].estado })
      .then((datos) => vigente && setLista({ vista, datos }))
      .catch((error) => vigente && notify.error(error, 'No se pudieron cargar los pedidos'));
    return () => { vigente = false; };
  }, [vista, version]);

  const recargar = () => setVersion((v) => v + 1);
  const cerrarEdicion = useCallback(() => setEditando(null), []);
  const cerrarCarga = useCallback(() => setVerCarga(false), []);

  const cambiar = async (pedido, estado, titulo) => {
    if (estado !== 'confirmado' && !(await confirm({ title: titulo, message: `Pedido de ${pedido.cliente_nombre}`, confirmLabel: titulo }))) return;
    try {
      await pedidosService.cambiarEstado(pedido.id, estado);
      notify.success('Pedido actualizado');
      recargar();
    } catch (error) {
      notify.error(error, 'No se pudo actualizar el pedido');
    }
  };

  const pedidos = lista?.vista === vista ? lista.datos : null;

  return (
    <div className="max-w-4xl space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {esAdmin && (
          <SegmentedControl
            size="sm" value={vista} onChange={setVista}
            options={[{ value: 'pendiente', label: 'Pendientes' }, { value: 'confirmado', label: 'Confirmados' }, { value: 'historial', label: 'Historial' }]}
          />
        )}
        <Button variant="secondary" size="md" onClick={() => setVerCarga(true)}><Truck size={18} /> Carga del camión</Button>
      </div>

      {!pedidos ? (
        <LoadingState label="Cargando pedidos..." />
      ) : pedidos.length === 0 ? (
        <EmptyState icon={ClipboardList} title={VISTAS[vista].vacio} />
      ) : (
        <ul className="space-y-3">
          {pedidos.map((p, i) => (
            <li key={p.id} style={stagger(i)} className="anim-rise bg-white rounded-3xl border border-sand-100 shadow-sm p-5">
              <div className="flex items-start justify-between gap-3">
                <p className="font-bold text-primary-dark">{p.cliente_nombre}</p>
                <p className={clsx('shrink-0 text-sm font-bold', p.atrasado ? 'text-danger' : 'text-secondary')}>
                  {p.atrasado ? 'Atrasado · ' : ''}{dia(p.fecha_entrega)}
                </p>
              </div>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
                {p.items.map((i) => (
                  <span key={i.producto_id} className="inline-flex items-center gap-2 text-sm text-primary-dark">
                    <Miniatura src={i.imagen_miniatura} icon={Package} size="sm" alt="" />
                    {i.cantidad} {i.nombre}
                  </span>
                ))}
              </div>
              {p.nota && <p className="text-sm italic text-secondary">"{p.nota}"</p>}
              <div className="flex flex-wrap items-center justify-between gap-2 mt-3">
                <p className="text-sm font-black tabular-nums text-primary-dark">
                  {vista === 'historial' ? <span className="capitalize">{p.estado}</span> : `${pesos(p.total_estimado)} aprox.`}
                </p>
                {esAdmin && vista !== 'historial' && (
                  <div className="flex flex-wrap gap-2">
                    <Button variant="ghost" size="sm" onClick={() => setEditando(p)}><Pencil size={16} /> Editar</Button>
                    {p.estado === 'pendiente' ? (
                      <>
                        <Button variant="dangerSoft" size="sm" onClick={() => cambiar(p, 'rechazado', 'Rechazar')}>Rechazar</Button>
                        <Button variant="success" size="sm" onClick={() => cambiar(p, 'confirmado')}>Confirmar</Button>
                      </>
                    ) : (
                      <Button variant="dangerSoft" size="sm" onClick={() => cambiar(p, 'cancelado', 'Cancelar pedido')}>Cancelar pedido</Button>
                    )}
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {creando && <PedidoModal onClose={onCerrarAlta} onGuardado={recargar} />}
      {editando && <PedidoModal pedido={editando} onClose={cerrarEdicion} onGuardado={recargar} />}
      {verCarga && <CargaModal recorridos={recorridos} onClose={cerrarCarga} />}
    </div>
  );
};
