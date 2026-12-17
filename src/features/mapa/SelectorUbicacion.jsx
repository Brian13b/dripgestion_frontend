import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './mapa.css';
import { LocateFixed, MapPinOff, Search } from 'lucide-react';
import { Button } from '../../components/primitives/Button';
import { notify } from '../../lib/notify';
import { geocodificar } from '../../lib/geocodificar';

const icono = L.divIcon({ className: '', html: '<div class="pin-parada" data-actual="true">●</div>', iconSize: [42, 42], iconAnchor: [21, 21] });

const Clicks = ({ onElegir }) => {
  useMapEvents({ click: (e) => onElegir(e.latlng.lat, e.latlng.lng) });
  return null;
};

const Seguir = ({ punto }) => {
  const mapa = useMap();
  useEffect(() => {
    if (punto) mapa.setView(punto, Math.max(mapa.getZoom(), 17));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [punto?.[0], punto?.[1]]);
  return null;
};

/** Marca el punto exacto del cliente: se busca por la dirección, se toca el mapa, se arrastra el pin o se usa la ubicación actual. */
export const SelectorUbicacion = ({ latitud, longitud, onChange, direccion, zona }) => {
  const [buscando, setBuscando] = useState(false);
  const [buscandoDireccion, setBuscandoDireccion] = useState(false);
  const hay = Number.isFinite(latitud) && Number.isFinite(longitud);
  const punto = hay ? [latitud, longitud] : null;

  const usarMiUbicacion = () => {
    if (!navigator.geolocation) return notify.error('Este dispositivo no permite obtener la ubicación');
    setBuscando(true);
    navigator.geolocation.getCurrentPosition(
      (p) => { onChange(p.coords.latitude, p.coords.longitude); setBuscando(false); },
      () => { notify.error('No se pudo obtener tu ubicación. Revisá el permiso del navegador.'); setBuscando(false); },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  };

  const buscarPorDireccion = async () => {
    setBuscandoDireccion(true);
    try {
      const hallado = await geocodificar(direccion, zona);
      if (!hallado) return notify.error('No encontramos esa dirección. Tocá el mapa para marcarla a mano.');
      onChange(hallado.latitud, hallado.longitud);
      notify.success('Ubicamos la dirección. Revisá que el pin quede bien.');
    } catch (error) {
      notify.error(error, 'No se pudo buscar la dirección. Marcala a mano en el mapa.');
    } finally {
      setBuscandoDireccion(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="h-56 overflow-hidden rounded-2xl border-2 border-sand-200">
        <MapContainer center={punto || [-34.6, -58.4]} zoom={punto ? 17 : 4} className="h-full w-full">
          <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" maxZoom={19} />
          <Clicks onElegir={onChange} />
          <Seguir punto={punto} />
          {punto && (
            <Marker position={punto} icon={icono} draggable
              eventHandlers={{ dragend: (e) => { const { lat, lng } = e.target.getLatLng(); onChange(lat, lng); } }} />
          )}
        </MapContainer>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="soft" size="sm" onClick={buscarPorDireccion} isLoading={buscandoDireccion} disabled={!direccion?.trim()}>
          <Search size={16} /> Buscar por la dirección
        </Button>
        <Button type="button" variant="secondary" size="sm" onClick={usarMiUbicacion} isLoading={buscando}>
          <LocateFixed size={16} /> Usar mi ubicación
        </Button>
        {hay && (
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null, null)}>
            <MapPinOff size={16} /> Quitar punto
          </Button>
        )}
        <p className="text-xs text-secondary">{hay ? 'Arrastrá el pin o tocá el mapa para moverlo.' : 'Tocá el mapa donde queda el cliente.'}</p>
      </div>
    </div>
  );
};
