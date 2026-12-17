import { useLocation, useNavigate, Navigate } from 'react-router-dom';
import { PageContent } from '../../components/primitives/PageContent';
import { PageHeader } from '../../components/primitives/PageHeader';
import { Button } from '../../components/primitives/Button';
import { Check, Banknote, CreditCard, BookOpen, Package, Recycle } from 'lucide-react';
import { pesos } from '../../lib/dinero';

export const ResumenReparto = () => {
  const location = useLocation();
  const navigate = useNavigate();

  if (!location.state) return <Navigate to="/dashboard" />;

  const { resumen, nombreRuta } = location.state;
  const totalRecaudado = resumen.efectivo + resumen.transferencia;
  const listaProductos = Object.values(resumen.productos || {});
  const listaEnvases = Object.values(resumen.envases || {});

  return (
    <div className="min-h-screen bg-background pb-24 font-sans selection:bg-primary-light selection:text-primary-dark">
      <PageHeader title="Viaje Finalizado" subtitle={nombreRuta || 'Ruta completada'} maxWidth="max-w-4xl" />

      <PageContent maxWidth="max-w-4xl" className="space-y-5">
        <div className="flex justify-center">
          <span className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-success/10 text-success font-bold">
            <Check size={20} strokeWidth={3} /> Todo registrado
          </span>
        </div>


        <div className="grid grid-cols-2 gap-4">
          <div className="bg-primary rounded-3xl p-6 text-white shadow-xl flex flex-col items-center text-center">
            <Banknote size={32} className="mb-2 opacity-80" />
            <p className="text-xs font-bold uppercase tracking-widest opacity-90">
              Recaudado
            </p>
            <p className="text-4xl md:text-5xl font-black mt-1">{pesos(totalRecaudado)}</p>
          </div>
          <div className="bg-white rounded-3xl p-6 text-primary-dark shadow-sm border border-primary-light/30 flex flex-col items-center text-center">
            <BookOpen size={32} className="mb-2 text-secondary" />
            <p className="text-xs font-bold uppercase tracking-widest text-secondary">
              A Cuenta
            </p>
            <p className="text-4xl md:text-5xl font-black mt-1">{pesos(resumen.fiado)}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        <div className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-primary-light/30">
          <h3 className="font-bold text-primary-dark text-xl mb-5 border-b border-primary-light/20 pb-3 tracking-wide">
            Desglose de Cobros
          </h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center text-base">
              <span className="flex items-center font-bold text-secondary">
                <Banknote size={20} className="mr-3 text-primary" /> Efectivo
              </span>
              <span className="font-black text-2xl text-primary-dark">
                {pesos(resumen.efectivo)}
              </span>
            </div>
            <div className="flex justify-between items-center text-base">
              <span className="flex items-center font-bold text-secondary">
                <CreditCard size={20} className="mr-3 text-primary" /> Transferencia
              </span>
              <span className="font-black text-2xl text-primary-dark">
                {pesos(resumen.transferencia)}
              </span>
            </div>
            <div className="flex justify-between items-center text-base">
              <span className="flex items-center font-bold text-secondary">
                <BookOpen size={20} className="mr-3 text-primary" /> A Cuenta (Fiado)
              </span>
              <span className="font-black text-2xl text-alerta-500">
                {pesos(resumen.fiado)}
              </span>
            </div>
          </div>
        </div>

        {/* MERCADERÍA ENTREGADA */}
        <div className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-primary-light/30">
          <h3 className="font-bold text-primary-dark text-xl mb-5 border-b border-primary-light/20 pb-3 tracking-wide flex items-center gap-2">
            <Package size={22} className="text-primary" /> Mercadería Entregada
          </h3>
          {listaProductos.length === 0 ? (
            <p className="text-secondary text-center italic py-4">
              No se registraron entregas de productos.
            </p>
          ) : (
            <div className="space-y-3">
              {listaProductos.map((prod, index) => (
                <div
                  key={index}
                  className="bg-background p-4 rounded-2xl border border-primary-light/40 flex justify-between items-center"
                >
                  <p className="font-bold text-primary-dark text-base">
                    {prod.nombre}
                  </p>
                  <span className="bg-white px-3.5 py-1.5 rounded-xl border border-primary-light/30 text-primary-dark font-black text-sm">
                    {prod.entregado} un.
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
        </div>

        {/* BALANCE DE ENVASES RETORNABLES */}
        {listaEnvases.length > 0 && (
          <div className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-ok-200">
            <h3 className="font-bold text-primary-dark text-xl mb-5 border-b border-ok-100 pb-3 tracking-wide flex items-center gap-2">
              <Recycle size={22} className="text-ok-600" /> Balance de Envases
            </h3>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {listaEnvases.map((env, index) => (
                <div
                  key={index}
                  className="bg-ok-50/50 p-4 rounded-2xl border border-ok-200/70"
                >
                  <p className="font-bold text-primary-dark text-lg mb-3 tracking-wide">
                    {env.nombre}
                  </p>
                  <div className="flex justify-between text-sm font-bold text-secondary mb-2">
                    <span>Entregados</span>
                    <span className="bg-white px-3 py-1 rounded-lg border border-ok-200 text-primary-dark">
                      {env.entregado}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm font-bold text-secondary">
                    <span>Devueltos (Vacíos)</span>
                    <span className="bg-white px-3 py-1 rounded-lg border border-ok-200 text-primary-dark">
                      {env.devuelto}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <Button
          onClick={() => navigate('/dashboard')}
          variant="dark" size="lg" fullWidth
        >
          Volver al Inicio
        </Button>
      </PageContent>
    </div>
  );
};