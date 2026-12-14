-- Coach V2 retries must be safe. A browser may retry a request after a
-- network timeout, so the canonical turn/evaluation needs a stable request id
-- and the original raw evaluation for replay.

ALTER TABLE coach_turns
    ADD COLUMN IF NOT EXISTS request_id VARCHAR(180);

CREATE UNIQUE INDEX IF NOT EXISTS idx_coach_turns_request
    ON coach_turns(session_id, request_id)
    WHERE request_id IS NOT NULL;

ALTER TABLE coach_evaluations
    ADD COLUMN IF NOT EXISTS raw_evaluation JSONB NOT NULL DEFAULT '{}'::jsonb;
