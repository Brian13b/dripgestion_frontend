import api from './axios';

// Todo esto es solo para el superadmin.
export const suscripcionService = {
  planes: async () => (await api.get('/planes')).data,
  crearPlan: async (datos) => (await api.post('/planes', datos)).data,
  editarPlan: async (id, datos) => (await api.put(`/planes/${id}`, datos)).data,

  listar: async () => (await api.get('/suscripciones')).data,
  obtener: async (tenantId) => (await api.get(`/suscripciones/${tenantId}`)).data,
  guardar: async (tenantId, datos) => (await api.put(`/suscripciones/${tenantId}`, datos)).data,
  fiscal: async (tenantId, datos) => (await api.put(`/suscripciones/${tenantId}/fiscal`, datos)).data,
  pagos: async (tenantId) => (await api.get(`/suscripciones/${tenantId}/pagos`)).data,
  registrarPago: async (tenantId, datos) => (await api.post(`/suscripciones/${tenantId}/pagos`, datos)).data,
};
