import Supplier from "../models/Supplier.js";
import PurchaseOrder from "../models/PurchaseOrder.js";
import Product from "../models/Product.js";
import StockMovement from "../models/StockMovement.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";

export const listSuppliers = asyncHandler(async (req, res) => {
  res.json({ success: true, suppliers: await Supplier.find().sort({ name: 1 }) });
});

export const createSupplier = asyncHandler(async (req, res) => {
  const { name, email = "", phone = "", address = "", notes = "" } = req.body;
  if (!name?.trim()) throw new ApiError(400, "Supplier name is required");
  const supplier = await Supplier.create({ name, email, phone, address, notes });
  res.status(201).json({ success: true, supplier });
});

export const updateSupplier = asyncHandler(async (req, res) => {
  const supplier = await Supplier.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!supplier) throw new ApiError(404, "Supplier not found");
  res.json({ success: true, supplier });
});

export const listPurchaseOrders = asyncHandler(async (req, res) => {
  const purchaseOrders = await PurchaseOrder.find().populate("supplier", "name").populate("createdBy", "name").sort({ createdAt: -1 });
  res.json({ success: true, purchaseOrders });
});

export const createPurchaseOrder = asyncHandler(async (req, res) => {
  const { supplier, items, notes = "", expectedAt = null } = req.body;
  if (!Array.isArray(items) || items.length === 0) throw new ApiError(400, "Add at least one product");
  const supplierDoc = await Supplier.findById(supplier);
  if (!supplierDoc || !supplierDoc.active) throw new ApiError(400, "Choose an active supplier");
  const normalized = [];
  for (const item of items) {
    if (!Number.isInteger(item.quantity) || item.quantity < 1 || !Number.isFinite(item.unitCost ?? 0) || (item.unitCost ?? 0) < 0) throw new ApiError(400, "Each item needs a valid quantity and unit cost");
    const product = await Product.findById(item.product);
    if (!product) throw new ApiError(400, "A selected product no longer exists");
    normalized.push({ product: product._id, productName: product.name, sku: product.sku, quantity: item.quantity, unitCost: item.unitCost ?? 0 });
  }
  const number = `PO-${Date.now().toString().slice(-9)}`;
  const purchaseOrder = await PurchaseOrder.create({ number, supplier, items: normalized, notes, expectedAt: expectedAt || null, createdBy: req.user._id });
  res.status(201).json({ success: true, purchaseOrder: await purchaseOrder.populate([{ path: "supplier", select: "name" }, { path: "createdBy", select: "name" }]) });
});

export const receivePurchaseOrder = asyncHandler(async (req, res) => {
  const po = await PurchaseOrder.findById(req.params.id);
  if (!po) throw new ApiError(404, "Purchase order not found");
  if (["Cancelled", "Received"].includes(po.status)) throw new ApiError(400, "This purchase order cannot receive more stock");
  const received = req.body.items;
  if (!Array.isArray(received) || !received.length) throw new ApiError(400, "Enter received quantities");
  for (const entry of received) {
    const line = po.items.id(entry.itemId);
    const amount = entry.quantity;
    if (!line || !Number.isInteger(amount) || amount < 0 || amount > line.quantity - line.receivedQuantity) throw new ApiError(400, "Received quantity must be a whole number within the remaining order quantity");
    if (!amount) continue;
    const product = await Product.findById(line.product);
    if (!product) throw new ApiError(400, `Product ${line.sku} no longer exists`);
    const before = product.quantity;
    product.quantity += amount;
    await product.save();
    line.receivedQuantity += amount;
    await StockMovement.create({ product: product._id, productName: product.name, sku: product.sku, type: "Purchase receipt", quantityChange: amount, quantityBefore: before, quantityAfter: product.quantity, reason: `Received against ${po.number}`, performedBy: req.user._id, performedByName: req.user.name, purchaseOrder: po._id });
  }
  const complete = po.items.every((line) => line.receivedQuantity === line.quantity);
  const anyReceived = po.items.some((line) => line.receivedQuantity > 0);
  po.status = complete ? "Received" : anyReceived ? "Partially Received" : "Ordered";
  await po.save();
  res.json({ success: true, purchaseOrder: await po.populate([{ path: "supplier", select: "name" }, { path: "createdBy", select: "name" }]) });
});

export const cancelPurchaseOrder = asyncHandler(async (req, res) => {
  const po = await PurchaseOrder.findById(req.params.id);
  if (!po) throw new ApiError(404, "Purchase order not found");
  if (po.items.some((line) => line.receivedQuantity > 0)) throw new ApiError(400, "A purchase order with received stock cannot be cancelled");
  po.status = "Cancelled";
  await po.save();
  res.json({ success: true, purchaseOrder: po });
});
