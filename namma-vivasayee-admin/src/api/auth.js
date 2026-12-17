import { http, unwrap } from "./http.js";

// Your original auth client, now sharing the app's HTTP client (live Go/Gin API or the in-browser server).
const getRolePath = (userType) => {
  if (!userType) return "general";
  const lower = userType.toLowerCase();
  if (lower.includes("farmer")) return "farmer";
  if (lower.includes("manufacturer")) return "manufacturer";
  if (lower.includes("entrepreneur")) return "entrepreneur";
  return "general";
};

export const roleFromUserType = getRolePath;
export const userTypeFromRole = (role) => ({ farmer: "Farmer", manufacturer: "Manufacturer", entrepreneur: "Agri Entrepreneur" }[role] || "General User");

const post = (action, fallback) => (userType, data) =>
  unwrap(http.post(`/api/auth/${getRolePath(userType)}/${action}`, data), fallback);

export const authAPI = {
  register: post("register", "Registration failed"),
  login: post("login", "Login failed"),
  sendOtp: post("send-otp", "Failed to send OTP"),
  verifyOtp: post("verify-otp", "OTP verification failed"),
  resendOtp: post("resend-otp", "Failed to resend OTP"),
  captcha: () => unwrap(http.get("/api/captcha"), "Could not load CAPTCHA"),

  // kind: "logo" | "avatar"
  upload: (file, kind = "logo") => {
    const formData = new FormData();
    formData.append("file", file);
    return unwrap(http.post(`/api/upload/${kind}`, formData), "Failed to upload file");
  },
  uploadLogo: (file) => authAPI.upload(file, "logo"),
};

export default authAPI;
