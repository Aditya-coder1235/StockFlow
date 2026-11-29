import api from "./api";

export const login = async (credentials) => {
  const { data } = await api.post("/auth/login", credentials);
  return data;
};

export const register = async (payload) => {
  const { data } = await api.post("/auth/register", payload);
  return data;
};

export const googleLogin = async (idToken) => {
  const { data } = await api.post("/auth/google", { idToken });
  return data;
};

export const logout = async () => {
  const { data } = await api.post("/auth/logout");
  return data;
};

export const getMe = async () => {
  const { data } = await api.get("/auth/me");
  return data;
};

export const updateProfile = async (payload) => {
  const { data } = await api.patch("/auth/profile", payload);
  return data;
};

export const changePassword = async (payload) => {
  const { data } = await api.patch("/auth/password", payload);
  return data;
};

const authService = {
  login,
  register,
  googleLogin,
  logout,
  getMe,
  updateProfile,
  changePassword,
};

export default authService;
