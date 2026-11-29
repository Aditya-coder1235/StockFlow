import Order from "../models/Order.js";
import Notification from "../models/Notification.js";
import Product from "../models/Product.js";
import PurchaseOrder from "../models/PurchaseOrder.js";
import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";

const buildCurrentAlerts = async () => {
  const [products, purchaseOrders, orders] = await Promise.all([
    Product.find({ $expr: { $lte: ["$quantity", "$lowStockThreshold"] } }).select("name sku quantity lowStockThreshold"),
    PurchaseOrder.find({ status: { $in: ["Ordered", "Partially Received"] } }).populate("supplier", "name").limit(500),
    Order.find({ status: { $in: ["Confirmed", "Processing", "Shipped"] }, paymentStatus: { $in: ["Paid", "Not Required"] } })
      .populate("customer", "name")
      .sort({ createdAt: -1 })
      .limit(200),
  ]);

  const alerts = [];
  for (const product of products) {
    const out = product.quantity === 0;
    alerts.push({
      key: `stock:${product._id}`,
      type: "low_stock",
      title: out ? "Product out of stock" : "Product low on stock",
      message: `${product.name} (${product.sku}) has ${product.quantity} unit(s); warning threshold is ${product.lowStockThreshold}.`,
      href: "/admin/inventory",
      severity: out ? "critical" : "warning",
    });
  }

  for (const purchaseOrder of purchaseOrders) {
    const unitsRemaining = purchaseOrder.items.reduce((sum, item) => sum + item.quantity - item.receivedQuantity, 0);
    if (unitsRemaining <= 0) continue;
    const overdue = purchaseOrder.expectedAt && purchaseOrder.expectedAt < new Date();
    alerts.push({
      key: `purchase-order:${purchaseOrder._id}`,
      type: "purchase_order",
      title: overdue ? "Purchase order overdue" : "Purchase order awaiting receipt",
      message: `${purchaseOrder.number} from ${purchaseOrder.supplier?.name || "supplier"} has ${unitsRemaining} unit(s) remaining.`,
      href: "/admin/suppliers",
      severity: overdue ? "warning" : "info",
    });
  }

  for (const order of orders) {
    const action = {
      Confirmed: ["Order ready to process", "A paid order is awaiting processing."],
      Processing: ["Order ready to ship", "An order in processing is awaiting shipment."],
      Shipped: ["Order awaiting delivery update", "A shipped order is awaiting delivery confirmation."],
    }[order.status];
    if (!action) continue;
    alerts.push({
      key: `order:${order._id}:${order.status}`,
      type: "order_action",
      title: action[0],
      message: `${action[1]} ${order.customer?.name ? `Customer: ${order.customer.name}.` : ""}`,
      href: `/admin/orders/${order._id}`,
      severity: order.status === "Confirmed" ? "warning" : "info",
    });
  }
  return alerts;
};

const syncRecipientAlerts = async (recipient, alerts) => {
  const keys = alerts.map((alert) => alert.key);
  const existing = keys.length
    ? await Notification.find({ recipient, key: { $in: keys } }).select("key active type title message href severity")
    : [];
  const existingByKey = new Map(existing.map((item) => [item.key, item]));

  if (alerts.length) {
    const operations = alerts.flatMap((alert) => {
      const prior = existingByKey.get(alert.key);
      const { key, ...values } = alert;
      const changed = !prior || Object.keys(values).some((field) => String(prior[field] ?? "") !== String(values[field] ?? ""));
      if (prior?.active && !changed) return [];
      const set = { ...values, active: true, readAt: null };
      return {
        updateOne: {
          filter: { recipient, key },
          update: { $set: set, $setOnInsert: { recipient, key } },
          upsert: true,
        },
      };
    });
    if (operations.length) await Notification.bulkWrite(operations, { ordered: false });
  }

  await Notification.updateMany(
    { recipient, active: true, ...(keys.length ? { key: { $nin: keys } } : {}) },
    { $set: { active: false } }
  );
};

// GET /api/notifications (staff/admin)
export const getNotifications = asyncHandler(async (req, res) => {
  if (["admin", "staff"].includes(req.user.role)) {
    const alerts = await buildCurrentAlerts();
    const recipients = await User.find({ role: { $in: ["admin", "staff"] } }).select("_id");
    await Promise.all(recipients.map((recipient) => syncRecipientAlerts(recipient._id, alerts)));
  }

  const filter = { recipient: req.user._id, active: true };
  const [notifications, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ readAt: 1, updatedAt: -1 }).limit(100),
    Notification.countDocuments({ ...filter, readAt: null }),
  ]);
  res.json({ success: true, notifications, unreadCount });
});

// PATCH /api/notifications/read-all (staff/admin)
export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ recipient: req.user._id, active: true, readAt: null }, { $set: { readAt: new Date() } });
  res.json({ success: true, message: "Notifications marked as read" });
});

// PATCH /api/notifications/:id/read (staff/admin)
export const markNotificationRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, recipient: req.user._id, active: true },
    { $set: { readAt: new Date() } },
    { new: true }
  );
  if (!notification) throw new ApiError(404, "Notification not found");
  res.json({ success: true, notification });
});
