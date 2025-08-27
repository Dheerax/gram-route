import express from "express";
import pool from "../config/database.js";
import { authenticateToken } from "../middleware/auth.js";

const router = express.Router();

// USER STATS ROUTE
router.get("/:userId/stats", authenticateToken, async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);
    const requestingUserId = req.user.userId;

    if (requestingUserId !== userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const statsQuery = `
    SELECT
      COUNT(*) as total_reports,
      COUNT(CASE WHEN status = 'resolved' THEN 1 END) as resolved_reports,
      COUNT(CASE WHEN status IN ('pending', 'in-progress') THEN 1 END) as pending_reports
    FROM reports
    WHERE user_id = $1`;

    const statsResult = await pool.query(statsQuery, [userId]);
    const stats = statsResult.rows[0];

    const userResult = await pool.query("SELECT score FROM users WHERE id = $1", [userId]);
    const points = userResult.rows[0]?.score || (parseInt(stats.resolved_reports) * 10);

    res.json({
      totalReports: parseInt(stats.total_reports),
      resolvedReports: parseInt(stats.resolved_reports),
      pendingReports: parseInt(stats.pending_reports),
      points
    });
  } catch (error) {
    console.error("Error fetching user stats:", error);
    res.status(500).json({ message: "Server Error" });
  }
});

export default router;
