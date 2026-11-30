import jwt from "jsonwebtoken";

const SEVEN_DAYS_IN_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Creates a signed JWT and stores it in an httpOnly cookie.
 * httpOnly means JavaScript in the browser cannot read the token,
 * which protects it from XSS attacks.
 */
const sendTokenCookie = (res, userId) => {
  const token = jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

  res.cookie("token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "none",
    maxAge: SEVEN_DAYS_IN_MS,
  });

  return token;
};

export default sendTokenCookie;
