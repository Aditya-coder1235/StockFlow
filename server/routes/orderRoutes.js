import express from "express";
import {
  createOrder,
  verifyOrderPayment,
  cancelUnpaidOrder,
  getMyOrders,
  getOrders,
  getOrderById,
  updateOrderStatus,
} from "../controllers/orderController.js";
import { protect, authorize } from "../middleware/auth.js";

const router = express.Router();

router.use(protect);

router.post("/", authorize("customer"), createOrder);
router.post("/:id/payment/verify", authorize("customer"), verifyOrderPayment);
router.post("/:id/payment/cancel", authorize("customer"), cancelUnpaidOrder);
router.get("/my-orders", authorize("customer"), getMyOrders);
router.get("/", authorize("admin", "staff"), getOrders);
router.get("/:id", getOrderById);
router.patch("/:id/status", authorize("admin", "staff"), updateOrderStatus);

export default router;
