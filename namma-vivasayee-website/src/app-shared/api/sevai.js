import { http, unwrap } from "./http.js";

// Uzhavar Sevai (farmer services) and account recovery — same endpoints on the Go/Gin server and the in-browser server.
const qs = (o) => new URLSearchParams(Object.entries(o).filter(([, v]) => v !== undefined && v !== "")).toString();

export const sevaiAPI = {
  prices: (f = {}) => unwrap(http.get(`/api/sevai/prices?${qs(f)}`), "Could not load market prices"),
  stock: (f = {}) => unwrap(http.get(`/api/sevai/stock?${qs(f)}`), "Could not load stock"),
  schemes: () => unwrap(http.get("/api/sevai/schemes"), "Could not load schemes"),
  announcements: () => unwrap(http.get("/api/sevai/announcements"), "Could not load announcements"),
  listings: (f = {}) => unwrap(http.get(`/api/sevai/listings?${qs(f)}`), "Could not load listings"),
  saveListing: (id, body) => unwrap(id ? http.put(`/api/sevai/listings/${id}`, body) : http.post("/api/sevai/listings", body), "Could not save the listing"),
  deleteListing: (id) => unwrap(http.delete(`/api/sevai/listings/${id}`), "Could not delete the listing"),
  questions: (f = {}) => unwrap(http.get(`/api/sevai/questions?${qs(f)}`), "Could not load questions"),
  question: (id) => unwrap(http.get(`/api/sevai/questions/${id}`), "Could not load the question"),
  saveQuestion: (id, body) => unwrap(id ? http.put(`/api/sevai/questions/${id}`, body) : http.post("/api/sevai/questions", body), "Could not save the question"),
  deleteQuestion: (id) => unwrap(http.delete(`/api/sevai/questions/${id}`), "Could not delete the question"),
  answer: (id, body) => unwrap(http.post(`/api/sevai/questions/${id}/answers`, { body }), "Could not post the answer"),
  deleteAnswer: (id) => unwrap(http.delete(`/api/sevai/answers/${id}`), "Could not delete the answer"),
  apply: (schemeId, body) => unwrap(http.post(`/api/sevai/schemes/${schemeId}/apply`, body), "Could not submit the application"),
  applications: () => unwrap(http.get("/api/sevai/applications"), "Could not load your applications"),
  uploadPhoto: (kind, file) => {
    const fd = new FormData();
    fd.append("file", file);
    return unwrap(http.post(`/api/upload/${kind}`, fd), "Upload failed");
  },
};

export const recoverAPI = {
  captcha: () => unwrap(http.get("/api/captcha"), "Could not load the captcha"),
  start: (email, captchaId, captcha) => unwrap(http.post("/api/recover/id", { email, captchaId, captcha }), "Could not send the code"),
  verify: (email, otp) => unwrap(http.post("/api/recover/id/verify", { email, otp }), "Could not verify the code"),
};
