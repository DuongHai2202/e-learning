-- Idempotency belongs to a learner. A client retry key from one account must
-- never block the same logical key for another account.
ALTER TABLE learning_events
    DROP CONSTRAINT IF EXISTS learning_events_idempotency_key_key;

CREATE UNIQUE INDEX IF NOT EXISTS idx_learning_events_user_idempotency
    ON learning_events(user_id, idempotency_key);
