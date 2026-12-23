import api from './axios';
import { borrarCacheApi } from '../lib/datosLocales';

export const authService = {
  login: async (username, password, tenantId = null) => {
    const params = new URLSearchParams();
    params.append('username', username);
    params.append('password', password);

    const headers = {
      'Content-Type': 'application/x-www-form-urlencoded',
    };

    if (tenantId) {
      headers['X-Tenant-ID'] = tenantId;
    }

    // Antes de pedir nada: sin señal, la app respondería con lo guardado del usuario anterior.
    await borrarCacheApi();
    const response = await api.post('/auth/login/access-token', params, { headers });
    
    if (response.data.access_token) {
      localStorage.setItem('token', response.data.access_token);
    }
    return response.data;
  },

  logout: () => {
    localStorage.removeItem('token');
    borrarCacheApi();
  },

  getMe: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  },

  // Qué funciones incluye el plan de la empresa (sin plan asignado: todas).
  getPlan: async () => (await api.get('/auth/me/plan')).data,

  getToken: () => localStorage.getItem('token'),

  changePassword: async (currentPassword, newPassword) => {
    const response = await api.put('/auth/password', {
      current_password: currentPassword,
      new_password: newPassword
    });
    return response.data;
  }
};