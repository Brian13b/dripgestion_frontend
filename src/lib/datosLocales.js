// Datos de una sesión que quedan en el dispositivo. En un celular compartido, el siguiente
// usuario no tiene que verlos.

// Mismo nombre que `cacheName` en vite.config.js: las respuestas de la API que guarda la app.
const CACHE_API = 'dripgestion-api-cache';
const ULTIMO_USUARIO = 'ultimo_usuario';
const VIAJE = /^t_.*_viaje_activo$/;

export async function borrarCacheApi() {
  try {
    await globalThis.caches?.delete(CACHE_API);
  } catch {
    // No poder limpiar no debe impedir entrar ni salir.
  }
}

// El recorrido a medias incluye datos de clientes. Se conserva si vuelve la misma persona.
export function registrarUsuario(userId) {
  const anterior = localStorage.getItem(ULTIMO_USUARIO);
  if (anterior !== null && anterior !== String(userId)) {
    const claves = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i));
    claves.filter((clave) => VIAJE.test(clave)).forEach((clave) => localStorage.removeItem(clave));
  }
  localStorage.setItem(ULTIMO_USUARIO, String(userId));
}
