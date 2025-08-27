import jwt from "jsonwebtoken";

export const authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  console.log("🔍 Auth Debug - Header:", authHeader);
  console.log("🎫 Auth Debug - Token:", token);

  if (!token) {
    console.log("❌ No token provided");
    return res.status(401).json({ message: "Not logged" });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      console.log("🚨 JWT Error:", err.message);
      return res.status(403).json({ message: "Invalid login session!" });
    }
    console.log("✅ User authenticated:", user.username);
    req.user = user;
    next();
  });
};
