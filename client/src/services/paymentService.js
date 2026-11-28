import api from "./api";

export const getPaymentConfig = async () => {
  const { data } = await api.get("/payments/config");
  return data;
};

const paymentService = {
  getPaymentConfig,
};

export default paymentService;
