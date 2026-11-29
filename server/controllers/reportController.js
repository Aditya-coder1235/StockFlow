import Order from "../models/Order.js";
import Product from "../models/Product.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { ORDER_STATUSES, PAYMENT_STATUSES } from "../utils/constants.js";

// Reports use Indian Standard Time so a sale made late at night in India
// appears on the correct calendar day, regardless of where the server runs.
const REPORT_TIMEZONE = "Asia/Kolkata";
const REPORT_OFFSET = "+05:30";

const RANGE_PRESETS = {
  "7d": { label: "Last 7 days", days: 7 },
  "30d": { label: "Last 30 days", days: 30 },
  "90d": { label: "Last 90 days", days: 90 },
  month: { label: "This month" },
  all: { label: "All time" },
};

const dateKeyFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: REPORT_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const dayLabelFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone: REPORT_TIMEZONE,
  day: "2-digit",
  month: "short",
});

const monthLabelFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone: REPORT_TIMEZONE,
  month: "short",
  year: "numeric",
});

const roundMoney = (value) => Math.round((Number(value) || 0) * 100) / 100;
const roundPercent = (value) => Math.round((Number(value) || 0) * 10) / 10;

const toDateKey = (date) => dateKeyFormatter.format(date);

const dateFromKey = (key, endOfDay = false) =>
  new Date(
    `${key}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}${REPORT_OFFSET}`
  );

const addDaysToKey = (key, days) => {
  const date = dateFromKey(key);
  date.setUTCDate(date.getUTCDate() + days);
  return toDateKey(date);
};

const addMonthsToKey = (key, months) => {
  // Work on the calendar month directly. Converting the IST midnight to UTC
  // first would move the date into the previous month and break the buckets.
  const [year, month] = key.slice(0, 7).split("-").map(Number);
  const monthIndex = month - 1 + months;
  const nextYear = year + Math.floor(monthIndex / 12);
  const nextMonth = ((monthIndex % 12) + 12) % 12;
  return `${nextYear}-${String(nextMonth + 1).padStart(2, "0")}-01`;
};

const daysBetween = (startKey, endKey) => {
  const start = dateFromKey(startKey);
  const end = dateFromKey(endKey);
  return Math.round((end - start) / (24 * 60 * 60 * 1000));
};

const validateDateKey = (key) => {
  if (typeof key !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(key)) {
    throw new ApiError(400, "Dates must use YYYY-MM-DD format");
  }

  const parsed = dateFromKey(key);
  if (Number.isNaN(parsed.getTime()) || toDateKey(parsed) !== key) {
    throw new ApiError(400, `Invalid date: ${key}`);
  }

  return key;
};

const getReportRange = (query) => {
  const todayKey = toDateKey(new Date());
  const hasCustomRange = Boolean(query.startDate || query.endDate);

  if (hasCustomRange) {
    if (!query.startDate || !query.endDate) {
      throw new ApiError(400, "Provide both startDate and endDate for a custom range");
    }

    const startKey = validateDateKey(query.startDate);
    const endKey = validateDateKey(query.endDate);

    if (startKey > endKey) {
      throw new ApiError(400, "Start date cannot be after end date");
    }

    return {
      preset: "custom",
      label: "Custom range",
      startKey,
      endKey,
      start: dateFromKey(startKey),
      end: dateFromKey(endKey, true),
    };
  }

  const preset = query.range || "30d";
  const config = RANGE_PRESETS[preset];

  if (!config) {
    throw new ApiError(400, "Invalid report range");
  }

  let startKey = null;
  if (preset === "month") {
    startKey = `${todayKey.slice(0, 7)}-01`;
  } else if (preset !== "all") {
    startKey = addDaysToKey(todayKey, -(config.days - 1));
  }

  return {
    preset,
    label: config.label,
    startKey,
    endKey: todayKey,
    start: startKey ? dateFromKey(startKey) : null,
    end: dateFromKey(todayKey, true),
  };
};

const buildBuckets = (startKey, endKey, unit) => {
  const buckets = [];

  if (unit === "month") {
    let key = `${startKey.slice(0, 7)}-01`;
    const lastKey = `${endKey.slice(0, 7)}-01`;

    while (key <= lastKey) {
      buckets.push({
        key: key.slice(0, 7),
        label: monthLabelFormatter.format(dateFromKey(key)),
      });
      key = addMonthsToKey(key, 1);
    }

    return buckets;
  }

  let key = startKey;
  while (key <= endKey) {
    buckets.push({
      key,
      label: dayLabelFormatter.format(dateFromKey(key)),
    });
    key = addDaysToKey(key, 1);
  }

  return buckets;
};

// GET /api/reports  (staff/admin)
export const getReport = asyncHandler(async (req, res) => {
  const range = getReportRange(req.query);

  const orderFilter = { createdAt: { $lte: range.end } };
  if (range.start) {
    orderFilter.createdAt.$gte = range.start;
  }

  const paidOrderFilter = {
    ...orderFilter,
    paymentStatus: "Paid",
    status: { $ne: "Cancelled" },
  };

  // For "All time" the chart starts at the first order. Other ranges already
  // know their start date, so this query is only needed for that preset.
  const earliestOrder =
    range.preset === "all"
      ? await Order.findOne({ createdAt: { $lte: range.end } })
          .sort({ createdAt: 1 })
          .select("createdAt")
          .lean()
      : null;

  const trendStartKey =
    range.startKey || (earliestOrder ? toDateKey(earliestOrder.createdAt) : range.endKey);
  const rangeDays = daysBetween(trendStartKey, range.endKey) + 1;
  const bucketUnit = range.preset === "all" || rangeDays > 92 ? "month" : "day";

  const trendDateExpression = {
    $dateToString: {
      format: bucketUnit === "month" ? "%Y-%m" : "%Y-%m-%d",
      date: "$createdAt",
      timezone: REPORT_TIMEZONE,
    },
  };

  const isPaidOrder = {
    $and: [
      { $eq: ["$paymentStatus", "Paid"] },
      { $ne: ["$status", "Cancelled"] },
    ],
  };

  const [
    summaryRows,
    unitRows,
    statusRows,
    paymentRows,
    trendRows,
    topProductRows,
    categoryRows,
    recentOrders,
    inventoryRows,
    lowStockProducts,
  ] = await Promise.all([
    Order.aggregate([
      { $match: orderFilter },
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          paidOrders: { $sum: { $cond: [isPaidOrder, 1, 0] } },
          paidRevenue: { $sum: { $cond: [isPaidOrder, "$totalAmount", 0] } },
          refundedOrders: {
            $sum: { $cond: [{ $eq: ["$paymentStatus", "Refunded"] }, 1, 0] },
          },
          refundedAmount: {
            $sum: {
              $cond: [{ $eq: ["$paymentStatus", "Refunded"] }, "$totalAmount", 0],
            },
          },
          awaitingPayment: {
            $sum: { $cond: [{ $eq: ["$paymentStatus", "Pending"] }, 1, 0] },
          },
          cancelledOrders: {
            $sum: { $cond: [{ $eq: ["$status", "Cancelled"] }, 1, 0] },
          },
        },
      },
    ]),
    Order.aggregate([
      { $match: paidOrderFilter },
      { $unwind: "$items" },
      { $group: { _id: null, unitsSold: { $sum: "$items.quantity" } } },
    ]),
    Order.aggregate([
      { $match: orderFilter },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          amount: { $sum: "$totalAmount" },
        },
      },
    ]),
    Order.aggregate([
      { $match: orderFilter },
      {
        $group: {
          _id: "$paymentStatus",
          count: { $sum: 1 },
          amount: { $sum: "$totalAmount" },
        },
      },
    ]),
    Order.aggregate([
      { $match: paidOrderFilter },
      {
        $group: {
          _id: trendDateExpression,
          revenue: { $sum: "$totalAmount" },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Order.aggregate([
      { $match: paidOrderFilter },
      { $unwind: "$items" },
      {
        $group: {
          _id: "$items.product",
          name: { $first: "$items.productName" },
          sku: { $first: "$items.sku" },
          quantity: { $sum: "$items.quantity" },
          revenue: {
            $sum: { $multiply: ["$items.quantity", "$items.unitPrice"] },
          },
          orderIds: { $addToSet: "$_id" },
        },
      },
      {
        $project: {
          name: 1,
          sku: 1,
          quantity: 1,
          revenue: 1,
          orders: { $size: "$orderIds" },
        },
      },
      { $sort: { revenue: -1, quantity: -1 } },
      { $limit: 8 },
    ]),
    Order.aggregate([
      { $match: paidOrderFilter },
      { $unwind: "$items" },
      {
        $lookup: {
          from: "products",
          localField: "items.product",
          foreignField: "_id",
          as: "productDetails",
        },
      },
      {
        $unwind: {
          path: "$productDetails",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $group: {
          _id: { $ifNull: ["$productDetails.category", "Other"] },
          quantity: { $sum: "$items.quantity" },
          revenue: {
            $sum: { $multiply: ["$items.quantity", "$items.unitPrice"] },
          },
          orderIds: { $addToSet: "$_id" },
        },
      },
      {
        $project: {
          category: "$_id",
          quantity: 1,
          revenue: 1,
          orders: { $size: "$orderIds" },
        },
      },
      { $sort: { revenue: -1 } },
    ]),
    Order.find(orderFilter)
      .populate("customer", "name email")
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
    Product.aggregate([
      {
        $group: {
          _id: null,
          totalProducts: { $sum: 1 },
          totalStockUnits: { $sum: "$quantity" },
          stockValue: { $sum: { $multiply: ["$price", "$quantity"] } },
          lowStockProducts: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $gt: ["$quantity", 0] },
                    { $lte: ["$quantity", "$lowStockThreshold"] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          outOfStockProducts: {
            $sum: { $cond: [{ $eq: ["$quantity", 0] }, 1, 0] },
          },
        },
      },
    ]),
    Product.find({
      $expr: { $lte: ["$quantity", "$lowStockThreshold"] },
    })
      .sort({ quantity: 1 })
      .limit(5)
      .select("name sku quantity lowStockThreshold imageUrl")
      .lean(),
  ]);

  const summaryRow = summaryRows[0] || {};
  const paidOrders = summaryRow.paidOrders || 0;
  const paidRevenue = summaryRow.paidRevenue || 0;
  const totalOrders = summaryRow.totalOrders || 0;

  const summary = {
    totalOrders,
    paidOrders,
    paidRevenue: roundMoney(paidRevenue),
    averageOrderValue: paidOrders ? roundMoney(paidRevenue / paidOrders) : 0,
    unitsSold: unitRows[0]?.unitsSold || 0,
    refundedOrders: summaryRow.refundedOrders || 0,
    refundedAmount: roundMoney(summaryRow.refundedAmount),
    awaitingPayment: summaryRow.awaitingPayment || 0,
    cancelledOrders: summaryRow.cancelledOrders || 0,
    paidOrderRate: totalOrders ? roundPercent((paidOrders / totalOrders) * 100) : 0,
  };

  const statusMap = new Map(statusRows.map((row) => [row._id, row]));
  const orderStatusBreakdown = ORDER_STATUSES.map((status) => ({
    status,
    count: statusMap.get(status)?.count || 0,
    amount: roundMoney(statusMap.get(status)?.amount),
  }));

  const paymentMap = new Map(paymentRows.map((row) => [row._id, row]));
  const paymentStatusBreakdown = PAYMENT_STATUSES.map((status) => ({
    status,
    count: paymentMap.get(status)?.count || 0,
    amount: roundMoney(paymentMap.get(status)?.amount),
  }));

  const trendMap = new Map(trendRows.map((row) => [row._id, row]));
  const revenueTrend = buildBuckets(trendStartKey, range.endKey, bucketUnit).map(
    (bucket) => {
      const row = trendMap.get(bucket.key);
      return {
        date: bucket.key,
        label: bucket.label,
        revenue: roundMoney(row?.revenue),
        orders: row?.orders || 0,
      };
    }
  );

  const topProducts = topProductRows.map((row) => ({
    productId: row._id,
    name: row.name,
    sku: row.sku,
    quantity: row.quantity,
    revenue: roundMoney(row.revenue),
    orders: row.orders,
  }));

  const categorySales = categoryRows.map((row) => ({
    category: row.category || "Other",
    quantity: row.quantity,
    revenue: roundMoney(row.revenue),
    orders: row.orders,
  }));

  const inventoryRow = inventoryRows[0] || {};
  const inventory = {
    totalProducts: inventoryRow.totalProducts || 0,
    totalStockUnits: inventoryRow.totalStockUnits || 0,
    stockValue: roundMoney(inventoryRow.stockValue),
    lowStockProducts: inventoryRow.lowStockProducts || 0,
    outOfStockProducts: inventoryRow.outOfStockProducts || 0,
    lowStockList: lowStockProducts.map((product) => ({
      _id: product._id,
      name: product.name,
      sku: product.sku,
      quantity: product.quantity,
      lowStockThreshold: product.lowStockThreshold,
      imageUrl: product.imageUrl,
      stockStatus:
        product.quantity === 0
          ? "Out of Stock"
          : product.quantity <= product.lowStockThreshold
            ? "Low Stock"
            : "In Stock",
    })),
  };

  res.json({
    success: true,
    range: {
      preset: range.preset,
      label: range.label,
      startDate: range.startKey || trendStartKey,
      endDate: range.endKey,
      bucket: bucketUnit,
    },
    summary,
    revenueTrend,
    orderStatusBreakdown,
    paymentStatusBreakdown,
    topProducts,
    categorySales,
    recentOrders,
    inventory,
  });
});
