import api from "./api";

export const getReturnsForOrder = async (orderId) => (await api.get(`/returns/order/${orderId}`)).data;
export const getAllReturns = async (params = {}) => (await api.get("/returns", { params })).data;
export const createReturnRequest = async (orderId, payload) => (await api.post(`/returns/orders/${orderId}`, payload)).data;
export const reviewReturn = async (id, payload) => (await api.patch(`/returns/${id}/review`, payload)).data;
export const receiveReturn = async (id, payload) => (await api.patch(`/returns/${id}/receive`, payload)).data;
export const issueReturnRefund = async (id) => (await api.post(`/returns/${id}/refund`)).data;
export const refreshReturnRefund = async (id) => (await api.post(`/returns/${id}/refresh-refund`)).data;
export const recordManualRefund = async (id, payload) => (await api.post(`/returns/${id}/manual-refund`, payload)).data;
export const completeExchange = async (id, payload = {}) => (await api.patch(`/returns/${id}/complete-exchange`, payload)).data;
