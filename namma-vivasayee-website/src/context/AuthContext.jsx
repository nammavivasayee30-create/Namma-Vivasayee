import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { profileAPI, tokenStore } from "../services/api";

const AuthContext = createContext(null);
const USER_KEY = "nv_web_user";

const readUser = () => {
  try { return JSON.parse(localStorage.getItem(USER_KEY) || "null"); } catch { return null; }
};
const writeUser = (u) => {
  try { u ? localStorage.setItem(USER_KEY, JSON.stringify(u)) : localStorage.removeItem(USER_KEY); } catch { /* ignore */ }
};

export function AuthProvider({ children }) {
  const [user, setUserState] = useState(() => (tokenStore.get() ? readUser() : null));
  const [checking, setChecking] = useState(() => !!tokenStore.get());

  const setUser = useCallback((u) => {
    setUserState(u);
    writeUser(u);
  }, []);

  const signIn = useCallback((token, u) => {
    tokenStore.set(token);
    setUser(u);
    setChecking(false);
  }, [setUser]);

  const signOut = useCallback(() => {
    tokenStore.set("");
    setUser(null);
    setChecking(false);
  }, [setUser]);

  useEffect(() => {
    const onUnauth = () => signOut();
    window.addEventListener("nv:unauthorized", onUnauth);
    return () => window.removeEventListener("nv:unauthorized", onUnauth);
  }, [signOut]);

  useEffect(() => {
    if (!tokenStore.get()) {
      setChecking(false);
      return;
    }
    profileAPI.me()
      .then((res) => { if (res.user) setUser(res.user); })
      .catch(() => { /* handled by 401 interceptor if token expired */ })
      .finally(() => setChecking(false));
  }, [setUser]);

  const value = useMemo(
    () => ({ user, signedIn: !!user, checking, signIn, signOut, setUser }),
    [user, checking, signIn, signOut, setUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
