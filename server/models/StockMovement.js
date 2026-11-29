import mongoose from "mongoose";

const stockMovementSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", index: true },
  productName: { type: String, required: true },
  sku: { type: String, required: true },
  type: { type: String, enum: ["Adjustment", "Purchase receipt", "Sale reservation", "Order cancellation", "Initial stock", "Customer return", "Exchange reservation"], required: true },
  quantityChange: { type: Number, required: true },
  quantityBefore: { type: Number, required: true },
  quantityAfter: { type: Number, required: true },
  reason: { type: String, required: true, trim: true, maxlength: 250 },
  performedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  performedByName: { type: String, default: "System" },
  purchaseOrder: { type: mongoose.Schema.Types.ObjectId, ref: "PurchaseOrder", default: null },
  order: { type: mongoose.Schema.Types.ObjectId, ref: "Order", default: null },
  returnRequest: { type: mongoose.Schema.Types.ObjectId, ref: "ReturnRequest", default: null },
}, { timestamps: true });

stockMovementSchema.index({ createdAt: -1 });
export default mongoose.model("StockMovement", stockMovementSchema);
