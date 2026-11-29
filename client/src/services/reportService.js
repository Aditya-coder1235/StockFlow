import api from "./api";

export const getReport = async (params) => {
  const { data } = await api.get("/reports", { params });
  return data;
};

const reportService = { getReport };

export default reportService;
