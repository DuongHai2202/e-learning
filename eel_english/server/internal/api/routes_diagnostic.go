package api

import (
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"net/http"
	"strings"
	"time"
)

func (s *Server) registerDiagnosticRoutes(mux *http.ServeMux) {
	// 15. Record User Mistake (Lưu vết lỗi sai)
	mux.HandleFunc("POST /api/mistakes/record", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		var req struct {
			UserId         string  `json:"userId"`
			Category       string  `json:"category"`
			TopicId        string  `json:"topicId"`
			TopicTitle     string  `json:"topicTitle"`
			QuestionText   string  `json:"questionText"`
			WrongAnswer    string  `json:"wrongAnswer"`
			CorrectAnswer  string  `json:"correctAnswer"`
			QuickRule      string  `json:"quickRule"`
			SimilarExample string  `json:"similarExample"`
			Source         string  `json:"source"`
			Skill          string  `json:"skill"`
			Severity       string  `json:"severity"`
			Confidence     float64 `json:"confidence"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, `{"error":"Invalid payload"}`, http.StatusBadRequest)
			return
		}
		userId, authErr := requestedUserID(r.Header.Get("Authorization"), req.UserId)
		if authErr != nil {
			http.Error(w, `{"error":"Authenticated user does not match payload user"}`, http.StatusForbidden)
			return
		}
		if strings.TrimSpace(req.Source) == "" {
			req.Source = "diagnostic"
		}
		if strings.TrimSpace(req.Skill) == "" {
			req.Skill = strings.TrimSpace(req.Category)
		}
		if strings.TrimSpace(req.Severity) == "" {
			req.Severity = "medium"
		}
		conceptId := deriveMistakeConcept(req.Category, req.WrongAnswer, req.CorrectAnswer, req.TopicId+" "+req.TopicTitle)

		// Merge repeated evidence for the same learning concept. One mistake card
		// should represent a deficit, while occurrence_count preserves frequency.
		var mistakeId int
		var occurrenceCount int
		var deduplicated bool
		err := s.db.QueryRow(`
			SELECT id, COALESCE(occurrence_count, 1)
			FROM user_mistakes
			WHERE user_id = $1 AND concept_id = $2 AND is_resolved = FALSE
			ORDER BY last_seen_at DESC NULLS LAST, created_at DESC
			LIMIT 1
		`, userId, conceptId).Scan(&mistakeId, &occurrenceCount)
		if err == nil {
			occurrenceCount++
			_, err = s.db.Exec(`
				UPDATE user_mistakes
				SET occurrence_count = $1, last_seen_at = NOW(),
					wrong_answer = NULLIF($2, ''), correct_answer = NULLIF($3, ''),
					quick_rule = NULLIF($4, ''), similar_example = NULLIF($5, ''),
					source = NULLIF($8, ''), skill = NULLIF($9, ''), severity = NULLIF($10, ''),
					confidence = CASE WHEN $11::real > 0 THEN $11::real ELSE confidence END,
					mastery_status = 'open'
				WHERE id = $6 AND user_id = $7
			`, occurrenceCount, req.WrongAnswer, req.CorrectAnswer, req.QuickRule, req.SimilarExample, mistakeId, userId, req.Source, req.Skill, req.Severity, req.Confidence)
			deduplicated = true
		} else if err == sql.ErrNoRows {
			occurrenceCount = 1
			err = s.db.QueryRow(`
				INSERT INTO user_mistakes (user_id, category, topic_id, topic_title, question_text, wrong_answer, correct_answer, quick_rule, similar_example, concept_id, occurrence_count, last_seen_at, is_resolved, created_at, source, skill, severity, confidence, mastery_status)
				VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 1, NOW(), false, NOW(), $11, $12, $13, NULLIF($14::real, 0), 'open')
				RETURNING id
			`, userId, req.Category, req.TopicId, req.TopicTitle, req.QuestionText, req.WrongAnswer, req.CorrectAnswer, req.QuickRule, req.SimilarExample, conceptId, req.Source, req.Skill, req.Severity, req.Confidence).Scan(&mistakeId)
		}
		if err != nil {
			http.Error(w, fmt.Sprintf(`{"error":"Failed to record mistake: %v"}`, err), http.StatusInternalServerError)
			return
		}

		json.NewEncoder(w).Encode(map[string]any{
			"status":          "ok",
			"mistakeId":       mistakeId,
			"conceptId":       conceptId,
			"deduplicated":    deduplicated,
			"occurrenceCount": occurrenceCount,
			"message":         "Mistake persisted to diagnostic engine",
		})
	})

	// 16. Get Mistakes Vault (Trung tâm Lỗ hổng & Tóm tắt vi mô)
	mux.HandleFunc("GET /api/mistakes/vault", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		userId, authErr := requestedUserID(r.Header.Get("Authorization"), r.URL.Query().Get("user_id"))
		if authErr != nil {
			http.Error(w, `{"error":"Authenticated user does not match requested user"}`, http.StatusForbidden)
			return
		}

		rows, err := s.db.Query(`
			SELECT id, category, topic_id, topic_title, question_text, wrong_answer, correct_answer, quick_rule,
				COALESCE(similar_example, ''), COALESCE(concept_id, ''), COALESCE(occurrence_count, 1),
				is_resolved, COALESCE(last_seen_at, created_at), created_at,
				COALESCE(source, 'unknown'), COALESCE(skill, category), COALESCE(severity, 'medium'),
				COALESCE(confidence, 0), COALESCE(mastery_status, CASE WHEN is_resolved THEN 'resolved' ELSE 'open' END)
			FROM user_mistakes
			WHERE user_id = $1
			ORDER BY is_resolved ASC, created_at DESC
		`, userId)
		if err != nil {
			http.Error(w, fmt.Sprintf(`{"error":"Query error: %v"}`, err), http.StatusInternalServerError)
			return
		}
		defer rows.Close()

		type MistakeItem struct {
			Id              int       `json:"id"`
			Category        string    `json:"category"`
			TopicId         string    `json:"topicId"`
			TopicTitle      string    `json:"topicTitle"`
			QuestionText    string    `json:"questionText"`
			WrongAnswer     string    `json:"wrongAnswer"`
			CorrectAnswer   string    `json:"correctAnswer"`
			QuickRule       string    `json:"quickRule"`
			SimilarExample  string    `json:"similarExample"`
			ConceptId       string    `json:"conceptId"`
			OccurrenceCount int       `json:"occurrenceCount"`
			IsResolved      bool      `json:"isResolved"`
			LastSeenAt      time.Time `json:"lastSeenAt"`
			CreatedAt       time.Time `json:"createdAt"`
			Source          string    `json:"source"`
			Skill           string    `json:"skill"`
			Severity        string    `json:"severity"`
			Confidence      float64   `json:"confidence"`
			MasteryStatus   string    `json:"masteryStatus"`
		}

		var allMistakes []MistakeItem
		totalUnresolved := 0
		totalResolved := 0

		type TopicGroup struct {
			TopicId     string        `json:"topicId"`
			TopicTitle  string        `json:"topicTitle"`
			Category    string        `json:"category"`
			ActiveCount int           `json:"activeCount"`
			CheatSheet  []string      `json:"cheatSheet"`
			Items       []MistakeItem `json:"items"`
		}

		topicMap := make(map[string]*TopicGroup)

		for rows.Next() {
			var m MistakeItem
			if err := rows.Scan(&m.Id, &m.Category, &m.TopicId, &m.TopicTitle, &m.QuestionText, &m.WrongAnswer, &m.CorrectAnswer, &m.QuickRule, &m.SimilarExample, &m.ConceptId, &m.OccurrenceCount, &m.IsResolved, &m.LastSeenAt, &m.CreatedAt, &m.Source, &m.Skill, &m.Severity, &m.Confidence, &m.MasteryStatus); err == nil {
				allMistakes = append(allMistakes, m)
				if m.IsResolved {
					totalResolved++
				} else {
					totalUnresolved++
					grp, ok := topicMap[m.TopicId]
					if !ok {
						grp = &TopicGroup{
							TopicId:    m.TopicId,
							TopicTitle: m.TopicTitle,
							Category:   m.Category,
							CheatSheet: []string{},
							Items:      []MistakeItem{},
						}
						topicMap[m.TopicId] = grp
					}
					grp.ActiveCount++
					grp.Items = append(grp.Items, m)
					if m.QuickRule != "" && len(grp.CheatSheet) < 3 {
						grp.CheatSheet = append(grp.CheatSheet, m.QuickRule)
					}
				}
			}
		}

		topicGroups := []*TopicGroup{}
		for _, grp := range topicMap {
			topicGroups = append(topicGroups, grp)
		}

		json.NewEncoder(w).Encode(map[string]any{
			"totalUnresolved": totalUnresolved,
			"totalResolved":   totalResolved,
			"groups":          topicGroups,
			"recentMistakes":  allMistakes,
		})
	})

	// 17. Resolve Mistake (Đánh dấu lỗi đã được khắc phục)
	mux.HandleFunc("GET /api/mistakes/matrix", s.handleDiagnosticMatrix)
	mux.HandleFunc("POST /api/exams/submit", s.handleExamSubmit)

	// 18. Resolve Mistake (Đánh dấu lỗi đã được khắc phục)
	mux.HandleFunc("POST /api/mistakes/resolve", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		var req struct {
			UserId       string `json:"userId"`
			MistakeId    int    `json:"mistakeId"`
			QuestionText string `json:"questionText"`
			ResolvedBy   string `json:"resolvedBy"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, `{"error":"Invalid payload"}`, http.StatusBadRequest)
			return
		}
		userId, authErr := requestedUserID(r.Header.Get("Authorization"), req.UserId)
		if authErr != nil {
			http.Error(w, `{"error":"Authenticated user does not match payload user"}`, http.StatusForbidden)
			return
		}
		if strings.TrimSpace(req.ResolvedBy) == "" {
			req.ResolvedBy = "manual"
		}

		var result sql.Result
		var err error
		if req.MistakeId > 0 {
			result, err = s.db.Exec(`
				UPDATE user_mistakes
				SET is_resolved = true, mastery_status = 'resolved', resolved_by = $3, resolved_at = NOW()
				WHERE user_id = $1 AND id = $2
			`, userId, req.MistakeId, req.ResolvedBy)
		} else if strings.TrimSpace(req.QuestionText) != "" {
			result, err = s.db.Exec(`
				UPDATE user_mistakes
				SET is_resolved = true, mastery_status = 'resolved', resolved_by = $3, resolved_at = NOW()
				WHERE user_id = $1 AND question_text = $2 AND is_resolved = false
			`, userId, req.QuestionText, req.ResolvedBy)
		} else {
			http.Error(w, `{"error":"mistakeId or questionText is required"}`, http.StatusBadRequest)
			return
		}
		if err != nil {
			http.Error(w, fmt.Sprintf(`{"error":"Update failed: %v"}`, err), http.StatusInternalServerError)
			return
		}
		updated, _ := result.RowsAffected()

		json.NewEncoder(w).Encode(map[string]any{
			"status":  "ok",
			"updated": updated > 0,
			"message": "Mistake marked as resolved",
		})
	})

	// 18. Create Instant Flashcard (Tạo thẻ ghi nhớ siêu tốc)
	mux.HandleFunc("POST /api/srs/quick-card", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		var req struct {
			UserId    string `json:"userId"`
			Word      string `json:"word"`
			Topic     string `json:"topic"`
			QuickRule string `json:"quickRule"`
			Example   string `json:"example"`
			FrontText string `json:"frontText"`
			BackText  string `json:"backText"`
			Meaning   string `json:"meaning"`
			Note      string `json:"note"`
			ConceptId string `json:"conceptId"`
			Source    string `json:"source"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, `{"error":"Invalid payload"}`, http.StatusBadRequest)
			return
		}
		userId, authErr := requestedUserID(r.Header.Get("Authorization"), req.UserId)
		if authErr != nil {
			http.Error(w, `{"error":"Authenticated user does not match payload user"}`, http.StatusForbidden)
			return
		}
		if strings.TrimSpace(req.Word) == "" {
			http.Error(w, `{"error":"word is required"}`, http.StatusBadRequest)
			return
		}
		if req.FrontText == "" {
			req.FrontText = req.Example
		}
		if req.BackText == "" {
			req.BackText = req.Word
		}
		if req.Meaning == "" {
			req.Meaning = req.QuickRule
		}
		if req.Note == "" {
			req.Note = req.QuickRule
		}
		if req.Source == "" {
			req.Source = "quick_card"
		}
		topicShort := req.Topic
		if len(topicShort) > 60 {
			topicShort = topicShort[:60]
		}

		// Keep the card write, wordbook write and XP event in one transaction. The
		// client can safely retry this request without creating duplicate XP.
		tx, err := s.db.Begin()
		if err != nil {
			http.Error(w, fmt.Sprintf(`{"error":"Failed to start card transaction: %v"}`, err), http.StatusInternalServerError)
			return
		}
		defer tx.Rollback()

		// Insert or update in user_srs_cards
		_, err = tx.Exec(`
			INSERT INTO user_srs_cards (user_id, word, topic, front_text, back_text, meaning, note, example, source, concept_id, ease_factor, interval_days, reps, lapses, due_at, last_grade, last_reviewed_at)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NULLIF($10, ''), 2.5, 0, 0, 0, NOW(), 'again', NOW())
			ON CONFLICT (user_id, word) DO UPDATE SET
				topic = EXCLUDED.topic,
				front_text = COALESCE(NULLIF(EXCLUDED.front_text, ''), user_srs_cards.front_text),
				back_text = COALESCE(NULLIF(EXCLUDED.back_text, ''), user_srs_cards.back_text),
				meaning = COALESCE(NULLIF(EXCLUDED.meaning, ''), user_srs_cards.meaning),
				note = COALESCE(NULLIF(EXCLUDED.note, ''), user_srs_cards.note),
				example = COALESCE(NULLIF(EXCLUDED.example, ''), user_srs_cards.example),
				source = EXCLUDED.source,
				concept_id = COALESCE(NULLIF(EXCLUDED.concept_id, ''), user_srs_cards.concept_id),
				due_at = NOW(),
				last_grade = 'again',
				last_reviewed_at = NOW()
		`, userId, req.Word, topicShort, req.FrontText, req.BackText, req.Meaning, req.Note, req.Example, req.Source, req.ConceptId)
		if err != nil {
			http.Error(w, fmt.Sprintf(`{"error":"Failed to save card: %v"}`, err), http.StatusInternalServerError)
			return
		}

		// Also record into wordbook
		if _, err = tx.Exec(`
			INSERT INTO user_wordbook (user_id, word, created_at)
			VALUES ($1, $2, NOW())
			ON CONFLICT DO NOTHING
		`, userId, req.Word); err != nil {
			http.Error(w, fmt.Sprintf(`{"error":"Failed to save wordbook entry: %v"}`, err), http.StatusInternalServerError)
			return
		}

		wordKey := normalizeLearningText(req.Word)
		digest := sha256.Sum256([]byte(userId + "|" + wordKey))
		idempotencyKey := "quick-card:" + hex.EncodeToString(digest[:])[:24]
		eventResult, err := recordLearningEventTx(
			tx,
			userId,
			"srs_card_created",
			"srs",
			strings.TrimSpace(req.Word),
			"vocabulary.word."+wordKey,
			map[string]any{
				"skill":   "vocabulary",
				"success": true,
				"source":  req.Source,
			},
			5,
			idempotencyKey,
		)
		if err != nil {
			http.Error(w, fmt.Sprintf(`{"error":"Failed to record card learning event: %v"}`, err), http.StatusInternalServerError)
			return
		}
		if err = tx.Commit(); err != nil {
			http.Error(w, fmt.Sprintf(`{"error":"Failed to commit card transaction: %v"}`, err), http.StatusInternalServerError)
			return
		}
		xpEarned := eventResult.XPAwarded
		if !eventResult.Inserted {
			xpEarned = 0
		}

		json.NewEncoder(w).Encode(map[string]any{
			"status":    "ok",
			"message":   "Instant Flashcard created and scheduled in SRS",
			"dueNow":    true,
			"source":    req.Source,
			"conceptId": req.ConceptId,
			"duplicate": !eventResult.Inserted,
			"xpEarned":  xpEarned,
			"totalXp":   eventResult.TotalXP,
			"streak":    eventResult.Streak,
		})
	})
}
