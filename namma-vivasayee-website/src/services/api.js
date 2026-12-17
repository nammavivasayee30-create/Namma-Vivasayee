import axios from "axios";

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "http://localhost:8080").replace(/\/+$/, "");
const TOKEN_KEY = "nv_web_token";

export const tokenStore = {
  get: () => {
    try { return localStorage.getItem(TOKEN_KEY) || ""; } catch { return ""; }
  },
  set: (v) => {
    try { v ? localStorage.setItem(TOKEN_KEY, v) : localStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ }
  },
};

export const http = axios.create({
  baseURL: API_BASE_URL,
  timeout: 25000,
});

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

export const unwrap = async (promise, fallback = "Request failed") => {
  try {
    const res = await promise;
    return res.data;
  } catch (error) {
    if (error.response?.data) throw error.response.data;
    if (!error.response && (error.code === "ERR_NETWORK" || error.message === "Network Error" || error.code === "ECONNABORTED")) {
      throw {
        success: false,
        code: "network",
        message: error.code === "ECONNABORTED"
          ? "The server is taking too long to respond. Please try again."
          : "Cannot reach the Namma Vivasayee backend server. Make sure the server is running on " + API_BASE_URL,
      };
    }
    throw { success: false, message: error.message || fallback };
  }
};

const qs = (o = {}) => {
  const clean = Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== "");
  return new URLSearchParams(clean).toString();
};

export const rolePath = (userType = "") => {
  const l = userType.toLowerCase();
  if (l.includes("farmer")) return "farmer";
  if (l.includes("manufacturer")) return "manufacturer";
  if (l.includes("entrepreneur")) return "entrepreneur";
  return "general";
};

export const authAPI = {
  register: (role, data) => unwrap(http.post(`/api/auth/${rolePath(role)}/register`, data), "Registration failed"),
  login: (role, data) => unwrap(http.post(`/api/auth/${rolePath(role)}/login`, data), "Login failed"),
  sendOtp: (role, data) => unwrap(http.post(`/api/auth/${rolePath(role)}/send-otp`, data), "Failed to send OTP"),
  resendOtp: (role, data) => unwrap(http.post(`/api/auth/${rolePath(role)}/resend-otp`, data), "Failed to resend OTP"),
  verifyOtp: (role, data) => unwrap(http.post(`/api/auth/${rolePath(role)}/verify-otp`, data), "OTP verification failed"),
  captcha: () => unwrap(http.get("/api/captcha"), "Could not load CAPTCHA"),
  recoverStart: (email, captchaId, captcha) => unwrap(http.post("/api/recover/id", { email, captchaId, captcha }), "Could not start recovery"),
  recoverVerify: (email, otp) => unwrap(http.post("/api/recover/id/verify", { email, otp }), "Could not verify recovery code"),
  upload: (file, kind = "avatar") => {
    const fd = new FormData();
    fd.append("file", file);
    return unwrap(http.post(`/api/upload/${kind}`, fd), "Upload failed");
  },
};

export const profileAPI = {
  me: () => unwrap(http.get("/api/me"), "Could not load your profile"),
  requestEditOtp: (channel) => unwrap(http.post("/api/me/edit-otp", { channel }), "Could not send OTP"),
  verifyEditOtp: (otp) => unwrap(http.post("/api/me/edit-verify", { otp }), "OTP verification failed"),
  update: (editToken, changes) => unwrap(http.put("/api/me", { editToken, changes }), "Could not save changes"),
};

export const vivasayamAPI = {
  get: () => unwrap(http.get("/api/vivasayam"), "Could not load farming & service data"),
};

export const bookingsAPI = {
  create: (data) => unwrap(http.post("/api/bookings", data), "Could not submit booking"),
  mine: () => unwrap(http.get("/api/bookings"), "Could not load bookings"),
  cancel: (id, reason = "") => unwrap(http.post(`/api/bookings/${encodeURIComponent(id)}/cancel`, { reason }), "Could not cancel booking"),
};

export const notificationsAPI = {
  list: () => unwrap(http.get("/api/notifications"), "Could not load notifications"),
  markRead: (id) => unwrap(http.patch(`/api/notifications/${encodeURIComponent(id)}/read`), "Could not mark as read"),
  markAllRead: () => unwrap(http.post("/api/notifications/read-all"), "Could not mark all as read"),
};

export const trendingAPI = {
  list: () => unwrap(http.get("/api/posts"), "Could not load Trending feed"),
  // Uploads need an admin's permission: ask once, then wait for "allowed".
  askPermission: () => unwrap(http.post("/api/me/post-permission"), "Could not send your request"),
  create: ({ kind, title, desc, files, captcha_id, captcha }) => {
    const fd = new FormData();
    fd.append("kind", kind);
    fd.append("title", title);
    fd.append("desc", desc || "");
    // Security code, checked by the server (exact capital/small letters).
    fd.append("captcha_id", captcha_id || "");
    fd.append("captcha", captcha || "");
    files.forEach((f) => fd.append("files", f));
    return unwrap(http.post("/api/posts", fd, { timeout: 60000 }), "Could not publish post");
  },
  update: (key, { title, desc }) => unwrap(http.put(`/api/posts/${encodeURIComponent(key)}`, { title, desc }), "Could not update post"),
  remove: (key) => unwrap(http.delete(`/api/posts/${encodeURIComponent(key)}`), "Could not delete post"),
  event: (ev) => unwrap(http.post("/api/posts/events", ev), "Could not record action"),
  addComment: (key, body) => unwrap(http.post(`/api/posts/${encodeURIComponent(key)}/comments`, { body }), "Could not post comment"),
  deleteComment: (key, id) => unwrap(http.delete(`/api/posts/${encodeURIComponent(key)}/comments/${id}`), "Could not delete comment"),
};

export const promotionsAPI = {
  list: () => unwrap(http.get("/api/promotions"), "Could not load promotions"),
  create: (data) => unwrap(http.post("/api/promotions", data), "Could not create promotion"),
  update: (id, data) => unwrap(http.put(`/api/promotions/${encodeURIComponent(id)}`, data), "Could not update promotion"),
  remove: (id) => unwrap(http.delete(`/api/promotions/${encodeURIComponent(id)}`), "Could not delete promotion"),
};

export const sevaiAPI = {
  prices: (f = {}) => unwrap(http.get(`/api/sevai/prices?${qs(f)}`), "Could not load prices"),
  stock: (f = {}) => unwrap(http.get(`/api/sevai/stock?${qs(f)}`), "Could not load stock"),
  schemes: () => unwrap(http.get("/api/sevai/schemes"), "Could not load schemes"),
  announcements: () => unwrap(http.get("/api/sevai/announcements"), "Could not load announcements"),
  listings: (f = {}) => unwrap(http.get(`/api/sevai/listings?${qs(f)}`), "Could not load marketplace listings"),
  saveListing: (id, body) => unwrap(id ? http.put(`/api/sevai/listings/${encodeURIComponent(id)}`, body) : http.post("/api/sevai/listings", body), "Could not save listing"),
  deleteListing: (id) => unwrap(http.delete(`/api/sevai/listings/${encodeURIComponent(id)}`), "Could not delete listing"),
  questions: (f = {}) => unwrap(http.get(`/api/sevai/questions?${qs(f)}`), "Could not load questions"),
  question: (id) => unwrap(http.get(`/api/sevai/questions/${encodeURIComponent(id)}`), "Could not load question"),
  saveQuestion: (id, body) => unwrap(id ? http.put(`/api/sevai/questions/${encodeURIComponent(id)}`, body) : http.post("/api/sevai/questions", body), "Could not save question"),
  deleteQuestion: (id) => unwrap(http.delete(`/api/sevai/questions/${encodeURIComponent(id)}`), "Could not delete question"),
  answer: (id, body) => unwrap(http.post(`/api/sevai/questions/${encodeURIComponent(id)}/answers`, { body }), "Could not post answer"),
  deleteAnswer: (id) => unwrap(http.delete(`/api/sevai/answers/${encodeURIComponent(id)}`), "Could not delete answer"),
  apply: (schemeId, body) => unwrap(http.post(`/api/sevai/schemes/${encodeURIComponent(schemeId)}/apply`, body), "Could not apply"),
  applications: () => unwrap(http.get("/api/sevai/applications"), "Could not load applications"),
};

export const requestsAPI = {
  create: (service, data) => unwrap(http.post(`/api/requests/${encodeURIComponent(service)}`, data), "Could not submit request"),
  mine: () => unwrap(http.get("/api/requests"), "Could not load your requests"),
  withdraw: (service, id) => unwrap(http.post(`/api/requests/${encodeURIComponent(service)}/${encodeURIComponent(id)}/withdraw`), "Could not withdraw"),
};

export const mandiAPI = {
  meta: () => unwrap(http.get("/api/mandi/meta"), "Could not load mandi metadata"),
  prices: (f = {}) => unwrap(http.get(`/api/mandi/prices?${qs(f)}`), "Could not load mandi prices"),
  trend: (f = {}) => unwrap(http.get(`/api/mandi/trend?${qs(f)}`), "Could not load mandi trend"),
};

export const farmAPI = {
  dashboard: () => unwrap(http.get("/api/farm/dashboard"), "Could not load farm dashboard"),
  saveWatch: (body) => unwrap(http.put("/api/farm/watchlist", body), "Could not save watchlist"),
};

export const animalsAPI = {
  list: () => unwrap(http.get("/api/animals"), "Could not load livestock"),
  save: (id, body) => unwrap(id ? http.put(`/api/animals/${encodeURIComponent(id)}`, body) : http.post("/api/animals", body), "Could not save animal"),
  remove: (id) => unwrap(http.delete(`/api/animals/${encodeURIComponent(id)}`), "Could not remove animal"),
  vaccinate: (id, body) => unwrap(http.post(`/api/animals/${encodeURIComponent(id)}/vaccinations`, body), "Could not add vaccination"),
  unvaccinate: (id, vid) => unwrap(http.delete(`/api/animals/${encodeURIComponent(id)}/vaccinations/${encodeURIComponent(vid)}`), "Could not remove vaccination"),
};

export const directoryAPI = {
  list: (f = {}) => unwrap(http.get(`/api/directory?${qs(f)}`), "Could not load directory"),
};

export const voiceAPI = {
  send: ({ blob, topic, lang, duration }) => {
    const fd = new FormData();
    const ext = blob.type.includes("mp4") ? "m4a" : blob.type.includes("ogg") ? "ogg" : "webm";
    fd.append("audio", blob, `question.${ext}`);
    fd.append("topic", topic || "");
    fd.append("lang", lang || "en");
    fd.append("duration", String(Math.round(duration || 0)));
    return unwrap(http.post("/api/voice-queries", fd, { timeout: 60000 }), "Could not send voice query");
  },
  mine: () => unwrap(http.get("/api/voice-queries"), "Could not load voice queries"),
  audioUrl: async (id) => {
    const res = await http.get(`/api/voice-queries/${encodeURIComponent(id)}/audio`, { responseType: "blob" });
    return URL.createObjectURL(res.data);
  },
};

export const assistantAPI = {
  chat: (body) => unwrap(http.post("/api/assistant/chat", body), "Assistant is unavailable"),
  knowledgeSearch: (q) => unwrap(http.get(`/api/knowledge/search?${qs({ q })}`), "Search failed"),
  farmCalc: (kind, body) => unwrap(http.post(`/api/farm/${kind}`, body), "Calculation failed"),
};

export const newsAPI = {
  list: (lang = "en", state = "") => unwrap(http.get(`/api/news?${qs({ lang, state })}`), "Could not load news"),
};

export const contactAPI = {
  send: (data) => unwrap(http.post("/api/contact", data), "Could not send message"),
  newsletter: (email) => unwrap(http.post("/api/newsletter", { email }), "Could not subscribe"),
  feedback: (data) => unwrap(http.post("/api/feedback", data), "Could not submit feedback"),
};
