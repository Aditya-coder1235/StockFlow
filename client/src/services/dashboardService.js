import api from "./api";

export const getDashboardStats = async () => {
  const { data } = await api.get("/dashboard");
  return data;
};

const dashboardService = { getDashboardStats };

export default dashboardService;
