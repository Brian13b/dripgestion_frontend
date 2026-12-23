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

// Da de baja los avisos en este dispositivo (el servidor borra la suscripción al fallar el envío).
// No pide nada a la API: funciona sin señal y con la sesión ya cerrada.
export async function soltarAvisos() {
  try {
    const registro = await globalThis.navigator?.serviceWorker?.getRegistration();
    const suscripcion = await registro?.pushManager?.getSubscription();
    await suscripcion?.unsubscribe();
  } catch {
    // No poder darlos de baja no debe impedir salir.
  }
}

// El recorrido a medias incluye datos de clientes. Se conserva si vuelve la misma persona.
export async function registrarUsuario(userId) {
  const anterior = localStorage.getItem(ULTIMO_USUARIO);
  const otraPersona = anterior !== null && anterior !== String(userId);
  if (otraPersona) {
    const claves = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i));
    claves.filter((clave) => VIAJE.test(clave)).forEach((clave) => localStorage.removeItem(clave));
  }
  localStorage.setItem(ULTIMO_USUARIO, String(userId));
  if (otraPersona) await soltarAvisos();
}
