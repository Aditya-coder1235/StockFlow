import crypto from "node:crypto";
import Razorpay from "razorpay";
import ApiError from "./ApiError.js";

let client;

export const isRazorpayConfigured = () =>
  Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

export const getRazorpayClient = () => {
  if (!isRazorpayConfigured()) {
    throw new ApiError(
      503,
      "Online payment is not configured. Add Razorpay test keys to the server .env file."
    );
  }

  if (!client) {
    client = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
  }

  return client;
};

export const createRazorpayOrder = async ({ amount, receipt, notes }) => {
  try {
    const razorpay = getRazorpayClient();
    return await razorpay.orders.create({
      amount: Math.round(amount),
      currency: "INR",
      receipt,
      notes,
      // Capture the payment automatically so the order can be confirmed
      // immediately after the signature is verified.
      payment_capture: 1,
    });
  } catch (error) {
    if (error instanceof ApiError) throw error;
    console.error(
      "Razorpay order creation failed:",
      error?.error?.description || error?.message || error
    );
    throw new ApiError(
      502,
      "Could not start the online payment. Please try again in a moment."
    );
  }
};

const safeEqualHex = (expected, received) => {
  if (typeof received !== "string") return false;
  const expectedBuffer = Buffer.from(expected, "utf8");
  const receivedBuffer = Buffer.from(received, "utf8");
  if (expectedBuffer.length !== receivedBuffer.length) return false;
  return crypto.timingSafeEqual(expectedBuffer, receivedBuffer);
};

export const verifyPaymentSignature = ({
  razorpayOrderId,
  razorpayPaymentId,
  razorpaySignature,
}) => {
  if (!process.env.RAZORPAY_KEY_SECRET) return false;
  if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) return false;

  const expected = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest("hex");

  return safeEqualHex(expected, razorpaySignature);
};

export const verifyWebhookSignature = (rawBody, signature) => {
  if (!process.env.RAZORPAY_WEBHOOK_SECRET) return false;
  if (!rawBody || !signature) return false;

  const expected = crypto
    .createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET)
    .update(rawBody)
    .digest("hex");

  return safeEqualHex(expected, signature);
};

export const refundRazorpayPayment = async (paymentId, { amount, notes, receipt, idempotencyKey }) => {
  try {
    const razorpay = getRazorpayClient();
    const params = {
      amount: Math.round(amount),
      notes,
      ...(receipt ? { receipt } : {}),
    };
    if (idempotencyKey) {
      const response = await razorpay.api.rq.post(
        `/v1/payments/${paymentId}/refund`,
        params,
        { headers: { "X-Refund-Idempotency": idempotencyKey } }
      );
      return response.data;
    }
    return await razorpay.payments.refund(paymentId, params);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    console.error(
      "Razorpay refund failed:",
      error?.error?.description || error?.message || error
    );
    throw new ApiError(
      502,
      "The payment could not be refunded. Please retry, or refund it from the Razorpay dashboard."
    );
  }
};

export const fetchRazorpayRefund = async (refundId, paymentId) => {
  try {
    return await getRazorpayClient().refunds.fetch(refundId, { payment_id: paymentId });
  } catch (error) {
    if (error instanceof ApiError) throw error;
    console.error("Razorpay refund lookup failed:", error?.error?.description || error?.message || error);
    throw new ApiError(502, "Could not refresh the refund status. Please retry.");
  }
};
