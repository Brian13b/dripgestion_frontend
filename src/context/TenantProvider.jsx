import React, { useState, useEffect } from 'react';
import { TenantContext } from './TenantContext';

const ROOT_DOMAINS = [
  'localhost',
  '127.0.0.1',
  'dripgestion.vercel.app',
  'dripgestion.com',
  'www.dripgestion.com',
];

export const TenantProvider = ({ children }) => {
  const [tenant, setTenant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchTenantConfig = async () => {
      try {
        const hostname = window.location.hostname;

        if (ROOT_DOMAINS.includes(hostname)) {
          setTenant(null);
          document.title = 'Drip Gestión — Administración Central';
          setLoading(false);
          return;
        }

        const subdominio = hostname.split('.')[0];
        const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';
        const response = await fetch(`${apiUrl}/tenants/info/${subdominio}`);

        if (!response.ok) {
          throw new Error('No se encontró la configuración para esta empresa.');
        }

        const data = await response.json();
        setTenant(data);

        document.title = `${data.nombre || 'Drip'} — Gestión`;

        const root = document.documentElement;
        if (data.font_sans) root.style.setProperty('--font-sans', data.font_sans);
        if (data.color_primario) root.style.setProperty('--color-primary', data.color_primario);
        if (data.color_primario_light) root.style.setProperty('--color-primary-light', data.color_primario_light);
        if (data.color_primario_dark) root.style.setProperty('--color-primary-dark', data.color_primario_dark);
        if (data.color_background) root.style.setProperty('--color-background', data.color_background);
        if (data.color_success) root.style.setProperty('--color-success', data.color_success);
        if (data.color_danger) root.style.setProperty('--color-danger', data.color_danger);
        if (data.color_secondary) root.style.setProperty('--color-secondary', data.color_secondary);
      } catch (err) {
        console.error('Error cargando Tenant:', err);
        setError('Acceso denegado o empresa inactiva.');
      } finally {
        setLoading(false);
      }
    };

    fetchTenantConfig();
  }, []);

  if (loading)
    return (
      <div className="min-h-screen bg-sand-50 flex flex-col items-center justify-center font-sans">
        <div className="w-12 h-12 border-4 border-sand-200 border-t-primary rounded-full animate-spin"></div>
        <p className="mt-4 text-secondary font-bold tracking-widest uppercase text-xs">
          DripGestión
        </p>
      </div>
    );

  if (error)
    return (
      <div className="min-h-screen bg-sand-50 flex items-center justify-center font-sans">
        <div className="bg-white p-10 rounded-3xl shadow-xl text-center border border-sand-100">
          <h1 className="text-4xl font-black text-primary-dark mb-3">DripGestión</h1>
          <p className="text-secondary font-medium italic">{error}</p>
        </div>
      </div>
    );

  const actualizarLogoEnContexto = (nuevaUrl) => {
    setTenant((prev) => ({
      ...prev,
      logo_url: nuevaUrl,
    }));
  };

  // Cambios guardados en Configuración que tienen que verse sin recargar.
  const actualizarTenant = (cambios) => setTenant((prev) => (prev ? { ...prev, ...cambios } : prev));

  return (
    <TenantContext.Provider value={{ tenant, actualizarLogoEnContexto, actualizarTenant }}>
      {children}
    </TenantContext.Provider>
  );
};