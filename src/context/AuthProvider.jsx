import React, { useState, useEffect, useCallback } from 'react';
import { authService } from '../api/authService';
import { AuthContext } from './AuthContext';
import { registrarUsuario, soltarAvisos } from '../lib/datosLocales';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [acceso, setAcceso] = useState(null);

  const checkAuth = useCallback(async () => {
    const token = authService.getToken();
    if (token) {
      try {
        const userData = await authService.getMe();
        registrarUsuario(userData.id);
        setUser(userData);
        setAcceso(await authService.getPlan().catch(() => null));
      } catch {
        authService.logout();
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    const id = setTimeout(checkAuth, 0);
    return () => clearTimeout(id);
  }, [checkAuth]);

  const login = async (username, password, tenantId) => {
    await authService.login(username, password, tenantId);
    const userData = await authService.getMe();
    registrarUsuario(userData.id);
    setUser(userData);
    setAcceso(await authService.getPlan().catch(() => null));
    return userData;
  };

  // Solo al salir a propósito: si la sesión vence, quien reparte conserva sus avisos.
  const logout = () => {
    soltarAvisos();
    authService.logout();
    setUser(null);
    setAcceso(null);
  };

  // Mientras no se conoce el plan se deja pasar: el servidor es quien bloquea de verdad.
  const puede = (funcion) => !acceso || acceso.funciones.includes(funcion);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, checkAuth, acceso, puede }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
