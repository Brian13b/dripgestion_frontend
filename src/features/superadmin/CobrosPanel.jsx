import { useCallback, useEffect, useState } from 'react';
import { CreditCard, Layers } from 'lucide-react';
import { Button } from '../../components/primitives/Button';
import { LoadingState } from '../../components/primitives/StateBlock';
import { suscripcionService } from '../../api/suscripcionService';
import { notify } from '../../lib/notify';
import { pesos } from '../../lib/dinero';
import { ESTADOS, fechaCorta, textoDias } from './cobros';
import { EmpresaCobroModal } from './EmpresaCobroModal';
import { PlanesModal } from './PlanesModal';

const Contador = ({ titulo, valor, alerta }) => (
  <div className="bg-white rounded-3xl border border-primary-light/20 shadow-sm p-5">
    <p className="text-xs font-bold text-secondary uppercase tracking-wider">{titulo}</p>
    <p className={`text-3xl font-black mt-1 ${alerta && valor > 0 ? 'text-danger' : 'text-primary-dark'}`}>{valor}</p>
  </div>
);

export const CobrosPanel = () => {
  const [filas, setFilas] = useState([]);
  const [planes, setPlanes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [empresa, setEmpresa] = useState(null);
  const [verPlanes, setVerPlanes] = useState(false);

  const cargar = useCallback(async () => {
    try {
      const [lista, catalogo] = await Promise.all([suscripcionService.listar(), suscripcionService.planes()]);
      setFilas(lista);
      setPlanes(catalogo);
    } catch (error) {
      notify.error(error, 'No se pudieron cargar los cobros');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  const vencidas = filas.filter((f) => f.estado === 'vencida').length;
  const porVencer = filas.filter((f) => ['activa', 'prueba'].includes(f.estado) && f.dias_restantes !== null && f.dias_restantes <= 7).length;
  const sinPlan = filas.filter((f) => f.estado === 'sin_suscripcion').length;

  return (
    <section className="space-y-4" aria-label="Cobros">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-primary-dark flex items-center gap-2">
          <CreditCard size={20} className="text-primary" /> Cobros
        </h2>
        <Button variant="soft" size="sm" onClick={() => setVerPlanes(true)} leftIcon={<Layers size={14} />}>
          Planes
        </Button>
      </div>

      <div className="grid grid-cols-3 gap-3 md:gap-4">
        <Contador titulo="Vencidas" valor={vencidas} alerta />
        <Contador titulo="Vencen en 7 días" valor={porVencer} />
        <Contador titulo="Sin suscripción" valor={sinPlan} />
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-primary-light/20 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-sand-50 text-secondary text-xs font-bold uppercase tracking-wider border-b border-sand-100">
              <tr>
                <th className="py-3 px-5">Distribuidora</th>
                <th className="py-3 px-5">Plan</th>
                <th className="py-3 px-5">Estado</th>
                <th className="py-3 px-5">Vence</th>
                <th className="py-3 px-5">Último pago</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand-100 text-sm">
              {loading ? (
                <tr><td colSpan="5"><LoadingState label="Cargando cobros..." className="py-10" /></td></tr>
              ) : filas.length === 0 ? (
                <tr><td colSpan="5" className="p-8 text-center text-secondary font-medium">Todavía no hay distribuidoras.</td></tr>
              ) : (
                filas.map((f) => {
                  const estado = ESTADOS[f.estado] || ESTADOS.sin_suscripcion;
                  return (
                    <tr
                      key={f.tenant_id}
                      onClick={() => setEmpresa(f)}
                      className="hover:bg-sand-50/80 transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-5 font-bold text-primary-dark">
                        {f.nombre}
                        {!f.is_active && <span className="ml-2 text-xs font-bold text-danger">Suspendida</span>}
                      </td>
                      <td className="py-3 px-5 text-secondary">{f.plan ? f.plan.nombre : '-'}</td>
                      <td className="py-3 px-5">
                        <span className={`px-3 py-1 rounded-full text-xs font-bold ${estado.clase}`}>{estado.texto}</span>
                      </td>
                      <td className="py-3 px-5 text-primary-dark font-medium">
                        {fechaCorta(f.vence)}
                        <span className="block text-xs text-secondary">{textoDias(f.dias_restantes)}</span>
                      </td>
                      <td className="py-3 px-5 text-secondary">
                        {f.ultimo_pago ? `${pesos(f.ultimo_pago.monto)} · ${fechaCorta(f.ultimo_pago.fecha)}` : '-'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {empresa && (
        <EmpresaCobroModal
          tenantId={empresa.tenant_id}
          nombre={empresa.nombre}
          planes={planes}
          onClose={() => setEmpresa(null)}
          onCambio={cargar}
        />
      )}
      {verPlanes && <PlanesModal onClose={() => setVerPlanes(false)} onCambio={cargar} />}
    </section>
  );
};
