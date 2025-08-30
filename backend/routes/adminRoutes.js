import express from "express";
import pool from "../config/database.js";
import { requireAdmin } from "../middleware/adminAuth.js";

const router = express.Router();

// GET ALL REPORTS (for admin)
router.get("/reports", requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT r.*, u.username, u.email, u.is_active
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

// UPDATE REPORT STATUS
router.put("/reports/:id/status", requireAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    const reportId = req.params.id;
    
    if (!['pending', 'in-progress', 'resolved'].includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    const resolved_at = status === 'resolved' ? 'CURRENT_TIMESTAMP' : null;
    const resolved_by = status === 'resolved' ? req.user.userId : null;

    const result = await pool.query(
      `UPDATE reports 
       SET status = $1, resolved_at = ${resolved_at ? 'CURRENT_TIMESTAMP' : 'NULL'}, resolved_by = $2
       WHERE id = $3 
       RETURNING *`,
      [status, resolved_by, reportId]
    );

    res.json({ success: true, report: result.rows[0] });
  } catch (error) {
    console.error('Database Error', error);
    res.status(500).json({ message: "Database error" });
  }
});

// GET ADMIN STATS
router.get("/stats", requireAdmin, async (req, res) => {
  try {
    const stats = await pool.query(`
      SELECT 
        COUNT(*) as total_reports,
        COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_reports,
        COUNT(CASE WHEN status = 'in-progress' THEN 1 END) as in_progress_reports,
        COUNT(CASE WHEN status = 'resolved' THEN 1 END) as resolved_reports,
        (SELECT COUNT(*) FROM users WHERE is_active = true) as active_users,
        (SELECT COUNT(*) FROM users WHERE is_active = false) as inactive_users
      FROM reports
    `);
    
    res.json({ stats: stats.rows[0] });
  } catch (error) {
    console.error('Database Error', error);
    res.status(500).json({ message: "Database error" });
  }
});

router.put("/users/:id/deactivate", requireAdmin, async (req, res) => {
  try {
    const userId = req.params.id;
    
    const result = await pool.query(
      "UPDATE users SET is_active = FALSE WHERE id = $1 RETURNING *",
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

      res.json({
        success: true,
        message: "User deacticated successfully",
        user: result.rows[0]
      });
  } catch (error) {
    console.error("Error deactivating user:", error);
    res.status(500).json({
      success: false, 
      message: "Failed to deactivate user"
    });
  }
});

router.put("/users/:id/activate", requireAdmin, async (req, res) => {
  try {
    const userId = req.params.id;
    
    const result = await pool.query(
      "UPDATE users SET is_active = TRUE WHERE id = $1 RETURNING *",
      [userId]
    );

    res.json({
      success: true,
      message: "User activated successfully",
      user: result.rows[0]
    });
  } catch (error) {
    console.error("Error activating user: ", error);
    res.status(500).json({
      success: false,
      message: "Failed to activate user"
    });
  }
})

export default router;
