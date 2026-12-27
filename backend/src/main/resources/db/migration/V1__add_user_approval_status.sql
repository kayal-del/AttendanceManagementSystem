-- Safe, non-destructive upgrade for databases created before approval_status existed.
-- Existing users remain approved; the existing active flag continues to control admin deactivation.
ALTER TABLE users ADD COLUMN IF NOT EXISTS approval_status varchar(20);

UPDATE users
SET approval_status = 'APPROVED'
WHERE approval_status IS NULL;

ALTER TABLE users ALTER COLUMN approval_status SET DEFAULT 'APPROVED';
ALTER TABLE users ALTER COLUMN approval_status SET NOT NULL;
