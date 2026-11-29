import Product from "../models/Product.js";
import StockMovement from "../models/StockMovement.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";

const PRODUCT_FIELDS = [
  "name",
  "sku",
  "description",
  "category",
  "price",
  "quantity",
  "lowStockThreshold",
  "imageUrl",
];

const pickProductFields = (body) => {
  const data = {};
  for (const field of PRODUCT_FIELDS) {
    if (body[field] !== undefined) {
      data[field] = body[field];
    }
  }
  return data;
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// GET /api/products
export const getProducts = asyncHandler(async (req, res) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 12, 1), 100);

  const filter = {};

  if (req.query.search) {
    const search = new RegExp(escapeRegex(req.query.search.trim()), "i");
    filter.$or = [{ name: search }, { sku: search }];
  }

  if (req.query.category && req.query.category !== "All") {
    filter.category = req.query.category;
  }

  // Low stock means quantity is above 0 but at or below the threshold.
  if (req.query.stock === "low") {
    filter.$expr = {
      $and: [{ $gt: ["$quantity", 0] }, { $lte: ["$quantity", "$lowStockThreshold"] }],
    };
  } else if (req.query.stock === "out") {
    filter.quantity = 0;
  } else if (req.query.stock === "in") {
    filter.$expr = { $gt: ["$quantity", "$lowStockThreshold"] };
  }

  const sortOptions = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    "name-asc": { name: 1 },
    "name-desc": { name: -1 },
    "price-asc": { price: 1 },
    "price-desc": { price: -1 },
    "quantity-asc": { quantity: 1 },
    "quantity-desc": { quantity: -1 },
  };
  const sort = sortOptions[req.query.sort] || sortOptions.newest;

  const [products, total] = await Promise.all([
    Product.find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit),
    Product.countDocuments(filter),
  ]);

  res.json({
    success: true,
    products,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  });
});

// GET /api/products/categories
export const getCategories = asyncHandler(async (req, res) => {
  const categories = await Product.distinct("category");
  res.json({ success: true, categories: categories.sort() });
});

// GET /api/products/:id
export const getProductById = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new ApiError(404, "Product not found");
  }
  res.json({ success: true, product });
});

// POST /api/products  (staff/admin)
export const createProduct = asyncHandler(async (req, res) => {
  const data = pickProductFields(req.body);
  const product = await Product.create(data);
  if (product.quantity > 0) {
    await StockMovement.create({ product: product._id, productName: product.name, sku: product.sku, type: "Initial stock", quantityChange: product.quantity, quantityBefore: 0, quantityAfter: product.quantity, reason: "Initial stock entered when product was created", performedBy: req.user._id, performedByName: req.user.name });
  }

  res.status(201).json({
    success: true,
    message: "Product created successfully",
    product,
  });
});

// PUT /api/products/:id  (staff/admin)
export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new ApiError(404, "Product not found");
  }

  const data = pickProductFields(req.body);
  if (Object.keys(data).length === 0) {
    throw new ApiError(400, "No valid fields were provided");
  }

  if (data.quantity !== undefined && data.quantity !== product.quantity && !req.body.stockReason?.trim()) {
    throw new ApiError(400, "Provide a reason when changing the product quantity");
  }

  const quantityBefore = product.quantity;
  Object.assign(product, data);
  await product.save();
  if (product.quantity !== quantityBefore) {
    await StockMovement.create({ product: product._id, productName: product.name, sku: product.sku, type: "Adjustment", quantityChange: product.quantity - quantityBefore, quantityBefore, quantityAfter: product.quantity, reason: req.body.stockReason.trim(), performedBy: req.user._id, performedByName: req.user.name });
  }

  res.json({
    success: true,
    message: "Product updated successfully",
    product,
  });
});

// DELETE /api/products/:id  (admin only)
export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) {
    throw new ApiError(404, "Product not found");
  }

  res.json({
    success: true,
    message: "Product deleted successfully",
  });
});
