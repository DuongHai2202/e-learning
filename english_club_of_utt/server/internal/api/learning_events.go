package api

import (
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"math"
	"strings"
	"time"
)

type learningEventResult struct {
	ID        int64
	XPAwarded int
	Inserted  bool
	TotalXP   int
	TreeStage int
	Streak    int
}

// learningEventQuerier is implemented by both *sql.DB and *sql.Tx. Keeping
// streak reads behind this small interface lets event writes refresh the
// user's streak atomically while read endpoints can repair a stale legacy
// value without duplicating the date-window logic.
type learningEventQuerier interface {
	Query(query string, args ...any) (*sql.Rows, error)
	QueryRow(query string, args ...any) *sql.Row
}

func calculateLearningStreak(activeDays []string, today string) int {
	current, err := time.Parse("2006-01-02", strings.TrimSpace(today))
	if err != nil {
		return 0
	}

	daySet := make(map[string]struct{}, len(activeDays))
	for _, value := range activeDays {
		value = strings.TrimSpace(value)
		if _, err := time.Parse("2006-01-02", value); err == nil {
			daySet[value] = struct{}{}
		}
	}
	if len(daySet) == 0 {
		return 0
	}

	todayKey := current.Format("2006-01-02")
	start := current
	if _, ok := daySet[todayKey]; !ok {
		start = current.AddDate(0, 0, -1)
		if _, ok := daySet[start.Format("2006-01-02")]; !ok {
			return 0
		}
	}

	streak := 0
	for cursor := start; ; cursor = cursor.AddDate(0, 0, -1) {
		if _, ok := daySet[cursor.Format("2006-01-02")]; !ok {
			break
		}
		streak++
	}
	return streak
}

func learningActivityStreak(q learningEventQuerier, userID string) (int, bool, error) {
	userID = strings.TrimSpace(userID)
	if userID == "" {
		return 0, false, errors.New("user id is required")
	}

	rows, err := q.Query(`
		SELECT DISTINCT (created_at::date)::text
		FROM learning_events
		WHERE user_id = $1
		ORDER BY (created_at::date)::text DESC
		LIMIT 400
	`, userID)
	if err != nil {
		return 0, false, fmt.Errorf("load learning activity dates: %w", err)
	}
	defer rows.Close()

	activeDays := make([]string, 0, 30)
	for rows.Next() {
		var day string
		if err := rows.Scan(&day); err != nil {
			return 0, false, fmt.Errorf("scan learning activity date: %w", err)
		}
		activeDays = append(activeDays, day)
	}
	if err := rows.Err(); err != nil {
		return 0, false, fmt.Errorf("iterate learning activity dates: %w", err)
	}
	if len(activeDays) == 0 {
		return 0, false, nil
	}

	var today string
	if err := q.QueryRow("SELECT CURRENT_DATE::text").Scan(&today); err != nil {
		return 0, false, fmt.Errorf("load database current date: %w", err)
	}
	return calculateLearningStreak(activeDays, today), true, nil
}

// recordLearningEventTx is the single server-side entry point for XP and
// learner-skill updates. Callers must run it inside their existing transaction.
// The idempotency key makes retries safe without trusting a client-provided XP.
func recordLearningEventTx(tx *sql.Tx, userID string, eventType string, source string, entityID string, conceptID string, payload map[string]any, xp int, idempotencyKey string) (learningEventResult, error) {
	if tx == nil {
		return learningEventResult{}, errors.New("transaction is required")
	}
	userID = strings.TrimSpace(userID)
	eventType = strings.TrimSpace(eventType)
	source = strings.TrimSpace(source)
	idempotencyKey = strings.TrimSpace(idempotencyKey)
	if userID == "" || eventType == "" || source == "" || idempotencyKey == "" {
		return learningEventResult{}, errors.New("user, event type, source and idempotency key are required")
	}
	if xp < 0 {
		xp = 0
	}
	if payload == nil {
		payload = map[string]any{}
	}
	payloadBytes, err := json.Marshal(payload)
	if err != nil {
		return learningEventResult{}, fmt.Errorf("marshal learning event payload: %w", err)
	}

	var result learningEventResult
	err = tx.QueryRow(`
		INSERT INTO learning_events (user_id, event_type, source, entity_id, concept_id, payload, xp_awarded, idempotency_key)
		VALUES ($1, $2, $3, NULLIF($4, ''), NULLIF($5, ''), $6::jsonb, $7, $8)
		ON CONFLICT (user_id, idempotency_key) DO NOTHING
		RETURNING id, xp_awarded
	`, userID, eventType, source, entityID, conceptID, string(payloadBytes), xp, idempotencyKey).Scan(&result.ID, &result.XPAwarded)

	if err == sql.ErrNoRows {
		if err := tx.QueryRow(`
			SELECT id, xp_awarded
			FROM learning_events
			WHERE idempotency_key = $1 AND user_id = $2
		`, idempotencyKey, userID).Scan(&result.ID, &result.XPAwarded); err != nil {
			return learningEventResult{}, fmt.Errorf("load idempotent learning event: %w", err)
		}
		result.Inserted = false
		return result, nil
	}
	if err != nil {
		return learningEventResult{}, fmt.Errorf("insert learning event: %w", err)
	}
	result.Inserted = true

	var totalXP int
	if err := tx.QueryRow(`
		UPDATE users
		SET xp = GREATEST(0, COALESCE(xp, 0) + $2), updated_at = NOW()
		WHERE id = $1
		RETURNING xp
	`, userID, result.XPAwarded).Scan(&totalXP); err != nil {
		return learningEventResult{}, fmt.Errorf("update learner XP: %w", err)
	}
	result.TotalXP = totalXP
	result.TreeStage = treeStageForXP(totalXP)
	if _, err := tx.Exec("UPDATE users SET tree_stage = $2, updated_at = NOW() WHERE id = $1", userID, result.TreeStage); err != nil {
		return learningEventResult{}, fmt.Errorf("update learner tree stage: %w", err)
	}

	if streak, hasActivity, err := learningActivityStreak(tx, userID); err != nil {
		return learningEventResult{}, err
	} else if hasActivity {
		result.Streak = streak
		if _, err := tx.Exec("UPDATE users SET streak = $2, updated_at = NOW() WHERE id = $1", userID, streak); err != nil {
			return learningEventResult{}, fmt.Errorf("update learner streak: %w", err)
		}
	}

	if conceptID != "" {
		skill := "general"
		if value, ok := payload["skill"].(string); ok && strings.TrimSpace(value) != "" {
			skill = strings.TrimSpace(value)
		}
		success := false
		if value, ok := payload["success"].(bool); ok {
			success = value
		}
		delta := -5
		if success {
			delta = 10
		}
		_, err := tx.Exec(`
			INSERT INTO learner_skill_states (user_id, skill, concept_id, mastery_score, attempt_count, success_count, last_seen_at, last_success_at, updated_at)
			VALUES ($1, $2, $3, GREATEST(0, LEAST(100, $4)), 1, $5, NOW(), CASE WHEN $5 = 1 THEN NOW() ELSE NULL END, NOW())
			ON CONFLICT (user_id, skill, concept_id) DO UPDATE SET
				mastery_score = GREATEST(0, LEAST(100, learner_skill_states.mastery_score + $4)),
				attempt_count = learner_skill_states.attempt_count + 1,
				success_count = learner_skill_states.success_count + $5,
				last_seen_at = NOW(),
				last_success_at = CASE WHEN $5 = 1 THEN NOW() ELSE learner_skill_states.last_success_at END,
				updated_at = NOW()
		`, userID, skill, conceptID, delta, boolInt(success))
		if err != nil {
			return learningEventResult{}, fmt.Errorf("update learner skill state: %w", err)
		}
	}
	return result, nil
}

func boolInt(value bool) int {
	if value {
		return 1
	}
	return 0
}

func treeStageForXP(xp int) int {
	switch {
	case xp >= 1500:
		return 6
	case xp >= 1000:
		return 5
	case xp >= 600:
		return 4
	case xp >= 300:
		return 3
	case xp >= 100:
		return 2
	default:
		return 1
	}
}

func normalizedScore(value int) int {
	return int(math.Max(0, math.Min(100, float64(value))))
}
