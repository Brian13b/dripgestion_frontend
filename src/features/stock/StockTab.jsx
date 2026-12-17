import { useEffect, useState } from 'react';
import { AlertTriangle, ArrowDownToLine, ArrowUpFromLine, ClipboardCheck, PackagePlus, Package, Truck, Warehouse } from 'lucide-react';
import { clsx } from 'clsx';
import { Button } from '../../components/primitives/Button';
import { Modal, ModalHeader, ModalFooter } from '../../components/primitives/Modal';
import { SegmentedControl } from '../../components/primitives/SegmentedControl';
import { LoadingState, EmptyState } from '../../components/primitives/StateBlock';
import { Miniatura } from '../../components/ui/Miniatura';
import { stockService } from '../../api/stockService';
import { userService } from '../../api/userService';
import { notify } from '../../lib/notify';
import { stagger } from '../../lib/motion';

const VISTAS = [
  { value: 'existencias', label: 'Existencias' },
  { value: 'movimientos', label: 'Movimientos' },
];

const OPERACIONES = {
  ingreso: { titulo: 'Ingreso de mercadería', ayuda: 'Suma al depósito lo que compraste o recibiste.', boton: 'Registrar ingreso' },
  carga: { titulo: 'Cargar camión', ayuda: 'Pasa mercadería del depósito al camión de un repartidor.', boton: 'Cargar camión' },
  descarga: { titulo: 'Descargar camión', ayuda: 'Devuelve al depósito lo que sobró al volver del reparto.', boton: 'Descargar camión' },
  ajuste: { titulo: 'Ajustar por conteo', ayuda: 'Indicá cuánto hay realmente. Queda registrado con el motivo.', boton: 'Guardar ajuste' },
};

const TIPOS = {
  ingreso: 'Ingreso', carga_camion: 'Carga de camión', descarga_camion: 'Descarga de camión', ajuste: 'Ajuste', entrega: 'Entrega',
};

const cuando = (iso) => new Date(iso).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

const Alerta = ({ tipo }) => {
  if (!tipo) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-lg bg-danger/10 px-2 py-0.5 text-[11px] font-bold text-danger">
      <AlertTriangle size={12} /> {tipo === 'bajo' ? 'Bajo el mínimo' : 'Saldo negativo: recontar'}
    </span>
  );
};

const OperacionModal = ({ operacion, producto, repartidores, onClose, onHecho }) => {
  const info = OPERACIONES[operacion];
  const [cantidad, setCantidad] = useState('');
  const [repartidorId, setRepartidorId] = useState('');
  const [ubicacion, setUbicacion] = useState('deposito');
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);

  const necesitaRepartidor = operacion === 'carga' || operacion === 'descarga' || (operacion === 'ajuste' && ubicacion === 'camion');

  const enviar = async (e) => {
    e.preventDefault();
    setEnviando(true);
    const n = parseInt(cantidad, 10);
    try {
      if (operacion === 'ingreso') await stockService.ingreso({ producto_id: producto.producto_id, cantidad: n, nota: texto || null });
      else if (operacion === 'ajuste') await stockService.ajuste({ producto_id: producto.producto_id, ubicacion, repartidor_id: necesitaRepartidor ? Number(repartidorId) : null, cantidad_real: n, motivo: texto });
      else await stockService.traspaso({ producto_id: producto.producto_id, repartidor_id: Number(repartidorId), cantidad: n, sentido: operacion, nota: texto || null });
      notify.success('Stock actualizado');
      onHecho();
    } catch (error) {
      notify.error(error, 'No se pudo actualizar el stock');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Modal size="sm" onClose={onClose}>
      <ModalHeader title={info.titulo} subtitle={producto.nombre} onClose={onClose} />
      <form id="stock-form" onSubmit={enviar} className="p-5 space-y-4 overflow-y-auto">
        <p className="text-sm text-secondary">{info.ayuda}</p>
        {operacion === 'ajuste' && (
          <label className="block text-xs font-bold text-secondary uppercase tracking-widest">
            Dónde se cuenta
            <select className="field mt-1 normal-case tracking-normal" value={ubicacion} onChange={(e) => setUbicacion(e.target.value)}>
              <option value="deposito">Depósito (hay {producto.deposito})</option>
              <option value="camion">Camión de un repartidor</option>
            </select>
          </label>
        )}
        {necesitaRepartidor && (
          <label className="block text-xs font-bold text-secondary uppercase tracking-widest">
            Repartidor
            <select required className="field mt-1 normal-case tracking-normal" value={repartidorId} onChange={(e) => setRepartidorId(e.target.value)}>
              <option value="">Elegí un repartidor…</option>
              {repartidores.map((r) => {
                const enCamion = producto.camiones.find((c) => c.user_id === r.id)?.cantidad ?? 0;
                return <option key={r.id} value={r.id}>{r.full_name || r.username} (en camión: {enCamion})</option>;
              })}
            </select>
          </label>
        )}
        <label className="block text-xs font-bold text-secondary uppercase tracking-widest">
          {operacion === 'ajuste' ? 'Cantidad real' : 'Cantidad'}
          <input required type="number" inputMode="numeric" min={operacion === 'ajuste' ? 0 : 1} step="1" className="field field-lg mt-1 font-black" value={cantidad} onChange={(e) => setCantidad(e.target.value)} autoFocus />
        </label>
        <label className="block text-xs font-bold text-secondary uppercase tracking-widest">
          {operacion === 'ajuste' ? 'Motivo' : 'Nota (opcional)'}
          <input required={operacion === 'ajuste'} minLength={operacion === 'ajuste' ? 3 : undefined} maxLength={200} className="field mt-1 normal-case tracking-normal" placeholder={operacion === 'ajuste' ? 'Ej: rotura, conteo del sábado' : 'Ej: compra a proveedor'} value={texto} onChange={(e) => setTexto(e.target.value)} />
        </label>
      </form>
      <ModalFooter>
        <Button type="submit" form="stock-form" size="lg" fullWidth isLoading={enviando}>{info.boton}</Button>
      </ModalFooter>
    </Modal>
  );
};

/** Pestaña "Stock": existencias por producto (depósito y camiones) e historial de movimientos. */
export const StockTab = ({ onActivarControl }) => {
  const [vista, setVista] = useState('existencias');
  const [productos, setProductos] = useState(null);
  const [movimientos, setMovimientos] = useState(null);
  const [repartidores, setRepartidores] = useState([]);
  const [operacion, setOperacion] = useState(null); // { tipo, producto }
  const [elegirIngreso, setElegirIngreso] = useState(false);

  const [version, setVersion] = useState(0); // sube para volver a pedir los datos

  useEffect(() => {
    let vigente = true;
    (async () => {
      try {
        const [resumen, equipo, historial] = await Promise.all([
          stockService.resumen(),
          userService.getEquipo(),
          stockService.movimientos({ limit: 100 }),
        ]);
        if (!vigente) return;
        setProductos(resumen);
        setRepartidores(equipo.filter((u) => u.role?.toLowerCase() === 'repartidor' && u.is_active !== false));
        setMovimientos(historial);
      } catch (error) {
        if (!vigente) return;
        notify.error(error, 'No se pudo cargar el stock');
        setProductos([]);
        setMovimientos([]);
      }
    })();
    return () => {
      vigente = false;
    };
  }, [version]);

  if (!productos) return <LoadingState label="Cargando stock..." />;

  if (productos.length === 0) {
    return (
      <EmptyState
        icon={Warehouse}
        title="Todavía no controlás el stock de ningún producto"
        description="Activá “Controlar stock” al editar un producto y vas a poder registrar ingresos, cargar el camión y ver el faltante."
        action={<Button variant="primary" onClick={onActivarControl}><Package size={18} /> Ir a Productos</Button>}
      />
    );
  }

  const alertas = productos.filter((p) => p.alerta);
  const hecho = () => { setOperacion(null); setElegirIngreso(false); setVersion((v) => v + 1); };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl options={VISTAS} value={vista} onChange={setVista} size="md" />
        {vista === 'existencias' && (
          <Button variant="primary" size="md" onClick={() => setElegirIngreso(true)}><PackagePlus size={18} /> Ingreso de mercadería</Button>
        )}
      </div>

      {alertas.length > 0 && vista === 'existencias' && (
        <div role="status" className="rounded-2xl border border-danger/30 bg-danger/5 px-4 py-3 text-sm font-semibold text-primary-dark">
          <p className="flex items-center gap-2 font-black text-danger"><AlertTriangle size={16} /> Atención: {alertas.length} {alertas.length === 1 ? 'producto' : 'productos'}</p>
          <ul className="mt-1 list-disc pl-6">
            {alertas.map((p) => (
              <li key={p.producto_id}>{p.nombre}: {p.alerta === 'bajo' ? `quedan ${p.deposito} en el depósito (mínimo ${p.stock_minimo})` : 'hay saldos negativos, conviene recontar'}</li>
            ))}
          </ul>
        </div>
      )}

      {vista === 'existencias' ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,19rem),1fr))] gap-4 md:gap-6">
          {productos.map((p, i) => (
            <article key={p.producto_id} style={stagger(i)} className={clsx('anim-rise flex flex-col gap-4 rounded-3xl border-2 bg-white p-5 shadow-sm', p.alerta ? 'border-danger/40' : 'border-primary-light/20', !p.activo && 'opacity-60')}>
              <header className="flex items-start gap-3">
                <Miniatura src={p.imagen_miniatura} icon={Package} alt="" />
                <div className="min-w-0">
                  <h3 className="font-bold text-primary-dark text-lg leading-tight">{p.nombre}</h3>
                  <Alerta tipo={p.alerta} />
                </div>
              </header>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-primary-light/20 bg-sand-50 p-3">
                  <p className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-secondary"><Warehouse size={12} /> Depósito</p>
                  <p className={clsx('text-3xl font-black tabular-nums', p.deposito < 0 ? 'text-danger' : 'text-primary-dark')}>{p.deposito}</p>
                  {p.stock_minimo > 0 && <p className="text-xs text-secondary">mínimo {p.stock_minimo}</p>}
                </div>
                <div className="rounded-2xl border border-primary-light/20 bg-sand-50 p-3">
                  <p className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-secondary"><Truck size={12} /> Camiones</p>
                  {p.camiones.length === 0 ? (
                    <p className="text-sm text-secondary mt-1">Sin carga</p>
                  ) : (
                    <ul className="mt-1 space-y-0.5 text-sm">
                      {p.camiones.map((c) => (
                        <li key={c.user_id} className="flex justify-between gap-2"><span className="truncate">{c.nombre}</span><strong className={clsx('tabular-nums', c.cantidad < 0 && 'text-danger')}>{c.cantidad}</strong></li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button variant="soft" size="sm" onClick={() => setOperacion({ tipo: 'carga', producto: p })}><ArrowUpFromLine size={16} /> Cargar camión</Button>
                <Button variant="secondary" size="sm" onClick={() => setOperacion({ tipo: 'descarga', producto: p })}><ArrowDownToLine size={16} /> Descargar</Button>
                <Button variant="ghost" size="sm" onClick={() => setOperacion({ tipo: 'ajuste', producto: p })}><ClipboardCheck size={16} /> Ajustar</Button>
              </div>
            </article>
          ))}
        </div>
      ) : !movimientos ? (
        <LoadingState label="Cargando movimientos..." />
      ) : movimientos.length === 0 ? (
        <EmptyState icon={ClipboardCheck} title="Todavía no hay movimientos" description="Cada ingreso, carga de camión, ajuste y entrega queda registrado acá." />
      ) : (
        <ul className="divide-y divide-sand-100 rounded-3xl border border-primary-light/20 bg-white">
          {movimientos.map((m) => (
            <li key={m.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="font-bold text-primary-dark truncate">{m.producto} · <span className="font-semibold text-secondary">{TIPOS[m.tipo] ?? m.tipo}</span></p>
                <p className="text-xs text-secondary truncate">
                  {cuando(m.fecha)} · {m.ubicacion === 'camion' ? `camión de ${m.camion_de ?? 'repartidor'}` : 'depósito'}{m.usuario ? ` · ${m.usuario}` : ''}{m.nota ? ` · ${m.nota}` : ''}
                </p>
              </div>
              <p className="text-right shrink-0">
                <span className={clsx('block font-black tabular-nums', m.cantidad < 0 ? 'text-danger' : 'text-success')}>{m.cantidad > 0 ? `+${m.cantidad}` : m.cantidad}</span>
                <span className="block text-xs text-secondary tabular-nums">quedan {m.saldo_resultante}</span>
              </p>
            </li>
          ))}
        </ul>
      )}

      {elegirIngreso && (
        <Modal size="sm" onClose={() => setElegirIngreso(false)}>
          <ModalHeader title="Ingreso de mercadería" subtitle="¿De qué producto?" onClose={() => setElegirIngreso(false)} />
          <ul className="overflow-y-auto p-3 space-y-2">
            {productos.map((p) => (
              <li key={p.producto_id}>
                <button type="button" onClick={() => { setElegirIngreso(false); setOperacion({ tipo: 'ingreso', producto: p }); }}
                  className="flex w-full items-center gap-3 rounded-2xl border border-primary-light/20 p-3 text-left hover:border-primary cursor-pointer">
                  <Miniatura src={p.imagen_miniatura} icon={Package} size="sm" alt="" />
                  <span className="font-bold text-primary-dark">{p.nombre}</span>
                  <span className="ml-auto text-sm text-secondary tabular-nums">{p.deposito}</span>
                </button>
              </li>
            ))}
          </ul>
        </Modal>
      )}

      {operacion && (
        <OperacionModal operacion={operacion.tipo} producto={operacion.producto} repartidores={repartidores} onClose={() => setOperacion(null)} onHecho={hecho} />
      )}
    </div>
  );
};
