import { useCallback, useContext, useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, DollarSign, Pencil, Phone, MessageCircle, Navigation, Trash2, User, UserX, RotateCcw, ClipboardList } from 'lucide-react';
import { clsx } from 'clsx';
import { PageHeader } from '../../components/primitives/PageHeader';
import { PageContent } from '../../components/primitives/PageContent';
import { LoadingState, EmptyState } from '../../components/primitives/StateBlock';
import { SegmentedControl } from '../../components/primitives/SegmentedControl';
import { useConfirm } from '../../components/primitives/ConfirmContext';
import { Button } from '../../components/primitives/Button';
import { clientesService } from '../../api/clienteService';
import { recorridoService } from '../../api/recorridoService';
import { notify } from '../../lib/notify';
import { pesos } from '../../lib/dinero';
import { textoEnvases } from '../../lib/envases';
import { urlWhatsapp } from '../../lib/whatsapp';
import { DIAS_LARGOS, formatear, haceCuanto } from '../../lib/fechas';
import { ClienteModal } from './ClienteModal';
import { CobroModal } from './CobroModal';
import { PedidoModal } from '../pedidos/PedidoModal';
import { useTenant } from '../../context/TenantContext';
import { EquiposCliente } from '../equipos/EquiposCliente';
import { equiposService } from '../../api/equipoService';
import { AuthContext } from '../../context/AuthContext';

const POR_TANDA = 20;
const METODOS = { efectivo: 'efectivo', transferencia: 'transferencia', cta_corriente: 'a cuenta' };
const FILTROS = [{ value: 'todo', label: 'Todo' }, { value: 'pagos', label: 'Solo pagos' }];

const diaMes = (f) => formatear(new Date(f), { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

/** WhatsApp necesita código de país: un celular argentino de 10 dígitos va con 549 adelante. */
const whatsappCliente = (telefono) => {
  const digitos = String(telefono ?? '').replace(/\D/g, '');
  return urlWhatsapp(digitos.length === 10 ? `549${digitos}` : digitos);
};

const Dato = ({ titulo, valor, detalle, color = 'text-primary-dark' }) => (
  <div className="min-w-0 rounded-2xl border border-sand-100 bg-white px-4 py-3">
    <p className="text-[11px] font-bold uppercase tracking-wider text-secondary">{titulo}</p>
    <p className={clsx('text-xl md:text-2xl font-black tabular-nums mt-1', color)}>{valor}</p>
    {detalle && <p className="text-xs font-semibold text-secondary mt-0.5">{detalle}</p>}
  </div>
);

const Enlace = ({ href, icon: Icon, children }) => (
  <a
    href={href}
    target={href.startsWith('tel:') ? undefined : '_blank'}
    rel="noreferrer"
    className="inline-flex items-center gap-2 h-11 px-4 rounded-2xl border border-sand-200 bg-sand-100 text-sm font-bold text-primary-dark hover:bg-sand-200/60"
  >
    <Icon size={18} /> {children}
  </a>
);

const Cuota = ({ mov, onAnular }) => (
  <li className="px-4 md:px-5 py-3 flex items-start justify-between gap-3">
    <div className="min-w-0">
      <p className="text-xs font-bold uppercase tracking-wide text-secondary">{diaMes(mov.fecha)}</p>
      <p className={clsx('font-bold leading-snug', mov.anulado ? 'line-through text-secondary' : 'text-primary-dark')}>{mov.resumen_productos}</p>
    </div>
    <div className="shrink-0 text-right">
      <p className={clsx('font-black tabular-nums', mov.anulado ? 'line-through text-secondary' : 'text-primary-dark')}>{pesos(mov.monto_total)}</p>
      {mov.anulado ? (
        <p className="text-xs font-bold text-secondary">Anulada</p>
      ) : onAnular ? (
        <button type="button" onClick={() => onAnular(mov)} className="text-xs font-bold text-danger cursor-pointer hover:underline">Anular</button>
      ) : null}
    </div>
  </li>
);

const Movimiento = ({ mov }) => {
  const soloPago = mov.monto_total === 0 && mov.monto_cobrado > 0;
  return (
    <li className="px-4 md:px-5 py-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wide text-secondary">{diaMes(mov.fecha)}</p>
          <p className="font-bold text-primary-dark leading-snug">{soloPago ? 'Pago de cuenta' : mov.resumen_productos}</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="font-black tabular-nums text-primary-dark">{pesos(soloPago ? mov.monto_cobrado : mov.monto_total)}</p>
          <p className={clsx('text-xs font-bold', mov.monto_cobrado > 0 ? 'text-success' : 'text-secondary')}>
            {mov.monto_cobrado > 0
              ? `Pagó ${soloPago ? '' : pesos(mov.monto_cobrado)} ${METODOS[mov.metodo_pago] ?? ''}`.replace(/\s+/g, ' ')
              : mov.monto_total > 0 ? 'Quedó a cuenta' : 'Sin cobro'}
          </p>
        </div>
      </div>
      <p className="text-xs text-secondary mt-1">
        {[mov.repartidor, mov.visita_excepcional && 'Visita excepcional'].filter(Boolean).join(' · ')}
      </p>
      {mov.observacion && <p className="text-sm italic text-secondary mt-1">"{mov.observacion}"</p>}
    </li>
  );
};

export const ClienteDetalle = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const desdeLista = useLocation().state?.desdeLista;
  const confirm = useConfirm();
  const { user } = useContext(AuthContext);
  const esAdmin = user?.role?.toLowerCase() === 'admin';
  const { tenant } = useTenant();
  const [pidiendo, setPidiendo] = useState(false);

  const [cliente, setCliente] = useState(null);
  const [todasRutas, setTodasRutas] = useState([]);
  const [historial, setHistorial] = useState(null);
  const [filtro, setFiltro] = useState('todo');
  const [cargando, setCargando] = useState(true);
  const [version, setVersion] = useState(0); // sube al cobrar, para volver a pedir todo
  const [editando, setEditando] = useState(false);
  const [cobrando, setCobrando] = useState(false);

  // Volver conserva los filtros de la lista; si se entró por un enlace directo, va a la lista.
  const volver = () => (desdeLista ? navigate(-1) : navigate('/clientes'));
  const cerrarEdicion = useCallback(() => setEditando(false), []);
  const cerrarPedido = useCallback(() => setPidiendo(false), []);

  useEffect(() => {
    let vigente = true;
    Promise.all([clientesService.getById(id), recorridoService.getAll()])
      .then(([datos, recorridos]) => {
        if (!vigente) return;
        setCliente(datos);
        setTodasRutas(recorridos);
      })
      .catch((error) => vigente && notify.error(error, 'No se pudo cargar el cliente'))
      .finally(() => vigente && setCargando(false));
    return () => { vigente = false; };
  }, [id, version]);

  useEffect(() => {
    let vigente = true;
    clientesService.getHistorial(id, { limit: POR_TANDA, solo_pagos: filtro === 'pagos' })
      .then((datos) => vigente && setHistorial(datos))
      .catch((error) => vigente && notify.error(error, 'No se pudo cargar el historial'));
    return () => { vigente = false; };
  }, [id, filtro, version]);

  const verMas = async () => {
    try {
      const datos = await clientesService.getHistorial(id, { skip: historial.items.length, limit: POR_TANDA, solo_pagos: filtro === 'pagos' });
      setHistorial((previo) => ({ ...datos, items: [...previo.items, ...datos.items] }));
    } catch (error) {
      notify.error(error, 'No se pudo cargar el historial');
    }
  };

  const anularCuota = async (cuota) => {
    if (!(await confirm({ title: 'Anular cuota', message: `${cuota.resumen_productos}: se restan ${pesos(cuota.monto_total)} del saldo.`, confirmLabel: 'Anular' }))) return;
    try {
      await equiposService.anular(cuota.id);
      notify.success('Cuota anulada');
      setVersion((v) => v + 1);
    } catch (error) {
      notify.error(error, 'No se pudo anular la cuota');
    }
  };

  const agregarARuta = async (rutaId) => {
    const ruta = todasRutas.find((r) => r.id === Number(rutaId));
    if (!ruta) return;
    try {
      await recorridoService.update(ruta.id, { clientes_orden: [...(ruta.clientes_orden || []), cliente.id] });
      notify.success(`Agregado a ${ruta.nombre}`);
      setVersion((v) => v + 1);
    } catch (error) {
      notify.error(error, 'No se pudo agregar a la ruta');
    }
  };

  const eliminar = async () => {
    if (!(await confirm({ title: 'Eliminar cliente', message: `Vas a eliminar a "${cliente.nombre_negocio}". No se puede deshacer.`, confirmLabel: 'Eliminar' }))) return;
    try {
      await clientesService.delete(cliente.id);
      notify.success('Cliente eliminado exitosamente');
      navigate('/clientes', { replace: true });
    } catch (error) {
      // 409: tiene historial, no se puede borrar. Se ofrece la baja, que lo oculta y conserva todo.
      if (error?.response?.status === 409) return darDeBaja(true);
      notify.error(error, 'No se pudo eliminar el cliente');
    }
  };

  const darDeBaja = async (tieneHistorial = false) => {
    const mensaje = tieneHistorial
      ? `"${cliente.nombre_negocio}" tiene historial y no se puede borrar. ¿Lo damos de baja? Deja de aparecer en la lista y en los recorridos, pierde el acceso al portal y se conserva todo su historial.`
      : `"${cliente.nombre_negocio}" deja de aparecer en la lista y en los recorridos, y pierde el acceso al portal. Su historial se conserva y lo podés reactivar cuando quieras.`;
    if (!(await confirm({ title: 'Dar de baja al cliente', message: mensaje, confirmLabel: 'Dar de baja' }))) return;
    try {
      setCliente(await clientesService.darDeBaja(cliente.id));
      notify.success('Cliente dado de baja');
    } catch (error) {
      notify.error(error, 'No se pudo dar de baja al cliente');
    }
  };

  const reactivar = async () => {
    try {
      setCliente(await clientesService.reactivar(cliente.id));
      notify.success('Cliente reactivado');
    } catch (error) {
      notify.error(error, 'No se pudo reactivar al cliente');
    }
  };

  if (cargando) return <LoadingState label="Cargando cliente..." />;
  if (!cliente) {
    return (
      <PageContent>
        <EmptyState icon={User} title="Cliente no encontrado" action={<Button variant="soft" onClick={volver}><ArrowLeft size={18} /> Volver a clientes</Button>} />
      </PageContent>
    );
  }

  const resumen = historial?.resumen;
  const rutas = todasRutas.filter((r) => (r.clientes_orden || []).includes(cliente.id));
  const saldo = cliente.saldo_dinero;
  const envases = cliente.envases_detalle || [];
  const whatsapp = whatsappCliente(cliente.telefono);
  const destino = cliente.latitud && cliente.longitud ? `${cliente.latitud},${cliente.longitud}` : cliente.direccion;

  return (
    <div className="min-h-screen bg-background pb-24 font-sans">
      <PageHeader title={cliente.nombre_negocio} subtitle={[cliente.direccion, cliente.zona].filter(Boolean).join(' · ')} maxWidth="max-w-4xl" />

      <PageContent maxWidth="max-w-4xl" className="space-y-4">
        <Button variant="ghost" size="sm" onClick={volver}><ArrowLeft size={18} /> Clientes</Button>

        {cliente.activo === false && (
          <p role="status" className="rounded-2xl border border-sand-200 bg-sand-100 px-4 py-3 text-sm font-semibold text-primary-dark">
            Cliente dado de baja: no aparece en la lista ni en los recorridos y no puede entrar al portal. Su historial se conserva.
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          <Button variant="primary" size="md" onClick={() => setCobrando(true)} className="h-11"><DollarSign size={18} /> Cobrar</Button>
          <Button variant="secondary" size="md" onClick={() => setEditando(true)} className="h-11"><Pencil size={18} /> Editar</Button>
          {esAdmin && tenant?.pedidos_activos && (
            <Button variant="secondary" size="md" onClick={() => setPidiendo(true)} className="h-11"><ClipboardList size={18} /> Nuevo pedido</Button>
          )}
          {cliente.telefono && <Enlace href={`tel:${cliente.telefono}`} icon={Phone}>{cliente.telefono}</Enlace>}
          {whatsapp && <Enlace href={whatsapp} icon={MessageCircle}>WhatsApp</Enlace>}
          <Enlace href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destino)}`} icon={Navigation}>Cómo llegar</Enlace>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-3">
          <Dato
            titulo="Saldo"
            valor={pesos(Math.abs(saldo))}
            detalle={saldo > 0 ? 'Debe' : saldo < 0 ? 'A favor' : 'Al día'}
            color={saldo > 0 ? 'text-danger' : saldo < 0 ? 'text-success' : undefined}
          />
          <Dato
            titulo="Envases"
            valor={envases.reduce((a, e) => a + Math.max(e.cantidad, 0), 0)}
            detalle={envases.length ? envases.map((e) => textoEnvases(e.cantidad, e.nombre)).join(', ') : 'Sin envases'}
          />
          <Dato
            titulo="Última visita"
            valor={haceCuanto(resumen?.ultima_visita) ?? '—'}
            detalle={resumen?.dias_entre_entregas ? `Compra cada ${resumen.dias_entre_entregas} días` : null}
          />
          <Dato
            titulo="Último pago"
            valor={resumen?.ultimo_pago ? pesos(resumen.ultimo_pago.monto) : '—'}
            detalle={resumen?.ultimo_pago ? `${haceCuanto(resumen.ultimo_pago.fecha)} · ${METODOS[resumen.ultimo_pago.metodo_pago] ?? ''}` : null}
          />
        </div>

        <section className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-primary-dark">Historial</h2>
            <SegmentedControl size="sm" value={filtro} onChange={setFiltro} options={FILTROS} />
          </div>
          {!historial ? (
            <LoadingState label="Cargando historial..." />
          ) : historial.items.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-sand-200 bg-white px-5 py-8 text-center text-secondary">
              {filtro === 'pagos' ? 'Todavía no registró pagos.' : 'Todavía no hay entregas ni pagos.'}
            </p>
          ) : (
            <>
              <ul className="bg-white rounded-3xl border border-sand-100 shadow-sm overflow-hidden divide-y divide-sand-100">
                {historial.items.map((mov) => (mov.tipo === 'alquiler'
                  ? <Cuota key={`cuota-${mov.id}`} mov={mov} onAnular={esAdmin ? anularCuota : null} />
                  : <Movimiento key={mov.id} mov={mov} />))}
              </ul>
              {historial.items.length < historial.total && (
                <Button variant="secondary" size="md" onClick={verMas} className="w-full">
                  Ver más ({historial.total - historial.items.length})
                </Button>
              )}
            </>
          )}
        </section>

        <EquiposCliente cliente={cliente} esAdmin={esAdmin} />

        <section className="bg-white rounded-3xl border border-sand-100 shadow-sm p-5">
          <h2 className="text-lg font-bold text-primary-dark mb-3">Datos</h2>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
            {[
              ['Rutas', rutas.map((r) => `${r.nombre} (${DIAS_LARGOS[r.dia_semana] ?? 'sin día'})`).join(', ') || 'No está en ninguna ruta'],
              ['CUIT', cliente.cuit || '—'],
              ['Condición IVA', cliente.condicion_iva?.replace(/_/g, ' ').toLowerCase() || '—'],
              ['Portal del cliente', cliente.has_pin ? 'Tiene acceso' : 'Sin acceso'],
              ['Observaciones', cliente.observaciones || '—'],
            ].map(([titulo, valor]) => (
              <div key={titulo} className="min-w-0">
                <dt className="text-[11px] font-bold uppercase tracking-wider text-secondary">{titulo}</dt>
                <dd className="text-primary-dark font-medium break-words first-letter:uppercase">{valor}</dd>
              </div>
            ))}
          </dl>
          {esAdmin && rutas.length === 0 && todasRutas.length > 0 && (
            <select className="field cursor-pointer mt-4" value="" onChange={(e) => agregarARuta(e.target.value)} aria-label="Agregar a una ruta">
              <option value="">Agregar a una ruta…</option>
              {todasRutas.map((r) => <option key={r.id} value={r.id}>{r.nombre} · {DIAS_LARGOS[r.dia_semana] ?? 'sin día'}</option>)}
            </select>
          )}
        </section>

        {esAdmin && (cliente.activo === false ? (
          <Button variant="soft" size="md" onClick={reactivar}><RotateCcw size={18} /> Reactivar cliente</Button>
        ) : (
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" size="md" onClick={() => darDeBaja(false)}><UserX size={18} /> Dar de baja</Button>
            <Button variant="dangerSoft" size="md" onClick={eliminar}><Trash2 size={18} /> Eliminar cliente</Button>
          </div>
        ))}
      </PageContent>

      {pidiendo && <PedidoModal cliente={cliente} onClose={cerrarPedido} />}
      <ClienteModal isOpen={editando} onClose={cerrarEdicion} clienteId={cliente.id} onSuccess={setCliente} />
      <CobroModal isOpen={cobrando} onClose={() => setCobrando(false)} cliente={cliente} onSuccess={() => setVersion((v) => v + 1)} />
    </div>
  );
};
