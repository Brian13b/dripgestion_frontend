import { useEffect, useState } from 'react';

export const ESTADOS = {
  pendiente: { label: 'Pendiente', color: 'var(--color-primary)' },
  entregado: { label: 'Entregado', color: 'var(--color-success)' },
  'sin-visitar': { label: 'Sin visitar', color: 'var(--color-secondary)' },
};

export const tieneUbicacion = (c) => Number.isFinite(c?.latitud) && Number.isFinite(c?.longitud);

export const urlComoLlegar = (c) =>
  `https://www.google.com/maps/dir/?api=1&destination=${c.latitud},${c.longitud}`;

/**
 * Posición actual del dispositivo, en vivo. `error` es 'denegado' | 'no-disponible' | null.
 * Pide permiso al navegador la primera vez que se monta (solo se usa dentro de un mapa que el usuario abrió).
 */
export const usePosicion = (activo = true) => {
  const [posicion, setPosicion] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!activo) return undefined;
    if (!navigator.geolocation) return undefined;
    const id = navigator.geolocation.watchPosition(
      (p) => {
        setError(null);
        setPosicion({ lat: p.coords.latitude, lng: p.coords.longitude, precision: p.coords.accuracy });
      },
      (e) => setError(e.code === 1 ? 'denegado' : 'no-disponible'),
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [activo]);

  return { posicion, error: !navigator.geolocation ? 'no-disponible' : error };
};
