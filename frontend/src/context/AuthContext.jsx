import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authAPI, clearAuthTokens, userAPI } from '../services/api';
import { useTheme } from './ThemeContext';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const { setTheme } = useTheme();

  const refreshUser = useCallback(async () => {
    try {
      const res = await authAPI.me();
      const u = res.data.data.user;
      setUser(u);
      if (u?.theme) setTheme(u.theme);
    } catch {
      clearAuthTokens();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [setTheme]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const register = async (payload) => {
    const res = await authAPI.register(payload);
    const u = res.data.data.user;
    setUser(u);
    return u;
  };

  const login = async (payload) => {
    const res = await authAPI.login(payload);
    const u = res.data.data.user;
    setUser(u);
    if (u?.theme) setTheme(u.theme);
    return u;
  };

  const logout = async () => {
    try {
      await authAPI.logout();
    } finally {
      clearAuthTokens();
      setUser(null);
    }
  };

  const updateProfile = async (updates) => {
    const res = await userAPI.updateProfile(updates);
    const u = res.data.data.user;
    setUser(u);
    if (u?.theme) setTheme(u.theme);
    return u;
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, isAuthenticated: Boolean(user), register, login, logout, updateProfile, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
