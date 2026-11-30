import { OAuth2Client } from "google-auth-library";
import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import sendTokenCookie from "../utils/sendTokenCookie.js";

const publicUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  authProvider: user.authProvider || "password",
  createdAt: user.createdAt,
});

// POST /api/auth/register
export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    throw new ApiError(400, "Name, email and password are required");
  }

  if (password.length < 8) {
    throw new ApiError(400, "Password must be at least 8 characters");
  }

  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    throw new ApiError(409, "An account with this email already exists");
  }

  // Public registration always creates a customer.
  // The role is never taken from the request body.
  const user = await User.create({
    name,
    email,
    password,
    role: "customer",
  });

  sendTokenCookie(res, user._id);

  res.status(201).json({
    success: true,
    message: "Account created successfully",
    user: publicUser(user),
  });
});

// POST /api/auth/login
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new ApiError(400, "Email and password are required");
  }

  // select("+password") because password is excluded by default.
  const user = await User.findOne({ email: email.toLowerCase() }).select("+password");

  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, "Invalid email or password");
  }

  sendTokenCookie(res, user._id);

  res.json({
    success: true,
    message: "Logged in successfully",
    user: publicUser(user),
  });
});

// POST /api/auth/google
export const googleLogin = asyncHandler(async (req, res) => {
  const { idToken } = req.body || {};
  if (typeof idToken !== "string" || !idToken) {
    throw new ApiError(400, "Google ID token is required");
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) {
    throw new ApiError(503, "Google Sign-In is not configured on the server.");
  }

  let payload;
  try {
    const ticket = await new OAuth2Client(clientId).verifyIdToken({
      idToken,
      audience: clientId,
    });
    payload = ticket.getPayload();
  } catch {
    throw new ApiError(401, "Invalid or expired Google sign-in token");
  }

  if (!payload?.email || payload.email_verified !== true) {
    throw new ApiError(403, "A verified Google email is required");
  }

  const email = payload.email.toLowerCase();
  const googleId = payload.sub;
  let user = await User.findOne({ googleId });

  if (user && user.email !== email) {
    throw new ApiError(409, "This Google account is linked to a different email");
  }

  if (!user) {
    user = await User.findOne({ email });
    if (user) {
      if (user.googleId && user.googleId !== googleId) {
        throw new ApiError(409, "This email is already linked to another Google account");
      }
      user.googleId = googleId;
    } else {
      user = new User({
        name: (payload.name || email.split("@")[0]).slice(0, 60),
        email,
        googleId,
        authProvider: "google",
      });
    }
    await user.save();
  }

  sendTokenCookie(res, user._id);

  res.json({
    success: true,
    message: "Logged in with Google successfully",
    user: publicUser(user),
  });
});

// POST /api/auth/logout
export const logout = asyncHandler(async (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "none",
  });

  res.json({ success: true, message: "Logged out successfully" });
});

// GET /api/auth/me
export const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: publicUser(req.user),
  });
});

// PATCH /api/auth/profile
export const updateProfile = asyncHandler(async (req, res) => {
  const { name, email } = req.body;

  if (typeof name !== "string" || typeof email !== "string") {
    throw new ApiError(400, "Name and email are required");
  }

  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase();

  if (!cleanName || !cleanEmail) {
    throw new ApiError(400, "Name and email are required");
  }

  // Email is unique. Exclude the signed-in user so saving an unchanged email
  // does not look like a duplicate.
  const existingUser = await User.findOne({
    email: cleanEmail,
    _id: { $ne: req.user._id },
  });

  if (existingUser) {
    throw new ApiError(409, "An account with this email already exists");
  }

  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError(404, "User not found");
  }

  user.name = cleanName;
  user.email = cleanEmail;
  await user.save();

  res.json({
    success: true,
    message: "Profile updated successfully",
    user: publicUser(user),
  });
});

// PATCH /api/auth/password
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (
    typeof currentPassword !== "string" ||
    typeof newPassword !== "string" ||
    !currentPassword ||
    !newPassword
  ) {
    throw new ApiError(400, "Current and new password are required");
  }

  if (newPassword.length < 8) {
    throw new ApiError(400, "New password must be at least 8 characters");
  }

  if (newPassword.length > 72) {
    throw new ApiError(400, "New password cannot be longer than 72 characters");
  }

  if (currentPassword === newPassword) {
    throw new ApiError(400, "New password must be different from the current password");
  }

  // The password field is excluded by default, so explicitly select it.
  const user = await User.findById(req.user._id).select("+password");
  if (!user) {
    throw new ApiError(404, "User not found");
  }
  if (!user.password) {
    throw new ApiError(
      400,
      "This account signs in with Google and has no password to change."
    );
  }
  if (!(await user.comparePassword(currentPassword))) {
    throw new ApiError(401, "Current password is incorrect");
  }

  user.password = newPassword;
  await user.save();

  res.json({
    success: true,
    message: "Password updated successfully",
  });
});
