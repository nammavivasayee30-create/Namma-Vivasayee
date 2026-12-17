import { http, unwrap } from "./http.js";

export const profileAPI = {
  me: () => unwrap(http.get("/api/me"), "Could not load your profile"),
  requestEditOtp: (channel) => unwrap(http.post("/api/me/edit-otp", { channel }), "Could not send OTP"),
  verifyEditOtp: (otp) => unwrap(http.post("/api/me/edit-verify", { otp }), "OTP verification failed"),
  update: (editToken, changes) => unwrap(http.put("/api/me", { editToken, changes }), "Could not save your changes"),
};

export const promotionsAPI = {
  list: () => unwrap(http.get("/api/promotions"), "Could not load promotions"),
  create: (data) => unwrap(http.post("/api/promotions", data), "Could not publish the promotion"),
  update: (id, data) => unwrap(http.put(`/api/promotions/${id}`, data), "Could not save the promotion"),
  remove: (id) => unwrap(http.delete(`/api/promotions/${id}`), "Could not delete the promotion"),
};

export const contactAPI = {
  send: (data) => unwrap(http.post("/api/contact", data), "Could not send your message"),
};

// Trending Vivasayee (live mode only — in-browser mode keeps the feed on the page).
export const trendingAPI = {
  list: () => unwrap(http.get("/api/posts"), "Could not load the feed"),
  // Uploads need an admin's permission: ask once, then wait for "allowed".
  askPermission: () => unwrap(http.post("/api/me/post-permission"), "Could not send your request"),
  create: ({ kind, title, desc, files, captchaId, captcha }) => {
    const fd = new FormData();
    fd.append("kind", kind);
    fd.append("title", title);
    fd.append("desc", desc || "");
    // Security code, checked by the server (exact capital/small letters).
    fd.append("captcha_id", captchaId || "");
    fd.append("captcha", captcha || "");
    files.forEach((f) => fd.append("files", f));
    return unwrap(http.post("/api/posts", fd), "Could not publish your post");
  },
  update: (key, { title, desc }) => unwrap(http.put(`/api/posts/${key}`, { title, desc }), "Could not save your post"),
  remove: (key) => unwrap(http.delete(`/api/posts/${key}`), "Could not delete your post"),
  // type: "view" | "like" | "react" | "follow" | "share"; the server publishes the change to Redis for everyone.
  event: (ev) => unwrap(http.post("/api/posts/events", ev), "Could not record the action"),
  addComment: (key, body) => unwrap(http.post(`/api/posts/${key}/comments`, { body }), "Could not post your comment"),
};

export const newsletterAPI = {
  subscribe: (email) => unwrap(http.post("/api/newsletter", { email }), "Could not subscribe"),
};

// Book My Slot requests: the member asks for a date and time; an administrator confirms or declines by email.
export const bookingsAPI = {
  create: (data) => unwrap(http.post("/api/bookings", data), "Could not send your request"),
  mine: () => unwrap(http.get("/api/bookings"), "Could not load your requests"),
  cancel: (id, reason = "") => unwrap(http.post(`/api/bookings/${encodeURIComponent(id)}/cancel`, { reason }), "Could not cancel request"),
};

// User In-App Notifications
export const userNotificationsAPI = {
  list: () => unwrap(http.get("/api/notifications"), "Could not load notifications"),
  markRead: (id) => unwrap(http.patch(`/api/notifications/${id}/read`), "Could not update notification"),
  markAllRead: () => unwrap(http.post("/api/notifications/read-all"), "Could not update notifications"),
};
