'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import type { User } from '@/lib/types';

interface AuthCtx {
  user: User | null;
  token: string | null;
  counterTerminal: number;
  loading: boolean;
  loginSession: (token: string, user: User, counterTerminal?: number) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthCtx>({
  user: null,
  token: null,
  counterTerminal: 1,
  loading: true,
  loginSession: () => {},
  logout: () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [counterTerminal, setCounterTerminal] = useState<number>(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedToken = localStorage.getItem('techcore_token');
    const savedCounter = Number(localStorage.getItem('techcore_counter') || '1');
    setCounterTerminal(savedCounter);
    if (!savedToken) {
      setLoading(false);
      return;
    }
    setToken(savedToken);
    api
      .get<User>('/auth/me')
      .then((res) => setUser(res.data))
      .catch(() => {
        localStorage.removeItem('techcore_token');
        setToken(null);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const loginSession = useCallback((newToken: string, newUser: User, counter = 1) => {
    localStorage.setItem('techcore_token', newToken);
    localStorage.setItem('techcore_counter', String(counter));
    setToken(newToken);
    setUser(newUser);
    setCounterTerminal(counter);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('techcore_token');
    setToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, counterTerminal, loading, loginSession, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
