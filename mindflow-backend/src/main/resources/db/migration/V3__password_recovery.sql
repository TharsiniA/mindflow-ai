-- Additive migration; existing accounts and sessions remain valid until a password change.
ALTER TABLE users ADD COLUMN password_version bigint NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN password_reset_hash varchar(64);
ALTER TABLE users ADD COLUMN password_reset_expires_at timestamp(6);
ALTER TABLE users ADD COLUMN password_reset_requested_at timestamp(6);
CREATE UNIQUE INDEX ux_users_password_reset_hash ON users(password_reset_hash);
