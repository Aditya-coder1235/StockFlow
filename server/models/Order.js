import mongoose from "mongoose";
import { ORDER_STATUSES, PAYMENT_STATUSES } from "../utils/constants.js";

const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    // These values are copied at purchase time so the order history
    // stays correct even if the product is later edited or deleted.
    productName: { type: String, required: true },
    sku: { type: String, required: true },
    quantity: {
      type: Number,
      required: true,
      min: [1, "Quantity must be at least 1"],
    },
    unitPrice: {
      type: Number,
      required: true,
      min: [0.01, "Unit price must be greater than zero"],
    },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: (items) => items.length > 0,
        message: "An order must contain at least one item",
      },
    },
    totalAmount: {
      type: Number,
      required: true,
      min: [0, "Total amount cannot be negative"],
    },
    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: "Pending",
    },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: "Not Required",
    },
    razorpayOrderId: {
      type: String,
      unique: true,
      sparse: true,
    },
    razorpayPaymentId: { type: String },
    razorpaySignature: { type: String },
    razorpayRefundId: { type: String },
    paidAt: { type: Date },
    refundedAt: { type: Date },
    refundReservedAmount: { type: Number, default: 0, min: 0 },
    paymentExpiresAt: { type: Date },
    paymentFailureReason: { type: String, default: "" },
  },
  { timestamps: true }
);

orderSchema.index({ createdAt: -1 });
orderSchema.index({ status: 1 });
orderSchema.index({ paymentStatus: 1 });
orderSchema.index({ paymentStatus: 1, paymentExpiresAt: 1 });

const Order = mongoose.model("Order", orderSchema);

export default Order;
