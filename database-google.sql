USE loveccok;

-- Login Google (OAuth): simpan Google account id pada users.
-- Password tetap NULL untuk akun yang hanya login via Google.

ALTER TABLE users
    ADD COLUMN google_id VARCHAR(255) NULL,
    ADD UNIQUE INDEX uq_users_google_id (google_id);