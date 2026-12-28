import genToken from "../config/token.js";
import { adminAuth } from "../config/firebaseAdmin.js";
import User from "../models/user.model.js";

const isProd = process.env.NODE_ENV === "production" || Boolean(process.env.RENDER);


export const cookieOptions = {
  httpOnly: true,
  secure: isProd, // true in production (HTTPS)
  sameSite: isProd ? "none" : "lax",
};

export const googleAuth = async (req, res) => {
  try {
    const { idToken } = req.body;

    if (!idToken) {
      return res.status(400).json({ message: "Google ID token is required." });
    }

    // Verify the token with Firebase so the email/name can't be spoofed by the client.
    let decoded;
    try {
      decoded = await adminAuth.verifyIdToken(idToken);
    } catch (err) {
      return res.status(401).json({ message: "Invalid or expired Google token." });
    }

    const email = decoded.email?.toLowerCase();
    if (!email || decoded.email_verified === false) {
      return res.status(401).json({ message: "Google account email is not verified." });
    }
    const name = decoded.name || email.split("@")[0];

    let user = await User.findOne({ email });
    if (!user) {
      user = await User.create({ name, email });
    }

    const token = genToken(user._id);

    res.cookie("token", token, {
      ...cookieOptions,
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    return res.status(200).json(user);
  } catch (error) {
    return res.status(500).json({ message: `Google auth error: ${error.message}` });
  }
};

export const logOut = async (req, res) => {
  try {
    res.clearCookie("token", cookieOptions);
    return res.status(200).json({ message: "Logout successfully" });
  } catch (error) {
    return res.status(500).json({ message: `Logout error: ${error.message}` });
  }
};
