"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { api } from "@/lib/api-client";

interface AuthState {
  token: string | null;
  credits: number;
  loading: boolean;
}

interface AuthContextValue extends AuthState {
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => void;
  refreshCredits: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({ token: null, credits: 3, loading: true });

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      setState((s) => ({ ...s, token, loading: false }));
      api.credits.get().then((r) => setState((s) => ({ ...s, credits: r.balance }))).catch(() => {
        localStorage.removeItem("token");
        setState({ token: null, credits: 3, loading: false });
      });
    } else {
      setState((s) => ({ ...s, loading: false }));
    }
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.auth.login(email, password);
    localStorage.setItem("token", res.token);
    setState({ token: res.token, credits: res.credits, loading: false });
  }, []);

  const register = useCallback(async (email: string, password: string) => {
    const res = await api.auth.register(email, password);
    localStorage.setItem("token", res.token);
    setState({ token: res.token, credits: res.credits, loading: false });
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("token");
    setState({ token: null, credits: 3, loading: false });
  }, []);

  const refreshCredits = useCallback(async () => {
    try {
      const res = await api.credits.get();
      setState((s) => ({ ...s, credits: res.balance }));
    } catch { /* ignore */ }
  }, []);

  return (
    <AuthContext.Provider value={{ ...state, login, register, logout, refreshCredits }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
