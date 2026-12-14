package api

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"
)

func (s *Server) registerCurriculumRoutes(mux *http.ServeMux) {
	// 1. Health Check
	mux.HandleFunc("GET /api/health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		dbStatus := "connected"
		if err := s.db.Ping(); err != nil {
			dbStatus = "disconnected: " + err.Error()
		}
		json.NewEncoder(w).Encode(HealthResponse{
			Status:    "ok",
			Database:  dbStatus,
			Message:   "ECU — English Club of UTT PostgreSQL Go Server is healthy",
			Timestamp: time.Now(),
			Version:   "2.0.0 (PostgreSQL Powered)",
		})
	})

	// 2. Metadata (Worlds, topics, placement) from app_metadata table
	mux.HandleFunc("GET /api/curriculum/metadata", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		rows, err := s.db.Query("SELECT key, data FROM app_metadata")
		if err != nil {
			http.Error(w, `{"error":"Database query error"}`, http.StatusInternalServerError)
			return
		}
		defer rows.Close()

		result := make(map[string]any)
		for rows.Next() {
			var k string
			var rawJson []byte
			if err := rows.Scan(&k, &rawJson); err == nil {
				var val any
				json.Unmarshal(rawJson, &val)
				result[k] = val
			}
		}
		json.NewEncoder(w).Encode(result)
	})

	// 3. Grammar Levels from PostgreSQL
	mux.HandleFunc("GET /api/grammar/levels", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		level := strings.ToLower(r.URL.Query().Get("level"))

		if level != "" {
			rows, err := s.db.Query("SELECT data FROM grammar_lessons WHERE level = $1", level)
			if err != nil {
				http.Error(w, `{"error":"Database query error"}`, http.StatusInternalServerError)
				return
			}
			defer rows.Close()

			units := []any{}
			for rows.Next() {
				var raw []byte
				if err := rows.Scan(&raw); err == nil {
					var u any
					json.Unmarshal(raw, &u)
					units = append(units, u)
				}
			}
			json.NewEncoder(w).Encode(map[string]any{
				"level": level,
				"units": units,
			})
			return
		}

		// Return all grouped by level
		rows, err := s.db.Query("SELECT level, data FROM grammar_lessons ORDER BY level, id")
		if err != nil {
			http.Error(w, `{"error":"Database query error"}`, http.StatusInternalServerError)
			return
		}
		defer rows.Close()

		levelsMap := make(map[string][]any)
		for rows.Next() {
			var lvl string
			var raw []byte
			if err := rows.Scan(&lvl, &raw); err == nil {
				var u any
				json.Unmarshal(raw, &u)
				levelsMap[lvl] = append(levelsMap[lvl], u)
			}
		}

		out := make(map[string]any)
		for lvl, units := range levelsMap {
			out[lvl] = map[string]any{"units": units}
		}
		json.NewEncoder(w).Encode(out)
	})

	// 4. Grammar Lesson by ID from PostgreSQL
	mux.HandleFunc("GET /api/grammar/lesson", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		id := r.URL.Query().Get("id")
		if id == "" {
			http.Error(w, `{"error":"id parameter is required"}`, http.StatusBadRequest)
			return
		}

		var rawData []byte
		err := s.db.QueryRow("SELECT data FROM grammar_lessons WHERE id = $1", id).Scan(&rawData)
		if err == sql.ErrNoRows {
			http.Error(w, `{"error":"Lesson not found"}`, http.StatusNotFound)
			return
		} else if err != nil {
			http.Error(w, `{"error":"Database query error"}`, http.StatusInternalServerError)
			return
		}

		w.Write(rawData)
	})

	// 4b. Grammar Lesson Quiz Submission
	mux.HandleFunc("POST /api/grammar/submit", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		var incoming struct {
			UserId       string `json:"userId"`
			LessonId     string `json:"lessonId"`
			ScorePercent int    `json:"scorePercent"`
			Stars        int    `json:"stars"`
			XpReward     int    `json:"xpReward"`
		}

		if err := json.NewDecoder(r.Body).Decode(&incoming); err != nil {
			http.Error(w, `{"error":"Invalid payload"}`, http.StatusBadRequest)
			return
		}

		userId, authErr := requestedUserID(r.Header.Get("Authorization"), incoming.UserId)
		if authErr != nil {
			http.Error(w, `{"error":"Authenticated user is required to submit a lesson"}`, http.StatusUnauthorized)
			return
		}
		incoming.UserId = userId
		incoming.ScorePercent = normalizedScore(incoming.ScorePercent)
		if incoming.Stars <= 0 {
			if incoming.ScorePercent >= 90 {
				incoming.Stars = 3
			} else if incoming.ScorePercent >= 60 {
				incoming.Stars = 2
			} else {
				incoming.Stars = 1
			}
		}

		tx, err := s.db.Begin()
		if err != nil {
			http.Error(w, `{"error":"Transaction begin error"}`, http.StatusInternalServerError)
			return
		}
		defer tx.Rollback()

		var previousScore sql.NullInt64
		_ = tx.QueryRow(`
			SELECT score_percent FROM user_lesson_progress
			WHERE user_id = $1 AND lesson_id = $2
		`, incoming.UserId, incoming.LessonId).Scan(&previousScore)

		// 1. Record lesson progress in PostgreSQL
		_, err = tx.Exec(`
			INSERT INTO user_lesson_progress (user_id, lesson_id, score_percent, stars, completed_at)
			VALUES ($1, $2, $3, $4, NOW())
			ON CONFLICT (user_id, lesson_id) DO UPDATE SET
				score_percent = GREATEST(user_lesson_progress.score_percent, EXCLUDED.score_percent),
				stars = GREATEST(user_lesson_progress.stars, EXCLUDED.stars),
				completed_at = NOW()
		`, incoming.UserId, incoming.LessonId, incoming.ScorePercent, incoming.Stars)
		if err != nil {
			http.Error(w, `{"error":"Failed to record lesson progress"}`, http.StatusInternalServerError)
			return
		}

		xpReward := 0
		if !previousScore.Valid || int(previousScore.Int64) < incoming.ScorePercent {
			xpReward = 50
		}
		eventResult, err := recordLearningEventTx(
			tx,
			incoming.UserId,
			"grammar_quiz_completed",
			"grammar",
			incoming.LessonId,
			"grammar.lesson."+incoming.LessonId,
			map[string]any{
				"skill":   "grammar",
				"score":   incoming.ScorePercent,
				"success": incoming.ScorePercent >= 70,
			},
			xpReward,
			fmt.Sprintf("grammar:%s:%s:%d", incoming.UserId, incoming.LessonId, incoming.ScorePercent),
		)
		if err != nil {
			http.Error(w, `{"error":"Failed to record learning event"}`, http.StatusInternalServerError)
			return
		}

		var newXp, treeStage int
		if err := tx.QueryRow("SELECT xp, tree_stage FROM users WHERE id = $1", incoming.UserId).Scan(&newXp, &treeStage); err != nil {
			http.Error(w, `{"error":"Failed to read learner progress"}`, http.StatusInternalServerError)
			return
		}

		if err := tx.Commit(); err != nil {
			http.Error(w, `{"error":"Transaction commit error"}`, http.StatusInternalServerError)
			return
		}

		json.NewEncoder(w).Encode(map[string]any{
			"status":       "ok",
			"lessonId":     incoming.LessonId,
			"scorePercent": incoming.ScorePercent,
			"stars":        incoming.Stars,
			"xpEarned":     eventResult.XPAwarded,
			"totalXp":      newXp,
			"treeStage":    treeStage,
		})
	})

	// 5. Vocabulary Topics List
	mux.HandleFunc("GET /api/vocabulary/topics", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		rows, err := s.db.Query("SELECT id, title, eyebrow, accent, description, word_count FROM vocabulary_topics ORDER BY eyebrow, id")
		if err != nil {
			http.Error(w, `{"error":"Database query error"}`, http.StatusInternalServerError)
			return
		}
		defer rows.Close()

		topics := []map[string]any{}
		for rows.Next() {
			var id, title, eyebrow, accent, desc string
			var count int
			if err := rows.Scan(&id, &title, &eyebrow, &accent, &desc, &count); err == nil {
				topics = append(topics, map[string]any{
					"id":          id,
					"title":       title,
					"eyebrow":     eyebrow,
					"accent":      accent,
					"description": desc,
					"count":       count,
				})
			}
		}
		json.NewEncoder(w).Encode(topics)
	})

	// 6. Vocabulary Flashcards for Topic from PostgreSQL
	mux.HandleFunc("GET /api/vocabulary/cards", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		topic := strings.ToLower(r.URL.Query().Get("topic"))
		if topic == "" {
			http.Error(w, `{"error":"topic parameter is required"}`, http.StatusBadRequest)
			return
		}

		var rawCards []byte
		err := s.db.QueryRow("SELECT cards_data FROM vocabulary_topics WHERE id = $1", topic).Scan(&rawCards)
		if err == sql.ErrNoRows {
			http.Error(w, `{"error":"Topic not found"}`, http.StatusNotFound)
			return
		} else if err != nil {
			http.Error(w, `{"error":"Database query error"}`, http.StatusInternalServerError)
			return
		}

		w.Write(rawCards)
	})

	// 7. Vocabulary Exercises from PostgreSQL
	mux.HandleFunc("GET /api/vocabulary/exercises", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		topic := strings.ToLower(r.URL.Query().Get("topic"))
		if topic == "" {
			http.Error(w, `{"error":"topic parameter is required"}`, http.StatusBadRequest)
			return
		}

		var rawExs []byte
		err := s.db.QueryRow("SELECT exercises_data FROM vocabulary_topics WHERE id = $1", topic).Scan(&rawExs)
		if err == sql.ErrNoRows {
			http.Error(w, `{"error":"Exercises not found"}`, http.StatusNotFound)
			return
		} else if err != nil {
			http.Error(w, `{"error":"Database query error"}`, http.StatusInternalServerError)
			return
		}

		w.Write(rawExs)
	})

	// 8. Audio Pronunciation URL Resolver
	mux.HandleFunc("GET /api/audio/url", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		word := r.URL.Query().Get("word")
		if word == "" {
			http.Error(w, `{"error":"word parameter required"}`, http.StatusBadRequest)
			return
		}
		json.NewEncoder(w).Encode(map[string]string{
			"word":     word,
			"audioUrl": getAudioPronunciationURL(word),
		})
	})

	// 9. Dictionary Lookup (Local PostgreSQL 10,000+ Oxford & IELTS Lexicon first)
	mux.HandleFunc("GET /api/dictionary/lookup", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		word := strings.TrimSpace(r.URL.Query().Get("word"))
		if word == "" {
			http.Error(w, `{"error":"word parameter required"}`, http.StatusBadRequest)
			return
		}

		// 1. Query our own PostgreSQL vocabulary_topics corpus (~9,922 accurate entries)
		if match := lookupWordInDB(s.db, word); match != nil {
			entries := []map[string]any{
				{
					"partOfSpeech": match.Note,
					"definition":   match.Meaning,
					"examples":     match.Examples,
				},
			}
			json.NewEncoder(w).Encode(map[string]any{
				"word":     match.Word,
				"phonetic": "/" + strings.Trim(match.Phonetic, "/") + "/",
				"topic":    match.TopicTitle,
				"eyebrow":  match.Eyebrow,
				"audioUrl": getAudioPronunciationURL(match.Word),
				"entries":  entries,
			})
			return
		}

		// 2. Fallback to external dictionary API if word is outside local corpus
		reqURL := fmt.Sprintf("https://www.forumflashstudy.com/api/dictionary?word=%s", url.QueryEscape(word))
		client := &http.Client{Timeout: 4 * time.Second}
		req, _ := http.NewRequest("GET", reqURL, nil)
		req.Header.Set("User-Agent", "Mozilla/5.0")
		resp, err := client.Do(req)
		if err == nil && resp.StatusCode == http.StatusOK {
			defer resp.Body.Close()
			body, readErr := io.ReadAll(resp.Body)
			if readErr == nil && len(body) > 0 {
				w.Write(body)
				return
			}
		}

		// 3. Final graceful fallback
		json.NewEncoder(w).Encode(map[string]any{
			"word":     word,
			"phonetic": "",
			"audioUrl": getAudioPronunciationURL(word),
			"entries": []map[string]string{
				{
					"partOfSpeech": "term",
					"definition":   fmt.Sprintf("Chưa có dữ liệu chi tiết cho \"%s\" — bạn có thể tự thêm nghĩa vào Sổ từ.", word),
				},
			},
		})
	})
}
