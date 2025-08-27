import express from "express";
import pool from "../config/database.js";
import { authenticateToken } from "../middleware/auth.js";

const router = express.Router();

// ADMIN REPORTS ROUTE
router.get("/reports", authenticateToken, async (req, res) => {
  try {
    if (!req.user.isAdmin) {
      return res.status(403).json({ message: "Admin access required" });
    }

    const result = await pool.query(
      `SELECT r.*, u.username, u.email
      FROM reports r
      JOIN users u ON r.user_id = u.id
      ORDER BY r.created_at DESC`
    );
    res.json({ reports: result.rows });
  } catch (error) {
    console.error('Database Error', error);
    res.status(500).json({ message: "Database error" });
  }
});

export default router;
