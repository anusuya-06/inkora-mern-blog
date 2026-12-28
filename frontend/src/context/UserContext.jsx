import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { authApi } from '../services/api';

const UserContext = createContext(null);

export function UserProvider({ children }) {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);
  const requestIdRef = useRef(0);

  // Restore the session from the httpOnly cookie when the app first loads.
  // Nothing is read from localStorage — the cookie is the single source of truth.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data } = await authApi.refetch();
        if (active) setUser(data.user);
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setInitializing(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const refreshUser = useCallback(async () => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    const { data } = await authApi.refetch();
    if (requestIdRef.current === requestId) setUser(data.user);
    return data.user;
  }, []);

  const login = useCallback(async (credentials) => {
    const { data } = await authApi.login(credentials);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const { data } = await authApi.register(payload);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Even if the network request fails, drop the local session so the UI
      // never pretends the person is still signed in.
    } finally {
      requestIdRef.current += 1;
      setUser(null);
    }
  }, []);

  const value = useMemo(
    () => ({ user, initializing, setUser, refreshUser, login, register, logout }),
    [user, initializing, refreshUser, login, register, logout],
  );

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}

export function useUser() {
  const context = useContext(UserContext);
  if (!context) throw new Error('useUser must be used inside a <UserProvider>.');
  return context;
}
