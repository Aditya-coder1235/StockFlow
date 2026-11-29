import mongoose from "mongoose";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import StockMovement from "../models/StockMovement.js";
import ReturnRequest from "../models/ReturnRequest.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { ORDER_STATUSES } from "../utils/constants.js";
import { notifyCustomerOrderUpdate } from "../utils/orderNotifications.js";
import {
  createRazorpayOrder,
  isRazorpayConfigured,
  refundRazorpayPayment,
  verifyPaymentSignature,
} from "../utils/razorpay.js";

const PAYMENT_WINDOW_MINUTES = 15;

const roundMoney = (value) => Math.round(value * 100) / 100;

/**
 * If the same product is sent twice, combine it into one item.
 * Example: [{product: A, quantity: 2}, {product: A, quantity: 1}]
 * becomes [{product: A, quantity: 3}].
 */
const mergeItems = (items) => {
  const merged = new Map();

  for (const item of items) {
    const quantity = Number(item.quantity);
    if (!item.product || !mongoose.isValidObjectId(item.product)) {
      throw new ApiError(400, "One of the product IDs is invalid");
    }
    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new ApiError(400, "Each item must have a quantity of at least 1");
    }

    const key = item.product.toString();
    merged.set(key, (merged.get(key) || 0) + quantity);
  }

  return Array.from(merged.entries()).map(([product, quantity]) => ({
    product,
    quantity,
  }));
};

// Adds stock back. Used when an order fails or is cancelled.
const restoreStock = async (items, { actor = null, actorName = "System", order = null, reason = "Order stock released" } = {}) => {
  for (const item of items) {
    const product = await Product.findById(item.product);
    if (!product) continue;
    const before = product.quantity;
    product.quantity += item.quantity;
    await product.save();
    await StockMovement.create({ product: product._id, productName: product.name, sku: product.sku, type: "Order cancellation", quantityChange: item.quantity, quantityBefore: before, quantityAfter: product.quantity, reason, performedBy: actor, performedByName: actorName, order });
  }
};

/**
 * Reduces stock one item at a time with a conditional update:
 * "decrease quantity only if quantity >= requested amount".
 * That single operation is atomic and prevents overselling.
 * If a later item fails, previously reduced stock is restored.
 */
const reduceStock = async (orderItems, { actor = null, actorName = "System", order = null } = {}) => {
  const reducedItems = [];

  for (const item of orderItems) {
    const updatedProduct = await Product.findOneAndUpdate(
      { _id: item.product, quantity: { $gte: item.quantity } },
      { $inc: { quantity: -item.quantity } },
      { new: true }
    );

    if (!updatedProduct) {
      await restoreStock(reducedItems, { actor, actorName, order, reason: "Order stock reservation rolled back" });
      throw new ApiError(
        400,
        `"${item.productName}" does not have enough stock anymore. Please refresh your cart.`
      );
    }

    await StockMovement.create({ product: updatedProduct._id, productName: updatedProduct.name, sku: updatedProduct.sku, type: "Sale reservation", quantityChange: -item.quantity, quantityBefore: updatedProduct.quantity + item.quantity, quantityAfter: updatedProduct.quantity, reason: "Stock reserved for customer order", performedBy: actor, performedByName: actorName, order });

    reducedItems.push({ product: item.product, quantity: item.quantity });
  }

  return reducedItems;
};

const populateOrder = (order) =>
  order.populate([
    { path: "customer", select: "name email" },
    { path: "items.product", select: "name imageUrl sku" },
  ]);

// POST /api/orders  (customer)
// Creates the local order, reserves stock and creates a Razorpay order.
export const createOrder = asyncHandler(async (req, res) => {
  if (!isRazorpayConfigured()) {
    throw new ApiError(
      503,
      "Online payment is not configured. Add Razorpay test keys to the server .env file."
    );
  }

  const { items } = req.body;

  if (!Array.isArray(items) || items.length === 0) {
    throw new ApiError(400, "Your cart is empty");
  }

  const requestedItems = mergeItems(items);

  const products = await Product.find({
    _id: { $in: requestedItems.map((item) => item.product) },
  });

  const productMap = new Map(products.map((product) => [product._id.toString(), product]));

  // Build order items using prices from the database, never from the browser.
  const orderItems = [];
  let totalAmount = 0;

  for (const item of requestedItems) {
    const product = productMap.get(item.product);

    if (!product) {
      throw new ApiError(400, "One of the products is no longer available");
    }
    if (product.quantity < item.quantity) {
      throw new ApiError(
        400,
        `Only ${product.quantity} unit(s) of "${product.name}" are available`
      );
    }

    orderItems.push({
      product: product._id,
      productName: product.name,
      sku: product.sku,
      quantity: item.quantity,
      unitPrice: product.price,
    });

    totalAmount += product.price * item.quantity;
  }

  totalAmount = roundMoney(totalAmount);

  // Reserve stock before sending the customer to Razorpay.
  const reducedItems = await reduceStock(orderItems, { actor: req.user._id, actorName: req.user.name });

  let order;
  try {
    order = await Order.create({
      customer: req.user._id,
      items: orderItems,
      totalAmount,
      status: "Pending",
      paymentStatus: "Pending",
      paymentExpiresAt: new Date(Date.now() + PAYMENT_WINDOW_MINUTES * 60 * 1000),
    });
  } catch (error) {
    await restoreStock(reducedItems, { actor: req.user._id, actorName: req.user.name, order: order?._id, reason: "Checkout setup failed; reserved stock released" });
    throw error;
  }

  let razorpayOrder;
  try {
    razorpayOrder = await createRazorpayOrder({
      amount: Math.round(totalAmount * 100),
      receipt: order._id.toString(),
      notes: {
        orderId: order._id.toString(),
        customerId: req.user._id.toString(),
      },
    });

    order.razorpayOrderId = razorpayOrder.id;
    await order.save();
  } catch (error) {
    // The payment could not be started, so release the reserved stock.
    await restoreStock(reducedItems, { actor: req.user._id, actorName: req.user.name, order: order._id, reason: "Payment setup failed; reserved stock released" });
    await Order.deleteOne({ _id: order._id });
    throw error;
  }

  await notifyCustomerOrderUpdate(order);
  await populateOrder(order);

  res.status(201).json({
    success: true,
    message: "Order created. Complete the payment to confirm it.",
    order,
    payment: {
      keyId: process.env.RAZORPAY_KEY_ID,
      razorpayOrderId: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      testMode: String(process.env.RAZORPAY_KEY_ID).startsWith("rzp_test_"),
    },
  });
});

// POST /api/orders/:id/payment/verify  (customer owner)
export const verifyOrderPayment = asyncHandler(async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    throw new ApiError(400, "Payment details are incomplete");
  }

  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new ApiError(404, "Order not found");
  }

  if (order.customer.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "You can only pay for your own orders");
  }

  if (order.status === "Cancelled") {
    throw new ApiError(400, "This order has already been cancelled");
  }

  if (order.paymentStatus === "Refunded") {
    throw new ApiError(400, "This order has already been refunded");
  }

  // Safe to call more than once, for example after a browser retry.
  if (order.paymentStatus === "Paid") {
    await populateOrder(order);
    return res.json({
      success: true,
      message: "Payment was already verified",
      order,
    });
  }

  if (!order.razorpayOrderId || order.razorpayOrderId !== razorpay_order_id) {
    throw new ApiError(400, "This payment does not belong to the order");
  }

  const isValid = verifyPaymentSignature({
    razorpayOrderId: razorpay_order_id,
    razorpayPaymentId: razorpay_payment_id,
    razorpaySignature: razorpay_signature,
  });

  if (!isValid) {
    order.paymentStatus = "Failed";
    order.paymentFailureReason = "Payment signature verification failed";
    await order.save();
    throw new ApiError(
      400,
      "Payment verification failed. No payment was confirmed for this order."
    );
  }

  order.paymentStatus = "Paid";
  order.razorpayPaymentId = razorpay_payment_id;
  order.razorpaySignature = razorpay_signature;
  order.paidAt = new Date();
  order.paymentExpiresAt = null;
  order.paymentFailureReason = "";
  if (order.status === "Pending") {
    order.status = "Confirmed";
  }

  await order.save();
  await notifyCustomerOrderUpdate(order, {
    title: "Payment received",
    message: `Payment was confirmed for order #${order._id.toString().slice(-8).toUpperCase()}. The store is preparing your order.`,
  });
  await populateOrder(order);

  res.json({
    success: true,
    message: "Payment successful",
    order,
  });
});

// POST /api/orders/:id/payment/cancel  (customer owner)
// Used when the customer closes Razorpay without paying.
export const cancelUnpaidOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new ApiError(404, "Order not found");
  }

  if (order.customer.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "You can only cancel your own orders");
  }

  if (order.status === "Cancelled") {
    await populateOrder(order);
    return res.json({
      success: true,
      message: "Order is already cancelled",
      order,
    });
  }

  if (order.status === "Delivered") {
    throw new ApiError(400, "Delivered orders cannot be cancelled");
  }

  if (order.paymentStatus === "Paid") {
    throw new ApiError(
      400,
      "This order is already paid. Please contact the shop to cancel and refund it."
    );
  }

  await restoreStock(order.items, { actor: req.user._id, actorName: req.user.name, order: order._id, reason: "Unpaid customer order cancelled" });

  order.status = "Cancelled";
  if (order.paymentStatus === "Pending") {
    order.paymentStatus = "Failed";
  }
  order.paymentExpiresAt = null;
  order.paymentFailureReason = "Payment cancelled before completion";
  await order.save();
  await notifyCustomerOrderUpdate(order);
  await populateOrder(order);

  res.json({
    success: true,
    message: "Unpaid order cancelled and stock released",
    order,
  });
});

// GET /api/orders/my-orders  (customer)
export const getMyOrders = asyncHandler(async (req, res) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);

  const filter = { customer: req.user._id };
  if (req.query.status && req.query.status !== "All") {
    filter.status = req.query.status;
  }

  const [orders, total, pendingOrders, deliveredOrders, spentResult] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Order.countDocuments(filter),
    Order.countDocuments({ customer: req.user._id, status: "Pending" }),
    Order.countDocuments({ customer: req.user._id, status: "Delivered" }),
    Order.aggregate([
      {
        $match: {
          customer: new mongoose.Types.ObjectId(req.user._id),
          status: { $ne: "Cancelled" },
          paymentStatus: { $in: ["Paid", "Not Required"] },
        },
      },
      { $group: { _id: null, totalSpent: { $sum: "$totalAmount" } } },
    ]),
  ]);

  const returnRequests = orders.length
    ? await ReturnRequest.find({ order: { $in: orders.map((order) => order._id) } })
        .select("order type status refundStatus createdAt")
        .sort({ createdAt: -1 })
        .lean()
    : [];
  const returnsByOrder = new Map();
  for (const request of returnRequests) {
    const key = request.order.toString();
    if (!returnsByOrder.has(key)) returnsByOrder.set(key, []);
    returnsByOrder.get(key).push({ type: request.type, status: request.status, refundStatus: request.refundStatus });
  }
  const ordersWithReturns = orders.map((order) => ({
    ...order.toObject(),
    returnRequests: returnsByOrder.get(order._id.toString()) || [],
  }));

  res.json({
    success: true,
    orders: ordersWithReturns,
    stats: {
      totalOrders: await Order.countDocuments({ customer: req.user._id }),
      pendingOrders,
      deliveredOrders,
      totalSpent: roundMoney(spentResult[0]?.totalSpent || 0),
    },
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  });
});

// GET /api/orders  (staff/admin)
export const getOrders = asyncHandler(async (req, res) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);

  const filter = {};
  if (req.query.status && req.query.status !== "All") {
    if (!ORDER_STATUSES.includes(req.query.status)) {
      throw new ApiError(400, "Invalid order status filter");
    }
    filter.status = req.query.status;
  }

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate("customer", "name email")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Order.countDocuments(filter),
  ]);

  res.json({
    success: true,
    orders,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  });
});

// GET /api/orders/:id  (owner, staff, admin)
export const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate("customer", "name email")
    .populate("items.product", "name imageUrl sku");

  if (!order) {
    throw new ApiError(404, "Order not found");
  }

  const customerId = order.customer?._id?.toString() || order.customer?.toString();
  const isOwner = customerId === req.user._id.toString();
  const isStaff = req.user.role === "admin" || req.user.role === "staff";

  if (!isOwner && !isStaff) {
    throw new ApiError(403, "You can only view your own orders");
  }

  res.json({ success: true, order });
});

// PATCH /api/orders/:id/status  (staff/admin)
export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;

  if (!ORDER_STATUSES.includes(status)) {
    throw new ApiError(400, "Invalid order status");
  }

  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new ApiError(404, "Order not found");
  }

  if (order.status === status) {
    return res.json({ success: true, message: "Status unchanged", order });
  }

  if (order.status === "Cancelled") {
    throw new ApiError(400, "A cancelled order cannot be reopened");
  }

  if (
    status !== "Cancelled" &&
    (order.paymentStatus === "Pending" || order.paymentStatus === "Failed")
  ) {
    throw new ApiError(
      400,
      "This order has not been paid. Wait for payment or cancel the order."
    );
  }

  if (status === "Cancelled") {
    if (order.status === "Delivered") {
      throw new ApiError(400, "Delivered orders cannot be cancelled");
    }

    // Refund a real Razorpay payment before releasing stock. Seeded demo
    // orders have no Razorpay payment id, so they are marked refunded directly.
    if (order.paymentStatus === "Paid") {
      if (order.razorpayPaymentId) {
        const refund = await refundRazorpayPayment(order.razorpayPaymentId, {
          amount: Math.round(order.totalAmount * 100),
          notes: { orderId: order._id.toString(), reason: "Order cancelled" },
        });
        order.razorpayRefundId = refund.id;
      }
      order.paymentStatus = "Refunded";
      order.refundedAt = new Date();
    } else if (order.paymentStatus === "Pending") {
      order.paymentStatus = "Failed";
      order.paymentFailureReason = "Order cancelled before payment";
    }

    // Cancelling returns the items to stock.
    await restoreStock(order.items, { actor: req.user._id, actorName: req.user.name, order: order._id, reason: "Order cancelled; stock returned" });
  }

  order.status = status;
  await order.save();
  await notifyCustomerOrderUpdate(order);
  await order.populate("customer", "name email");

  const refunded = status === "Cancelled" && order.paymentStatus === "Refunded";

  res.json({
    success: true,
    message: refunded
      ? "Order cancelled and payment refunded"
      : `Order status updated to ${status}`,
    order,
  });
});

/**
 * Cancels unpaid orders whose 15-minute payment window has passed.
 * This prevents abandoned checkouts from holding stock forever.
 */
export const expireUnpaidOrders = async () => {
  const expired = await Order.find({
    status: "Pending",
    paymentStatus: { $in: ["Pending", "Failed"] },
    paymentExpiresAt: { $lt: new Date() },
  });

  let count = 0;

  for (const order of expired) {
    const claimed = await Order.findOneAndUpdate(
      {
        _id: order._id,
        status: "Pending",
        paymentStatus: { $in: ["Pending", "Failed"] },
      },
      {
        $set: {
          status: "Cancelled",
          paymentStatus: "Failed",
          paymentFailureReason: "Payment window expired",
          paymentExpiresAt: null,
        },
      },
      { new: true }
    );

    if (!claimed) continue;

    try {
      await restoreStock(claimed.items, { order: claimed._id, reason: "Unpaid order expired; stock released" });
      count += 1;
    } catch (error) {
      console.error(`Could not restore stock for expired order ${claimed._id}:`, error);
    }
    await notifyCustomerOrderUpdate(claimed);
  }

  if (count > 0) {
    console.log(`Expired ${count} unpaid order(s) and released their stock.`);
  }

  return count;
};
