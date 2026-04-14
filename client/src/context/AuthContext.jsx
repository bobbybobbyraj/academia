import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { clearAuthToken, fetchMe, getStoredToken, setAuthToken } from "../api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setTokenState] = useState(() => getStoredToken());
  const [institute, setInstitute] = useState(null);
  const [loading, setLoading] = useState(Boolean(getStoredToken()));

  const applySession = useCallback((nextToken, nextInstitute) => {
    if (nextToken) {
      setAuthToken(nextToken);
      setTokenState(nextToken);
      if (nextInstitute) setInstitute(nextInstitute);
    } else {
      clearAuthToken();
      setTokenState(null);
      setInstitute(null);
    }
  }, []);

  useEffect(() => {
    if (!token) {
      setInstitute(null);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    (async () => {
      try {
        const data = await fetchMe();
        if (!cancelled) setInstitute(data.institute);
      } catch {
        if (!cancelled) applySession(null, null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, applySession]);

  const logout = useCallback(() => {
    applySession(null, null);
  }, [applySession]);

  const value = useMemo(
    () => ({
      token,
      institute,
      loading,
      isAuthenticated: Boolean(token && institute),
      applySession,
      logout,
    }),
    [token, institute, loading, applySession, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
