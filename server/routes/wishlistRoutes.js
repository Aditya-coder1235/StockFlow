import express from "express";
import {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
} from "../controllers/wishlistController.js";
import { protect, authorize } from "../middleware/auth.js";

const router = express.Router();

// Wishlists belong to customer accounts. Staff and admin use the catalog for
// stock work, so this API is intentionally customer-only.
router.use(protect, authorize("customer"));

router.get("/", getWishlist);
router.post("/:productId", addToWishlist);
router.delete("/:productId", removeFromWishlist);

export default router;
