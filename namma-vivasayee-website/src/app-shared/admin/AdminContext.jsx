import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { adminAPI, adminToken } from "../api/admin.js";

const Ctx = createContext(null);

export function AdminProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const t = adminToken.get();
    if (!t) {
      setReady(true);
      return;
    }
    adminAPI.me()
      .then((r) => {
        if (r && r.admin) setAdmin(r.admin);
        else {
          adminToken.set("");
          setAdmin(null);
        }
      })
      .catch(() => {
        adminToken.set("");
        setAdmin(null);
      })
      .finally(() => {
        setReady(true);
      });
  }, []);

  const login = useCallback(async (email, password, captchaId, captcha) => {
    const r = await adminAPI.login(email, password, captchaId, captcha);
    adminToken.set(r.token);
    setAdmin(r.admin);
    return r.admin;
  }, []);
  const logout = useCallback(() => { adminToken.set(""); setAdmin(null); }, []);

  const value = useMemo(() => ({ admin, ready, login, logout }), [admin, ready, login, logout]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useAdmin = () => useContext(Ctx);
