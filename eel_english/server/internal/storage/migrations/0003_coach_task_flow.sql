-- Coach V3 task-first flow metadata. Existing Coach V2 rows remain valid.

ALTER TABLE coach_missions
    ADD COLUMN IF NOT EXISTS task_type VARCHAR(64) NOT NULL DEFAULT 'guided_scenario',
    ADD COLUMN IF NOT EXISTS communication_goals JSONB NOT NULL DEFAULT '[]'::jsonb,
    ADD COLUMN IF NOT EXISTS support_policy JSONB NOT NULL DEFAULT '["repeat", "keyword", "sentence_frame", "model"]'::jsonb,
    ADD COLUMN IF NOT EXISTS estimated_minutes INT NOT NULL DEFAULT 6;

ALTER TABLE coach_sessions
    ADD COLUMN IF NOT EXISTS task_state VARCHAR(32) NOT NULL DEFAULT 'pre_task',
    ADD COLUMN IF NOT EXISTS support_count INT NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS repair_count INT NOT NULL DEFAULT 0;

ALTER TABLE coach_turns
    ADD COLUMN IF NOT EXISTS support_level INT NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS task_state VARCHAR(32) NOT NULL DEFAULT 'active';

ALTER TABLE coach_evaluations
    ADD COLUMN IF NOT EXISTS scoring_available BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS score_source VARCHAR(64) NOT NULL DEFAULT 'reference_rubric';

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
