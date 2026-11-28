import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  withCredentials: true, // send the httpOnly auth cookie
  timeout: 15000,
});

/**
 * If the session expires, tell the AuthContext so it can log the user out.
 * Login and register requests are excluded because a 401 there is a normal
 * "wrong password" response, not an expired session.
 */
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || "";
    if (error.response?.status === 401 && !url.includes("/auth/")) {
      window.dispatchEvent(new Event("stockflow:unauthorized"));
    }
    return Promise.reject(error);
  }
);

export const getErrorMessage = (error) => {
  return (
    error.response?.data?.message ||
    error.message ||
    "Something went wrong. Please try again."
  );
};

export default api;
