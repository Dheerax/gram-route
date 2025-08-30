-- Add admin and active status columns to users table
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS is_admin BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;

-- Make the first user (you) an admin
-- UPDATE users SET is_admin = TRUE WHERE id = 1;

-- Add resolved tracking to reports table
ALTER TABLE reports 
ADD COLUMN IF NOT EXISTS resolved_at TIMESTAMP,
ADD COLUMN IF NOT EXISTS resolved_by INTEGER REFERENCES users(id);

-- Optional: Add index for better performance
CREATE INDEX IF NOT EXISTS idx_users_admin ON users(is_admin);
CREATE INDEX IF NOT EXISTS idx_users_active ON users(is_active);
CREATE INDEX IF NOT EXISTS idx_reports_status ON reports(status);
