import mongoose from "mongoose";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { ORDER_STATUSES } from "../utils/constants.js";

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
const restoreStock = async (items) => {
  await Promise.all(
    items.map((item) =>
      Product.updateOne({ _id: item.product }, { $inc: { quantity: item.quantity } })
    )
  );
};

// POST /api/orders  (customer)
export const createOrder = asyncHandler(async (req, res) => {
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

  /*
   * Stock reduction:
   * MongoDB running as a standalone server does not support transactions,
   * so we reduce stock one item at a time with a conditional update:
   *   "decrease quantity only if quantity >= requested amount".
   * That single operation is atomic and prevents overselling.
   * If a later item fails, we add back the stock we already reduced.
   *
   * Limitation: a server crash between two updates could leave stock partly
   * reduced. For a production system, use a replica set and transactions.
   */
  const reducedItems = [];

  for (const item of orderItems) {
    const updatedProduct = await Product.findOneAndUpdate(
      { _id: item.product, quantity: { $gte: item.quantity } },
      { $inc: { quantity: -item.quantity } },
      { new: true }
    );

    if (!updatedProduct) {
      await restoreStock(reducedItems);
      throw new ApiError(
        400,
        `"${item.productName}" does not have enough stock anymore. Please refresh your cart.`
      );
    }

    reducedItems.push({ product: item.product, quantity: item.quantity });
  }

  let order;
  try {
    order = await Order.create({
      customer: req.user._id,
      items: orderItems,
      totalAmount,
      status: "Pending",
    });
  } catch (error) {
    // The order was not saved, so give the stock back.
    await restoreStock(reducedItems);
    throw error;
  }

  await order.populate("customer", "name email");

  res.status(201).json({
    success: true,
    message: "Order placed successfully",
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
      { $match: { customer: new mongoose.Types.ObjectId(req.user._id), status: { $ne: "Cancelled" } } },
      { $group: { _id: null, totalSpent: { $sum: "$totalAmount" } } },
    ]),
  ]);

  res.json({
    success: true,
    orders,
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

  const isOwner = order.customer._id.toString() === req.user._id.toString();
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

  if (status === "Cancelled") {
    if (order.status === "Delivered") {
      throw new ApiError(400, "Delivered orders cannot be cancelled");
    }
    // Cancelling returns the items to stock.
    await restoreStock(order.items);
  }

  order.status = status;
  await order.save();
  await order.populate("customer", "name email");

  res.json({
    success: true,
    message: `Order status updated to ${status}`,
    order,
  });
});
