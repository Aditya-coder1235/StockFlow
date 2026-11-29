import mongoose from "mongoose";

const returnLineSchema = new mongoose.Schema({
  orderItemIndex: { type: Number, required: true, min: 0 },
  product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", default: null },
  productName: { type: String, required: true },
  sku: { type: String, required: true },
  quantity: { type: Number, required: true, min: 1 },
  unitPrice: { type: Number, required: true, min: 0.01 },
  condition: { type: String, enum: ["Uninspected", "Sellable", "Damaged"], default: "Uninspected" },
  restock: { type: Boolean, default: false },
  inspectionNote: { type: String, trim: true, default: "" },
}, { _id: false });

const exchangeLineSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
  productName: { type: String, required: true },
  sku: { type: String, required: true },
  quantity: { type: Number, required: true, min: 1 },
  unitPrice: { type: Number, required: true, min: 0.01 },
}, { _id: false });

const returnRequestSchema = new mongoose.Schema({
  order: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true, index: true },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  type: { type: String, enum: ["Refund", "Exchange"], required: true },
  reason: { type: String, required: true, trim: true, maxlength: 500 },
  items: { type: [returnLineSchema], required: true, validate: (items) => items.length > 0 },
  exchangeItems: { type: [exchangeLineSchema], default: [] },
  status: { type: String, enum: ["Requested", "Approved", "Receiving", "Rejected", "Received", "Completed"], default: "Requested", index: true },
  refundStatus: { type: String, enum: ["Not Applicable", "Pending", "Processing", "Refunded", "Manual", "Failed"], default: "Not Applicable" },
  refundAmount: { type: Number, default: 0, min: 0 },
  refundFailureReason: { type: String, default: "" },
  refundSyncing: { type: Boolean, default: false },
  razorpayRefundId: { type: String, default: "" },
  manualRefundReference: { type: String, default: "" },
  staffNote: { type: String, trim: true, default: "", maxlength: 500 },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  reviewedAt: { type: Date, default: null },
  receivedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  receivedAt: { type: Date, default: null },
  completedAt: { type: Date, default: null },
}, { timestamps: true });

returnRequestSchema.index({ createdAt: -1 });
export default mongoose.model("ReturnRequest", returnRequestSchema);
