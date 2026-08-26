import axios from "axios";

const configuredURL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";
const baseURL = configuredURL.replace(/\/$/, "").endsWith("/api")
  ? configuredURL.replace(/\/$/, "")
  : `${configuredURL.replace(/\/$/, "")}/api`;

export const api = axios.create({ baseURL, timeout: 30000 });

api.interceptors.request.use((config) => {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const getErrorMessage = (error: unknown) =>
  axios.isAxiosError(error) ? error.response?.data?.message ?? "Request failed" : "Something went wrong";

export function getTokenEmail() {
  try {
    const token = localStorage.getItem("token");
    if (!token) return "";
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(payload)).email as string;
  } catch {
    return "";
  }
}
