import express from "express";
import { protect, authorize } from "../middleware/auth.js";
import { cancelPurchaseOrder, createPurchaseOrder, createSupplier, listPurchaseOrders, listSuppliers, receivePurchaseOrder, updateSupplier } from "../controllers/supplyController.js";

const router = express.Router();
router.use(protect, authorize("admin", "staff"));
router.get("/suppliers", listSuppliers);
router.post("/suppliers", createSupplier);
router.patch("/suppliers/:id", updateSupplier);
router.get("/purchase-orders", listPurchaseOrders);
router.post("/purchase-orders", createPurchaseOrder);
router.post("/purchase-orders/:id/receive", receivePurchaseOrder);
router.post("/purchase-orders/:id/cancel", cancelPurchaseOrder);
export default router;
