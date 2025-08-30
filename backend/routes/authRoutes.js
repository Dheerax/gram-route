import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import pool from "../config/database.js";

const router = express.Router();

// LOGIN ROUTE
router.get("/login", (req, res) => {
  res.json({ message: "Login Route is Working!" });
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      console.log("❌ Missing email or password");
      return res.json({
        success: false,
        message: "Email and Password are required!",
      });
    }
    
    const user = await pool.query(
      "SELECT id, username, first_name, last_name, phone, address, score, is_admin, is_active FROM users WHERE email = $1",
      [email]
    );

    if (user.rows.length === 0) {
      return res.json({ success: false, message: "User not Found!" });
    }

    // Check if user account is active
    if (!user.rows[0].is_active) {
      return res.json({ success: false, message: "Account has been deactivated. Please contact support." });
    }

    const passwordQuery = await pool.query(
      "SELECT password_hash FROM users WHERE email = $1",
      [email]
    );

    const isPasswordValid = await bcrypt.compare(password, passwordQuery.rows[0].password_hash);
    if (!isPasswordValid) {
      return res.json({ success: false, message: "Password incorrect" });
    }

    // This check is redundant since we already checked above, but keeping for clarity
    if (!user.rows[0].is_active) {
      return res.json({
        success: false, message: "Your account has been deactivated. Please contact support.",
        deactivated: true
      });
    }

    const token = jwt.sign(
      {
        userId: user.rows[0].id,
        email: email,
        username: user.rows[0].username,
        isAdmin: user.rows[0].is_admin,
      },
      process.env.JWT_SECRET || "NONE",
      { expiresIn: "24h" }
    );

    return res.json({
      success: true,
      message: "Login Successfully",
      token: token,
      user: {
        id: user.rows[0].id,
        email: email,
        username: user.rows[0].username,
        isAdmin: user.rows[0].is_admin,
      },
    });
  } catch (error) {
    console.error("💥 Login Error:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
});

// REGISTER ROUTE
router.post("/register", async (req, res) => {
  try {
    const { email, username, password } = req.body;
    if (!email || !username || !password) {
      console.log("Please fill all the fields");
      return res.json({
        success: false,
        message: "All fields are required!",
      });
    }

    const isUser = await pool.query(
      "SELECT * FROM users WHERE email = $1", 
      [email]
    );

    if (isUser.rows.length > 0) {
      console.log("User already exists with that email!");
      return res.json({
        success: false,
        message: "User already exists with that email",
      });
    }
    
    const hashed = await bcrypt.hash(password, 10);

    const inserting = await pool.query(
      "INSERT INTO users (username, email, password_hash) VALUES ($1, $2, $3) RETURNING *",
      [username, email, hashed]
    );
    
    const token = jwt.sign(
      {
        userId: inserting.rows[0].id,
        email: inserting.rows[0].email,
        username: inserting.rows[0].username,
      },
      process.env.JWT_SECRET || "NONE",
      { expiresIn: "24h" }
    );

    return res.json({
      success: true,
      message: "Registered Successfully",
      token: token,
      user: {
        id: inserting.rows[0].id,
        email: inserting.rows[0].email,
        username: inserting.rows[0].username,
      },
    });
  } catch (error) {
    console.error("💥 Register Error:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
});

export default router;