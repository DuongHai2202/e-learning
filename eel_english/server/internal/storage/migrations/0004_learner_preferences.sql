CREATE TABLE IF NOT EXISTS learner_preferences (
    user_id VARCHAR(64) PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    target_level VARCHAR(10) NOT NULL DEFAULT 'B1-B2',
    daily_xp_goal INT NOT NULL DEFAULT 60,
    preferred_accent VARCHAR(10) NOT NULL DEFAULT 'en-US',
    preferred_speech_rate REAL NOT NULL DEFAULT 0.95,
    preferred_neural_voice VARCHAR(16) NOT NULL DEFAULT 'Aoede',
    preferred_silence_pause_ms INT NOT NULL DEFAULT 2000,
    language VARCHAR(5) NOT NULL DEFAULT 'vi',
    text_size VARCHAR(1) NOT NULL DEFAULT 'm',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_learner_preferences_updated
    ON learner_preferences(updated_at DESC);
