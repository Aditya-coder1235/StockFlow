import Order from "../models/Order.js";
import { handleReturnRefundWebhook } from "./returnController.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import {
  isRazorpayConfigured,
  refundRazorpayPayment,
  verifyWebhookSignature,
} from "../utils/razorpay.js";

// GET /api/payments/config  (public)
// The key id is public. The secret never leaves the server.
export const getPaymentConfig = (req, res) => {
  const enabled = isRazorpayConfigured();
  const keyId = process.env.RAZORPAY_KEY_ID || null;

  res.json({
    success: true,
    enabled,
    keyId,
    testMode: Boolean(keyId && keyId.startsWith("rzp_test_")),
    webhookConfigured: Boolean(process.env.RAZORPAY_WEBHOOK_SECRET),
  });
};

// POST /api/payments/webhook  (public, called by Razorpay)
export const razorpayWebhook = asyncHandler(async (req, res) => {
  if (!process.env.RAZORPAY_WEBHOOK_SECRET) {
    throw new ApiError(
      503,
      "Razorpay webhook secret is not configured on this server."
    );
  }

  const signature = req.headers["x-razorpay-signature"];

  if (!verifyWebhookSignature(req.rawBody, signature)) {
    throw new ApiError(400, "Invalid Razorpay webhook signature");
  }

  const event = req.body;
  if (await handleReturnRefundWebhook(event)) {
    return res.json({ success: true });
  }
  const payment = event?.payload?.payment?.entity;
  const razorpayOrderId =
    payment?.order_id || event?.payload?.order?.entity?.id;

  if (!razorpayOrderId) {
    return res.json({ success: true, message: "No order id in webhook payload" });
  }

  const order = await Order.findOne({ razorpayOrderId });
  if (!order) {
    return res.json({ success: true, message: "Order not found for this payment" });
  }

  if (event.event === "payment.captured" || event.event === "order.paid") {
    if (order.paymentStatus === "Refunded") {
      return res.json({ success: true });
    }

    // The local order may have expired or been cancelled while Razorpay was
    // still processing. Never keep a late payment silently: refund it.
    if (order.status === "Cancelled") {
      if (payment?.id) {
        order.razorpayPaymentId = payment.id;
        order.paymentStatus = "Paid";
        order.paymentFailureReason =
          "Late payment received for a cancelled order; refund required";
        await order.save();

        try {
          const refund = await refundRazorpayPayment(payment.id, {
            amount: Math.round(order.totalAmount * 100),
            notes: {
              orderId: order._id.toString(),
              reason: "Late payment for cancelled order",
            },
          });
          order.paymentStatus = "Refunded";
          order.razorpayRefundId = refund.id;
          order.refundedAt = new Date();
          order.paymentFailureReason = "";
          await order.save();
          console.warn(
            `Refunded late payment ${payment.id} for cancelled order ${order._id}`
          );
        } catch (error) {
          console.error(
            `Late payment ${payment.id} for cancelled order ${order._id} could not be refunded:`,
            error?.message || error
          );
        }
      }
      return res.json({ success: true });
    }

    if (order.paymentStatus !== "Paid") {
      order.paymentStatus = "Paid";
      order.razorpayPaymentId = payment?.id || order.razorpayPaymentId;
      order.paidAt = payment?.created_at
        ? new Date(payment.created_at * 1000)
        : new Date();
      order.paymentExpiresAt = null;
      order.paymentFailureReason = "";
      if (order.status === "Pending") {
        order.status = "Confirmed";
      }
      await order.save();
    }
  } else if (event.event === "payment.failed") {
    if (order.paymentStatus === "Pending") {
      order.paymentStatus = "Failed";
      order.paymentFailureReason =
        payment?.error_description || "Payment failed at the payment gateway";
      await order.save();
    }
  }

  res.json({ success: true });
});
