import api from './axios';

export const pedidosService = {
  // `estado` puede ser una lista: el backend espera estado=a&estado=b (sin corchetes).
  getAll: async ({ estado, ...resto } = {}) => {
    const params = new URLSearchParams(resto);
    [].concat(estado ?? []).forEach((e) => params.append('estado', e));
    return (await api.get('/pedidos', { params })).data;
  },
  create: async (data) => (await api.post('/pedidos', data)).data,
  update: async (id, data) => (await api.put(`/pedidos/${id}`, data)).data,
  cambiarEstado: async (id, estado) => (await api.post(`/pedidos/${id}/estado`, { estado })).data,
  carga: async (params) => (await api.get('/pedidos/carga', { params })).data,
};
