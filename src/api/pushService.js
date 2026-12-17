import api from './axios';

// Avisos push al celular (por ahora: cambios en los turnos del repartidor).
export const pushService = {
  // 503 si el servidor no tiene las claves cargadas.
  getClave: async () => (await api.get('/push/clave')).data.clave,

  suscribir: async (suscripcion) => {
    const { endpoint, keys } = suscripcion.toJSON();
    await api.post('/push/suscripcion', { endpoint, p256dh: keys.p256dh, auth: keys.auth });
  },

  desuscribir: async (endpoint) => {
    await api.delete('/push/suscripcion', { data: { endpoint } });
  },
};
