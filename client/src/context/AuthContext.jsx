import { useCallback, useEffect, useMemo, useState } from 'react';
import { AuthContext } from './authContext.js';
import { setUnauthorizedHandler } from '../services/apiClient';
import {
  fetchCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
} from '../services/authService';
import {
  clearAccessToken,
  getAccessToken,
  setAccessToken,
} from '../utils/authStorage';

// Deduplicates /api/auth/me initialization across React StrictMode double-mounts
let inFlightSessionCheck = null;

function verifyStoredSessionOnce() {
  if (!inFlightSessionCheck) {
    inFlightSessionCheck = fetchCurrentUser().finally(() => {
      inFlightSessionCheck = null;
    });
  }
  return inFlightSessionCheck;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(() => Boolean(getAccessToken()));

  const clearSessionState = useCallback(() => {
    clearAccessToken();
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(clearSessionState);
    return () => setUnauthorizedHandler(null);
  }, [clearSessionState]);

  useEffect(() => {
    const token = getAccessToken();
    if (!token) {
      setIsLoading(false);
      return undefined;
    }

    let isMounted = true;

    verifyStoredSessionOnce()
      .then((verifiedUser) => {
        if (isMounted) {
          setUser(verifiedUser);
        }
      })
      .catch(() => {
        if (isMounted) {
          clearSessionState();
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [clearSessionState]);

  const register = useCallback(async (payload) => {
    const authData = await registerUser(payload);
    setAccessToken(authData.accessToken);
    setUser(authData.user);
    return authData.user;
  }, []);

  const login = useCallback(async (credentials) => {
    const authData = await loginUser(credentials);
    setAccessToken(authData.accessToken);
    setUser(authData.user);
    return authData.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutUser();
    } catch {
      // Stateless logout always proceeds locally even if the network/token fails
    } finally {
      clearSessionState();
    }
  }, [clearSessionState]);

  const refreshUser = useCallback(async () => {
    const verifiedUser = await fetchCurrentUser();
    setUser(verifiedUser);
    return verifiedUser;
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      register,
      login,
      logout,
      refreshUser,
    }),
    [user, isLoading, register, login, logout, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
