import mongoose from "mongoose";
import Supplier from "../models/Supplier.js";
import PurchaseOrder from "../models/PurchaseOrder.js";
import Product from "../models/Product.js";
import StockMovement from "../models/StockMovement.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";

const validEmail = (value) => !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

export const listSuppliers = asyncHandler(async (req, res) => {
  res.json({ success: true, suppliers: await Supplier.find().sort({ name: 1 }) });
});

export const createSupplier = asyncHandler(async (req, res) => {
  const { name, email = "", phone = "", address = "", notes = "" } = req.body;
  if (typeof name !== "string" || !name.trim()) throw new ApiError(400, "Supplier name is required");
  if (typeof email !== "string" || !validEmail(email.trim())) throw new ApiError(400, "Enter a valid supplier email address");
  if (![phone, address, notes].every((value) => typeof value === "string")) throw new ApiError(400, "Supplier contact fields must be text");
  if (name.trim().length > 120 || email.trim().length > 254 || phone.trim().length > 30 || address.trim().length > 300 || notes.trim().length > 500) throw new ApiError(400, "Supplier details exceed the allowed length");
  const supplier = await Supplier.create({ name: name.trim(), email: email.trim(), phone: phone.trim(), address: address.trim(), notes: notes.trim() });
  res.status(201).json({ success: true, supplier });
});

export const updateSupplier = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(400, "Invalid supplier ID");
  const updates = {};
  for (const field of ["name", "email", "phone", "address", "notes", "active"]) {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  }
  if (!Object.keys(updates).length) throw new ApiError(400, "Provide supplier fields to update");
  if (updates.name !== undefined && (typeof updates.name !== "string" || !updates.name.trim() || updates.name.trim().length > 120)) throw new ApiError(400, "Enter a supplier name up to 120 characters");
  if (updates.email !== undefined && (typeof updates.email !== "string" || updates.email.trim().length > 254 || !validEmail(updates.email.trim()))) throw new ApiError(400, "Enter a valid supplier email address");
  for (const field of ["phone", "address", "notes"]) {
    if (updates[field] !== undefined && typeof updates[field] !== "string") throw new ApiError(400, `Supplier ${field} must be text`);
  }
  if (updates.phone?.length > 30 || updates.address?.length > 300 || updates.notes?.length > 500) throw new ApiError(400, "Supplier details exceed the allowed length");
  if (updates.active !== undefined && typeof updates.active !== "boolean") throw new ApiError(400, "Supplier active must be true or false");
  if (updates.name !== undefined) updates.name = updates.name.trim();
  if (updates.email !== undefined) updates.email = updates.email.trim();
  for (const field of ["phone", "address", "notes"]) if (updates[field] !== undefined) updates[field] = updates[field].trim();
  const supplier = await Supplier.findByIdAndUpdate(req.params.id, { $set: updates }, { new: true, runValidators: true });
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
  if (items.length > 100) throw new ApiError(400, "A purchase order can contain at most 100 product lines");
  if (typeof notes !== "string" || notes.trim().length > 500) throw new ApiError(400, "Purchase order notes must be 500 characters or fewer");
  if (expectedAt !== null && (!Number.isFinite(new Date(expectedAt).getTime()))) throw new ApiError(400, "Enter a valid expected delivery date");
  if (!mongoose.isValidObjectId(supplier)) throw new ApiError(400, "Choose a valid supplier");
  const supplierDoc = await Supplier.findById(supplier);
  if (!supplierDoc || !supplierDoc.active) throw new ApiError(400, "Choose an active supplier");
  const normalized = [];
  const productsSeen = new Set();
  for (const item of items) {
    if (!item || !Number.isSafeInteger(item.quantity) || item.quantity < 1 || !Number.isFinite(item.unitCost ?? 0) || (item.unitCost ?? 0) < 0) throw new ApiError(400, "Each item needs a valid quantity and unit cost");
    const productKey = String(item.product || "");
    if (!mongoose.isValidObjectId(productKey)) throw new ApiError(400, "Choose a valid product for every purchase order line");
    if (productsSeen.has(productKey)) throw new ApiError(400, "A product can only appear once on a purchase order");
    productsSeen.add(productKey);
    const product = await Product.findById(item.product);
    if (!product) throw new ApiError(400, "A selected product no longer exists");
    normalized.push({ product: product._id, productName: product.name, sku: product.sku, quantity: item.quantity, unitCost: item.unitCost ?? 0 });
  }
  const number = `PO-${Date.now().toString().slice(-9)}-${Math.floor(Math.random() * 9000 + 1000)}`;
  const purchaseOrder = await PurchaseOrder.create({ number, supplier, items: normalized, notes: notes.trim(), expectedAt: expectedAt || null, createdBy: req.user._id });
  res.status(201).json({ success: true, purchaseOrder: await purchaseOrder.populate([{ path: "supplier", select: "name" }, { path: "createdBy", select: "name" }]) });
});

export const receivePurchaseOrder = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(400, "Invalid purchase order ID");
  const po = await PurchaseOrder.findById(req.params.id);
  if (!po) throw new ApiError(404, "Purchase order not found");
  if (["Cancelled", "Received"].includes(po.status)) throw new ApiError(400, "This purchase order cannot receive more stock");
  const received = req.body.items;
  if (!Array.isArray(received) || !received.length) throw new ApiError(400, "Enter received quantities");
  const seen = new Set();
  const plan = [];
  for (const entry of received) {
    if (!entry || typeof entry.itemId !== "string" || !mongoose.isValidObjectId(entry.itemId) || seen.has(entry.itemId)) throw new ApiError(400, "Each purchase order line must be listed once");
    seen.add(entry.itemId);
    const line = po.items.id(entry.itemId);
    const amount = entry.quantity;
    if (!line || !Number.isSafeInteger(amount) || amount < 0 || amount > line.quantity - line.receivedQuantity) throw new ApiError(400, "Received quantity must be a whole number within the remaining order quantity");
    if (!amount) continue;
    const product = await Product.findById(line.product);
    if (!product) throw new ApiError(400, `Product ${line.sku} no longer exists`);
    plan.push({ line, product, amount });
  }
  if (!plan.length) throw new ApiError(400, "Enter at least one quantity greater than zero");

  const applied = [];
  const movementIds = [];
  try {
    for (const entry of plan) {
      const updatedProduct = await Product.findByIdAndUpdate(entry.product._id, { $inc: { quantity: entry.amount } }, { new: true });
      if (!updatedProduct) throw new ApiError(404, `Product ${entry.line.sku} no longer exists`);
      applied.push({ productId: updatedProduct._id, amount: entry.amount });
      const before = updatedProduct.quantity - entry.amount;
      const [movement] = await StockMovement.create([{
        product: updatedProduct._id,
        productName: updatedProduct.name,
        sku: updatedProduct.sku,
        type: "Purchase receipt",
        quantityChange: entry.amount,
        quantityBefore: before,
        quantityAfter: updatedProduct.quantity,
        reason: `Received against ${po.number}`,
        performedBy: req.user._id,
        performedByName: req.user.name,
        purchaseOrder: po._id,
      }]);
      movementIds.push(movement._id);
      entry.line.receivedQuantity += entry.amount;
    }
    const complete = po.items.every((line) => line.receivedQuantity === line.quantity);
    const anyReceived = po.items.some((line) => line.receivedQuantity > 0);
    po.status = complete ? "Received" : anyReceived ? "Partially Received" : "Ordered";
    await po.save();
  } catch (error) {
    if (movementIds.length) await StockMovement.deleteMany({ _id: { $in: movementIds } });
    for (const entry of applied) await Product.updateOne({ _id: entry.productId }, { $inc: { quantity: -entry.amount } });
    throw error;
  }
  res.json({ success: true, purchaseOrder: await po.populate([{ path: "supplier", select: "name" }, { path: "createdBy", select: "name" }]) });
});

export const cancelPurchaseOrder = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(400, "Invalid purchase order ID");
  const po = await PurchaseOrder.findById(req.params.id);
  if (!po) throw new ApiError(404, "Purchase order not found");
  if (po.status !== "Ordered" || po.items.some((line) => line.receivedQuantity > 0)) throw new ApiError(400, "Only an order with no received stock can be cancelled");
  po.status = "Cancelled";
  await po.save();
  res.json({ success: true, purchaseOrder: po });
});
