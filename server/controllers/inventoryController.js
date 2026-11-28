import Product from "../models/Product.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";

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
  const { quantity, adjustment, lowStockThreshold } = req.body;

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

    product = await Product.findByIdAndUpdate(
      req.params.productId,
      { ...update, quantity },
      { new: true, runValidators: true }
    );

    if (!product) {
      throw new ApiError(404, "Product not found");
    }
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

  res.json({
    success: true,
    message: "Inventory updated successfully",
    product,
  });
});
