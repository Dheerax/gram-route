import express from "express";
import pool from "../config/database.js";
import { authenticateToken } from "../middleware/auth.js";

const router = express.Router();

// CREATE REPORT
router.post("/", authenticateToken, async (req, res) => {
  console.log("Received Data: ", req.body);

  const { title, description, category, latitude, longitude, image_url, image_public_id } = req.body;
  const userId = req.user.userId;

  if (!title || !description || !category) {
    return res.status(400).json({
      success: false,
      message: "Title, description and category are required",
    });
  }

  try {
    const result = await pool.query(
      `INSERT INTO reports (user_id, title, description, category, latitude, longitude, status, created_at, image_url, image_public_id)
                VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP,$8, $9)
                RETURNING *`,
      [userId, title.trim(), description.trim(), category, latitude, longitude, 'pending', image_url, image_public_id]
    );

    const newReport = result.rows[0];

    res.json({
      success: true,
      message: "Report saved to database",
      report: newReport,
    });
  } catch (error) {
    console.error("Database error: ", error);
    res.status(500).json({
      success: false,
      message: "Failed to save report",
    });
  }
});

// GET USER'S REPORTS
router.get("/", authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    console.log("Fetching reports for user:", userId);
    const result = await pool.query(
      "SELECT * FROM reports WHERE user_id = $1 ORDER BY created_at",
      [userId]
    );
    res.json({ reports: result.rows });
  } catch (error) {
    console.error("Database error:", error);
    res.status(500).json({ message: "Database error" });
  }
});

router.get("/:reportId", authenticateToken, async (req, res) => {
  try {
    
  }
})

export default router;
