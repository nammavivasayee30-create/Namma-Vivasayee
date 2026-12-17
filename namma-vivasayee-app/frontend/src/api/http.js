import axios from "axios";
import { demoAdapter } from "./demoServer.js";

// One HTTP client for the whole app.
// VITE_API_MODE=live → real Go/Gin API at VITE_API_BASE (or the Vite /api proxy in development).
// Anything else      → the in-browser server in demoServer.js, which answers the same endpoints.
export const API_MODE = import.meta.env.VITE_API_MODE === "live" ? "live" : "demo";
export const API_BASE = (import.meta.env.VITE_API_BASE || "").replace(/\/+$/, "");

const TOKEN_KEY = "nv_token";

export const tokenStore = {
  get: () => { try { return localStorage.getItem(TOKEN_KEY) || ""; } catch { return ""; } },
  set: (v) => { try { v ? localStorage.setItem(TOKEN_KEY, v) : localStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ } },
};

export const http = axios.create({
  baseURL: API_MODE === "live" ? API_BASE : "",
  adapter: API_MODE === "live" ? undefined : demoAdapter,
  timeout: 20000,
});

http.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Turn any failure into { success:false, message } so pages can show it directly.
export const unwrap = async (promise, fallback) => {
  try {
    const res = await promise;
    return res.data;
  } catch (error) {
    if (error.response?.data) throw error.response.data;
    // No reply at all: the server address is wrong, the server is off, or the phone is offline.
    if (!error.response && (error.code === "ERR_NETWORK" || error.message === "Network Error" || error.code === "ECONNABORTED")) {
      throw { success: false, code: "network", message: error.code === "ECONNABORTED"
        ? "The server is taking too long to answer. Please try again."
        : "Cannot reach the Namma Vivasayee server. Check your internet connection and try again." };
    }
    throw { success: false, message: error.message || fallback };
  }
};
