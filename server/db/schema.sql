-- VividEnglish PostgreSQL Database Schema

CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(64) PRIMARY KEY,
    email VARCHAR(255),
    display_name VARCHAR(255),
    xp INT DEFAULT 0,
    streak INT DEFAULT 1,
    tree_stage INT DEFAULT 1,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS grammar_lessons (
    id VARCHAR(64) PRIMARY KEY,
    level VARCHAR(10) NOT NULL,
    title VARCHAR(255) NOT NULL,
    title_vi VARCHAR(255),
    lesson_group VARCHAR(100),
    formula TEXT,
    summary TEXT,
    example TEXT,
    mistake TEXT,
    data JSONB NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_grammar_level ON grammar_lessons(level);

CREATE TABLE IF NOT EXISTS vocabulary_topics (
    id VARCHAR(64) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    eyebrow VARCHAR(100),
    accent VARCHAR(50),
    description TEXT,
    word_count INT DEFAULT 200,
    cards_data JSONB,
    exercises_data JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_lesson_progress (
    user_id VARCHAR(64) REFERENCES users(id) ON DELETE CASCADE,
    lesson_id VARCHAR(64) REFERENCES grammar_lessons(id) ON DELETE CASCADE,
    score_percent INT DEFAULT 100,
    stars INT DEFAULT 3,
    completed_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (user_id, lesson_id)
);

CREATE TABLE IF NOT EXISTS user_srs_cards (
    user_id VARCHAR(64) REFERENCES users(id) ON DELETE CASCADE,
    word VARCHAR(255) NOT NULL,
    topic VARCHAR(64),
    ease_factor REAL DEFAULT 2.5,
    interval_days INT DEFAULT 0,
    reps INT DEFAULT 0,
    lapses INT DEFAULT 0,
    due_at TIMESTAMPTZ,
    last_grade VARCHAR(20),
    last_reviewed_at TIMESTAMPTZ,
    PRIMARY KEY (user_id, word)
);

CREATE INDEX IF NOT EXISTS idx_srs_due ON user_srs_cards(user_id, due_at);

CREATE TABLE IF NOT EXISTS user_wordbook (
    id BIGSERIAL PRIMARY KEY,
    user_id VARCHAR(64) REFERENCES users(id) ON DELETE CASCADE,
    word VARCHAR(255) NOT NULL,
    meaning TEXT,
    phonetic VARCHAR(100),
    note TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS app_metadata (
    key VARCHAR(64) PRIMARY KEY,
    data JSONB NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

