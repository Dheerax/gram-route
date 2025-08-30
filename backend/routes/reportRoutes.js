import express from "express";
import pool from "../config/database.js";
import { authenticateToken } from "../middleware/auth.js";
import { v2 as cloudinary } from "cloudinary";
import { validateReport } from "../services/aiServices.js"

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

  console.log("🤖 Running AI validation...");
  const aiAnalysis = await validateReport(title, description);
  console.log("🤖 AI Analysis result:", aiAnalysis);

  if (!aiAnalysis.isLegit && aiAnalysis.confidence > 70) {
    console.log("❌ Report rejected by AI");
    return res.status(400).json({
      success: false,
      message: "Report flagged by AI as potentially spam/fake",
      aiReason: aiAnalysis.reason,
      confidence: aiAnalysis.confidence
    });
  }

  console.log("✅ Report approved by AI");

  try {
    const result = await pool.query(
      `INSERT INTO reports (user_id, title, description, category, latitude, longitude, status, created_at, image_url, image_public_id, location_address)
                VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP,$8, $9, $10)
                RETURNING *`,
      [userId, title.trim(), description.trim(), category, latitude, longitude, 'pending', image_url, image_public_id, aiAnalysis.extractedLocation || null]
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

// Delete report route and image from cloudinary
router.delete("/:reportId", authenticateToken, async (req, res) => {
  try {
    const reportId = parseInt(req.params.reportId);
    const userId = req.user.userId;
    const isAdmin = req.user.isAdmin;

    // First, get the report to check ownership and get image public_id
    const reportResult = await pool.query(
      "SELECT * FROM reports WHERE id = $1", [reportId]
    );

    if (reportResult.rows.length === 0) {
      return res.status(404).json({success: false, message: "Report not found"});
    }

    const report = reportResult.rows[0];

    // Check if user owns the report or is admin
    if (report.user_id !== userId && !isAdmin) {
      return res.status(403).json({success: false, message: "You do not have permission to delete this report"});
    }

    // Delete image from Cloudinary if it exists
    if (report.image_public_id) {
      try {
        await cloudinary.uploader.destroy(report.image_public_id);
        console.log(`Deleted image from Cloudinary: ${report.image_public_id}`);
      } catch (cloudinaryError) {
        console.error("Failed to delete image from Cloudinary:", cloudinaryError);
        // Continue with database deletion even if Cloudinary fails
      }
    }

    // Delete from database
    const deleteResult = await pool.query(
      "DELETE FROM reports WHERE id = $1 RETURNING *",
      [reportId]
    );

    if (deleteResult.rows.length > 0) {
      res.json({ success: true, message: "Report deleted successfully" });
    } else {
      res.status(500).json({ success: false, message: "Failed to delete report from database" });
    }
  } catch (error) {
    console.error("Database error:", error);
    res.status(500).json({ success: false, message: "Database error" });
  }
});

router.patch("/:reportId", authenticateToken, async (req, res) => {
  const reportId = parseInt(req.params.reportId);
  const { status } = req.body;

  if (!status) {
    return res.status(400).json({ success: false, message: "Status is required" });
  }

  try {
    const result = await pool.query(
      "UPDATE reports SET status = $1 WHERE id = $2 RETURNING *",
      [status, reportId]
    );

    if (result.rows.length > 0) {
      res.json({ success: true, message: "Report updated successfully", report: result.rows[0] });
    } else {
      res.status(404).json({ success: false, message: "Report not found" });
    }
  } catch (error) {
    console.error("Database error:", error);
    res.status(500).json({ success: false, message: "Database error" });
  }
});



export default router;
