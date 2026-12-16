"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, refreshSession, setAccessToken, type Role, type Session, type User } from "./api";

type AuthState = {
  user: User | null;
  /** True until the first silent refresh finishes. */
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (input: { name: string; email: string; password: string; role: Exclude<Role, "ADMIN"> }) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let live = true;
    refreshSession()
      .then((s) => live && setUser(s.user))
      .catch(() => {})
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, []);

  const start = useCallback((s: Session) => {
    setAccessToken(s.accessToken);
    setUser(s.user);
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      user,
      loading,
      login: async (email, password) =>
        start(await api<Session>("/api/auth/login", { method: "POST", body: { email, password }, auth: false })),
      register: async (input) =>
        start(await api<Session>("/api/auth/register", { method: "POST", body: input, auth: false })),
      logout: async () => {
        await api("/api/auth/logout", { method: "POST", auth: false }).catch(() => {});
        setAccessToken(null);
        setUser(null);
      },
    }),
    [user, loading, start],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
