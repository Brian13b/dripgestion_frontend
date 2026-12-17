import api from './axios';

// Stock en depósito y camión (solo productos con el control activado).
export const stockService = {
  resumen: async () => (await api.get('/stock')).data,
  movimientos: async (params) => (await api.get('/stock/movimientos', { params })).data,
  // Lo que hay en el camión con el que trabaja el usuario hoy: [{ producto_id, cantidad }]
  miCamion: async () => (await api.get('/stock/mi-camion')).data,

  ingreso: async (datos) => api.post('/stock/ingreso', datos),
  traspaso: async (datos) => api.post('/stock/traspaso', datos),
  ajuste: async (datos) => api.post('/stock/ajuste', datos),
};
