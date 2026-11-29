import Product from "../models/Product.js";
import Order from "../models/Order.js";
import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";

const LEAD_TIME_DAYS = 7;
const TARGET_COVER_DAYS = 30;
const URGENCY_RANK = { critical: 0, high: 1, watch: 2 };

const round = (value, places = 2) => {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
};

const parseDays = (value) => {
  if (value === undefined || value === "") return 30;
  const days = Number(value);
  if (!Number.isInteger(days) || days < 1 || days > 365) {
    throw new ApiError(400, "days must be a whole number between 1 and 365");
  }
  return days;
};

const getStockStatus = (quantity, threshold) => {
  if (quantity === 0) return "Out of Stock";
  if (quantity <= threshold) return "Low Stock";
  return "In Stock";
};

const describeReason = (product, unitsSold, daysOfCover, days) => {
  if (product.quantity === 0) return "Out of stock — no cover left";
  if (product.quantity <= product.lowStockThreshold) {
    return `At or below the ${product.lowStockThreshold}-unit low-stock threshold`;
  }
  return `${unitsSold} units sold in ${days} days leaves about ${daysOfCover} days of cover`;
};

export const getRestockSuggestions = asyncHandler(async (req, res) => {
  const days = parseDays(req.query.days);
  const start = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const end = new Date();

  const [products, salesRows] = await Promise.all([
    Product.find()
      .select("name sku category quantity lowStockThreshold price imageUrl")
      .sort({ quantity: 1, name: 1 })
      .lean(),
    Order.aggregate([
      {
        $match: {
          createdAt: { $gte: start },
          paymentStatus: "Paid",
          status: { $ne: "Cancelled" },
        },
      },
      { $unwind: "$items" },
      {
        $group: {
          _id: "$items.product",
          unitsSold: { $sum: "$items.quantity" },
          orderIds: { $addToSet: "$_id" },
        },
      },
      { $project: { unitsSold: 1, orders: { $size: "$orderIds" } } },
    ]),
  ]);

  const salesByProduct = new Map(
    salesRows.map((row) => [String(row._id), row])
  );
  const suggestions = [];

  for (const product of products) {
    const sales = salesByProduct.get(String(product._id));
    const unitsSold = sales?.unitsSold ?? 0;
    const orders = sales?.orders ?? 0;
    const dailySales = round(unitsSold / days);
    const daysOfCover =
      dailySales > 0 ? Math.floor(product.quantity / dailySales) : null;
    const reorderPoint = Math.max(
      product.lowStockThreshold,
      Math.ceil(dailySales * LEAD_TIME_DAYS)
    );

    if (product.quantity > reorderPoint) continue;

    const targetStock = Math.max(
      product.lowStockThreshold * 2,
      Math.ceil(dailySales * TARGET_COVER_DAYS)
    );
    const suggestedQuantity = Math.max(1, targetStock - product.quantity);
    const urgency =
      product.quantity === 0 || (daysOfCover !== null && daysOfCover < LEAD_TIME_DAYS / 2)
        ? "critical"
        : product.quantity <= product.lowStockThreshold ||
            (daysOfCover !== null && daysOfCover < LEAD_TIME_DAYS)
          ? "high"
          : "watch";

    suggestions.push({
      productId: String(product._id),
      name: product.name,
      sku: product.sku,
      category: product.category,
      imageUrl: product.imageUrl || "",
      price: product.price,
      quantity: product.quantity,
      lowStockThreshold: product.lowStockThreshold,
      stockStatus: getStockStatus(product.quantity, product.lowStockThreshold),
      unitsSold,
      orders,
      dailySales,
      daysOfCover,
      reorderPoint,
      targetStock,
      suggestedQuantity,
      estimatedCost: round(suggestedQuantity * product.price),
      urgency,
      reason: describeReason(product, unitsSold, daysOfCover, days),
    });
  }

  suggestions.sort(
    (a, b) =>
      URGENCY_RANK[a.urgency] - URGENCY_RANK[b.urgency] ||
      b.suggestedQuantity - a.suggestedQuantity ||
      a.name.localeCompare(b.name)
  );

  const summary = {
    productsToRestock: suggestions.length,
    critical: suggestions.filter((item) => item.urgency === "critical").length,
    high: suggestions.filter((item) => item.urgency === "high").length,
    watch: suggestions.filter((item) => item.urgency === "watch").length,
    outOfStock: suggestions.filter((item) => item.quantity === 0).length,
    suggestedUnits: suggestions.reduce((sum, item) => sum + item.suggestedQuantity, 0),
    estimatedCost: round(
      suggestions.reduce((sum, item) => sum + item.estimatedCost, 0)
    ),
  };

  res.json({
    success: true,
    range: {
      days,
      label: `Last ${days} days`,
      startDate: start.toISOString(),
      endDate: end.toISOString(),
    },
    assumptions: {
      leadTimeDays: LEAD_TIME_DAYS,
      targetCoverDays: TARGET_COVER_DAYS,
    },
    productsChecked: products.length,
    summary,
    suggestions,
    generatedAt: end.toISOString(),
  });
});
