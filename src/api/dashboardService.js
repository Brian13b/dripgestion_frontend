import api from './axios';

export const dashboardService = {
  // params opcionales: { mes_a, anio_a, mes_b, anio_b } (comparativo de meses)
  getResumen: async (params) => {
    const response = await api.get('/dashboard/resumen', { params });
    return response.data;
  },

  // Métricas y reportes con comparativo de meses: función del plan.
  getMetricas: async (params) => (await api.get('/dashboard/metricas', { params })).data,
};

export const miDiaService = {
  // Jornada de quien reparte: turno de hoy, cobrado, entregas, camión y próximos turnos.
  get: async () => (await api.get('/dashboard/mi-dia')).data,
};
