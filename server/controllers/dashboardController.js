import Product from "../models/Product.js";
import Order from "../models/Order.js";
import asyncHandler from "../utils/asyncHandler.js";
import { ORDER_STATUSES } from "../utils/constants.js";

const lowStockFilter = {
  $expr: {
    $and: [{ $gt: ["$quantity", 0] }, { $lte: ["$quantity", "$lowStockThreshold"] }],
  },
};

// GET /api/dashboard  (staff/admin)
export const getDashboardStats = asyncHandler(async (req, res) => {
  const [
    totalProducts,
    stockResult,
    totalOrders,
    pendingOrders,
    lowStockProducts,
    outOfStockProducts,
    categoryOverview,
    statusResult,
    recentOrders,
  ] = await Promise.all([
    Product.countDocuments(),
    Product.aggregate([{ $group: { _id: null, total: { $sum: "$quantity" } } }]),
    Order.countDocuments(),
    Order.countDocuments({ status: "Pending" }),
    Product.countDocuments(lowStockFilter),
    Product.countDocuments({ quantity: 0 }),
    Product.aggregate([
      {
        $group: {
          _id: "$category",
          stock: { $sum: "$quantity" },
          products: { $sum: 1 },
        },
      },
      { $sort: { stock: -1 } },
    ]),
    Order.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    Order.find()
      .populate("customer", "name email")
      .sort({ createdAt: -1 })
      .limit(6),
  ]);

  // Make sure every status appears in the chart, even when its count is zero.
  const statusCounts = Object.fromEntries(ORDER_STATUSES.map((status) => [status, 0]));
  for (const row of statusResult) {
    statusCounts[row._id] = row.count;
  }
  const statusDistribution = ORDER_STATUSES.map((status) => ({
    status,
    count: statusCounts[status],
  }));

  const lowStockList = await Product.find({
    $expr: { $lte: ["$quantity", "$lowStockThreshold"] },
  })
    .sort({ quantity: 1 })
    .limit(6);

  res.json({
    success: true,
    stats: {
      totalProducts,
      totalStockUnits: stockResult[0]?.total || 0,
      totalOrders,
      pendingOrders,
      lowStockProducts,
      outOfStockProducts,
    },
    categoryOverview,
    statusDistribution,
    recentOrders,
    lowStockList,
  });
});
