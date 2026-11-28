import express from "express";
import { getUsers, updateUserRole } from "../controllers/userController.js";
import { protect, authorize } from "../middleware/auth.js";

const router = express.Router();

router.use(protect, authorize("admin"));

router.get("/", getUsers);
router.patch("/:id/role", updateUserRole);

export default router;
