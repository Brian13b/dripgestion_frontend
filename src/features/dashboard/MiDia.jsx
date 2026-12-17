import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, ChevronRight, Package, Truck, Users } from 'lucide-react';
import { Button } from '../../components/primitives/Button';
import { LoadingState } from '../../components/primitives/StateBlock';
import { miDiaService } from '../../api/dashboardService';
import { notify } from '../../lib/notify';
import { pesos } from '../../lib/dinero';
import { stagger } from '../../lib/motion';
import { fromISO, formatear, hhmm } from '../../lib/fechas';

const Dato = ({ titulo, valor, detalle, indice, destacado }) => (
  <div style={stagger(indice, 60)} className={`anim-rise min-w-0 rounded-3xl border p-4 shadow-sm ${destacado ? 'border-primary bg-primary text-white' : 'border-primary-light/20 bg-white'}`}>
    <p className={`text-xs font-bold uppercase tracking-wider ${destacado ? 'text-primary-light' : 'text-secondary'}`}>{titulo}</p>
    <p className="mt-1 truncate text-2xl font-black tabular-nums">{valor}</p>
    {detalle && <p className={`mt-0.5 truncate text-xs font-semibold ${destacado ? 'text-primary-light' : 'text-secondary'}`}>{detalle}</p>}
  </div>
);

/** Inicio de quien reparte: lo de hoy en una mirada, sin números de administración. */
export const MiDia = () => {
  const navigate = useNavigate();
  const [dia, setDia] = useState(null);

  useEffect(() => {
    let vigente = true;
    (async () => {
      try {
        const datos = await miDiaService.get();
        if (vigente) setDia(datos);
      } catch (error) {
        if (!vigente) return;
        notify.error(error, 'No se pudo cargar tu jornada');
        setDia(false);
      }
    })();
    return () => {
      vigente = false;
    };
  }, []);

  if (dia === null) return <LoadingState label="Cargando tu jornada..." />;
  if (dia === false) return null;

  const { cobrado_hoy: cobrado } = dia;
  const medios = [cobrado.efectivo > 0 && `Efectivo ${pesos(cobrado.efectivo)}`, cobrado.transferencia > 0 && `Transf. ${pesos(cobrado.transferencia)}`].filter(Boolean).join(' · ');

  return (
    <div className="space-y-6">
      {dia.turnos_hoy.length === 0 ? (
        <div style={stagger(0)} className="anim-rise rounded-3xl border border-primary-light/20 bg-white p-5 shadow-sm">
          <p className="text-lg font-bold text-primary-dark">Hoy no tenés salidas programadas</p>
          <p className="mt-1 text-sm font-medium text-secondary">Si hay que salir igual, entrá a Rutas y comenzá el recorrido.</p>
        </div>
      ) : (
        dia.turnos_hoy.map((t, i) => {
          const pct = t.paradas_total ? Math.round((t.paradas_hechas / t.paradas_total) * 100) : 0;
          return (
            <div key={t.turno_id} style={stagger(i, 60)} className="anim-rise rounded-3xl border-2 border-primary bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-wider text-secondary">Tu turno de hoy · {hhmm(t.hora_desde)} a {hhmm(t.hora_hasta)}</p>
                  <h3 className="truncate text-2xl font-black text-primary-dark">{t.recorrido_nombre}</h3>
                </div>
                <span className="rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-bold capitalize text-primary-dark">{t.mi_rol}</span>
              </div>
              {t.companeros.length > 0 && (
                <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-secondary"><Users size={14} /> Con {t.companeros.join(', ')}</p>
              )}
              <div className="mt-4">
                <div className="flex justify-between text-sm font-bold text-primary-dark">
                  <span>{t.paradas_hechas} de {t.paradas_total} paradas</span>
                  <span className="tabular-nums">{pct}%</span>
                </div>
                <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-sand-100" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                  <div className="h-full rounded-full bg-primary transition-[width] duration-500 ease-out" style={{ width: `${pct}%` }} />
                </div>
              </div>
              <Button className="mt-4" size="lg" fullWidth rightIcon={<ChevronRight size={20} className="opacity-70" />} onClick={() => navigate('/recorridos')}>
                {t.paradas_hechas > 0 ? 'Continuar recorrido' : 'Ir a mi recorrido'}
              </Button>
            </div>
          );
        })
      )}

      <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-3">
        <Dato indice={1} titulo="Cobrado hoy" valor={pesos(cobrado.total)} detalle={medios || 'Todavía sin cobros'} destacado />
        <Dato indice={2} titulo="Entregas" valor={dia.entregas_hoy} detalle="registradas hoy" />
        <Dato indice={3} titulo="Envases retirados" valor={dia.envases_retirados_hoy} />
      </div>

      {dia.camion.length > 0 && (
        <section style={stagger(4, 60)} className="anim-rise rounded-3xl border border-primary-light/20 bg-white p-5 shadow-sm">
          <h3 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-secondary"><Truck size={16} className="text-primary" /> En tu camión</h3>
          <ul className="flex flex-wrap gap-2">
            {dia.camion.map((p) => (
              <li key={p.producto_id} className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-bold ${p.cantidad <= 0 ? 'bg-danger/10 text-danger' : 'bg-sand-100 text-primary-dark'}`}>
                <Package size={14} /> <span className="tabular-nums">{p.cantidad}</span> {p.nombre}
              </li>
            ))}
          </ul>
        </section>
      )}

      {dia.proximos_turnos.length > 0 && (
        <section style={stagger(5, 60)} className="anim-rise rounded-3xl border border-primary-light/20 bg-white p-5 shadow-sm">
          <h3 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-secondary"><CalendarDays size={16} className="text-primary" /> Próximos turnos</h3>
          <ul className="divide-y divide-sand-100">
            {dia.proximos_turnos.map((t) => (
              <li key={t.turno_id} className="flex items-center justify-between gap-3 py-2">
                <span className="truncate font-bold text-primary-dark">{t.recorrido_nombre}</span>
                <span className="shrink-0 text-sm font-medium capitalize text-secondary">
                  {formatear(fromISO(t.fecha), { weekday: 'short', day: 'numeric', month: 'short' })} · {hhmm(t.hora_desde)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};
