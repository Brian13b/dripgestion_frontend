import { useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './mapa.css';
import { LocateFixed, Maximize2, Navigation } from 'lucide-react';
import { pesos } from '../../lib/dinero';
import { textoEnvases } from '../../lib/envases';
import { ESTADOS, tieneUbicacion, urlComoLlegar, usePosicion } from './geo';

const iconoParada = (numero, estado, actual) =>
  L.divIcon({
    className: '',
    html: `<div class="pin-parada" data-estado="${estado}" data-actual="${actual}">${numero}</div>`,
    iconSize: actual ? [42, 42] : [34, 34],
    iconAnchor: actual ? [21, 21] : [17, 17],
    popupAnchor: [0, actual ? -22 : -18],
  });

const iconoYo = L.divIcon({ className: '', html: '<div class="pin-yo"></div>', iconSize: [18, 18], iconAnchor: [9, 9] });

const Encuadre = ({ puntos }) => {
  const mapa = useMap();
  // Solo se re-encuadra cuando cambia el conjunto de paradas, no a cada movimiento del repartidor.
  const clave = puntos.map((p) => p.join(',')).join('|');
  useEffect(() => {
    if (puntos.length === 0) return;
    if (puntos.length === 1) mapa.setView(puntos[0], 16);
    else mapa.fitBounds(L.latLngBounds(puntos), { padding: [40, 40], maxZoom: 17 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave, mapa]);
  return null;
};

const Controles = ({ puntos, posicion }) => {
  const mapa = useMap();
  const base = 'grid size-11 place-items-center rounded-2xl bg-white text-primary-dark shadow-lg border border-primary-light/30 active:scale-95 transition-transform disabled:opacity-40';
  return (
    <div className="absolute bottom-4 right-4 z-[1000] flex flex-col gap-2">
      <button type="button" aria-label="Ver todo el recorrido" title="Ver todo el recorrido" className={base} disabled={puntos.length === 0}
        onClick={() => mapa.fitBounds(L.latLngBounds(puntos), { padding: [40, 40], maxZoom: 17 })}>
        <Maximize2 size={20} />
      </button>
      <button type="button" aria-label="Mi ubicación" title="Mi ubicación" className={base} disabled={!posicion}
        onClick={() => mapa.flyTo([posicion.lat, posicion.lng], Math.max(mapa.getZoom(), 16))}>
        <LocateFixed size={20} />
      </button>
    </div>
  );
};

const Leyenda = () => (
  <ul className="absolute top-3 left-3 z-[1000] flex flex-wrap gap-x-3 gap-y-1 rounded-2xl bg-white/95 px-3 py-2 text-xs font-bold text-primary-dark shadow-md max-w-[70%]">
    {Object.entries(ESTADOS).map(([k, { label, color }]) => (
      <li key={k} className="flex items-center gap-1.5">
        <span className="size-3 rounded-full" style={{ background: color }} /> {label}
      </li>
    ))}
  </ul>
);

/**
 * Recorrido en un mapa, en el orden de visita (sin optimizar).
 * paradas: [{ cliente, estado: 'pendiente' | 'entregado' | 'sin-visitar' }] en orden.
 * actualId: id del cliente de la parada en curso (se agranda).
 */
export const MapaRecorrido = ({ paradas, actualId = null, className = 'h-[60vh]', conUbicacion = true }) => {
  const { posicion, error } = usePosicion(conUbicacion);

  const conPunto = useMemo(
    () => paradas.map((p, i) => ({ ...p, numero: i + 1 })).filter((p) => tieneUbicacion(p.cliente)),
    [paradas],
  );
  const puntos = conPunto.map((p) => [p.cliente.latitud, p.cliente.longitud]);
  const sinUbicacion = paradas.length - conPunto.length;

  return (
    <div className="space-y-2">
      <div className={`relative overflow-hidden rounded-3xl border border-primary-light/30 ${className}`}>
        <MapContainer center={puntos[0] || [-34.6, -58.4]} zoom={puntos.length ? 14 : 4} scrollWheelZoom className="h-full w-full">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            maxZoom={19}
          />
          <Encuadre puntos={puntos} />
          {puntos.length > 1 && <Polyline positions={puntos} pathOptions={{ color: 'var(--color-primary)', weight: 4, opacity: 0.7, dashArray: '2 8', lineCap: 'round' }} />}
          {conPunto.map(({ cliente, numero, estado }) => (
            <Marker key={cliente.id} position={[cliente.latitud, cliente.longitud]} icon={iconoParada(numero, estado, cliente.id === actualId)} zIndexOffset={cliente.id === actualId ? 1000 : 0}>
              <Popup>
                <div className="space-y-1 min-w-44">
                  <p className="font-black text-primary-dark text-base leading-tight">{numero}. {cliente.nombre_negocio}</p>
                  <p className="text-sm text-secondary">{cliente.direccion}</p>
                  <p className="text-sm text-primary-dark">
                    <strong>Saldo:</strong> {cliente.saldo_dinero > 0 ? `debe ${pesos(cliente.saldo_dinero)}` : cliente.saldo_dinero < 0 ? `a favor ${pesos(Math.abs(cliente.saldo_dinero))}` : 'al día'}
                  </p>
                  <p className="text-sm text-primary-dark">
                    <strong>Envases:</strong>{' '}
                    {cliente.envases_detalle?.length ? cliente.envases_detalle.map((e) => textoEnvases(e.cantidad, e.nombre)).join(', ') : 'sin envases'}
                  </p>
                  <p className="text-xs font-bold" style={{ color: ESTADOS[estado].color }}>{ESTADOS[estado].label}</p>
                  <a href={urlComoLlegar(cliente)} target="_blank" rel="noreferrer"
                    className="mt-1 inline-flex items-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-sm font-bold text-white no-underline">
                    <Navigation size={16} /> Cómo llegar
                  </a>
                </div>
              </Popup>
            </Marker>
          ))}
          {posicion && (
            <>
              <Circle center={[posicion.lat, posicion.lng]} radius={posicion.precision} pathOptions={{ color: '#2563eb', weight: 1, fillOpacity: 0.08 }} />
              <Marker position={[posicion.lat, posicion.lng]} icon={iconoYo} interactive={false} />
            </>
          )}
          <Controles puntos={puntos} posicion={posicion} />
        </MapContainer>
        <Leyenda />
      </div>

      {sinUbicacion > 0 && (
        <p className="text-sm text-secondary">
          {sinUbicacion === 1 ? '1 cliente no tiene' : `${sinUbicacion} clientes no tienen`} ubicación cargada y no aparece en el mapa. Se marca desde la ficha del cliente → Editar.
        </p>
      )}
      {error === 'denegado' && <p className="text-sm text-secondary">Para ver tu ubicación en el mapa, permití el acceso a la ubicación en el navegador.</p>}
    </div>
  );
};
