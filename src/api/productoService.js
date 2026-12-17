import api from '../api/axios';

export const productosService = {
  // --- PRODUCTOS ---
  getAll: async () => {
    const response = await api.get('/productos');
    return response.data;
  },

  create: async (productoData) => {
    const response = await api.post('/productos', productoData);
    return response.data;
  },

  update: async (id, productoData) => {
    const response = await api.put(`/productos/${id}`, productoData);
    return response.data;
  },

  updatePrecio: async (id, nuevoPrecio) => {
    const response = await api.put(`/productos/${id}`, {
      precio_actual: parseFloat(nuevoPrecio),
    });
    return response.data;
  },

  toggleActivo: async (id) => {
    const response = await api.put(`/productos/${id}/toggle`);
    return response.data;
  },

  // Foto del producto (se sube ya reducida, ver lib/imagen.js). Devuelve el producto actualizado.
  subirImagen: async (id, archivo) => {
    const form = new FormData();
    form.append('file', archivo);
    const response = await api.post(`/productos/${id}/imagen`, form, { headers: { 'Content-Type': 'multipart/form-data' } });
    return response.data;
  },

  quitarImagen: async (id) => {
    const response = await api.delete(`/productos/${id}/imagen`);
    return response.data;
  },

  // --- TIPOS DE ENVASE ---
  getTiposEnvase: async (soloActivos = false) => {
    const response = await api.get('/productos/tipos-envase', {
      params: { solo_activos: soloActivos },
    });
    return response.data;
  },

  createTipoEnvase: async (envaseData) => {
    const response = await api.post('/productos/tipos-envase', envaseData);
    return response.data;
  },

  updateTipoEnvase: async (id, envaseData) => {
    const response = await api.put(`/productos/tipos-envase/${id}`, envaseData);
    return response.data;
  },

  toggleTipoEnvase: async (id) => {
    const response = await api.put(`/productos/tipos-envase/${id}/toggle`);
    return response.data;
  },

  subirImagenEnvase: async (id, archivo) => {
    const form = new FormData();
    form.append('file', archivo);
    const response = await api.post(`/productos/tipos-envase/${id}/imagen`, form, { headers: { 'Content-Type': 'multipart/form-data' } });
    return response.data;
  },

  quitarImagenEnvase: async (id) => {
    const response = await api.delete(`/productos/tipos-envase/${id}/imagen`);
    return response.data;
  },
};
