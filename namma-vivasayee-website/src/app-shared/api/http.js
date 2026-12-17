import axios from "axios";
// Website build of the app's API client: same Go/Gin backend, same session as the rest of the website.
import { tokenStore as webTokenStore, API_BASE_URL } from "../../services/api";

export const API_MODE = "live";
export const API_BASE = API_BASE_URL;
export const tokenStore = webTokenStore;

export const http = axios.create({ baseURL: API_BASE, timeout: 20000 });

http.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

http.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && tokenStore.get()) {
      tokenStore.set("");
      window.dispatchEvent(new Event("nv:unauthorized"));
    }
    return Promise.reject(err);
  }
);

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
