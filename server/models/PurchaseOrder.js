import mongoose from "mongoose";

const purchaseOrderSchema = new mongoose.Schema({
  number: { type: String, unique: true, required: true },
  supplier: { type: mongoose.Schema.Types.ObjectId, ref: "Supplier", required: true },
  items: [{
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    productName: { type: String, required: true },
    sku: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    receivedQuantity: { type: Number, default: 0, min: 0 },
    unitCost: { type: Number, default: 0, min: 0 },
  }],
  status: { type: String, enum: ["Ordered", "Partially Received", "Received", "Cancelled"], default: "Ordered" },
  notes: { type: String, trim: true, default: "" },
  expectedAt: { type: Date, default: null },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
}, { timestamps: true });

purchaseOrderSchema.index({ createdAt: -1 });
export default mongoose.model("PurchaseOrder", purchaseOrderSchema);
