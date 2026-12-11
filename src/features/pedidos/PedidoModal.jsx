import { useEffect, useState } from 'react';
import { Modal, ModalHeader, ModalFooter } from '../../components/primitives/Modal';
import { Button } from '../../components/primitives/Button';
import { LoadingState } from '../../components/primitives/StateBlock';
import { pedidosService } from '../../api/pedidoService';
import { productosService } from '../../api/productoService';
import { clientesService } from '../../api/clienteService';
import { recorridoService } from '../../api/recorridoService';
import { notify } from '../../lib/notify';
import { pesos } from '../../lib/dinero';
import { addDays, diaSemanaApi, fromISO, toISO } from '../../lib/fechas';

const diasDeRuta = (recorridos, clienteId) =>
  new Set(recorridos.filter((r) => (r.clientes_orden || []).includes(clienteId)).map((r) => r.dia_semana));

/** El próximo día (desde hoy) en que una ruta pasa por el cliente; hoy si ninguna pasa. */
const fechaSugerida = (recorridos, clienteId) => {
  const dias = diasDeRuta(recorridos, clienteId);
  const hoy = new Date();
  for (let i = 0; i < 7; i += 1) {
    if (dias.has(diaSemanaApi(addDays(hoy, i)))) return toISO(addDays(hoy, i));
  }
  return toISO(hoy);
};

/** Alta o edición. `cliente` fija el cliente (desde su ficha). Se monta solo mientras está abierto. */
export const PedidoModal = ({ pedido, cliente, onClose, onGuardado }) => {
  const [datos, setDatos] = useState(null); // catálogo, clientes y rutas
  const [clienteId, setClienteId] = useState(pedido?.cliente_id ?? cliente?.id ?? '');
  const [fecha, setFecha] = useState(pedido?.fecha_entrega ?? '');
  const [cantidades, setCantidades] = useState(() =>
    Object.fromEntries((pedido?.items ?? []).filter((i) => i.activo).map((i) => [i.producto_id, i.cantidad])));
  const [nota, setNota] = useState(pedido?.nota ?? '');
  const [guardando, setGuardando] = useState(false);
  const clienteFijo = Boolean(pedido || cliente);

  useEffect(() => {
    let vigente = true;
    Promise.all([productosService.getAll(), recorridoService.getAll(), clienteFijo ? [] : clientesService.getAll()])
      .then(([productos, recorridos, clientes]) => {
        if (!vigente) return;
        setDatos({ productos: productos.filter((p) => p.activo), recorridos, clientes });
        if (cliente && !pedido) setFecha(fechaSugerida(recorridos, cliente.id));
      })
      .catch((error) => vigente && notify.error(error, 'No se pudo abrir el pedido'));
    return () => { vigente = false; };
  }, [cliente, pedido, clienteFijo]);

  const elegirCliente = (valor) => {
    const id = valor ? Number(valor) : '';
    setClienteId(id);
    if (id) setFecha(fechaSugerida(datos.recorridos, id));
  };

  const items = (datos?.productos ?? [])
    .map((p) => ({ producto_id: p.id, cantidad: Number(cantidades[p.id] || 0), precio: p.precio_actual }))
    .filter((i) => i.cantidad > 0);
  const total = items.reduce((suma, i) => suma + i.cantidad * i.precio, 0);
  const sinRuta = datos && clienteId && fecha && !diasDeRuta(datos.recorridos, clienteId).has(diaSemanaApi(fromISO(fecha)));

  const guardar = async (confirmar) => {
    setGuardando(true);
    const cuerpo = { fecha_entrega: fecha, nota, items: items.map(({ producto_id, cantidad }) => ({ producto_id, cantidad })) };
    try {
      if (pedido) await pedidosService.update(pedido.id, cuerpo);
      else await pedidosService.create({ ...cuerpo, cliente_id: clienteId, confirmar });
      notify.success(confirmar ? 'Pedido confirmado' : 'Pedido guardado');
      onGuardado?.();
      onClose();
    } catch (error) {
      notify.error(error, 'No se pudo guardar el pedido');
      setGuardando(false);
    }
  };

  const listo = clienteId && fecha && items.length > 0 && !guardando;

  return (
    <Modal onClose={onClose}>
      <ModalHeader title={pedido ? 'Editar pedido' : 'Nuevo pedido'} subtitle={pedido?.cliente_nombre ?? cliente?.nombre_negocio} onClose={onClose} />
      <div className="overflow-y-auto flex-1 p-6 space-y-4">
        {!datos ? (
          <LoadingState label="Cargando..." />
        ) : (
          <>
            {!clienteFijo && (
              <label className="block text-xs font-bold text-secondary uppercase">
                Cliente
                <select className="field mt-1" value={clienteId} onChange={(e) => elegirCliente(e.target.value)}>
                  <option value="">Elegir...</option>
                  {datos.clientes.map((c) => <option key={c.id} value={c.id}>{c.nombre_negocio}</option>)}
                </select>
              </label>
            )}
            <label className="block text-xs font-bold text-secondary uppercase">
              Fecha de entrega
              <input type="date" className="field mt-1" value={fecha} onChange={(e) => setFecha(e.target.value)} />
            </label>
            {sinRuta && <p className="text-sm font-semibold text-danger">Ninguna ruta pasa por este cliente ese día.</p>}
            <ul className="divide-y divide-sand-100">
              {datos.productos.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 py-2">
                  <span className="min-w-0">
                    <span className="block font-bold text-primary-dark truncate">{p.nombre}</span>
                    <span className="block text-xs text-secondary">{pesos(p.precio_actual)}</span>
                  </span>
                  <input
                    type="number" min="0" max="10000" step="1" inputMode="numeric" placeholder="0"
                    aria-label={`Cantidad de ${p.nombre}`}
                    className="field w-20! text-center shrink-0"
                    value={cantidades[p.id] ?? ''}
                    onChange={(e) => setCantidades({ ...cantidades, [p.id]: e.target.value.replace(/\D/g, '') })}
                  />
                </li>
              ))}
            </ul>
            <label className="block text-xs font-bold text-secondary uppercase">
              Nota
              <input maxLength={300} className="field mt-1" placeholder="Ej: entregar antes de las 11" value={nota} onChange={(e) => setNota(e.target.value)} />
            </label>
          </>
        )}
      </div>
      <ModalFooter className="space-y-2">
        {total > 0 && <p className="text-sm font-bold text-primary-dark text-right">Estimado: {pesos(total)}</p>}
        <div className="flex gap-2">
          <Button size="lg" variant={pedido ? 'primary' : 'secondary'} fullWidth disabled={!listo} onClick={() => guardar(false)}>Guardar</Button>
          {!pedido && <Button size="lg" fullWidth disabled={!listo} onClick={() => guardar(true)}>Confirmar</Button>}
        </div>
      </ModalFooter>
    </Modal>
  );
};
