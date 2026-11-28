import api from "./api";

export const getInventory = async () => {
  const { data } = await api.get("/inventory");
  return data;
};

export const updateInventory = async (productId, payload) => {
  const { data } = await api.patch(`/inventory/${productId}`, payload);
  return data;
};

const inventoryService = { getInventory, updateInventory };

export default inventoryService;
