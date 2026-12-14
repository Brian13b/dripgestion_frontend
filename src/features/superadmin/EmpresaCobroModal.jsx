import { useCallback, useEffect, useState } from 'react';
import { Button } from '../../components/primitives/Button';
import { Modal, ModalHeader } from '../../components/primitives/Modal';
import { LoadingState } from '../../components/primitives/StateBlock';
import { suscripcionService } from '../../api/suscripcionService';
import { notify } from '../../lib/notify';
import { pesos } from '../../lib/dinero';
import { CONDICIONES_IVA, ESTADOS, fechaCorta, limiteRepartidores, textoDias } from './cobros';

const Etiqueta = ({ children }) => <span className="block text-xs font-bold text-secondary uppercase mb-1">{children}</span>;
const Seccion = ({ titulo, children }) => (
  <section className="rounded-2xl border border-sand-100 bg-white p-4 space-y-3">
    <h3 className="text-sm font-bold text-primary-dark uppercase tracking-wider">{titulo}</h3>
    {children}
  </section>
);

export const EmpresaCobroModal = ({ tenantId, nombre, planes, onClose, onCambio }) => {
  const [detalle, setDetalle] = useState(null);
  const [pagos, setPagos] = useState([]);
  const [sus, setSus] = useState({ plan_id: '', estado: 'activa', vence: '' });
  const [fiscal, setFiscal] = useState({ razon_social: '', cuit: '', condicion_iva: '' });
  const [pago, setPago] = useState({ monto: '', medio: 'transferencia', nota: '' });
  const [ocupado, setOcupado] = useState(false);

  const cargar = useCallback(async () => {
    try {
      const [d, p] = await Promise.all([suscripcionService.obtener(tenantId), suscripcionService.pagos(tenantId)]);
      setDetalle(d);
      setPagos(p);
      setSus({ plan_id: d.plan ? String(d.plan.id) : '', estado: d.estado_guardado || 'activa', vence: d.vence || '' });
      setFiscal({ razon_social: d.fiscal.razon_social || '', cuit: d.fiscal.cuit || '', condicion_iva: d.fiscal.condicion_iva || '' });
      setPago((x) => ({ ...x, monto: x.monto || (d.plan ? String(d.plan.precio) : '') }));
    } catch (error) {
      notify.error(error, 'No se pudo cargar la empresa');
      onClose();
    }
  }, [tenantId, onClose]);

  useEffect(() => { cargar(); }, [cargar]);

  const ejecutar = async (accion, mensaje, mensajeError) => {
    setOcupado(true);
    try {
      await accion();
      notify.success(mensaje);
      await cargar();
      onCambio();
    } catch (error) {
      notify.error(error, mensajeError);
    } finally {
      setOcupado(false);
    }
  };

  const guardarSuscripcion = () => ejecutar(
    () => suscripcionService.guardar(tenantId, { plan_id: Number(sus.plan_id), estado: sus.estado, vence: sus.vence || null }),
    'Suscripción guardada', 'No se pudo guardar la suscripción',
  );
  const guardarFiscal = () => ejecutar(
    () => suscripcionService.fiscal(tenantId, { razon_social: fiscal.razon_social || null, cuit: fiscal.cuit || null, condicion_iva: fiscal.condicion_iva || null }),
    'Datos fiscales guardados', 'No se pudieron guardar los datos fiscales',
  );
  const registrarPago = () => ejecutar(
    () => suscripcionService.registrarPago(tenantId, { monto: Number(pago.monto), medio: pago.medio, nota: pago.nota || null }),
    'Pago registrado', 'No se pudo registrar el pago',
  ).then(() => setPago((x) => ({ ...x, nota: '' })));

  const estado = detalle ? ESTADOS[detalle.estado] || ESTADOS.sin_suscripcion : null;
  const planesElegibles = planes.filter((p) => p.activo || String(p.id) === sus.plan_id);

  return (
    <Modal size="lg" tall sheet onClose={onClose}>
      <ModalHeader title={nombre} subtitle="Suscripción, datos fiscales y pagos" onClose={onClose} />
      <div className="p-5 overflow-y-auto flex-1 space-y-4 bg-background">
        {!detalle ? <LoadingState label="Cargando..." /> : (
          <>
            <div className="flex items-center gap-3 flex-wrap">
              <span className={`px-3 py-1 rounded-full text-xs font-bold ${estado.clase}`}>{estado.texto}</span>
              {detalle.vence && <span className="text-sm text-secondary font-medium">Vence el {fechaCorta(detalle.vence)} ({textoDias(detalle.dias_restantes)})</span>}
              {detalle.plan && <span className="text-sm text-secondary font-medium">· {limiteRepartidores(detalle.plan.max_repartidores)}</span>}
            </div>

            <Seccion titulo="Suscripción">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <label>
                  <Etiqueta>Plan</Etiqueta>
                  <select className="field" value={sus.plan_id} onChange={(e) => setSus({ ...sus, plan_id: e.target.value })}>
                    <option value="">Elegí un plan</option>
                    {planesElegibles.map((p) => <option key={p.id} value={p.id}>{p.nombre} · {pesos(p.precio)}</option>)}
                  </select>
                </label>
                <label>
                  <Etiqueta>Estado</Etiqueta>
                  <select className="field" value={sus.estado} onChange={(e) => setSus({ ...sus, estado: e.target.value })}>
                    <option value="prueba">En prueba</option>
                    <option value="activa">Activa</option>
                    <option value="cancelada">Cancelada</option>
                  </select>
                </label>
                <label>
                  <Etiqueta>Vence</Etiqueta>
                  <input className="field" type="date" value={sus.vence} onChange={(e) => setSus({ ...sus, vence: e.target.value })} />
                </label>
              </div>
              <div className="flex justify-end">
                <Button variant="dark" size="md" onClick={guardarSuscripcion} disabled={ocupado || !sus.plan_id}>Guardar suscripción</Button>
              </div>
            </Seccion>

            <Seccion titulo="Datos fiscales">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <label>
                  <Etiqueta>Razón social</Etiqueta>
                  <input className="field" value={fiscal.razon_social} onChange={(e) => setFiscal({ ...fiscal, razon_social: e.target.value })} />
                </label>
                <label>
                  <Etiqueta>CUIT</Etiqueta>
                  <input className="field" inputMode="numeric" placeholder="30-12345678-9" value={fiscal.cuit} onChange={(e) => setFiscal({ ...fiscal, cuit: e.target.value })} />
                </label>
                <label>
                  <Etiqueta>Condición de IVA</Etiqueta>
                  <select className="field" value={fiscal.condicion_iva} onChange={(e) => setFiscal({ ...fiscal, condicion_iva: e.target.value })}>
                    <option value="">Sin cargar</option>
                    {CONDICIONES_IVA.map(([valor, texto]) => <option key={valor} value={valor}>{texto}</option>)}
                  </select>
                </label>
              </div>
              <div className="flex justify-end">
                <Button variant="soft" size="md" onClick={guardarFiscal} disabled={ocupado}>Guardar datos fiscales</Button>
              </div>
            </Seccion>

            <Seccion titulo="Pagos">
              {!detalle.plan ? (
                <p className="text-sm text-secondary font-medium">Asigná un plan para poder registrar pagos.</p>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-[1fr_1fr_2fr_auto] gap-3 items-end">
                  <label>
                    <Etiqueta>Monto</Etiqueta>
                    <input className="field" type="number" min="0" value={pago.monto} onChange={(e) => setPago({ ...pago, monto: e.target.value })} />
                  </label>
                  <label>
                    <Etiqueta>Medio</Etiqueta>
                    <select className="field" value={pago.medio} onChange={(e) => setPago({ ...pago, medio: e.target.value })}>
                      <option value="transferencia">Transferencia</option>
                      <option value="efectivo">Efectivo</option>
                      <option value="otro">Otro</option>
                    </select>
                  </label>
                  <label className="col-span-2 md:col-span-1">
                    <Etiqueta>Nota</Etiqueta>
                    <input className="field" value={pago.nota} onChange={(e) => setPago({ ...pago, nota: e.target.value })} placeholder="Opcional" />
                  </label>
                  <Button variant="dark" size="md" className="col-span-2 md:col-span-1" onClick={registrarPago} disabled={ocupado || !(Number(pago.monto) > 0)}>
                    Registrar pago
                  </Button>
                </div>
              )}
              {pagos.length === 0 ? (
                <p className="text-sm text-secondary font-medium">Todavía no hay pagos.</p>
              ) : (
                <ul className="divide-y divide-sand-100 text-sm">
                  {pagos.map((p) => (
                    <li key={p.id} className="py-2 flex items-center justify-between gap-3">
                      <span className="font-bold text-primary-dark">{pesos(p.monto)} <span className="font-medium text-secondary">· {p.medio}{p.nota ? ` · ${p.nota}` : ''}</span></span>
                      <span className="text-secondary text-right shrink-0">{fechaCorta(p.fecha)} <span className="block text-xs">hasta {fechaCorta(p.vence_hasta)}</span></span>
                    </li>
                  ))}
                </ul>
              )}
            </Seccion>
          </>
        )}
      </div>
    </Modal>
  );
};
