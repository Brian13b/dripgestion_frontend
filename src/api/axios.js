import axios from 'axios';
import { borrarCacheApi } from '../lib/datosLocales';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';

const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLoginRequest = error.config && error.config.url && error.config.url.includes('/auth/login');

    if (error.response && error.response.status === 401 && !isLoginRequest) {
      localStorage.removeItem('token');
      // Se espera el borrado: al cambiar de página se cortaría.
      borrarCacheApi().finally(() => { window.location.href = '/login'; });
    }

    return Promise.reject(error);
  }
);

export default api;