-- ECU — English Club of UTT PostgreSQL Database Schema

CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(64) PRIMARY KEY,
    email VARCHAR(255),
    display_name VARCHAR(255),
    xp INT DEFAULT 0,
    streak INT DEFAULT 0,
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
    front_text TEXT,
    back_text TEXT,
    meaning TEXT,
    note TEXT,
    example TEXT,
    source VARCHAR(64) DEFAULT 'manual',
    concept_id VARCHAR(160),
    card_type VARCHAR(32) DEFAULT 'word',
    source_mistake_id BIGINT,
    source_session_id BIGINT,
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

CREATE TABLE IF NOT EXISTS speaking_sessions (
    id BIGSERIAL PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL,
    topic_id VARCHAR(64),
    topic_title VARCHAR(255),
    turns_count INT DEFAULT 0,
    avg_score INT DEFAULT 0,
    cefr_level VARCHAR(16),
    mission_id BIGINT,
    mode VARCHAR(40) DEFAULT 'legacy',
    status VARCHAR(32) DEFAULT 'completed',
    started_at TIMESTAMPTZ,
    ended_at TIMESTAMPTZ,
    aggregate_evaluation JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS speaking_turns (
    id BIGSERIAL PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL,
    client_session_id VARCHAR(128) NOT NULL,
    turn_index INT NOT NULL,
    transcript TEXT NOT NULL,
    assistant_text TEXT,
    corrected_sentence TEXT,
    evaluation JSONB,
    engine_mode VARCHAR(64),
    provider VARCHAR(64),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (user_id, client_session_id, turn_index)
);

CREATE INDEX IF NOT EXISTS idx_speaking_turns_user ON speaking_turns(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS user_mistakes (
    id BIGSERIAL PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL,
    category VARCHAR(64),
    topic_id VARCHAR(64),
    topic_title VARCHAR(255),
    question_text TEXT,
    wrong_answer TEXT,
    correct_answer TEXT,
    quick_rule TEXT,
    similar_example TEXT,
    concept_id VARCHAR(160),
    occurrence_count INT DEFAULT 1,
    last_seen_at TIMESTAMPTZ DEFAULT NOW(),
    is_resolved BOOLEAN DEFAULT FALSE,
    resolved_at TIMESTAMPTZ,
    source VARCHAR(40) DEFAULT 'unknown',
    skill VARCHAR(64) DEFAULT 'grammar',
    severity VARCHAR(20) DEFAULT 'medium',
    confidence REAL,
    mastery_status VARCHAR(24) DEFAULT 'open',
    resolved_by VARCHAR(40),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mistakes_concept ON user_mistakes(user_id, concept_id, is_resolved);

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

CREATE TABLE IF NOT EXISTS user_daily_workouts (
    id VARCHAR(128) PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token VARCHAR(128) UNIQUE NOT NULL,
    items JSONB NOT NULL,
    completed BOOLEAN DEFAULT FALSE,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_reminder_preferences (
    user_id VARCHAR(64) PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    enabled BOOLEAN NOT NULL DEFAULT FALSE,
    local_time VARCHAR(5) NOT NULL DEFAULT '20:00',
    timezone VARCHAR(64) NOT NULL DEFAULT 'Asia/Bangkok',
    last_sent_on DATE,
    last_attempt_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reminder_preferences_due
    ON user_reminder_preferences(enabled, local_time, timezone);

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

CREATE TABLE IF NOT EXISTS schema_migrations (
    version VARCHAR(160) PRIMARY KEY,
    applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS learning_events (
    id BIGSERIAL PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    event_type VARCHAR(80) NOT NULL,
    source VARCHAR(40) NOT NULL,
    entity_id VARCHAR(128),
    concept_id VARCHAR(160),
    payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    xp_awarded INT NOT NULL DEFAULT 0,
    idempotency_key VARCHAR(180) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_learning_events_user_time ON learning_events(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_learning_events_concept ON learning_events(user_id, concept_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_learning_events_user_idempotency ON learning_events(user_id, idempotency_key);

CREATE TABLE IF NOT EXISTS learner_skill_states (
    user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    skill VARCHAR(64) NOT NULL,
    concept_id VARCHAR(160) NOT NULL,
    mastery_score INT NOT NULL DEFAULT 0,
    attempt_count INT NOT NULL DEFAULT 0,
    success_count INT NOT NULL DEFAULT 0,
    last_seen_at TIMESTAMPTZ,
    last_success_at TIMESTAMPTZ,
    next_review_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, skill, concept_id)
);

CREATE TABLE IF NOT EXISTS coach_missions (
    id BIGSERIAL PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    scenario TEXT NOT NULL,
    mode VARCHAR(40) NOT NULL DEFAULT 'guided',
    task_type VARCHAR(64) NOT NULL DEFAULT 'guided_scenario',
    communication_goals JSONB NOT NULL DEFAULT '[]'::jsonb,
    support_policy JSONB NOT NULL DEFAULT '["repeat", "keyword", "sentence_frame", "model"]'::jsonb,
    estimated_minutes INT NOT NULL DEFAULT 6,
    target_skill VARCHAR(64),
    target_concepts JSONB NOT NULL DEFAULT '[]'::jsonb,
    target_words JSONB NOT NULL DEFAULT '[]'::jsonb,
    cefr_level VARCHAR(16),
    difficulty VARCHAR(32),
    success_criteria JSONB NOT NULL DEFAULT '[]'::jsonb,
    status VARCHAR(32) NOT NULL DEFAULT 'ready',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS coach_sessions (
    id BIGSERIAL PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    mission_id BIGINT REFERENCES coach_missions(id) ON DELETE SET NULL,
    mode VARCHAR(40) NOT NULL DEFAULT 'guided',
    status VARCHAR(32) NOT NULL DEFAULT 'active',
    task_state VARCHAR(32) NOT NULL DEFAULT 'pre_task',
    support_count INT NOT NULL DEFAULT 0,
    repair_count INT NOT NULL DEFAULT 0,
    provider VARCHAR(64),
    engine_mode VARCHAR(64),
    fallback_count INT NOT NULL DEFAULT 0,
    aggregate_evaluation JSONB NOT NULL DEFAULT '{}'::jsonb,
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ended_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS coach_turns (
    id BIGSERIAL PRIMARY KEY,
    session_id BIGINT NOT NULL REFERENCES coach_sessions(id) ON DELETE CASCADE,
    turn_index INT NOT NULL,
    request_id VARCHAR(180),
    input_mode VARCHAR(16) NOT NULL DEFAULT 'text',
    transcript TEXT NOT NULL,
    transcript_confidence REAL,
    support_level INT NOT NULL DEFAULT 0,
    task_state VARCHAR(32) NOT NULL DEFAULT 'active',
    audio_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    assistant_text TEXT,
    status VARCHAR(32) NOT NULL DEFAULT 'evaluated',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (session_id, turn_index)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_coach_turns_request ON coach_turns(session_id, request_id) WHERE request_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS coach_evaluations (
    id BIGSERIAL PRIMARY KEY,
    turn_id BIGINT NOT NULL UNIQUE REFERENCES coach_turns(id) ON DELETE CASCADE,
    overall_score INT,
    fluency_score INT,
    grammar_score INT,
    vocabulary_score INT,
    pronunciation_score INT,
    task_score INT,
    confidence REAL,
    scoring_available BOOLEAN NOT NULL DEFAULT FALSE,
    score_source VARCHAR(64) NOT NULL DEFAULT 'reference_rubric',
    evidence JSONB NOT NULL DEFAULT '[]'::jsonb,
    diagnosed_errors JSONB NOT NULL DEFAULT '[]'::jsonb,
    next_action JSONB NOT NULL DEFAULT '{}'::jsonb,
    raw_evaluation JSONB NOT NULL DEFAULT '{}'::jsonb,
    provider VARCHAR(64),
    engine_mode VARCHAR(64),
    evaluation_status VARCHAR(32),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS coach_repairs (
    id BIGSERIAL PRIMARY KEY,
    session_id BIGINT NOT NULL REFERENCES coach_sessions(id) ON DELETE CASCADE,
    turn_id BIGINT NOT NULL REFERENCES coach_turns(id) ON DELETE CASCADE,
    mistake_id BIGINT REFERENCES user_mistakes(id) ON DELETE SET NULL,
    target_sentence TEXT NOT NULL,
    attempt_number INT NOT NULL DEFAULT 1,
    submitted_text TEXT,
    score INT,
    passed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_coach_repairs_session ON coach_repairs(session_id, created_at DESC);

CREATE TABLE IF NOT EXISTS coach_feedback_items (
    id BIGSERIAL PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    session_id BIGINT NOT NULL REFERENCES coach_sessions(id) ON DELETE CASCADE,
    turn_id BIGINT REFERENCES coach_turns(id) ON DELETE SET NULL,
    category VARCHAR(64) NOT NULL,
    priority VARCHAR(24) NOT NULL DEFAULT 'normal',
    evidence TEXT NOT NULL,
    original_text TEXT,
    corrected_text TEXT,
    explanation TEXT,
    repair_type VARCHAR(64),
    status VARCHAR(32) NOT NULL DEFAULT 'open',
    next_review_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_coach_feedback_user_status
    ON coach_feedback_items(user_id, status, next_review_at);

