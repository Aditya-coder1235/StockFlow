import api from "./api";

export const getInventory = async () => {
  const { data } = await api.get("/inventory");
  return data;
};

export const updateInventory = async (productId, payload) => {
  const { data } = await api.patch(`/inventory/${productId}`, payload);
  return data;
};

export const getStockMovements = async (params = {}) => {
  const { data } = await api.get("/inventory/movements", { params });
  return data;
};

const inventoryService = { getInventory, updateInventory, getStockMovements };

export default inventoryService;
