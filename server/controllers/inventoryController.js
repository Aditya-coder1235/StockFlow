import Product from "../models/Product.js";
import StockMovement from "../models/StockMovement.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import mongoose from "mongoose";

const MOVEMENT_TYPES = ["Adjustment", "Purchase receipt", "Sale reservation", "Order cancellation", "Initial stock", "Customer return", "Exchange reservation"];
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// GET /api/inventory  (staff/admin)
export const getInventory = asyncHandler(async (req, res) => {
  const products = await Product.find().sort({ quantity: 1, name: 1 });

  const totalStockUnits = products.reduce((sum, product) => sum + product.quantity, 0);
  const lowStockCount = products.filter(
    (product) => product.quantity > 0 && product.quantity <= product.lowStockThreshold
  ).length;
  const outOfStockCount = products.filter((product) => product.quantity === 0).length;

  res.json({
    success: true,
    summary: {
      totalProducts: products.length,
      totalStockUnits,
      lowStockCount,
      outOfStockCount,
    },
    products,
  });
});

// PATCH /api/inventory/:productId  (staff/admin)
export const updateInventory = asyncHandler(async (req, res) => {
  const { quantity, adjustment, lowStockThreshold, reason } = req.body;

  if (quantity === undefined && adjustment === undefined && lowStockThreshold === undefined) {
    throw new ApiError(400, "Provide a quantity, an adjustment, or a low-stock threshold");
  }

  const update = {};

  if (lowStockThreshold !== undefined) {
    if (!Number.isInteger(lowStockThreshold) || lowStockThreshold < 0) {
      throw new ApiError(400, "Low-stock threshold must be a whole number of 0 or more");
    }
    update.lowStockThreshold = lowStockThreshold;
  }

  let product;
  const previous = await Product.findById(req.params.productId);
  if (!previous) throw new ApiError(404, "Product not found");
  if ((adjustment !== undefined || (quantity !== undefined && quantity !== previous.quantity)) && (!reason || !reason.trim())) {
    throw new ApiError(400, "A reason is required for stock changes");
  }

  if (adjustment !== undefined) {
    if (!Number.isInteger(adjustment) || adjustment === 0) {
      throw new ApiError(400, "Adjustment must be a non-zero whole number");
    }

    // For a decrease, only update if enough stock exists.
    // This single database operation prevents stock from going negative.
    const query = { _id: req.params.productId };
    if (adjustment < 0) {
      query.quantity = { $gte: Math.abs(adjustment) };
    }

    product = await Product.findOneAndUpdate(
      query,
      { ...update, $inc: { quantity: adjustment } },
      { new: true, runValidators: true }
    );

    if (!product) {
      const exists = await Product.exists({ _id: req.params.productId });
      if (!exists) {
        throw new ApiError(404, "Product not found");
      }
      throw new ApiError(400, "Not enough stock for that decrease");
    }
  } else if (quantity !== undefined) {
    if (!Number.isInteger(quantity) || quantity < 0) {
      throw new ApiError(400, "Quantity must be a whole number of 0 or more");
    }

    product = await Product.findOneAndUpdate(
      { _id: req.params.productId, quantity: previous.quantity },
      { ...update, quantity }, { new: true, runValidators: true }
    );
    if (!product) throw new ApiError(409, "Stock changed. Refresh and try again.");
  } else {
    product = await Product.findByIdAndUpdate(
      req.params.productId,
      update,
      { new: true, runValidators: true }
    );

    if (!product) {
      throw new ApiError(404, "Product not found");
    }
  }

  if (product.quantity !== previous.quantity) {
    await StockMovement.create({
      product: product._id, productName: product.name, sku: product.sku,
      type: "Adjustment", quantityBefore: previous.quantity,
      quantityAfter: product.quantity, quantityChange: product.quantity - previous.quantity,
      reason: reason.trim(), performedBy: req.user._id, performedByName: req.user.name,
    });
  }

  res.json({
    success: true,
    message: "Inventory updated successfully",
    product,
  });
});

// GET /api/inventory/movements
export const getStockMovements = asyncHandler(async (req, res) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 100);
  const filter = {};
  if (req.query.productId) {
    if (!mongoose.isValidObjectId(req.query.productId)) throw new ApiError(400, "Invalid product filter");
    filter.product = req.query.productId;
  }
  if (req.query.type && req.query.type !== "All") {
    if (!MOVEMENT_TYPES.includes(req.query.type)) throw new ApiError(400, "Invalid stock movement type");
    filter.type = req.query.type;
  }
  if (req.query.search) {
    const search = new RegExp(escapeRegex(String(req.query.search).trim().slice(0, 100)), "i");
    filter.$or = [{ productName: search }, { sku: search }, { reason: search }, { performedByName: search }];
  }
  const [movements, total] = await Promise.all([
    StockMovement.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    StockMovement.countDocuments(filter),
  ]);
  res.json({ success: true, movements, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } });
});
