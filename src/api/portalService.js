import api from '../api/axios';

export const portalService = {
  getMiCuenta: async () => {
    const response = await api.get('/portal/mi-cuenta');
    return response.data;
  },
  // Pedidos desde la app (solo si la distribuidora tiene el módulo activo).
  getCatalogo: async () => (await api.get('/portal/catalogo')).data,
  getMisPedidos: async () => (await api.get('/portal/pedidos')).data,
  crearPedido: async (datos) => (await api.post('/portal/pedidos', datos)).data,
  cancelarPedido: async (id) => (await api.post(`/portal/pedidos/${id}/cancelar`)).data,
};
