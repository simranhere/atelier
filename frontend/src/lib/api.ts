import axios from "axios";

export const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") || "http://localhost:5173";

export const api = axios.create({ baseURL: API_URL, timeout: 30000 });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("atelier.token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    // Blocked by an admin mid-session: sign out and explain why on the login page.
    if (err?.response?.status === 403 && err?.response?.data?.blocked) {
      localStorage.removeItem("atelier.token");
      localStorage.removeItem("atelier.user");
      sessionStorage.setItem("atelier.blocked", err.response.data.msg || "Your account has been blocked.");
      if (!location.pathname.startsWith("/login")) location.href = "/login?blocked=1";
      return Promise.reject(err);
    }
    if (err?.response?.status === 401 && localStorage.getItem("atelier.token")) {
      localStorage.removeItem("atelier.token");
      localStorage.removeItem("atelier.user");
      if (!location.pathname.startsWith("/login")) location.href = "/login?expired=1";
    }
    return Promise.reject(err);
  }
);

export function errMsg(e: unknown, fallback = "Something went wrong. Check your connection and try again."): string {
  const anyE = e as { response?: { data?: { msg?: string } }; message?: string };
  return anyE?.response?.data?.msg || (anyE?.message === "Network Error" ? "Can't reach the server. Is the API running?" : fallback);
}

/** Uploaded files served by the API (local mode) come back as /uploads/... */
export function mediaUrl(u?: string) {
  if (!u || u === "nopic.jpg") return "";
  return u.startsWith("/uploads") ? API_URL + u : u;
}
