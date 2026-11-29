import mongoose from "mongoose";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import ReturnRequest from "../models/ReturnRequest.js";
import StockMovement from "../models/StockMovement.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { fetchRazorpayRefund, refundRazorpayPayment } from "../utils/razorpay.js";

const roundMoney = (amount) => Math.round(amount * 100) / 100;
const returnPopulate = (query) => query
  .populate("customer", "name email")
  .populate({ path: "order", select: "status paymentStatus totalAmount createdAt" })
  .populate("reviewedBy receivedBy", "name");

const getReturnRequest = async (id) => {
  const request = await ReturnRequest.findById(id);
  if (!request) throw new ApiError(404, "Return request not found");
  return request;
};

const syncOrderRefundStatus = async (orderId) => {
  const order = await Order.findById(orderId);
  if (!order) return;
  const [totals] = await ReturnRequest.aggregate([
    { $match: { order: new mongoose.Types.ObjectId(orderId), refundStatus: { $in: ["Refunded", "Manual"] } } },
    { $group: { _id: null, amount: { $sum: "$refundAmount" } } },
  ]);
  if ((totals?.amount || 0) >= order.totalAmount) {
    order.paymentStatus = "Refunded";
    order.refundedAt = new Date();
  }
  await order.save();
};

// POST /api/returns/orders/:orderId (customer)
export const createReturnRequest = asyncHandler(async (req, res) => {
  const { type, reason, items } = req.body;
  if (!["Refund", "Exchange"].includes(type)) throw new ApiError(400, "Choose a refund or exchange");
  if (typeof reason !== "string" || reason.trim().length < 5 || reason.trim().length > 500) {
    throw new ApiError(400, "Give a reason between 5 and 500 characters");
  }
  if (!Array.isArray(items) || items.length === 0) throw new ApiError(400, "Select at least one item to return");

  const order = await Order.findById(req.params.orderId);
  if (!order) throw new ApiError(404, "Order not found");
  if (order.customer.toString() !== req.user._id.toString()) throw new ApiError(403, "You can only return items from your own orders");
  if (order.status !== "Delivered" || order.paymentStatus !== "Paid") {
    throw new ApiError(400, "Returns and exchanges are available for delivered, paid orders");
  }

  const activeRequests = await ReturnRequest.find({ order: order._id, status: { $ne: "Rejected" } }).select("items type status refundAmount");
  const requestedByIndex = new Map();
  for (const previous of activeRequests) {
    // A completed exchange replaces the returned units, making those replacement
    // units eligible for a later return or exchange cycle.
    if (previous.type === "Exchange" && previous.status === "Completed") continue;
    for (const line of previous.items) requestedByIndex.set(line.orderItemIndex, (requestedByIndex.get(line.orderItemIndex) || 0) + line.quantity);
  }

  const seen = new Set();
  const returnLines = [];
  const replacementLines = [];
  let refundAmount = 0;
  for (const selection of items) {
    const index = selection.orderItemIndex;
    const quantity = selection.quantity;
    if (!Number.isInteger(index) || index < 0 || index >= order.items.length || !Number.isInteger(quantity) || quantity < 1 || seen.has(index)) {
      throw new ApiError(400, "Return quantities must be valid whole numbers, with each order item listed once");
    }
    seen.add(index);
    const purchased = order.items[index];
    const remaining = purchased.quantity - (requestedByIndex.get(index) || 0);
    if (quantity > remaining) throw new ApiError(400, `Only ${Math.max(remaining, 0)} unit(s) of ${purchased.productName} remain eligible`);
    returnLines.push({ orderItemIndex: index, product: purchased.product, productName: purchased.productName, sku: purchased.sku, quantity, unitPrice: purchased.unitPrice });
    refundAmount += purchased.unitPrice * quantity;
    if (type === "Exchange") {
      const replacementProduct = await Product.findById(purchased.product);
      if (!replacementProduct) throw new ApiError(400, `An exchange is unavailable because ${purchased.productName} is no longer in the catalog`);
      replacementLines.push({ product: replacementProduct._id, productName: purchased.productName, sku: purchased.sku, quantity, unitPrice: purchased.unitPrice });
    }
  }

  const priorRefundTotal = activeRequests.filter((entry) => entry.type === "Refund").reduce((sum, entry) => sum + entry.refundAmount, 0);
  if (type === "Refund" && priorRefundTotal + refundAmount > order.totalAmount + 0.001) {
    throw new ApiError(400, "The remaining order balance cannot cover this refund request");
  }

  const request = await ReturnRequest.create({
    order: order._id,
    customer: req.user._id,
    type,
    reason: reason.trim(),
    items: returnLines,
    exchangeItems: replacementLines,
    refundAmount: type === "Refund" ? roundMoney(refundAmount) : 0,
    refundStatus: type === "Refund" ? "Pending" : "Not Applicable",
  });
  res.status(201).json({ success: true, returnRequest: await returnPopulate(ReturnRequest.findById(request._id)) });
});

// GET /api/returns/order/:orderId (customer owner or staff)
export const getReturnsForOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.orderId).select("customer");
  if (!order) throw new ApiError(404, "Order not found");
  const isStaff = ["admin", "staff"].includes(req.user.role);
  if (!isStaff && order.customer.toString() !== req.user._id.toString()) throw new ApiError(403, "You can only view returns for your own orders");
  const requests = await returnPopulate(ReturnRequest.find({ order: order._id }).sort({ createdAt: -1 }));
  res.json({ success: true, returns: requests });
});

// GET /api/returns (staff/admin)
export const getAllReturns = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status && req.query.status !== "All") filter.status = req.query.status;
  const returns = await returnPopulate(ReturnRequest.find(filter).sort({ createdAt: -1 }).limit(100));
  res.json({ success: true, returns });
});

// PATCH /api/returns/:id/review (staff/admin)
export const reviewReturn = asyncHandler(async (req, res) => {
  const { decision, staffNote = "" } = req.body;
  if (!["Approved", "Rejected"].includes(decision)) throw new ApiError(400, "Choose approve or reject");
  if (typeof staffNote !== "string" || staffNote.length > 500) throw new ApiError(400, "Staff note cannot exceed 500 characters");
  const update = { status: decision, staffNote: staffNote.trim(), reviewedBy: req.user._id, reviewedAt: new Date() };
  if (decision === "Rejected") update.refundStatus = "Not Applicable";
  const request = await ReturnRequest.findOneAndUpdate(
    { _id: req.params.id, status: "Requested" },
    { $set: update },
    { new: true, runValidators: true }
  );
  if (!request) {
    const existing = await getReturnRequest(req.params.id);
    throw new ApiError(409, `This request is already ${existing.status.toLowerCase()}`);
  }
  res.json({ success: true, returnRequest: await returnPopulate(ReturnRequest.findById(request._id)) });
});

// PATCH /api/returns/:id/receive (staff/admin)
export const receiveReturn = asyncHandler(async (req, res) => {
  const inspections = req.body.items;
  if (!Array.isArray(inspections)) throw new ApiError(400, "Record an inspection for each returned item");
  const request = await ReturnRequest.findOneAndUpdate({ _id: req.params.id, status: "Approved" }, { $set: { status: "Receiving" } }, { new: true });
  if (!request) {
    const existing = await getReturnRequest(req.params.id);
    throw new ApiError(409, `Only approved requests can be received (current status: ${existing.status})`);
  }

  const changes = [];
  const movementDocs = [];
  try {
    const inspectionByIndex = new Map();
    for (const inspection of inspections) {
      if (!Number.isInteger(inspection.lineIndex) || inspection.lineIndex < 0 || inspection.lineIndex >= request.items.length || inspectionByIndex.has(inspection.lineIndex) || !["Sellable", "Damaged"].includes(inspection.condition) || typeof inspection.restock !== "boolean" || (inspection.restock && inspection.condition !== "Sellable")) {
        throw new ApiError(400, "Choose a valid condition for each line; damaged items cannot be restocked");
      }
      inspectionByIndex.set(inspection.lineIndex, inspection);
    }
    if (inspectionByIndex.size !== request.items.length) throw new ApiError(400, "Inspect every returned line before receiving it");

    const order = await Order.findById(request.order);
    if (!order) throw new ApiError(404, "Original order not found");

    for (const replacement of request.exchangeItems) {
      const product = await Product.findOneAndUpdate({ _id: replacement.product, quantity: { $gte: replacement.quantity } }, { $inc: { quantity: -replacement.quantity } }, { new: true });
      if (!product) throw new ApiError(400, `Not enough stock for replacement ${replacement.productName}`);
      changes.push({ product, delta: -replacement.quantity, reason: `Replacement for return request on order ${order._id}`, type: "Exchange reservation", before: product.quantity + replacement.quantity });
    }

    request.items.forEach((line, index) => Object.assign(line, {
      condition: inspectionByIndex.get(index).condition,
      restock: inspectionByIndex.get(index).restock,
      inspectionNote: String(inspectionByIndex.get(index).note || "").trim().slice(0, 250),
    }));

    for (const line of request.items) {
      if (!line.restock) continue;
      const product = await Product.findByIdAndUpdate(line.product, { $inc: { quantity: line.quantity } }, { new: true });
      if (!product) throw new ApiError(400, `Product ${line.sku} was deleted and cannot be restocked`);
      changes.push({ product, delta: line.quantity, reason: `Sellable customer return for order ${order._id}`, type: "Customer return", before: product.quantity - line.quantity });
    }

    for (const change of changes) {
      movementDocs.push(await StockMovement.create({
        product: change.product._id,
        productName: change.product.name,
        sku: change.product.sku,
        type: change.type,
        quantityChange: change.delta,
        quantityBefore: change.before,
        quantityAfter: change.before + change.delta,
        reason: change.reason,
        performedBy: req.user._id,
        performedByName: req.user.name,
        order: order._id,
        returnRequest: request._id,
      }));
    }

    request.status = "Received";
    request.receivedBy = req.user._id;
    request.receivedAt = new Date();
    request.staffNote = typeof req.body.staffNote === "string" ? req.body.staffNote.trim().slice(0, 500) : request.staffNote;
    await request.save();
  } catch (error) {
    for (const change of changes) await Product.updateOne({ _id: change.product._id }, { $inc: { quantity: -change.delta } });
    if (movementDocs.length) await StockMovement.deleteMany({ _id: { $in: movementDocs.map((movement) => movement._id) } });
    await ReturnRequest.updateOne({ _id: request._id, status: "Receiving" }, { $set: { status: "Approved" } });
    throw error;
  }

  res.json({ success: true, returnRequest: await returnPopulate(ReturnRequest.findById(request._id)) });
});

const finalizeRefund = async (request, status, refundId = "") => {
  request.refundStatus = status;
  if (refundId) request.razorpayRefundId = refundId;
  if (status === "Refunded" || status === "Manual") {
    request.status = "Completed";
    request.completedAt = new Date();
    request.refundFailureReason = "";
    await request.save();
    await syncOrderRefundStatus(request.order);
  } else {
    await request.save();
  }
};

// POST /api/returns/:id/refund (staff/admin)
export const issueReturnRefund = asyncHandler(async (req, res) => {
  const request = await ReturnRequest.findOneAndUpdate(
    { _id: req.params.id, type: "Refund", status: "Received", refundStatus: { $in: ["Pending", "Failed"] } },
    { $set: { refundStatus: "Processing", refundFailureReason: "" } },
    { new: true }
  );
  if (!request) throw new ApiError(409, "This return is not ready for an online refund");
  const order = await Order.findById(request.order);
  if (!order?.razorpayPaymentId) {
    request.refundStatus = "Pending";
    request.refundFailureReason = "This order has no online payment reference, so Razorpay cannot issue the refund. Issue the refund offline, then record it here using the offline refund reference.";
    await request.save();
    throw new ApiError(400, request.refundFailureReason);
  }

  const reservedOrder = await Order.findOneAndUpdate(
    { _id: order._id, $expr: { $lte: [{ $add: [{ $ifNull: ["$refundReservedAmount", 0] }, request.refundAmount] }, "$totalAmount"] } },
    { $inc: { refundReservedAmount: request.refundAmount } },
    { new: true }
  );
  if (!reservedOrder) {
    request.refundStatus = "Failed";
    request.refundFailureReason = "Other refunds already use the remaining paid balance";
    await request.save();
    throw new ApiError(409, request.refundFailureReason);
  }

  try {
    const refund = await refundRazorpayPayment(order.razorpayPaymentId, {
      amount: Math.round(request.refundAmount * 100),
      receipt: `return-${request._id}`,
      idempotencyKey: `return-${request._id}`,
      notes: { orderId: order._id.toString(), returnRequestId: request._id.toString() },
    });
    request.razorpayRefundId = refund.id;
    if (refund.status === "processed") await finalizeRefund(request, "Refunded", refund.id);
    else if (refund.status === "failed") {
      await Order.updateOne({ _id: order._id }, { $inc: { refundReservedAmount: -request.refundAmount } });
      request.refundFailureReason = "Razorpay reported that the refund failed";
      await finalizeRefund(request, "Failed", refund.id);
    } else {
      request.refundStatus = "Processing";
      await request.save();
    }
  } catch (error) {
    await Order.updateOne({ _id: order._id }, { $inc: { refundReservedAmount: -request.refundAmount } });
    request.refundStatus = "Failed";
    request.refundFailureReason = error.message || "Refund request failed";
    await request.save();
    throw error;
  }
  res.json({ success: true, returnRequest: await returnPopulate(ReturnRequest.findById(request._id)) });
});

// POST /api/returns/:id/manual-refund (staff/admin)
export const recordManualRefund = asyncHandler(async (req, res) => {
  const reference = typeof req.body.reference === "string" ? req.body.reference.trim() : "";
  if (!reference || reference.length > 120) throw new ApiError(400, "Enter the offline refund reference (up to 120 characters)");
  const request = await ReturnRequest.findOneAndUpdate(
    { _id: req.params.id, type: "Refund", status: "Received", refundStatus: { $in: ["Pending", "Failed"] } },
    { $set: { refundStatus: "Manual", manualRefundReference: reference, refundFailureReason: "", staffNote: String(req.body.staffNote || "").trim().slice(0, 500), completedAt: new Date(), status: "Completed" } },
    { new: true }
  );
  if (!request) throw new ApiError(409, "This return is not ready to record a manual refund");
  await syncOrderRefundStatus(request.order);
  res.json({ success: true, returnRequest: await returnPopulate(ReturnRequest.findById(request._id)) });
});

// POST /api/returns/:id/refresh-refund (staff/admin)
export const refreshReturnRefund = asyncHandler(async (req, res) => {
  const request = await ReturnRequest.findOne({ _id: req.params.id, type: "Refund", status: "Received", refundStatus: "Processing" });
  if (!request || !request.razorpayRefundId) throw new ApiError(409, "There is no pending online refund to refresh");
  const order = await Order.findById(request.order);
  if (!order?.razorpayPaymentId) throw new ApiError(400, "The original gateway payment could not be found");
  const refund = await fetchRazorpayRefund(request.razorpayRefundId, order.razorpayPaymentId);
  if (refund.status === "processed") await finalizeRefund(request, "Refunded", refund.id);
  else if (refund.status === "failed") {
    await Order.updateOne({ _id: order._id }, { $inc: { refundReservedAmount: -request.refundAmount } });
    request.refundFailureReason = "Razorpay reported that the refund failed";
    await finalizeRefund(request, "Failed", refund.id);
  }
  res.json({ success: true, returnRequest: await returnPopulate(ReturnRequest.findById(request._id)) });
});

// PATCH /api/returns/:id/complete-exchange (staff/admin)
export const completeExchange = asyncHandler(async (req, res) => {
  const request = await ReturnRequest.findOneAndUpdate(
    { _id: req.params.id, type: "Exchange", status: "Received" },
    { $set: { status: "Completed", completedAt: new Date(), staffNote: String(req.body.staffNote || "").trim().slice(0, 500) } },
    { new: true }
  );
  if (!request) throw new ApiError(409, "Only received exchanges can be marked fulfilled");
  res.json({ success: true, returnRequest: await returnPopulate(ReturnRequest.findById(request._id)) });
});

export const handleReturnRefundWebhook = async (event) => {
  const refund = event?.payload?.refund?.entity;
  if (!refund?.id || !["refund.processed", "refund.failed"].includes(event.event)) return false;
  const request = await ReturnRequest.findOne({ razorpayRefundId: refund.id });
  if (!request || request.refundStatus !== "Processing") return true;
  if (event.event === "refund.processed") await finalizeRefund(request, "Refunded", refund.id);
  else {
    await Order.updateOne({ _id: request.order }, { $inc: { refundReservedAmount: -request.refundAmount } });
    request.refundFailureReason = "Razorpay reported that the refund failed";
    await finalizeRefund(request, "Failed", refund.id);
  }
  return true;
};
