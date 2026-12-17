// Busca una dirección en OpenStreetMap (Nominatim). Se usa solo cuando la persona toca el botón
// (uso liviano, dentro de la política del servicio); el resultado es una sugerencia que se puede mover.
const URL_BUSCADOR = 'https://nominatim.openstreetmap.org/search';

const buscar = async (texto) => {
  const params = new URLSearchParams({ q: texto, format: 'jsonv2', limit: '1', countrycodes: 'ar', 'accept-language': 'es' });
  const res = await fetch(`${URL_BUSCADOR}?${params}`);
  if (!res.ok) throw new Error('El buscador de direcciones no respondió');
  const [primero] = await res.json();
  if (!primero) return null;
  return { latitud: Number(primero.lat), longitud: Number(primero.lon), nombre: primero.display_name };
};

/** Devuelve { latitud, longitud, nombre } o null si no encuentra la dirección. Prueba con la zona y, si falla, sin ella. */
export const geocodificar = async (direccion, zona) => {
  const calle = (direccion || '').trim();
  if (!calle) return null;
  const zonaLimpia = (zona || '').trim();
  if (zonaLimpia) {
    const conZona = await buscar(`${calle}, ${zonaLimpia}`);
    if (conZona) return conZona;
  }
  return buscar(calle);
};
