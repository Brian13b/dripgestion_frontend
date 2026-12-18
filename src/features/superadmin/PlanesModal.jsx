import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '../../components/primitives/Button';
import { Modal, ModalHeader } from '../../components/primitives/Modal';
import { LoadingState } from '../../components/primitives/StateBlock';
import { suscripcionService } from '../../api/suscripcionService';
import { notify } from '../../lib/notify';

const FUNCIONES = [
  { clave: 'auditoria', nombre: 'Auditoría de caja' },
  { clave: 'metricas', nombre: 'Métricas' },
  { clave: 'portal', nombre: 'Portal del cliente' },
  { clave: 'marca', nombre: 'Logo y colores' },
];

const aFormulario = (p) => ({
  nombre: p.nombre, precio: String(p.precio), max_repartidores: p.max_repartidores ? String(p.max_repartidores) : '', activo: p.activo,
  funciones: p.funciones || [],
});

const PlanFila = ({ plan, onGuardado }) => {
  const nuevo = !plan;
  const [f, setF] = useState(plan ? aFormulario(plan) : { nombre: '', precio: '', max_repartidores: '', activo: true, funciones: [] });
  const [guardando, setGuardando] = useState(false);

  const guardar = async () => {
    setGuardando(true);
    try {
      const datos = { nombre: f.nombre, precio: Number(f.precio), max_repartidores: f.max_repartidores ? Number(f.max_repartidores) : null, funciones: f.funciones };
      if (nuevo) {
        await suscripcionService.crearPlan(datos);
        setF({ nombre: '', precio: '', max_repartidores: '', activo: true, funciones: [] });
      } else {
        await suscripcionService.editarPlan(plan.id, { ...datos, activo: f.activo });
      }
      notify.success(nuevo ? 'Plan creado' : 'Plan guardado');
      onGuardado();
    } catch (error) {
      notify.error(error, 'No se pudo guardar el plan');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="grid grid-cols-2 md:grid-cols-[1.4fr_1fr_1fr_auto_auto] gap-2 items-end p-3 rounded-2xl border border-sand-100 bg-white">
      <label className="col-span-2 md:col-span-1">
        <span className="block text-xs font-bold text-secondary uppercase mb-1">Nombre</span>
        <input className="field" value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} placeholder="Nuevo plan" />
      </label>
      <label>
        <span className="block text-xs font-bold text-secondary uppercase mb-1">Precio por mes</span>
        <input className="field" type="number" min="0" value={f.precio} onChange={(e) => setF({ ...f, precio: e.target.value })} />
      </label>
      <label>
        <span className="block text-xs font-bold text-secondary uppercase mb-1">Repartidores</span>
        <input className="field" type="number" min="1" value={f.max_repartidores} onChange={(e) => setF({ ...f, max_repartidores: e.target.value })} placeholder="Sin límite" />
      </label>
      {!nuevo ? (
        <label className="flex items-center gap-2 text-sm font-bold text-primary-dark min-h-(--h-input)">
          <input type="checkbox" checked={f.activo} onChange={(e) => setF({ ...f, activo: e.target.checked })} /> Activo
        </label>
      ) : <span />}
      <fieldset className="col-span-2 md:col-span-full flex flex-wrap gap-x-4 gap-y-1 border-0 p-0 m-0">
        <legend className="text-xs font-bold text-secondary uppercase mb-1">Incluye además de lo básico</legend>
        {FUNCIONES.map(({ clave, nombre }) => (
          <label key={clave} className="flex items-center gap-2 text-sm font-semibold text-primary-dark">
            <input
              type="checkbox"
              checked={f.funciones.includes(clave)}
              onChange={(e) => setF({ ...f, funciones: e.target.checked ? [...f.funciones, clave] : f.funciones.filter((x) => x !== clave) })}
            />
            {nombre}
          </label>
        ))}
      </fieldset>
      <Button variant={nuevo ? 'dark' : 'soft'} size="md" onClick={guardar} disabled={guardando || !f.nombre || f.precio === ''} leftIcon={nuevo ? <Plus size={16} /> : undefined}>
        {nuevo ? 'Agregar' : 'Guardar'}
      </Button>
    </div>
  );
};

export const PlanesModal = ({ onClose, onCambio }) => {
  const [planes, setPlanes] = useState(null);

  const [version, setVersion] = useState(0);
  const recargar = () => { setVersion((v) => v + 1); onCambio(); };

  useEffect(() => {
    let vigente = true;
    suscripcionService.planes()
      .then((lista) => { if (vigente) setPlanes(lista); })
      .catch((error) => notify.error(error, 'No se pudieron cargar los planes'));
    return () => { vigente = false; };
  }, [version]);

  return (
    <Modal size="lg" sheet onClose={onClose}>
      <ModalHeader title="Planes" subtitle="Precios y límites que se cobran a las distribuidoras" onClose={onClose} />
      <div className="p-5 overflow-y-auto flex-1 space-y-3">
        {!planes ? <LoadingState label="Cargando planes..." /> : planes.map((p) => (
          <PlanFila key={`${p.id}-${p.precio}-${p.nombre}-${p.activo}-${p.max_repartidores}-${(p.funciones || []).join()}`} plan={p} onGuardado={recargar} />
        ))}
        {planes && <PlanFila onGuardado={recargar} />}
      </div>
    </Modal>
  );
};
