package api

import (
	"encoding/json"
	"fmt"
	"net/http"
	"strings"
	"time"
)

func (s *Server) registerSpeakingRoutes(mux *http.ServeMux) {
	// 14c. Save Speaking Session Summary
	mux.HandleFunc("POST /api/speaking/session", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		var req struct {
			UserId     string `json:"userId"`
			TopicId    string `json:"topicId"`
			TopicTitle string `json:"topicTitle"`
			TurnsCount int    `json:"turnsCount"`
			AvgScore   int    `json:"avgScore"`
			CefrLevel  string `json:"cefrLevel"`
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
		_, err := s.db.Exec(`
			INSERT INTO speaking_sessions (user_id, topic_id, topic_title, turns_count, avg_score, cefr_level, created_at)
			VALUES ($1, $2, $3, $4, $5, $6, NOW())
		`, userId, req.TopicId, req.TopicTitle, req.TurnsCount, req.AvgScore, req.CefrLevel)
		if err != nil {
			http.Error(w, `{"error":"Failed to save speaking session"}`, http.StatusInternalServerError)
			return
		}
		json.NewEncoder(w).Encode(map[string]any{"status": "ok"})
	})

	// 14c. Save each speaking turn for replayable progress evidence.
	mux.HandleFunc("POST /api/speaking/turn", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		var req struct {
			UserId            string          `json:"userId"`
			ClientSessionId   string          `json:"clientSessionId"`
			TurnIndex         int             `json:"turnIndex"`
			Transcript        string          `json:"transcript"`
			AssistantText     string          `json:"assistantText"`
			CorrectedSentence string          `json:"correctedSentence"`
			Evaluation        json.RawMessage `json:"evaluation"`
			EngineMode        string          `json:"engineMode"`
			Provider          string          `json:"provider"`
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
		if strings.TrimSpace(req.ClientSessionId) == "" || strings.TrimSpace(req.Transcript) == "" {
			http.Error(w, `{"error":"clientSessionId and transcript are required"}`, http.StatusBadRequest)
			return
		}
		if req.Evaluation == nil {
			req.Evaluation = json.RawMessage(`{}`)
		}
		_, err := s.db.Exec(`
			INSERT INTO speaking_turns (user_id, client_session_id, turn_index, transcript, assistant_text, corrected_sentence, evaluation, engine_mode, provider, created_at)
			VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, NULLIF($8, ''), NULLIF($9, ''), NOW())
			ON CONFLICT (user_id, client_session_id, turn_index) DO UPDATE SET
				transcript = EXCLUDED.transcript,
				assistant_text = EXCLUDED.assistant_text,
				corrected_sentence = EXCLUDED.corrected_sentence,
				evaluation = EXCLUDED.evaluation,
				engine_mode = EXCLUDED.engine_mode,
				provider = EXCLUDED.provider
		`, userId, req.ClientSessionId, req.TurnIndex, req.Transcript, req.AssistantText, req.CorrectedSentence, string(req.Evaluation), req.EngineMode, req.Provider)
		if err != nil {
			http.Error(w, fmt.Sprintf(`{"error":"Failed to save speaking turn: %v"}`, err), http.StatusInternalServerError)
			return
		}
		json.NewEncoder(w).Encode(map[string]any{"status": "ok", "turnIndex": req.TurnIndex})
	})

	// 14d. Get Recent Speaking Sessions
	mux.HandleFunc("GET /api/speaking/history", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		userId, authErr := requestedUserID(r.Header.Get("Authorization"), r.URL.Query().Get("user_id"))
		if authErr != nil {
			http.Error(w, `{"error":"Authenticated user does not match requested user"}`, http.StatusForbidden)
			return
		}
		rows, err := s.db.Query(`
			SELECT topic_id, topic_title, turns_count, avg_score, cefr_level, created_at
			FROM speaking_sessions
			WHERE user_id = $1
			ORDER BY created_at DESC
			LIMIT 8
		`, userId)
		if err != nil {
			json.NewEncoder(w).Encode([]any{})
			return
		}
		defer rows.Close()
		history := []map[string]any{}
		for rows.Next() {
			var topicId, topicTitle, cefr string
			var turns, avg int
			var createdAt time.Time
			if err := rows.Scan(&topicId, &topicTitle, &turns, &avg, &cefr, &createdAt); err == nil {
				history = append(history, map[string]any{
					"topicId":    topicId,
					"topicTitle": topicTitle,
					"turnsCount": turns,
					"avgScore":   avg,
					"cefrLevel":  cefr,
					"createdAt":  createdAt.Format("02/01 15:04"),
				})
			}
		}
		json.NewEncoder(w).Encode(history)
	})
}
