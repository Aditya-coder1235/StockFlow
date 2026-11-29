import express from "express";
import { protect, authorize } from "../middleware/auth.js";
import {
  completeExchange,
  createReturnRequest,
  getAllReturns,
  getReturnsForOrder,
  issueReturnRefund,
  receiveReturn,
  refreshReturnRefund,
  recordManualRefund,
  reviewReturn,
} from "../controllers/returnController.js";

const router = express.Router();
router.use(protect);
router.post("/orders/:orderId", authorize("customer"), createReturnRequest);
router.get("/order/:orderId", getReturnsForOrder);
router.get("/", authorize("admin", "staff"), getAllReturns);
router.patch("/:id/review", authorize("admin", "staff"), reviewReturn);
router.patch("/:id/receive", authorize("admin", "staff"), receiveReturn);
router.post("/:id/refund", authorize("admin", "staff"), issueReturnRefund);
router.post("/:id/refresh-refund", authorize("admin", "staff"), refreshReturnRefund);
router.post("/:id/manual-refund", authorize("admin", "staff"), recordManualRefund);
router.patch("/:id/complete-exchange", authorize("admin", "staff"), completeExchange);
export default router;
