import { PageHeader, HeaderAction } from '../../components/primitives/PageHeader';
import { PageContent } from '../../components/primitives/PageContent';
import { LoadingState, EmptyState } from '../../components/primitives/StateBlock';
import { Button } from '../../components/primitives/Button';
import { useContext, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Plus, DollarSign, User, ChevronLeft, ChevronRight, FilterX, SlidersHorizontal } from 'lucide-react';
import { clsx } from 'clsx';
import { notify } from '../../lib/notify';
import { clientesService } from '../../api/clienteService';
import { productosService } from '../../api/productoService';
import { recorridoService } from '../../api/recorridoService';
import { userService } from '../../api/userService';
import { AuthContext } from '../../context/AuthContext';
import { ClienteModal } from './ClienteModal';
import { CobroModal } from './CobroModal';
import { textoEnvases } from '../../lib/envases';
import { pesos } from '../../lib/dinero';
import { haceCuanto } from '../../lib/fechas';
import { stagger } from '../../lib/motion';

const POR_PAGINA = 25;
const SIN = '__sin__'; // valor del filtro: "sin zona" / "sin repartidor"

const ORDENES = [
  { value: 'nombre', label: 'Orden: nombre' },
  { value: 'deuda', label: 'Orden: mayor deuda' },
  { value: 'zona', label: 'Orden: zona' },
];

const normalizar = (t) => String(t ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const plural = (n) => `${n} cliente${n === 1 ? '' : 's'}`;
const unidadesEnCalle = (envases) => envases.reduce((a, e) => a + Math.max(Number(e.cantidad) || 0, 0), 0);

/** Tarjeta de resumen: dice qué cuenta y, al tocarla, filtra la lista. */
const Resumen = ({ titulo, valor, detalle, activo, color, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={activo}
    className={clsx(
      'min-w-0 text-left rounded-2xl border-2 px-3 py-3 md:px-5 md:py-4 transition-colors',
      activo ? 'border-primary bg-primary/10' : 'border-sand-100 bg-white hover:border-primary/40',
    )}
  >
    <span className="block text-[11px] md:text-xs font-bold uppercase tracking-wider text-secondary leading-tight">{titulo}</span>
    <span className={clsx('block text-lg md:text-3xl font-black tabular-nums mt-1', color)}>{valor}</span>
    <span className="block text-xs font-semibold text-secondary mt-0.5">{detalle}</span>
  </button>
);

export const ClientesList = () => {
  const { user } = useContext(AuthContext);
  const esAdmin = user?.role?.toLowerCase() === 'admin';

  const [clientes, setClientes] = useState([]);
  const [tiposEnvase, setTiposEnvase] = useState([]);
  const [recorridos, setRecorridos] = useState([]);
  const [repartidores, setRepartidores] = useState([]);
  const [loading, setLoading] = useState(true);

  // Los filtros viven en la URL: al volver desde la ficha de un cliente se conservan.
  const [params, setParams] = useSearchParams();
  const busqueda = params.get('q') ?? '';
  const estado = params.get('ver') ?? 'todos';
  const zona = params.get('zona') ?? '';
  const repartidor = params.get('rep') ?? '';
  const orden = params.get('orden') ?? 'nombre';
  const soloBajas = params.get('baja') === '1'; // clientes dados de baja (solo admin)
  const paginaActual = Number(params.get('p')) || 1;

  // Cualquier cambio de filtro vuelve a la primera página.
  const cambiar = (clave, valor) =>
    setParams((previos) => {
      const nuevos = new URLSearchParams(previos);
      if (clave !== 'p') nuevos.delete('p');
      if (valor) nuevos.set(clave, valor);
      else nuevos.delete(clave);
      return nuevos;
    }, { replace: true });

  const [filtrosAbiertos, setFiltrosAbiertos] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [clienteParaCobrar, setClienteParaCobrar] = useState(null);

  const fetchData = async () => {
    try {
      const [clientesData, envasesData, recorridosData] = await Promise.all([
        clientesService.getAll(soloBajas ? 'inactivos' : 'activos'),
        productosService.getTiposEnvase(false),
        recorridoService.getAll(),
      ]);
      setClientes(clientesData);
      setTiposEnvase(envasesData);
      setRecorridos(recorridosData);
      if (esAdmin) {
        const equipo = await userService.getEquipo();
        setRepartidores(equipo.filter((u) => u.role?.toLowerCase() === 'repartidor'));
      }
    } catch (error) {
      console.error('Error al cargar datos', error);
      notify.error(error, 'Error al cargar la lista de clientes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [soloBajas]);

  const mapaEnvases = useMemo(
    () => Object.fromEntries(tiposEnvase.map((e) => [String(e.id), e.nombre])),
    [tiposEnvase],
  );

  // cliente -> repartidores habituales de las rutas donde está
  const repartidoresPorCliente = useMemo(() => {
    const mapa = {};
    recorridos.forEach((r) => {
      (r.clientes_orden || []).forEach((cid) => {
        (mapa[cid] ||= new Set()).add(r.repartidor_id ?? SIN);
      });
    });
    return mapa;
  }, [recorridos]);

  const zonas = useMemo(
    () => [...new Set(clientes.map((c) => c.zona).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es')),
    [clientes],
  );

  const envasesDe = (c) => {
    if (c.envases_detalle?.length > 0) {
      return c.envases_detalle.map((e) => ({ key: e.tipo_envase_id, cantidad: e.cantidad, nombre: e.nombre }));
    }
    return Object.entries(c.stock_envases || {})
      .filter(([, cant]) => Number(cant) !== 0)
      .map(([id, cant]) => ({ key: id, cantidad: cant, nombre: mapaEnvases[id] || 'Envases' }));
  };

  const cumpleEstado = (c, e) => {
    if (e === 'deuda') return c.saldo_dinero > 0;
    if (e === 'favor') return c.saldo_dinero < 0;
    if (e === 'envases') return unidadesEnCalle(envasesDe(c)) > 0;
    return true;
  };

  const q = normalizar(busqueda);
  const clientesFiltrados = clientes.filter((c) => {
    if (q && !normalizar(`${c.nombre_negocio} ${c.direccion} ${c.telefono ?? ''} ${c.zona ?? ''}`).includes(q)) return false;
    if (!cumpleEstado(c, estado)) return false;
    if (zona === SIN ? c.zona : zona && c.zona !== zona) return false;
    if (repartidor) {
      const reps = repartidoresPorCliente[c.id];
      if (repartidor === SIN ? reps && !(reps.size === 1 && reps.has(SIN)) : !reps?.has(Number(repartidor))) return false;
    }
    return true;
  });
  const porNombre = (a, b) => a.nombre_negocio.localeCompare(b.nombre_negocio, 'es');
  if (orden === 'deuda') clientesFiltrados.sort((a, b) => b.saldo_dinero - a.saldo_dinero || porNombre(a, b));
  else if (orden === 'zona') clientesFiltrados.sort((a, b) => (a.zona || '\uffff').localeCompare(b.zona || '\uffff', 'es') || porNombre(a, b));
  else clientesFiltrados.sort(porNombre);

  // Las tarjetas cuentan sobre todos los clientes, no sobre lo filtrado.
  const deudores = clientes.filter((c) => cumpleEstado(c, 'deuda'));
  const conEnvases = clientes.filter((c) => cumpleEstado(c, 'envases'));
  const aFavor = clientes.filter((c) => cumpleEstado(c, 'favor'));
  const sumaSaldos = (lista) => lista.reduce((acc, c) => acc + Math.abs(c.saldo_dinero || 0), 0);
  const envasesEnCalle = conEnvases.reduce((acc, c) => acc + unidadesEnCalle(envasesDe(c)), 0);
  const alternar = (valor) => cambiar('ver', estado === valor ? '' : valor);

  const filtrosActivos = [zona, repartidor, orden !== 'nombre'].filter(Boolean).length;
  const hayFiltros = Boolean(busqueda || estado !== 'todos' || zona || repartidor);
  const limpiarFiltros = () => setParams({}, { replace: true });

  const totalPaginas = Math.ceil(clientesFiltrados.length / POR_PAGINA);
  const pagina = Math.min(paginaActual, Math.max(totalPaginas, 1));
  const clientesPaginados = clientesFiltrados.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA);

  return (
    <div className="min-h-screen bg-background pb-24 font-sans">
      <PageHeader
        title="Clientes"
        subtitle="Cuentas corrientes y saldos"
        actions={<HeaderAction icon={Plus} label="Nuevo Cliente" onClick={() => setIsModalOpen(true)} />}
      />

      <PageContent className="space-y-3">
        <div className="grid grid-cols-3 gap-2 md:gap-4">
          <Resumen titulo="Te deben" valor={pesos(sumaSaldos(deudores))} detalle={plural(deudores.length)} color="text-danger" activo={estado === 'deuda'} onClick={() => alternar('deuda')} />
          <Resumen titulo="Envases en la calle" valor={envasesEnCalle} detalle={plural(conEnvases.length)} color="text-primary-dark" activo={estado === 'envases'} onClick={() => alternar('envases')} />
          <Resumen titulo="A favor de clientes" valor={pesos(sumaSaldos(aFavor))} detalle={plural(aFavor.length)} color="text-success" activo={estado === 'favor'} onClick={() => alternar('favor')} />
        </div>

        <div className="flex gap-2">
          <div className="relative flex-1 min-w-0">
            <Search size={20} className="absolute inset-y-0 left-4 my-auto text-secondary pointer-events-none" />
            <input
              type="search"
              placeholder="Buscar por nombre, dirección, teléfono o zona..."
              value={busqueda}
              onChange={(e) => cambiar('q', e.target.value)}
              className="field pl-12 pr-4"
              aria-label="Buscar clientes"
            />
          </div>
          <Button variant="secondary" size="md" onClick={() => setFiltrosAbiertos((v) => !v)} aria-expanded={filtrosAbiertos} className="h-11 shrink-0">
            <SlidersHorizontal size={18} /> Filtros{filtrosActivos > 0 && ` (${filtrosActivos})`}
          </Button>
        </div>

        {filtrosAbiertos && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <select className="field cursor-pointer" value={zona} onChange={(e) => cambiar('zona', e.target.value)} aria-label="Filtrar por zona">
              <option value="">Todas las zonas</option>
              {zonas.map((z) => <option key={z} value={z}>{z}</option>)}
              <option value={SIN}>Sin zona</option>
            </select>
            {esAdmin && (
              <select className="field cursor-pointer" value={repartidor} onChange={(e) => cambiar('rep', e.target.value)} aria-label="Filtrar por repartidor">
                <option value="">Todos los repartidores</option>
                {repartidores.map((r) => <option key={r.id} value={r.id}>{r.full_name || r.username}</option>)}
                <option value={SIN}>Sin repartidor / sin ruta</option>
              </select>
            )}
            {esAdmin && (
              <label className="flex items-center gap-2 text-sm font-semibold text-secondary cursor-pointer select-none">
                <input type="checkbox" checked={soloBajas} onChange={(e) => cambiar('baja', e.target.checked ? '1' : '')} className="size-4 accent-[var(--color-primary)]" />
                Ver clientes dados de baja
              </label>
            )}
            <select className="field cursor-pointer" value={orden} onChange={(e) => cambiar('orden', e.target.value === 'nombre' ? '' : e.target.value)} aria-label="Ordenar">
              {ORDENES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
        )}

        {(hayFiltros || filtrosActivos > 0) && (
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold text-secondary" aria-live="polite">
              <span className="text-primary-dark font-black">{clientesFiltrados.length}</span> de {plural(clientes.length)}
            </p>
            <Button variant="ghost" size="sm" onClick={limpiarFiltros}><FilterX size={16} /> Limpiar filtros</Button>
          </div>
        )}
      </PageContent>

      <PageContent top={false} className="pt-3">
        {loading ? (
          <LoadingState label="Cargando clientes..." />
        ) : clientesPaginados.length === 0 ? (
          <EmptyState
            icon={User}
            title={hayFiltros ? 'Sin resultados' : 'Todavía no hay clientes'}
            description={hayFiltros ? 'Ningún cliente coincide con los filtros elegidos.' : 'Cargá el primero con el botón "Nuevo Cliente".'}
            action={hayFiltros && <Button variant="soft" onClick={limpiarFiltros}><FilterX size={18} /> Limpiar filtros</Button>}
          />
        ) : (
          <ul className="bg-white rounded-3xl border border-sand-100 shadow-sm overflow-hidden grid grid-cols-1 xl:grid-cols-2 [&>li]:border-b [&>li]:border-sand-100">
            {clientesPaginados.map((c, i) => {
              const envases = envasesDe(c);
              const visita = haceCuanto(c.ultima_visita);
              return (
                <li key={c.id} style={stagger(i, 25)} className="anim-rise flex items-center gap-2 pr-3 md:pr-4 hover:bg-sand-50/70 transition-colors">
                  <Link to={`/clientes/${c.id}`} state={{ desdeLista: true }} className="flex-1 min-w-0 flex items-start justify-between gap-3 py-3 pl-4 md:pl-5">
                    <span className="min-w-0 block">
                      <span className="block font-bold text-primary-dark leading-tight truncate">{c.nombre_negocio}</span>
                      <span className="block text-xs text-secondary font-medium mt-0.5 truncate">
                        {c.direccion}{c.zona && ` · ${c.zona}`}
                      </span>
                      <span className="block text-xs text-secondary mt-1">
                        {visita ? `Última visita ${visita}` : 'Sin visitas'}
                        {envases.length > 0 && ` · ${envases.map((e) => textoEnvases(e.cantidad, e.nombre)).join(', ')}`}
                      </span>
                    </span>
                    <span className={clsx('shrink-0 text-right font-black tabular-nums', c.saldo_dinero > 0 ? 'text-danger' : c.saldo_dinero < 0 ? 'text-success' : 'text-primary-dark')}>
                      {pesos(Math.abs(c.saldo_dinero))}
                      <span className="block text-[10px] font-bold uppercase opacity-70">
                        {c.saldo_dinero > 0 ? 'debe' : c.saldo_dinero < 0 ? 'a favor' : 'al día'}
                      </span>
                    </span>
                  </Link>
                  <Button onClick={() => setClienteParaCobrar(c)} variant="successSoft" size="sm" iconOnly title="Cobrar" aria-label={`Cobrar a ${c.nombre_negocio}`}>
                    <DollarSign size={18} strokeWidth={3} />
                  </Button>
                </li>
              );
            })}
          </ul>
        )}

        {!loading && totalPaginas > 1 && (
          <div className="flex items-center justify-center gap-3 mt-8">
            <Button onClick={() => cambiar('p', String(pagina - 1))} disabled={pagina === 1} variant="secondary" size="md" iconOnly aria-label="Página anterior">
              <ChevronLeft size={20} />
            </Button>
            <span className="text-primary-dark font-bold px-4 py-2 bg-white rounded-2xl border border-primary-light/30 shadow-xs">
              Página {pagina} de {totalPaginas}
            </span>
            <Button onClick={() => cambiar('p', String(pagina + 1))} disabled={pagina === totalPaginas} variant="secondary" size="md" iconOnly aria-label="Página siguiente">
              <ChevronRight size={20} />
            </Button>
          </div>
        )}
      </PageContent>

      <ClienteModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        clienteId={null}
        zonasSugeridas={zonas}
        onSuccess={(nuevo) => setClientes((prev) => [nuevo, ...prev])}
      />
      <CobroModal
        isOpen={Boolean(clienteParaCobrar)}
        onClose={() => setClienteParaCobrar(null)}
        cliente={clienteParaCobrar}
        onSuccess={fetchData}
      />
    </div>
  );
};
