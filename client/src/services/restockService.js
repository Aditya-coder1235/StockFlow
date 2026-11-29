import api from "./api";

export const getSuggestions = async (params = {}) => {
  const { data } = await api.get("/restock", { params });
  return data;
};

const restockService = { getSuggestions };

export default restockService;
