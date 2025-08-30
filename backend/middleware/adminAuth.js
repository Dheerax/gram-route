import { authenticateToken } from './auth.js';

// Middleware to check if user is admin
export const requireAdmin = (req, res, next) => {
  // First authenticate the token
  authenticateToken(req, res, (err) => {
    if (err) {
      return;
    }
    
    // Check if user has admin privileges
    if (!req.user.isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin privileges required."
      });
    }
    next();
  });
};
