import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema({
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  key: { type: String, required: true },
  type: { type: String, enum: ["low_stock", "purchase_order", "order_action", "order_update"], required: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
  href: { type: String, required: true },
  severity: { type: String, enum: ["critical", "warning", "info"], default: "info" },
  active: { type: Boolean, default: true },
  readAt: { type: Date, default: null },
}, { timestamps: true });

notificationSchema.index({ recipient: 1, key: 1 }, { unique: true });
notificationSchema.index({ recipient: 1, active: 1, readAt: 1, updatedAt: -1 });
export default mongoose.model("Notification", notificationSchema);
