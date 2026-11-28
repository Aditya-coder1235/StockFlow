import api from "./api";

export const createOrder = async (items) => {
  const { data } = await api.post("/orders", { items });
  return data;
};

export const getMyOrders = async (params = {}) => {
  const { data } = await api.get("/orders/my-orders", { params });
  return data;
};

export const getAllOrders = async (params = {}) => {
  const { data } = await api.get("/orders", { params });
  return data;
};

export const getOrderById = async (id) => {
  const { data } = await api.get(`/orders/${id}`);
  return data.order;
};

export const updateOrderStatus = async (id, status) => {
  const { data } = await api.patch(`/orders/${id}/status`, { status });
  return data;
};

const orderService = {
  createOrder,
  getMyOrders,
  getAllOrders,
  getOrderById,
  updateOrderStatus,
};

export default orderService;
