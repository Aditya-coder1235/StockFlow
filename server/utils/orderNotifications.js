import mongoose from "mongoose";
import Notification from "../models/Notification.js";

const orderStatusCopy = {
  Pending: ["Order placed", "Your order was placed and is waiting for payment."],
  Confirmed: ["Order confirmed", "Your payment was confirmed and the store accepted your order."],
  Processing: ["Order being prepared", "The store is preparing your order."],
  Shipped: ["Order shipped", "Your order has been marked as shipped."],
  Delivered: ["Order delivered", "Your order has been marked as delivered."],
  Cancelled: ["Order cancelled", "Your order has been cancelled."],
};

export const notifyCustomerOrderUpdate = async (order, { title, message } = {}) => {
  const copy = orderStatusCopy[order.status] || ["Order updated", `Your order status is now ${order.status}.`];
  try {
    await Notification.create({
      recipient: order.customer,
      key: `customer-order:${order._id}:${new mongoose.Types.ObjectId()}`,
      type: "order_update",
      title: title || copy[0],
      message: message || `${copy[1]} Order #${String(order._id).slice(-8).toUpperCase()}.`,
      href: `/orders/${order._id}`,
      severity: "info",
      active: true,
      readAt: null,
    });
  } catch (error) {
    // Notification failure must not block checkout or an order status change.
    console.error(`Could not create customer order notification for ${order._id}:`, error.message);
  }
};
