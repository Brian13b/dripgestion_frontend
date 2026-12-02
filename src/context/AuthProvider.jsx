import React, { useState, useEffect, useCallback } from 'react';
import { authService } from '../api/authService';
import { AuthContext } from './AuthContext';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const checkAuth = useCallback(async () => {
    const token = authService.getToken();
    if (token) {
      try {
        const userData = await authService.getMe();
        setUser(userData);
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
    setUser(userData);
    return userData;
  };

  const logout = () => {
    authService.logout();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, checkAuth }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
