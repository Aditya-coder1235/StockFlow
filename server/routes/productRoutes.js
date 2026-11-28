import express from "express";
import {
  getProducts,
  getCategories,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} from "../controllers/productController.js";
import { protect, authorize } from "../middleware/auth.js";

const router = express.Router();

// Public catalog
router.get("/", getProducts);
router.get("/categories", getCategories);
router.get("/:id", getProductById);

// Staff and admin
router.post("/", protect, authorize("admin", "staff"), createProduct);
router.put("/:id", protect, authorize("admin", "staff"), updateProduct);

// Admin only
router.delete("/:id", protect, authorize("admin"), deleteProduct);

export default router;
