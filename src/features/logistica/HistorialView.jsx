import { PageHeader, HeaderAction } from '../../components/primitives/PageHeader';
import { PageContent } from '../../components/primitives/PageContent';
import { notify } from '../../lib/notify';
import React, { useState, useEffect, useContext } from 'react';
import { Clock, Banknote, FileText, CreditCard, Calendar as CalendarIcon, BookOpen, CalendarDays, Users, ReceiptText } from 'lucide-react';
import { recorridoService } from '../../api/recorridoService';
import { AuthContext } from '../../context/AuthContext';
import { userService } from '../../api/userService';
import { pesos } from '../../lib/dinero';
import { stagger } from '../../lib/motion';

const getFechaLocalHoy = () => {
  const hoy = new Date();
  const año = hoy.getFullYear();
  const mes = String(hoy.getMonth() + 1).padStart(2, '0');
  const dia = String(hoy.getDate()).padStart(2, '0');
  return `${año}-${mes}-${dia}`;
};

export const HistorialView = () => {
  const { user, puede } = useContext(AuthContext);
  // El cierre del día es de todos los planes; filtrar por equipo y el total del mes es auditoría.
  const conAuditoria = user?.role?.toUpperCase() === 'ADMIN' && puede('auditoria');

  const [movimientos, setMovimientos] = useState([]);
  const [resumenMes, setResumenMes] = useState({ efectivo: 0, transferencia: 0, fiado: 0, visitas_excepcionales: 0, cobrado_en_visitas_excepcionales: 0 });
  const [loading, setLoading] = useState(true);
  
  const [fechaFiltro, setFechaFiltro] = useState(getFechaLocalHoy());
  const [choferFiltro, setChoferFiltro] = useState('');
  const [recorridoFiltro, setRecorridoFiltro] = useState('');
  
  const [listaChoferes, setListaChoferes] = useState([]);
  const [listaRecorridos, setListaRecorridos] = useState([]);

  useEffect(() => {
    if (conAuditoria) {
      const cargarFiltros = async () => {
        try {
          const recorridos = await recorridoService.getAll();
          setListaRecorridos(recorridos);

          const equipo = await userService.getEquipo();
          const choferes = equipo.filter(u => u.role.toUpperCase() === 'REPARTIDOR');
          setListaChoferes(choferes);
        } catch (error) {
          console.error("Error cargando listas de filtros", error);
          notify.error(error, 'No se pudieron cargar los filtros');
        }
      };
      cargarFiltros();
    }
  }, [conAuditoria]);

  useEffect(() => {
    const cargarDatos = async () => {
      setLoading(true);
      try {
        const historialDia = await recorridoService.getHistorialPorFecha(fechaFiltro, choferFiltro, recorridoFiltro);
        setMovimientos(historialDia);

        if (conAuditoria) {
          const datosMes = await recorridoService.getResumenMesActual();
          setResumenMes(datosMes);
        }
      } catch (error) {
        console.error("Error", error);
        notify.error(error, 'No se pudo cargar el historial');
      } finally {
        setLoading(false);
      }
    };
    cargarDatos();
  }, [fechaFiltro, choferFiltro, recorridoFiltro, conAuditoria]);

  const totalEfectivoDia = movimientos.filter(m => m.metodo_pago === 'efectivo').reduce((acc, m) => acc + m.monto_cobrado, 0);
  const totalTransferenciaDia = movimientos.filter(m => m.metodo_pago === 'transferencia').reduce((acc, m) => acc + m.monto_cobrado, 0);
  const totalFiadoDia = movimientos.filter(m => m.metodo_pago === 'cta_corriente').reduce((acc, m) => acc + m.monto_total, 0);

  return (
    <div className="min-h-screen bg-background pb-24 font-sans">
      {/* Header */}
      <PageHeader
        title="Auditoría de Caja"
        subtitle="Cobranzas y arqueo por recorrido"
      />

      <PageContent className="space-y-6">

        {/* BARRA DE FILTROS */}
        <div className="bg-white p-4 rounded-3xl shadow-xs border border-primary-light/20 flex flex-col md:flex-row items-center gap-3">
          {/* Filtro Fecha */}
          <div className="relative group overflow-hidden rounded-2xl bg-sand-50 border border-primary-light/30 w-full md:w-auto flex-1">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none z-10">
              <CalendarIcon size={18} className="text-primary" />
            </div>
            <input 
              type="date" 
              value={fechaFiltro} 
              onChange={(e) => setFechaFiltro(e.target.value)} 
              className="w-full pl-12 pr-4 py-3 bg-transparent text-primary-dark font-bold text-sm outline-none cursor-pointer"
            />
          </div>

          {/* Filtros Admin */}
          {conAuditoria && (
            <>
              <div className="relative rounded-2xl bg-sand-50 border border-primary-light/30 overflow-hidden w-full md:w-auto flex-1">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Users size={18} className="text-primary" />
                </div>
                <select 
                  value={choferFiltro} 
                  onChange={(e) => setChoferFiltro(e.target.value)}
                  className="w-full pl-10 pr-8 py-3 bg-transparent text-primary-dark font-bold text-sm outline-none cursor-pointer appearance-none"
                >
                  <option value="">Todos los Choferes</option>
                  {listaChoferes.map(ch => (
                    <option key={ch.id} value={ch.id}>{ch.full_name}</option>
                  ))}
                </select>
              </div>

              <div className="relative rounded-2xl bg-sand-50 border border-primary-light/30 overflow-hidden w-full md:w-auto flex-1">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                </div>
                <select 
                  value={recorridoFiltro} 
                  onChange={(e) => setRecorridoFiltro(e.target.value)}
                  className="w-full pl-10 pr-8 py-3 bg-transparent text-primary-dark font-bold text-sm outline-none cursor-pointer appearance-none"
                >
                  <option value="">Todos los Recorridos</option>
                  {listaRecorridos.map(rec => (
                    <option key={rec.id} value={rec.id}>{rec.nombre}</option>
                  ))}
                </select>
              </div>
            </>
          )}
        </div>

        {/* RECAUDACIÓN DEL MES */}
        {conAuditoria && (
          <div className="p-1 shadow-md rounded-[22px]">
            <div className="bg-white rounded-[22px] p-5">
              <h2 className="text-lg font-bold text-primary-dark uppercase tracking-widest mb-4 flex items-center border-b border-primary-light/30 pb-3">
                 <CalendarDays size={22} className="mr-2 text-primary"/> Total Acumulado del Mes
              </h2>
              <div className="grid grid-cols-3 gap-1 sm:gap-3 text-center">
                <div><p className="text-[10px] sm:text-xs md:text-sm font-bold text-secondary uppercase sm:tracking-wider mb-1">Efectivo</p><p className="text-base sm:text-2xl lg:text-4xl tabular-nums font-black text-success">{pesos(resumenMes.efectivo)}</p></div>
                <div className="border-x border-primary-light/30"><p className="text-[10px] sm:text-xs md:text-sm font-bold text-secondary uppercase sm:tracking-wider mb-1">Transferencia</p><p className="text-base sm:text-2xl lg:text-4xl tabular-nums font-black text-primary">{pesos(resumenMes.transferencia)}</p></div>
                <div><p className="text-[10px] sm:text-xs md:text-sm font-bold text-secondary uppercase sm:tracking-wider mb-1">Fiado</p><p className="text-base sm:text-2xl lg:text-4xl tabular-nums font-black text-alerta-500">{pesos(resumenMes.fiado)}</p></div>
              </div>
              {resumenMes.visitas_excepcionales > 0 && (
                <p className="mt-4 pt-3 border-t border-primary-light/30 text-sm font-semibold text-secondary text-center">
                  {resumenMes.visitas_excepcionales} visita{resumenMes.visitas_excepcionales === 1 ? '' : 's'} excepcional{resumenMes.visitas_excepcionales === 1 ? '' : 'es'} este mes · {pesos(resumenMes.cobrado_en_visitas_excepcionales)} cobrados (incluidos arriba)
                </p>
              )}
            </div>
          </div>
        )}

        {/* RESUMEN DEL DÍA SELECCIONADO */}
        <div>
          <h2 className="text-lg font-bold text-secondary uppercase tracking-widest mb-3 ml-2">Resumen del {fechaFiltro.split('-').reverse().join('/')}</h2>
          <div className="grid grid-cols-3 gap-3 md:gap-6">
            <div className="bg-success text-white min-w-0 px-1.5 py-4 md:p-6 rounded-3xl shadow-sm border border-success/50 flex flex-col items-center text-center"><Banknote size={24} className="mb-2 opacity-80" /><p className="text-xs md:text-sm font-bold opacity-90 tracking-wider">Efectivo</p><p className="text-base sm:text-2xl lg:text-4xl tabular-nums font-black mt-1">{pesos(totalEfectivoDia)}</p></div>
            <div className="bg-primary text-white min-w-0 px-1.5 py-4 md:p-6 rounded-3xl shadow-sm border border-primary-light/50 flex flex-col items-center text-center"><CreditCard size={24} className="mb-2 opacity-80" /><p className="text-xs md:text-sm font-bold opacity-90 tracking-wider">Transf.</p><p className="text-base sm:text-2xl lg:text-4xl tabular-nums font-black mt-1">{pesos(totalTransferenciaDia)}</p></div>
            <div className="bg-white text-primary-dark min-w-0 px-1.5 py-4 md:p-6 rounded-3xl shadow-sm border border-primary-light/30 flex flex-col items-center text-center"><BookOpen size={24} className="mb-2 text-secondary" /><p className="text-xs md:text-sm font-bold text-secondary tracking-wider">A Cuenta</p><p className="text-base sm:text-2xl lg:text-4xl tabular-nums font-black mt-1 text-primary-dark">{pesos(totalFiadoDia)}</p></div>
          </div>
        </div>

        {/* LISTA DE MOVIMIENTOS */}
        <h2 className="text-xl font-bold text-primary-dark tracking-wide flex items-center mb-2 pt-2"><FileText size={24} className="mr-2 text-primary"/> Operaciones Detalladas</h2>
        
        {loading ? <p className="text-center text-secondary mt-10 text-xl tracking-wider animate-pulse">Buscando operaciones...</p> : movimientos.length === 0 ? <div className="bg-white p-10 md:p-16 rounded-3xl border border-dashed border-primary-light/40 text-center"><Clock size={40} className="mx-auto text-primary-light mb-3" /><p className="text-secondary text-xl tracking-wide">No se registraron movimientos.</p></div> : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,18rem),1fr))] gap-4 md:gap-6">
            {movimientos.map((mov, i) => (
              <div key={mov.id} style={stagger(i)} className="anim-rise bg-white p-5 rounded-3xl shadow-sm border border-primary-light/20 relative overflow-hidden hover:shadow-md transition-shadow duration-200">
                <div className="flex justify-between items-start gap-3 mb-3">
                  <div className="min-w-0">
                    <span className="font-bold text-primary-dark text-xl tracking-wide block leading-tight pr-2">{mov.cliente}</span>
                    <span className="text-sm text-secondary font-medium mt-1 flex items-center gap-2">
                      <span aria-hidden="true" className={`w-2 h-2 rounded-full shrink-0 ${mov.metodo_pago === 'efectivo' ? 'bg-success' : mov.metodo_pago === 'transferencia' ? 'bg-primary' : 'bg-alerta-400'}`} />
                      {mov.hora}
                    </span>
                    {mov.visita_excepcional && (
                      <span className="inline-block mt-2 text-[10px] font-bold uppercase tracking-wider text-primary bg-primary/10 px-2 py-0.5 rounded-md">
                        Visita excepcional
                      </span>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <span className={`font-black text-2xl block ${mov.metodo_pago === 'cta_corriente' ? 'text-alerta-500' : 'text-primary-dark'}`}>{pesos(mov.metodo_pago === 'cta_corriente' ? mov.monto_total : mov.monto_cobrado)}</span>
                    <span className="text-[10px] font-bold uppercase text-secondary bg-sand-100 px-2 py-0.5 rounded-md">{mov.metodo_pago === 'cta_corriente' ? 'Fiado' : mov.metodo_pago}</span>
                  </div>
                </div>
                <div className="mt-4">
                  <p className="text-primary-dark font-medium text-sm bg-primary-light/20 border border-primary-light/30 inline-block px-3 py-1.5 rounded-xl">{mov.resumen_productos}</p>
                  {mov.observacion && <p className="text-sm text-secondary italic mt-3 border border-primary-light/40 px-3 py-1.5 bg-sand-50 rounded-xl">"{mov.observacion}"</p>}
                </div>
              </div>
            ))}
          </div>
        )}
      </PageContent>
    </div>
  );
};