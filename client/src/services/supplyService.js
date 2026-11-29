import api from "./api";

export const getSuppliers = async () => (await api.get("/supply/suppliers")).data;
export const createSupplier = async (payload) => (await api.post("/supply/suppliers", payload)).data;
export const updateSupplier = async (id, payload) => (await api.patch(`/supply/suppliers/${id}`, payload)).data;
export const getPurchaseOrders = async () => (await api.get("/supply/purchase-orders")).data;
export const createPurchaseOrder = async (payload) => (await api.post("/supply/purchase-orders", payload)).data;
export const receivePurchaseOrder = async (id, items) => (await api.post(`/supply/purchase-orders/${id}/receive`, { items })).data;
export const cancelPurchaseOrder = async (id) => (await api.post(`/supply/purchase-orders/${id}/cancel`)).data;
