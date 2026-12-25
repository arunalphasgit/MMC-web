import axios from "axios";

// withCredentials => the secure httpOnly cookie is sent. X-Requested-With => our CSRF guard header.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api/v1",
  withCredentials: true,
  headers: { "X-Requested-With": "MMC" },
});

// Send Bearer token on every request (fixes cross-site cookie blocks on Vercel -> Render)
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("mmc_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (r) => {
    // Save token on login
    const token = r.data?.data?.token || r.data?.token;
    if (r.config?.url?.includes("/auth/login") && token) {
      localStorage.setItem("mmc_token", token);
    }
    // Clear token on logout
    if (r.config?.url?.includes("/auth/logout")) {
      localStorage.removeItem("mmc_token");
    }
    return r;
  },
  (err) => {
    if (err.response?.status === 401 && !err.config?.url?.includes("/auth/")) {
      localStorage.removeItem("mmc_token");
      window.dispatchEvent(new Event("mmc:unauthorized"));
    }
    return Promise.reject(err);
  },
);

export const errMsg = (e) =>
  e.response?.data?.message ||
  (e.request
    ? "Cannot reach the server. Check your connection."
    : "Something went wrong.");
export const money = (n, cur = "INR") =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: cur,
    maximumFractionDigits: 2,
  }).format(n || 0);
export const dateFmt = (d) =>
  d
    ? new Date(d).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "-";
export const toInputDate = (d) =>
  d ? new Date(d).toISOString().slice(0, 10) : "";
export const download = (blob, name) => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

export default api;