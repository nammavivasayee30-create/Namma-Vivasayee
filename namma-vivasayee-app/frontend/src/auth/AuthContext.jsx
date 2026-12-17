import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { tokenStore } from "../api/http.js";
import { profileAPI } from "../api/index.js";

const AuthContext = createContext(null);
const USER_KEY = "nv_user";

const readUser = () => {
  try { return JSON.parse(localStorage.getItem(USER_KEY) || "null"); } catch { return null; }
};
const writeUser = (u) => {
  try { u ? localStorage.setItem(USER_KEY, JSON.stringify(u)) : localStorage.removeItem(USER_KEY); } catch { /* ignore */ }
};

export function AuthProvider({ children }) {
  const [user, setUserState] = useState(() => (tokenStore.get() ? readUser() : null));

  const setUser = useCallback((u) => { setUserState(u); writeUser(u); }, []);

  const signIn = useCallback((token, u) => { tokenStore.set(token); setUser(u); }, [setUser]);
  const signOut = useCallback(() => { tokenStore.set(""); setUser(null); }, [setUser]);

  // Refresh the profile from the server when the app opens with a saved session.
  useEffect(() => {
    if (!tokenStore.get()) return;
    profileAPI.me()
      .then((res) => res.user && setUser(res.user))
      .catch((err) => { if (err?.message?.toLowerCase().includes("sign in")) signOut(); });
  }, [setUser, signOut]);

  const value = useMemo(() => ({ user, signedIn: !!user, signIn, signOut, setUser }), [user, signIn, signOut, setUser]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
