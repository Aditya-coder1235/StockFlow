import User from "../models/User.js";
import Notification from "../models/Notification.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { ROLES } from "../utils/constants.js";

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// GET /api/users  (admin)
export const getUsers = asyncHandler(async (req, res) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);

  const filter = {};
  if (req.query.search) {
    const search = new RegExp(escapeRegex(req.query.search.trim()), "i");
    filter.$or = [{ name: search }, { email: search }];
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .select("-wishlist")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    User.countDocuments(filter),
  ]);

  res.json({
    success: true,
    users,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  });
});

// PATCH /api/users/:id/role  (admin)
export const updateUserRole = asyncHandler(async (req, res) => {
  const { role } = req.body;

  if (!ROLES.includes(role)) {
    throw new ApiError(400, "Invalid role");
  }

  if (req.params.id === req.user._id.toString()) {
    throw new ApiError(400, "You cannot change your own role");
  }

  const user = await User.findById(req.params.id).select("-wishlist");
  if (!user) {
    throw new ApiError(404, "User not found");
  }

  // Do not allow the last admin to be demoted.
  if (user.role === "admin" && role !== "admin") {
    const adminCount = await User.countDocuments({ role: "admin" });
    if (adminCount <= 1) {
      throw new ApiError(400, "At least one admin account must remain");
    }
  }

  user.role = role;
  await user.save();

  res.json({
    success: true,
    message: `${user.name} is now a ${role}`,
    user,
  });
});

// DELETE /api/users/:id (admin)
export const deleteUser = asyncHandler(async (req, res) => {
  if (req.params.id === req.user._id.toString()) {
    throw new ApiError(400, "You cannot delete your own account");
  }

  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, "User not found");

  if (user.role === "admin") {
    const adminCount = await User.countDocuments({ role: "admin" });
    if (adminCount <= 1) throw new ApiError(400, "The last admin account cannot be deleted");
  }

  await Notification.deleteMany({ recipient: user._id });
  await User.deleteOne({ _id: user._id });
  res.json({ success: true, message: `${user.name}'s account was deleted` });
});
