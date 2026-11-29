import mongoose from "mongoose";
import Product from "../models/Product.js";
import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";

// Only send the product fields the catalog cards need. The Product schema adds
// the stockStatus virtual when the document is serialized.
const WISHLIST_PRODUCT_FIELDS =
  "name sku description category price quantity lowStockThreshold imageUrl createdAt";

const loadWishlist = async (userId) => {
  const user = await User.findById(userId).populate(
    "wishlist",
    WISHLIST_PRODUCT_FIELDS
  );

  // A product can be deleted by an admin while it is still in a wishlist.
  // Filter out those missing references instead of returning null entries.
  return (user?.wishlist || []).filter(Boolean);
};

const sendWishlist = (res, products, message) => {
  res.json({
    success: true,
    message,
    count: products.length,
    products,
  });
};

// GET /api/wishlist
export const getWishlist = asyncHandler(async (req, res) => {
  const products = await loadWishlist(req.user._id);
  sendWishlist(res, products, "Wishlist loaded");
});

// POST /api/wishlist/:productId
export const addToWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;

  if (!mongoose.isValidObjectId(productId)) {
    throw new ApiError(400, "Invalid product ID");
  }

  const product = await Product.findById(productId);
  if (!product) {
    throw new ApiError(404, "Product not found");
  }

  // $addToSet keeps the endpoint idempotent, so double-clicks do not create
  // duplicate wishlist entries.
  await User.updateOne(
    { _id: req.user._id },
    { $addToSet: { wishlist: product._id } }
  );

  const products = await loadWishlist(req.user._id);
  sendWishlist(res, products, `${product.name} added to wishlist`);
});

// DELETE /api/wishlist/:productId
export const removeFromWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;

  if (!mongoose.isValidObjectId(productId)) {
    throw new ApiError(400, "Invalid product ID");
  }

  await User.updateOne(
    { _id: req.user._id },
    { $pull: { wishlist: productId } }
  );

  const products = await loadWishlist(req.user._id);
  sendWishlist(res, products, "Removed from wishlist");
});
