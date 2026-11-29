import mongoose from "mongoose";

const supplierSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, trim: true, lowercase: true, default: "" },
  phone: { type: String, trim: true, default: "" },
  address: { type: String, trim: true, default: "" },
  notes: { type: String, trim: true, default: "" },
  active: { type: Boolean, default: true },
}, { timestamps: true });

export default mongoose.model("Supplier", supplierSchema);
