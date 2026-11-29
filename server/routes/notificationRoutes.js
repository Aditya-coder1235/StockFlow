import express from "express";
import { protect, authorize } from "../middleware/auth.js";
import { getNotifications, markAllNotificationsRead, markNotificationRead } from "../controllers/notificationController.js";

const router = express.Router();
router.use(protect, authorize("admin", "staff", "customer"));
router.get("/", getNotifications);
router.patch("/read-all", markAllNotificationsRead);
router.patch("/:id/read", markNotificationRead);
export default router;
