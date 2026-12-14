package api

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"net/http"
	"strings"
	"time"
)

type examAttemptQuestion struct {
	ID             string `json:"id"`
	Skill          string `json:"skill"`
	Category       string `json:"category"`
	TopicID        string `json:"topicId"`
	TopicTitle     string `json:"topicTitle"`
	ConceptID      string `json:"conceptId"`
	QuestionText   string `json:"questionText"`
	Answer         string `json:"answer"`
	CorrectAnswer  string `json:"correctAnswer"`
	QuickRule      string `json:"quickRule"`
	SimilarExample string `json:"similarExample"`
}

type examAttemptRequest struct {
	UserID          string                `json:"userId"`
	AttemptID       string                `json:"attemptId"`
	Mode            string                `json:"mode"`
	Level           string                `json:"level"`
	DurationSeconds int                   `json:"durationSeconds"`
	Questions       []examAttemptQuestion `json:"questions"`
}

func normalizeExamAnswer(value string) string {
	value = strings.ToLower(strings.TrimSpace(value))
	value = strings.Trim(value, " 	\r\n.,!?;:")
	return strings.Join(strings.Fields(value), " ")
}

func examAnswersMatch(answer, correct string) bool {
	return normalizeExamAnswer(answer) != "" && normalizeExamAnswer(answer) == normalizeExamAnswer(correct)
}

func normalizeExamSkill(item examAttemptQuestion) string {
	raw := strings.ToLower(strings.TrimSpace(item.Skill + " " + item.Category))
	if strings.Contains(raw, "vocab") || strings.Contains(raw, "từ vựng") {
		return "vocabulary"
	}
	if strings.Contains(raw, "pronunciation") || strings.Contains(raw, "phát âm") {
		return "pronunciation"
	}
	if strings.Contains(raw, "fluency") || strings.Contains(raw, "trôi chảy") {
		return "fluency"
	}
	return "grammar"
}

func clampExamText(value string, limit int) string {
	value = strings.TrimSpace(value)
	if len([]rune(value)) <= limit {
		return value
	}
	runes := []rune(value)
	return string(runes[:limit])
}

func upsertExamMistakeTx(tx *sql.Tx, userID string, item examAttemptQuestion) error {
	category := normalizeExamSkill(item)
	topicID := clampExamText(item.TopicID, 64)
	if topicID == "" {
		topicID = "exam"
	}
	topicTitle := clampExamText(item.TopicTitle, 255)
	if topicTitle == "" {
		topicTitle = "Luyện đề tổng hợp"
	}
	conceptID := clampExamText(item.ConceptID, 160)
	if conceptID == "" {
		conceptID = deriveMistakeConcept(category, item.Answer, item.CorrectAnswer, topicID+" "+topicTitle)
	}

	var mistakeID int
	var occurrenceCount int
	err := tx.QueryRow(`
		SELECT id, COALESCE(occurrence_count, 1)
		FROM user_mistakes
		WHERE user_id = $1 AND concept_id = $2 AND is_resolved = FALSE
		ORDER BY last_seen_at DESC NULLS LAST, created_at DESC
		LIMIT 1
	`, userID, conceptID).Scan(&mistakeID, &occurrenceCount)
	if err == nil {
		occurrenceCount++
		_, err = tx.Exec(`
			UPDATE user_mistakes
			SET occurrence_count = $1, last_seen_at = NOW(),
				wrong_answer = NULLIF($2, ''), correct_answer = NULLIF($3, ''),
				quick_rule = NULLIF($4, ''), similar_example = NULLIF($5, ''),
				source = 'exam', skill = $6, severity = 'medium', mastery_status = 'open'
			WHERE id = $7 AND user_id = $8
		`, occurrenceCount, clampExamText(item.Answer, 1000), clampExamText(item.CorrectAnswer, 1000), clampExamText(item.QuickRule, 2000), clampExamText(item.SimilarExample, 2000), category, mistakeID, userID)
		return err
	}
	if err != sql.ErrNoRows {
		return err
	}

	_, err = tx.Exec(`
		INSERT INTO user_mistakes (
			user_id, category, topic_id, topic_title, question_text,
			wrong_answer, correct_answer, quick_rule, similar_example,
			concept_id, occurrence_count, last_seen_at, is_resolved,
			created_at, source, skill, severity, confidence, mastery_status
		)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 1, NOW(), FALSE, NOW(), 'exam', $11, 'medium', 1, 'open')
	`, userID, category, topicID, topicTitle, clampExamText(item.QuestionText, 3000), clampExamText(item.Answer, 1000), clampExamText(item.CorrectAnswer, 1000), clampExamText(item.QuickRule, 2000), clampExamText(item.SimilarExample, 2000), conceptID, category)
	return err
}

func (s *Server) handleExamSubmit(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")

	var req examAttemptRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, `{"error":"Invalid exam attempt payload"}`, http.StatusBadRequest)
		return
	}
	userID, authErr := requestedUserID(r.Header.Get("Authorization"), req.UserID)
	if authErr != nil {
		http.Error(w, `{"error":"Authenticated user does not match payload user"}`, http.StatusForbidden)
		return
	}
	req.UserID = userID
	// Keep derived idempotency keys comfortably below learning_events' 180-char limit.
	req.AttemptID = clampExamText(req.AttemptID, 80)
	if req.AttemptID == "" || len(req.Questions) == 0 || len(req.Questions) > 40 {
		http.Error(w, `{"error":"attemptId and 1-40 questions are required"}`, http.StatusBadRequest)
		return
	}
	if req.DurationSeconds < 0 {
		req.DurationSeconds = 0
	}
	if req.DurationSeconds > 7200 {
		req.DurationSeconds = 7200
	}
	req.Mode = clampExamText(req.Mode, 40)
	if req.Mode == "" {
		req.Mode = "balanced"
	}
	req.Level = clampExamText(req.Level, 16)

	tx, err := s.db.Begin()
	if err != nil {
		http.Error(w, `{"error":"Transaction begin error"}`, http.StatusInternalServerError)
		return
	}
	defer tx.Rollback()

	summaryKey := fmt.Sprintf("exam:%s:%s:summary", req.UserID, req.AttemptID)
	var duplicate bool
	if err := tx.QueryRow(`SELECT EXISTS (SELECT 1 FROM learning_events WHERE user_id = $1 AND idempotency_key = $2)`, req.UserID, summaryKey).Scan(&duplicate); err != nil {
		http.Error(w, `{"error":"Could not verify exam attempt"}`, http.StatusInternalServerError)
		return
	}
	if duplicate {
		_ = tx.Commit()
		_ = json.NewEncoder(w).Encode(map[string]any{
			"status":    "ok",
			"duplicate": true,
			"attemptId": req.AttemptID,
		})
		return
	}

	correctCount := 0
	newMistakes := 0
	for index, item := range req.Questions {
		item.ID = clampExamText(item.ID, 128)
		if item.ID == "" {
			item.ID = fmt.Sprintf("question-%d", index+1)
		}
		item.Skill = normalizeExamSkill(item)
		isCorrect := examAnswersMatch(item.Answer, item.CorrectAnswer)
		if isCorrect {
			correctCount++
		} else {
			if err := upsertExamMistakeTx(tx, req.UserID, item); err != nil {
				http.Error(w, `{"error":"Could not persist exam mistake"}`, http.StatusInternalServerError)
				return
			}
			newMistakes++
		}

		conceptID := clampExamText(item.ConceptID, 160)
		if conceptID == "" {
			conceptID = deriveMistakeConcept(item.Skill, item.Answer, item.CorrectAnswer, item.TopicID+" "+item.TopicTitle)
		}
		itemKey := fmt.Sprintf("exam:%s:%s:q:%d", req.UserID, req.AttemptID, index)
		if _, err := recordLearningEventTx(
			tx,
			req.UserID,
			"exam_question_answered",
			"exam",
			item.ID,
			conceptID,
			map[string]any{
				"skill":     item.Skill,
				"success":   isCorrect,
				"attemptId": req.AttemptID,
				"mode":      req.Mode,
			},
			0,
			itemKey,
		); err != nil {
			http.Error(w, `{"error":"Could not record exam question"}`, http.StatusInternalServerError)
			return
		}
	}

	scorePercent := int(float64(correctCount) / float64(len(req.Questions)) * 100)
	xpReward := 10 + correctCount
	if xpReward > 30 {
		xpReward = 30
	}
	if _, err := recordLearningEventTx(
		tx,
		req.UserID,
		"exam_attempt_completed",
		"exam",
		req.AttemptID,
		"",
		map[string]any{
			"mode":            req.Mode,
			"level":           req.Level,
			"totalItems":      len(req.Questions),
			"correctItems":    correctCount,
			"scorePercent":    scorePercent,
			"durationSeconds": req.DurationSeconds,
			"newMistakes":     newMistakes,
			"skill":           "exam",
			"success":         scorePercent >= 70,
		},
		xpReward,
		summaryKey,
	); err != nil {
		http.Error(w, `{"error":"Could not record exam summary"}`, http.StatusInternalServerError)
		return
	}

	var totalXP, treeStage int
	if err := tx.QueryRow("SELECT xp, tree_stage FROM users WHERE id = $1", req.UserID).Scan(&totalXP, &treeStage); err != nil {
		http.Error(w, `{"error":"Could not read learner progress"}`, http.StatusInternalServerError)
		return
	}
	if err := tx.Commit(); err != nil {
		http.Error(w, `{"error":"Transaction commit error"}`, http.StatusInternalServerError)
		return
	}

	_ = json.NewEncoder(w).Encode(map[string]any{
		"status":       "ok",
		"duplicate":    false,
		"attemptId":    req.AttemptID,
		"scorePercent": scorePercent,
		"correctItems": correctCount,
		"totalItems":   len(req.Questions),
		"newMistakes":  newMistakes,
		"xpEarned":     xpReward,
		"totalXp":      totalXP,
		"treeStage":    treeStage,
		"completedAt":  time.Now().UTC(),
	})
}
