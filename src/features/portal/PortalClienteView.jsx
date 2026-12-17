import { useState, useEffect, useContext, useCallback } from 'react';
import { notify } from '../../lib/notify';
import { urlWhatsapp } from '../../lib/whatsapp';
import { LoadingState } from '../../components/primitives/StateBlock';
import { Button } from '../../components/primitives/Button';
import { LogOut, Package, DollarSign, MessageCircle, AlertCircle, FileText, Droplet, ShoppingBag } from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';
import { useTenant } from '../../context/TenantContext';
import { portalService } from '../../api/portalService';
import { textoEnvases } from '../../lib/envases';
import { pesos } from '../../lib/dinero';
import { stagger } from '../../lib/motion';
import { PedidoPortalModal } from './PedidoPortalModal';
import { fromISO, formatear } from '../../lib/fechas';

const ESTADO_PEDIDO = {
  pendiente: { texto: 'Esperando confirmación', clase: 'bg-aviso-100 text-aviso-700' },
  confirmado: { texto: 'Confirmado', clase: 'bg-ok-100 text-ok-700' },
  entregado: { texto: 'Entregado', clase: 'bg-ok-100 text-ok-700' },
  rechazado: { texto: 'Rechazado', clase: 'bg-danger/10 text-danger' },
  cancelado: { texto: 'Cancelado', clase: 'bg-sand-100 text-secondary' },
};

// Tamaño del monto: 2.25rem como máximo, y menos si el texto es largo (relativo al ancho de la tarjeta).
const tamanoMonto = (texto) => `min(2.25rem, ${(165 / Math.max(texto.length, 1)).toFixed(1)}cqi)`;

export const PortalClienteView = () => {
  const { logout } = useContext(AuthContext);
  const { tenant } = useTenant();
  const [cuenta, setCuenta] = useState(null);
  const [movimientos, setMovimientos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pedidos, setPedidos] = useState([]);
  const [armandoPedido, setArmandoPedido] = useState(false);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const cargarDatos = async () => {
      try {
        const dataCuenta = await portalService.getMiCuenta();
        setCuenta(dataCuenta);
        setMovimientos(dataCuenta.ultimos_movimientos || []);
        if (dataCuenta.pedidos_activos) setPedidos(await portalService.getMisPedidos());
      } catch (error) {
        console.error('Error cargando portal', error);
        notify.error(error, 'No se pudo cargar tu portal');
      } finally {
        setLoading(false);
      }
    };
    cargarDatos();
  }, [version]);

  const cerrarPedido = useCallback(() => setArmandoPedido(false), []);
  const cancelar = async (id) => {
    try {
      await portalService.cancelarPedido(id);
      notify.success('Pedido cancelado');
      setVersion((v) => v + 1);
    } catch (error) {
      notify.error(error, 'No se pudo cancelar el pedido');
    }
  };

  // Si la empresa no cargo su WhatsApp no se ofrece un enlace a un numero inexistente.
  const whatsappPedido = urlWhatsapp(
    tenant?.whatsapp,
    `Hola! Necesito hacer un pedido para *${cuenta?.nombre_negocio}* (${cuenta?.direccion}).`
  );
  const handlePedirPorWhatsApp = () => {
    if (whatsappPedido) window.open(whatsappPedido, '_blank', 'noopener,noreferrer');
  };

  const textoSaldo = pesos(Math.abs(cuenta?.saldo_dinero || 0));

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <LoadingState label="Cargando tu cuenta..." />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background font-sans flex flex-col items-center pb-10">
      <div className="bg-primary-dark w-full pt-12 pb-10 shadow-lg rounded-b-3xl relative text-center">
        <div className="max-w-2xl mx-auto px-5">
          <Button variant="onDarkGhost" iconOnly onClick={logout} title="Cerrar sesión" aria-label="Cerrar sesión" className="absolute top-6 right-6">
            <LogOut size={20} />
          </Button>
          <div className="w-20 h-20 bg-white rounded-full mx-auto mb-4 flex items-center justify-center border-2 border-white/20 overflow-hidden shadow-inner shrink-0">
            {tenant?.logo_url ? (
              <img
                src={tenant.logo_url}
                alt="Empresa"
                className="w-full h-full object-contain p-2"
              />
            ) : (
              <Droplet size={32} className="text-primary opacity-50" />
            )}
          </div>
          <h1 className="text-sm font-bold text-primary-light uppercase tracking-widest mb-2">
            Mi Cuenta en {tenant?.nombre}
          </h1>
          <h2 className="text-4xl md:text-5xl font-black text-white leading-tight tracking-wide">
            {cuenta?.nombre_negocio}
          </h2>
          <p className="text-primary-light text-lg mt-2 font-medium">
            {cuenta?.direccion}
          </p>
        </div>
      </div>

      {/* relative z-10: el encabezado es `relative` y se dibuja encima de lo que no lo es; sin esto
          tapa el borde superior del contenido que sube con el margen negativo (el aviso de saldo). */}
      <div className="relative z-10 p-5 w-full max-w-2xl -mt-6 space-y-5">
        {cuenta?.saldo_dinero > 0 && (
          <div style={stagger(0)} className="anim-rise bg-alerta-50 border border-alerta-200 rounded-3xl p-5 flex items-start space-x-4 shadow-sm">
            <AlertCircle size={28} className="shrink-0 mt-0.5 text-alerta-500" />
            <div>
              <p className="font-bold text-alerta-800 text-lg tracking-wide">
                Tenés un saldo pendiente
              </p>
              <p className="text-sm text-alerta-700 font-medium mt-1">
                Por favor, recordá abonar en la próxima visita.
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4 md:gap-6">
          <div style={stagger(1)} className="anim-rise bg-white rounded-3xl px-3 py-6 sm:p-6 shadow-sm border border-primary-light/20 flex flex-col items-center text-center">
            <div
              className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-4 ${
                cuenta?.saldo_dinero > 0
                  ? 'bg-danger/10 text-danger'
                  : cuenta?.saldo_dinero < 0
                  ? 'bg-success/10 text-success'
                  : 'bg-background text-secondary'
              }`}
            >
              <DollarSign size={32} />
            </div>
            <p className="text-sm font-bold text-secondary uppercase tracking-widest">
              {cuenta?.saldo_dinero < 0 ? 'Saldo a Favor' : 'Mi Saldo'}
            </p>
            {/* El monto se achica según su largo para no cortarse en la tarjeta (ej. $1.234.567,50). */}
            <div className="w-full mt-2" style={{ containerType: 'inline-size' }}>
              <p
                className={`font-black tracking-tight whitespace-nowrap ${
                  cuenta?.saldo_dinero > 0
                    ? 'text-danger'
                    : cuenta?.saldo_dinero < 0
                    ? 'text-success'
                    : 'text-primary-dark'
                }`}
                style={{ fontSize: tamanoMonto(textoSaldo) }}
              >
                {textoSaldo}
              </p>
            </div>
          </div>

          <div style={stagger(2)} className="anim-rise bg-white rounded-3xl px-3 py-6 sm:p-6 shadow-sm border border-primary-light/20 flex flex-col items-center text-center">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-4">
              <Package size={32} />
            </div>
            <p className="text-sm font-bold text-secondary uppercase tracking-widest">
              Mis Envases
            </p>
            <p className="text-5xl font-black mt-2 text-primary-dark tracking-wide">
              {cuenta?.total_envases || 0}
            </p>
            {cuenta?.envases_detalle?.length > 0 && (
              <div className="flex flex-wrap justify-center gap-1.5 mt-3">
                {cuenta.envases_detalle.map((env) => (
                  <span
                    key={env.tipo_envase_id}
                    className="bg-primary/10 text-primary-dark text-xs font-bold px-2.5 py-1 rounded-lg"
                  >
                    {textoEnvases(env.cantidad, env.nombre)}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {cuenta?.pedidos_activos && (
          <Button onClick={() => setArmandoPedido(true)} size="lg" fullWidth>
            <ShoppingBag size={26} className="mr-3" /> Hacer un pedido
          </Button>
        )}

        {pedidos.length > 0 && (
          <div className="space-y-3">
            <h3 className="font-bold text-primary-dark text-xl tracking-wide flex items-center">
              <ShoppingBag size={22} className="mr-2 text-primary" /> Mis pedidos
            </h3>
            {pedidos.map((p) => {
              const estado = ESTADO_PEDIDO[p.estado] ?? ESTADO_PEDIDO.pendiente;
              return (
                <div key={p.id} className="bg-white p-4 rounded-2xl shadow-sm border border-primary-light/20">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-bold text-primary-dark">Para el {formatear(fromISO(p.fecha_entrega), { weekday: 'long', day: 'numeric', month: 'long' })}</p>
                      <p className="text-sm text-secondary font-medium">{p.items.map((i) => `${i.cantidad} ${i.nombre}`).join(' + ')}</p>
                    </div>
                    <span className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold ${estado.clase}`}>{estado.texto}</span>
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <p className="font-black text-primary-dark">{pesos(p.total_estimado)}</p>
                    {p.estado === 'pendiente' && (
                      <Button variant="ghost" size="sm" onClick={() => cancelar(p.id)}>Cancelar pedido</Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {whatsappPedido ? (
          <Button
            onClick={handlePedirPorWhatsApp}
            variant={cuenta?.pedidos_activos ? 'secondary' : 'whatsapp'} size="lg" fullWidth
          >
            <MessageCircle size={28} className="mr-3" /> Hacer Pedido por WhatsApp
          </Button>
        ) : (
          <div className="rounded-3xl border border-sand-200 bg-sand-50 p-5 text-center">
            <p className="font-bold text-primary-dark">Pedidos por WhatsApp no disponibles</p>
            <p className="text-sm text-secondary font-medium mt-1">
              {tenant?.nombre || 'Tu distribuidora'} todavía no cargó un número de contacto. Pedile el pedido directamente al repartidor.
            </p>
          </div>
        )}

        {/* SECCIÓN DE HISTORIAL DEL CLIENTE */}
        <div className="mt-8 pt-6 border-t border-primary-light/30">
          <h3 className="font-bold text-primary-dark text-xl tracking-wide flex items-center mb-4">
            <FileText size={22} className="mr-2 text-primary" /> Últimos
            Movimientos
          </h3>
          <div className="space-y-3">
            {movimientos.length === 0 ? (
              <p className="text-secondary text-center py-4 bg-white rounded-2xl border border-dashed border-primary-light/40">
                No hay movimientos recientes.
              </p>
            ) : (
              movimientos.map((mov, i) => (
                <div
                  key={i}
                  style={stagger(i + 3)}
                  className="anim-rise bg-white p-4 rounded-2xl shadow-sm border border-primary-light/20 flex justify-between items-center"
                >
                  <div>
                    <p className="font-bold text-primary-dark tracking-wide">
                      {mov.fecha}
                    </p>
                    <p className="text-sm text-secondary font-medium">
                      {mov.resumen_productos || 'Solo Cobro'}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-black text-lg text-primary-dark">
                      {pesos(mov.monto)}
                    </p>
                    <p className="text-[10px] uppercase font-bold text-secondary">
                      {mov.tipo}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
      {armandoPedido && (
        <PedidoPortalModal
          onClose={cerrarPedido}
          onCreado={() => {
            setArmandoPedido(false);
            setVersion((v) => v + 1);
          }}
        />
      )}
    </div>
  );
};