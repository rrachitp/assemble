import axios from "axios";

// One axios instance: adds the JWT token to every request
const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api" });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = "Bearer " + token;
  return config;
});

// If the token expired or the admin blocked this account, sign out and go to the login page
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err.response?.status;
    const msg = err.response?.data?.message;
    const isLogin = err.config?.url?.includes("/auth/login");
    if (!isLogin && localStorage.getItem("token") && (status === 401 || msg === "Your account is blocked")) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/login?reason=" + (status === 401 ? "expired" : "blocked");
    }
    return Promise.reject(err);
  }
);

// Get a readable message from an axios error
export const errMsg = (e) =>
  e.response?.data?.message ||
  (e.request && !e.response ? "Cannot reach the server. Make sure the backend is running on port 5000." : "Something went wrong");

export const ROLES = ["Frontend Developer", "Backend Developer", "Full Stack Developer", "UI/UX Designer", "AI/ML Developer", "Data Analyst", "Cloud/DevOps Engineer"];
export const DOMAINS = ["AI/ML", "Web", "FinTech", "HealthTech", "EdTech", "Cybersecurity", "IoT"];
export const LEVELS = ["Beginner", "Intermediate", "Advanced"];

export default api;
