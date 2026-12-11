import api from './axios';

export const equiposService = {
  getAll: async (params) => (await api.get('/equipos', { params })).data,
  create: async (data) => (await api.post('/equipos', data)).data,
  update: async (id, data) => (await api.put(`/equipos/${id}`, data)).data,
  asignar: async (id, data) => (await api.post(`/equipos/${id}/asignar`, data)).data,
  cambiarEstado: async (id, estado) => (await api.post(`/equipos/${id}/estado`, { estado })).data,
  vistaPrevia: async () => (await api.get('/equipos/cuotas/vista-previa')).data,
  generar: async (data) => (await api.post('/equipos/cuotas', data)).data,
  anular: async (cargoId) => (await api.post(`/equipos/cargos/${cargoId}/anular`)).data,
};
