import axios from "axios";
import { API_BASE, API_MODE } from "./http.js";
import { demoAdapter } from "./demoServer.js";

// Administrator API client. Admin sessions are separate from app-user sessions (own token, own storage key).
const KEY = "nv_admin_token";
export const adminToken = {
  get: () => { try { return sessionStorage.getItem(KEY) || ""; } catch { return ""; } },
  set: (v) => { try { v ? sessionStorage.setItem(KEY, v) : sessionStorage.removeItem(KEY); } catch { /* ignore */ } },
};

const http = axios.create({
  baseURL: API_MODE === "live" ? API_BASE : "",
  adapter: API_MODE === "live" ? undefined : demoAdapter,
  timeout: 30000,
});
http.interceptors.request.use((config) => {
  const t = adminToken.get();
  if (t) config.headers.Authorization = `Bearer ${t}`;
  return config;
});

const call = async (p) => {
  try { return (await p).data; } catch (e) {
    const data = e.response?.data || { success: false, message: e.message };
    if (e.response?.status === 401) adminToken.set("");
    throw Object.assign(new Error(data.message || "Request failed"), { status: e.response?.status, data });
  }
};

export const adminAPI = {
  // captchaId/captcha: security code from GET /api/captcha, checked by the server (exact capital/small letters).
  login: (email, password, captchaId, captcha) => call(http.post("/api/admin/login", { email, password, captcha_id: captchaId, captcha })),
  me: () => call(http.get("/api/admin/me")),
  stats: () => call(http.get("/api/admin/stats")),
  users: (params) => call(http.get("/api/admin/users", { params })),
  user: (nvId) => call(http.get(`/api/admin/users/${nvId}`)),
  updateUser: (nvId, changes) => call(http.put(`/api/admin/users/${nvId}`, { changes })),
  setUserStatus: (nvId, status, note = "") => call(http.patch(`/api/admin/users/${nvId}`, { status, note })),
  userDashboard: (nvId) => call(http.get(`/api/admin/users/${encodeURIComponent(nvId)}/dashboard`)),
  updatePost: (key, { title, description }) => call(http.put(`/api/admin/posts/${encodeURIComponent(key)}`, { title, description })),
  createPost: (formData) => call(http.post("/api/admin/posts", formData)),
  deletePost: (key) => call(http.delete(`/api/admin/posts/${encodeURIComponent(key)}`)),
  createListing: (data) => call(http.post("/api/admin/listings", data)),
  updateListing: (id, data) => call(http.put(`/api/admin/listings/${encodeURIComponent(id)}`, data)),
  content: (entity) => call(http.get(`/api/admin/content/${entity}`)),
  saveContent: (entity, id, row) => call(http.put(`/api/admin/content/${entity}/${encodeURIComponent(id)}`, row)),
  deleteContent: (entity, id) => call(http.delete(`/api/admin/content/${entity}/${encodeURIComponent(id)}`)),
  upload: (file) => { const fd = new FormData(); fd.append("file", file); return call(http.post("/api/admin/upload", fd)); },
  list: (what) => call(http.get(`/api/admin/${what}`)), // promotions | posts | messages | subscribers | audit | admins
  remove: (what, id) => call(http.delete(`/api/admin/${what}/${encodeURIComponent(id)}`)),
  sevai: (entity) => call(http.get(`/api/admin/sevai/${entity}`)), // prices | stock | schemes | announcements
  saveSevai: (entity, id, row) => call(id === undefined || id === null || id === "" ? http.post(`/api/admin/sevai/${entity}`, row) : http.put(`/api/admin/sevai/${entity}/${encodeURIComponent(id)}`, row)),
  deleteSevai: (entity, id) => call(http.delete(`/api/admin/sevai/${entity}/${encodeURIComponent(id)}`)),
  setApplication: (id, status, statusNote) => call(http.patch(`/api/admin/applications/${encodeURIComponent(id)}`, { status, status_note: statusNote })),
  answerQuestion: (id, body) => call(http.post(`/api/admin/questions/${encodeURIComponent(id)}/answers`, { body })),
  requests: (params) => call(http.get("/api/admin/requests", { params })),
  setRequest: (id, status, statusNote) => call(http.patch(`/api/admin/requests/${encodeURIComponent(id)}`, { status, status_note: statusNote })),
  feedback: () => call(http.get("/api/admin/feedback")),
  readFeedback: (id) => call(http.patch(`/api/admin/feedback/${encodeURIComponent(id)}`, {})),
  voiceQueries: () => call(http.get("/api/admin/voice-queries")),
  voiceAudio: async (id) => URL.createObjectURL((await http.get(`/api/admin/voice-queries/${encodeURIComponent(id)}/audio`, { responseType: "blob" })).data),
  replyVoice: (id, reply) => call(http.post(`/api/admin/voice-queries/${encodeURIComponent(id)}/reply`, { reply })),
  mandiStatus: () => call(http.get("/api/admin/mandi/status")),
  mandiImport: () => call(http.post("/api/admin/mandi/import")),
  // Added with the uploaded admin console
  getVideoSubmissions: (status = "pending") => call(http.get("/api/admin/videos", { params: { status } })),
  // Trending Vivasayee upload permission: who asked, who is allowed; allow or remove.
  postPermissions: (status = "requested") => call(http.get(`/api/admin/post-permissions?status=${encodeURIComponent(status)}`)),
  setPostPermission: (nvId, allow) => call(http.post(`/api/admin/post-permissions/${encodeURIComponent(nvId)}`, { allow })),
  reviewVideo: (videoId, status, note = "") => call(http.post(`/api/admin/videos/${encodeURIComponent(videoId)}/review`, { status, note })),
  toggleCommentHide: (commentId, hidden) => call(http.patch(`/api/admin/comments/${encodeURIComponent(commentId)}/hide`, { hidden })),
  getBookingRequests: (status = "pending") => call(http.get("/api/admin/bookings", { params: { status } })),
  reviewBooking: (bookingId, status, note = "", extra = {}) => call(http.post(`/api/admin/bookings/${encodeURIComponent(bookingId)}/review`, { status, note, ...extra })),
  verifyFarmer: (nvId, verified) => call(http.patch(`/api/admin/farmers/${encodeURIComponent(nvId)}/verify`, { verified })),
  getPromotionRequests: () => call(http.get("/api/admin/promotion-requests")),
  reviewPromotionRequest: (id, status, note = "") => call(http.post(`/api/admin/promotion-requests/${encodeURIComponent(id)}/review`, { status, note })),
  createOfficialPromotion: (data) => call(http.post("/api/admin/official-promotions", data)),
  getNotifications: () => call(http.get("/api/admin/notifications")),
  markNotificationRead: (id) => call(http.patch(`/api/admin/notifications/${encodeURIComponent(id)}/read`)),
  markAllNotificationsRead: () => call(http.post("/api/admin/notifications/read-all")),
  createAdmin: (data) => call(http.post("/api/admin/admins", data)),
  setAdminActive: (id, active) => call(http.patch(`/api/admin/admins/${id}`, { active })),
  changePassword: (data) => call(http.post("/api/admin/change-password", data)),
  getBmsProducts: () => call(http.get("/api/admin/bms-products")),
  saveBmsProduct: (data) => call(http.post("/api/admin/bms-products", data)),
  deleteBmsProduct: (id) => call(http.delete(`/api/admin/bms-products/${encodeURIComponent(id)}`)),
  // Book My Slot services (Category → Service → Product)
  getBmsServices: () => call(http.get("/api/admin/bms-services")),
  saveBmsService: (data) => call(data.id ? http.put(`/api/admin/bms-services/${encodeURIComponent(data.id)}`, data) : http.post("/api/admin/bms-services", data)),
  deleteBmsService: (id) => call(http.delete(`/api/admin/bms-services/${encodeURIComponent(id)}`)),
};
