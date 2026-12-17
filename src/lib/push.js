import { pushService } from '../api/pushService';

// La clave VAPID llega en base64url; el navegador la pide como bytes.
const aBytes = (base64url) => {
  const base64 = (base64url + '='.repeat((4 - (base64url.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
};

const esIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
const instalada = () => window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;

/**
 * Estado de los avisos en este dispositivo:
 *  'no-soportado' | 'instalar' (iPhone: solo funciona con la app agregada a inicio) |
 *  'bloqueado' (el usuario los negó en el navegador) | 'inactivo' | 'activo'
 */
export const estadoPush = async () => {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
    return esIOS() && !instalada() ? 'instalar' : 'no-soportado';
  }
  if (Notification.permission === 'denied') return 'bloqueado';
  const registro = await navigator.serviceWorker.ready;
  return (await registro.pushManager.getSubscription()) ? 'activo' : 'inactivo';
};

export const activarPush = async () => {
  const permiso = await Notification.requestPermission();
  if (permiso !== 'granted') return permiso === 'denied' ? 'bloqueado' : 'inactivo';
  const [registro, clave] = await Promise.all([navigator.serviceWorker.ready, pushService.getClave()]);
  const suscripcion =
    (await registro.pushManager.getSubscription()) ||
    (await registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: aBytes(clave) }));
  await pushService.suscribir(suscripcion);
  return 'activo';
};

export const desactivarPush = async () => {
  const registro = await navigator.serviceWorker.ready;
  const suscripcion = await registro.pushManager.getSubscription();
  if (suscripcion) {
    await pushService.desuscribir(suscripcion.endpoint).catch(() => {});
    await suscripcion.unsubscribe();
  }
  return 'inactivo';
};
