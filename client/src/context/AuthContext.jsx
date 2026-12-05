import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, getStoredToken, setStoredToken } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pendingClaimsCount, setPendingClaimsCount] = useState(0);

  const refreshPendingClaims = useCallback(async (activeUser) => {
    if (!activeUser) {
      setPendingClaimsCount(0);
      return;
    }
    try {
      const data = await api.claims.list();
      setPendingClaimsCount(data.pendingIncomingCount || 0);
    } catch {
      setPendingClaimsCount(0);
    }
  }, []);

  const loadSession = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setPendingClaimsCount(0);
      setLoading(false);
      return;
    }
    try {
      const data = await api.auth.me();
      setUser(data.user);
      await refreshPendingClaims(data.user);
    } catch {
      setStoredToken(null);
      setUser(null);
      setPendingClaimsCount(0);
    } finally {
      setLoading(false);
    }
  }, [refreshPendingClaims]);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const login = async (credentials) => {
    const data = await api.auth.login(credentials);
    setStoredToken(data.token);
    setUser(data.user);
    await refreshPendingClaims(data.user);
    return data.user;
  };

  const register = async (payload) => {
    const data = await api.auth.register(payload);
    setStoredToken(data.token);
    setUser(data.user);
    await refreshPendingClaims(data.user);
    return data.user;
  };

  const demoLogin = async (email) => {
    const data = await api.auth.demo(email);
    setStoredToken(data.token);
    setUser(data.user);
    await refreshPendingClaims(data.user);
    return data.user;
  };

  const logout = () => {
    setStoredToken(null);
    setUser(null);
    setPendingClaimsCount(0);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        pendingClaimsCount,
        refreshPendingClaims: () => refreshPendingClaims(user),
        login,
        register,
        demoLogin,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
