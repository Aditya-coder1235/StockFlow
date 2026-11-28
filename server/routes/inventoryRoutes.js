import express from "express";
import { getInventory, updateInventory } from "../controllers/inventoryController.js";
import { protect, authorize } from "../middleware/auth.js";

const router = express.Router();

router.use(protect, authorize("admin", "staff"));

router.get("/", getInventory);
router.patch("/:productId", updateInventory);

export default router;
