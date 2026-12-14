CREATE TABLE IF NOT EXISTS user_reminder_preferences (
    user_id VARCHAR(64) PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    enabled BOOLEAN NOT NULL DEFAULT FALSE,
    local_time VARCHAR(5) NOT NULL DEFAULT '20:00',
    timezone VARCHAR(64) NOT NULL DEFAULT 'Asia/Bangkok',
    last_sent_on DATE,
    last_attempt_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE user_reminder_preferences
    ADD COLUMN IF NOT EXISTS last_attempt_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_reminder_preferences_due
    ON user_reminder_preferences(enabled, local_time, timezone);
