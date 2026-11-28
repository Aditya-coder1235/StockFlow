import express from "express";
import { getPaymentConfig, razorpayWebhook } from "../controllers/paymentController.js";

const router = express.Router();

router.get("/config", getPaymentConfig);
router.post("/webhook", razorpayWebhook);

export default router;
