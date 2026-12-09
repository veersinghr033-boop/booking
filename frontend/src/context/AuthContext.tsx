import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types';
import { authApi, clearAuthStorage, storeAuthTokens } from '../services/api';
import { connectRealtime, disconnectRealtime } from '../services/realtime';

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (credentials: { email: string; password: string }) => Promise<User>;
  register: (data: any) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  isAuthenticated: boolean;
  isSuperAdmin: boolean;
  isHostelAdmin: boolean;
  isStudent: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('token'));
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    if (!token) {
      disconnectRealtime();
      return;
    }

    const socket = connectRealtime(token);
    if (!socket) return;

    const onDataUpdated = (detail: { resource: string }) => {
      window.dispatchEvent(new CustomEvent('app:data-updated', { detail }));
    };
    const onConnectionError = (error: Error) => {
      console.warn('Real-time updates unavailable; periodic refresh remains active.', error.message);
    };

    socket.on('app:data-updated', onDataUpdated);
    socket.once('connect_error', onConnectionError);

    return () => {
      socket.off('app:data-updated', onDataUpdated);
      socket.off('connect_error', onConnectionError);
      disconnectRealtime(socket);
    };
  }, [token]);

  // Sync token changes from background refresh / session expiry
  useEffect(() => {
    const onTokenRefreshed = (event: Event) => {
      const nextToken = (event as CustomEvent<{ token?: string }>).detail?.token;
      if (nextToken) {
        setToken(nextToken);
      }
    };

    const onSessionExpired = () => {
      clearAuthStorage();
      setUser(null);
      setToken(null);
    };

    window.addEventListener('auth:token-refreshed', onTokenRefreshed);
    window.addEventListener('auth:session-expired', onSessionExpired);

    return () => {
      window.removeEventListener('auth:token-refreshed', onTokenRefreshed);
      window.removeEventListener('auth:session-expired', onSessionExpired);
    };
  }, []);

  // Initialize and verify/restore user session on mount (even if access token was removed)
  useEffect(() => {
    const initAuth = async () => {
      try {
        const res = await authApi.getSession();
        if (res.data?.authenticated && res.data.user) {
          const nextAccessToken = res.data.accessToken || res.data.token;
          const nextRefreshToken = res.data.refreshToken;
          storeAuthTokens(nextAccessToken, nextRefreshToken);
          localStorage.setItem('user', JSON.stringify(res.data.user));
          setUser(res.data.user);
          if (nextAccessToken) {
            setToken(nextAccessToken);
          }
        } else {
          clearAuthStorage();
          setUser(null);
          setToken(null);
        }
      } catch (error) {
        console.warn('Session expired or invalid token');
        clearAuthStorage();
        setUser(null);
        setToken(null);
      } finally {
        setLoading(false);
      }
    };

    initAuth();
  }, []);

  const login = async (credentials: { email: string; password: string }) => {
    const res = await authApi.login(credentials);
    const {
      accessToken,
      token: receivedToken,
      refreshToken,
      user: receivedUser,
    } = res.data;
    const nextAccessToken = accessToken || receivedToken;
    storeAuthTokens(nextAccessToken, refreshToken);
    localStorage.setItem('user', JSON.stringify(receivedUser));
    setToken(nextAccessToken);
    setUser(receivedUser);
    return receivedUser;
  };

  const register = async (data: any) => {
    const res = await authApi.register(data);
    const {
      accessToken,
      token: receivedToken,
      refreshToken,
      user: receivedUser,
    } = res.data;
    const nextAccessToken = accessToken || receivedToken;
    storeAuthTokens(nextAccessToken, refreshToken);
    localStorage.setItem('user', JSON.stringify(receivedUser));
    setToken(nextAccessToken);
    setUser(receivedUser);
    return receivedUser;
  };

  const logout = async () => {
    try {
      const storedRefreshToken = localStorage.getItem('refreshToken') || undefined;
      await authApi.logout(storedRefreshToken);
    } catch (e) {
      // Ignore network errors on logout
    } finally {
      clearAuthStorage();
      setUser(null);
      setToken(null);
    }
  };

  const refreshUser = async () => {
    try {
      const res = await authApi.getMe();
      if (res.data.success) {
        setUser(res.data.user);
        localStorage.setItem('user', JSON.stringify(res.data.user));
      }
    } catch (err) {
      console.error('Failed to refresh user', err);
    }
  };

  const isSuperAdmin = user?.role === 'superadmin';
  const isHostelAdmin = user?.role === 'hosteladmin';
  const isStudent = user?.role === 'student';

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        logout,
        refreshUser,
        isAuthenticated: !!user,
        isSuperAdmin,
        isHostelAdmin,
        isStudent,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
