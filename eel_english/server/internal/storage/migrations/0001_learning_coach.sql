-- EEL Coach V2 foundation. Existing tables remain backward compatible while
-- new learning events and coach sessions become the canonical model.

CREATE TABLE IF NOT EXISTS learning_events (
    id BIGSERIAL PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    event_type VARCHAR(80) NOT NULL,
    source VARCHAR(40) NOT NULL,
    entity_id VARCHAR(128),
    concept_id VARCHAR(160),
    payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    xp_awarded INT NOT NULL DEFAULT 0,
    idempotency_key VARCHAR(180) NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_learning_events_user_time
    ON learning_events(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_learning_events_concept
    ON learning_events(user_id, concept_id, created_at DESC);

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

CREATE INDEX IF NOT EXISTS idx_coach_missions_user_status
    ON coach_missions(user_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS coach_sessions (
    id BIGSERIAL PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    mission_id BIGINT REFERENCES coach_missions(id) ON DELETE SET NULL,
    mode VARCHAR(40) NOT NULL DEFAULT 'guided',
    status VARCHAR(32) NOT NULL DEFAULT 'active',
    provider VARCHAR(64),
    engine_mode VARCHAR(64),
    fallback_count INT NOT NULL DEFAULT 0,
    aggregate_evaluation JSONB NOT NULL DEFAULT '{}'::jsonb,
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ended_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_coach_sessions_user_time
    ON coach_sessions(user_id, started_at DESC);

CREATE TABLE IF NOT EXISTS coach_turns (
    id BIGSERIAL PRIMARY KEY,
    session_id BIGINT NOT NULL REFERENCES coach_sessions(id) ON DELETE CASCADE,
    turn_index INT NOT NULL,
    input_mode VARCHAR(16) NOT NULL DEFAULT 'text',
    transcript TEXT NOT NULL,
    transcript_confidence REAL,
    audio_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    assistant_text TEXT,
    status VARCHAR(32) NOT NULL DEFAULT 'evaluated',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (session_id, turn_index)
);

CREATE INDEX IF NOT EXISTS idx_coach_turns_session
    ON coach_turns(session_id, turn_index);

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
    evidence JSONB NOT NULL DEFAULT '[]'::jsonb,
    diagnosed_errors JSONB NOT NULL DEFAULT '[]'::jsonb,
    next_action JSONB NOT NULL DEFAULT '{}'::jsonb,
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

CREATE INDEX IF NOT EXISTS idx_coach_repairs_session
    ON coach_repairs(session_id, created_at DESC);

ALTER TABLE user_mistakes ADD COLUMN IF NOT EXISTS source VARCHAR(40) DEFAULT 'unknown';
ALTER TABLE user_mistakes ADD COLUMN IF NOT EXISTS skill VARCHAR(64) DEFAULT 'grammar';
ALTER TABLE user_mistakes ADD COLUMN IF NOT EXISTS severity VARCHAR(20) DEFAULT 'medium';
ALTER TABLE user_mistakes ADD COLUMN IF NOT EXISTS confidence REAL;
ALTER TABLE user_mistakes ADD COLUMN IF NOT EXISTS mastery_status VARCHAR(24) DEFAULT 'open';
ALTER TABLE user_mistakes ADD COLUMN IF NOT EXISTS resolved_by VARCHAR(40);

CREATE INDEX IF NOT EXISTS idx_mistakes_skill_status
    ON user_mistakes(user_id, skill, mastery_status, last_seen_at DESC);

ALTER TABLE user_srs_cards ADD COLUMN IF NOT EXISTS card_type VARCHAR(32) DEFAULT 'word';
ALTER TABLE user_srs_cards ADD COLUMN IF NOT EXISTS source_mistake_id BIGINT;
ALTER TABLE user_srs_cards ADD COLUMN IF NOT EXISTS source_session_id BIGINT;

ALTER TABLE speaking_sessions ADD COLUMN IF NOT EXISTS mission_id BIGINT;
ALTER TABLE speaking_sessions ADD COLUMN IF NOT EXISTS mode VARCHAR(40) DEFAULT 'legacy';
ALTER TABLE speaking_sessions ADD COLUMN IF NOT EXISTS status VARCHAR(32) DEFAULT 'completed';
ALTER TABLE speaking_sessions ADD COLUMN IF NOT EXISTS started_at TIMESTAMPTZ;
ALTER TABLE speaking_sessions ADD COLUMN IF NOT EXISTS ended_at TIMESTAMPTZ;
ALTER TABLE speaking_sessions ADD COLUMN IF NOT EXISTS aggregate_evaluation JSONB DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_mistakes_source
    ON user_mistakes(user_id, source, created_at DESC);
