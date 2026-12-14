package api

import (
	"encoding/json"
	"fmt"
	"net/http"
	"strings"
	"time"
)

func (s *Server) registerWorkoutRoutes(mux *http.ServeMux) {
	// 21. Get 1-Click Workout Session (Lấy bài luyện tập ngắn một chạm)
	mux.HandleFunc("GET /api/workout/one-click", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		token := r.URL.Query().Get("token")
		requestedId := r.URL.Query().Get("user_id")
		userId, authErr := requestedUserID(r.Header.Get("Authorization"), requestedId)
		if authErr != nil {
			// A one-click email link is the only public read path. Its opaque
			// workout token is resolved to its owner and then scoped below.
			if token == "" {
				http.Error(w, `{"error":"Authenticated user is required"}`, http.StatusUnauthorized)
				return
			}
			if err := s.db.QueryRow(`SELECT user_id FROM user_daily_workouts WHERE token = $1`, token).Scan(&userId); err != nil {
				http.Error(w, `{"error":"Workout token is invalid or expired"}`, http.StatusUnauthorized)
				return
			}
			if strings.TrimSpace(requestedId) != "" && strings.TrimSpace(requestedId) != userId {
				http.Error(w, `{"error":"Workout does not belong to requested user"}`, http.StatusForbidden)
				return
			}
		}

		var itemsJson string
		var completed bool
		var err error

		if token != "" {
			err = s.db.QueryRow(`
				SELECT items, completed FROM user_daily_workouts WHERE token = $1 AND user_id = $2
			`, token, userId).Scan(&itemsJson, &completed)
		}

		if err != nil || itemsJson == "" {
			// Dynamically construct workout from active user mistakes
			rows, queryErr := s.db.Query(`
				SELECT id, topic_title, question_text, wrong_answer, correct_answer, quick_rule
				FROM user_mistakes
				WHERE user_id = $1 AND is_resolved = false
				ORDER BY created_at DESC
				LIMIT 5
			`, userId)
			if queryErr != nil {
				http.Error(w, fmt.Sprintf(`{"error":"Failed to load workout items: %v"}`, queryErr), http.StatusInternalServerError)
				return
			}
			defer rows.Close()

			type DynamicQ struct {
				Id            int      `json:"id"`
				TopicTitle    string   `json:"topicTitle"`
				QuestionText  string   `json:"questionText"`
				CorrectAnswer string   `json:"correctAnswer"`
				Options       []string `json:"options"`
				QuickRule     string   `json:"quickRule"`
			}
			var dynamicList []DynamicQ
			for rows.Next() {
				var dq DynamicQ
				var wrong string
				if err := rows.Scan(&dq.Id, &dq.TopicTitle, &dq.QuestionText, &wrong, &dq.CorrectAnswer, &dq.QuickRule); err == nil {
					dq.Options = []string{dq.CorrectAnswer, wrong, "none of these", "both are correct"}
					// deterministic shuffle
					if dq.Id%2 == 0 {
						dq.Options[0], dq.Options[1] = dq.Options[1], dq.Options[0]
					}
					dynamicList = append(dynamicList, dq)
				}
			}

			json.NewEncoder(w).Encode(map[string]any{
				"token":     token,
				"completed": false,
				"items":     dynamicList,
				"status":    map[bool]string{true: "ready", false: "empty"}[len(dynamicList) > 0],
			})
			return
		}

		var parsedItems any
		_ = json.Unmarshal([]byte(itemsJson), &parsedItems)

		json.NewEncoder(w).Encode(map[string]any{
			"token":     token,
			"completed": completed,
			"items":     parsedItems,
		})
	})

	// 22. Complete 1-Click Workout (Nộp bài workout vi mô và tăng XP)
	mux.HandleFunc("POST /api/workout/complete", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		var req struct {
			Token         string   `json:"token"`
			UserId        string   `json:"userId"`
			CompletionID  string   `json:"completionId"`
			ResolvedTexts []string `json:"resolvedTexts"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, `{"error":"Invalid payload"}`, http.StatusBadRequest)
			return
		}
		userId, authErr := requestedUserID(r.Header.Get("Authorization"), req.UserId)
		if authErr != nil {
			// A one-click email link may complete without a logged-in browser,
			// but only an opaque token can authorize that path.
			if strings.TrimSpace(r.Header.Get("Authorization")) != "" || strings.TrimSpace(req.Token) == "" {
				http.Error(w, `{"error":"Authenticated user does not match payload user"}`, http.StatusForbidden)
				return
			}
			if err := s.db.QueryRow(`SELECT user_id FROM user_daily_workouts WHERE token = $1`, req.Token).Scan(&userId); err != nil {
				http.Error(w, `{"error":"Workout token is invalid or expired"}`, http.StatusUnauthorized)
				return
			}
			if strings.TrimSpace(req.UserId) != "" && strings.TrimSpace(req.UserId) != userId {
				http.Error(w, `{"error":"Workout does not belong to requested user"}`, http.StatusForbidden)
				return
			}
		}

		completionID := strings.TrimSpace(req.CompletionID)
		if completionID == "" {
			if strings.TrimSpace(req.Token) != "" {
				completionID = "workout:" + strings.TrimSpace(req.Token)
			} else {
				completionID = fmt.Sprintf("workout:%s:%s", userId, time.Now().Format("2006-01-02"))
			}
		}
		if len(completionID) > 180 {
			completionID = completionID[:180]
		}

		tx, err := s.db.Begin()
		if err != nil {
			http.Error(w, `{"error":"Transaction begin error"}`, http.StatusInternalServerError)
			return
		}
		defer tx.Rollback()

		var alreadyCompleted bool
		if err := tx.QueryRow(`SELECT EXISTS (SELECT 1 FROM learning_events WHERE idempotency_key = $1 AND user_id = $2)`, completionID, userId).Scan(&alreadyCompleted); err != nil {
			http.Error(w, `{"error":"Could not verify workout idempotency"}`, http.StatusInternalServerError)
			return
		}
		if alreadyCompleted {
			_ = tx.Commit()
			json.NewEncoder(w).Encode(map[string]any{"status": "ok", "duplicate": true, "xpEarned": 0, "completionId": completionID})
			return
		}

		if req.Token != "" {
			var completed bool
			if err := tx.QueryRow(`SELECT completed FROM user_daily_workouts WHERE token = $1 AND user_id = $2 FOR UPDATE`, req.Token, userId).Scan(&completed); err != nil {
				http.Error(w, `{"error":"Workout token is invalid or expired"}`, http.StatusNotFound)
				return
			}
			if completed {
				http.Error(w, `{"error":"Workout has already been completed"}`, http.StatusConflict)
				return
			}
			if _, err := tx.Exec(`UPDATE user_daily_workouts SET completed = true, completed_at = NOW() WHERE token = $1 AND user_id = $2`, req.Token, userId); err != nil {
				http.Error(w, `{"error":"Could not complete workout"}`, http.StatusInternalServerError)
				return
			}
		}

		// Mark any matching mistakes as resolved
		for _, qText := range req.ResolvedTexts {
			_, _ = tx.Exec(`
				UPDATE user_mistakes
				SET is_resolved = true, mastery_status = 'resolved', resolved_by = 'micro_workout', resolved_at = NOW()
				WHERE user_id = $1 AND question_text = $2
			`, userId, qText)
		}

		learning, err := recordLearningEventTx(tx, userId, "micro_workout_completed", "workout", completionID, "diagnostic.recovery", map[string]any{
			"skill":         "diagnostic",
			"success":       true,
			"resolvedCount": len(req.ResolvedTexts),
		}, 50, completionID)
		if err != nil {
			http.Error(w, `{"error":"Could not record workout progress"}`, http.StatusInternalServerError)
			return
		}
		if err := tx.Commit(); err != nil {
			http.Error(w, `{"error":"Transaction commit error"}`, http.StatusInternalServerError)
			return
		}

		json.NewEncoder(w).Encode(map[string]any{
			"status":        "ok",
			"duplicate":     false,
			"completionId":  completionID,
			"xpEarned":      learning.XPAwarded,
			"recoveryBoost": true,
			"message":       "Workout completed! Recovery rate increased and 50 XP awarded.",
		})
	})
}
