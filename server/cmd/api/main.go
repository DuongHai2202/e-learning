package main

import (
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"
	"net/smtp"
	"net/url"
	"os"
	"strings"
	"time"

	_ "github.com/lib/pq"
)

type HealthResponse struct {
	Status    string    `json:"status"`
	Database  string    `json:"database"`
	Message   string    `json:"message"`
	Timestamp time.Time `json:"timestamp"`
	Version   string    `json:"version"`
}

type Server struct {
	db *sql.DB
}

func NewServer(connStr string) (*Server, error) {
	db, err := sql.Open("postgres", connStr)
	if err != nil {
		return nil, fmt.Errorf("failed to open database: %w", err)
	}

	db.SetMaxOpenConns(25)
	db.SetMaxIdleConns(5)
	db.SetConnMaxLifetime(5 * time.Minute)

	if err := db.Ping(); err != nil {
		return nil, fmt.Errorf("failed to ping database: %w", err)
	}

	log.Println("✓ Connected to PostgreSQL vivid_english database successfully")
	ensureSchemaAndSeed(db)
	return &Server{db: db}, nil
}

func hashPassword(raw string) string {
	h := sha256.New()
	h.Write([]byte("vivid_english_salt:" + raw))
	return hex.EncodeToString(h.Sum(nil))
}

func checkPassword(raw string, storedHash string) bool {
	if (storedHash == "e10adc3949ba59abbe56e057f20f883e" || storedHash == "") && raw == "123456" {
		return true // Demo user support
	}
	return hashPassword(raw) == storedHash
}

// FNV-1a 32-bit audio pronunciation hash matching ForumFlash Supabase Storage
func fnv1a(data []byte) uint32 {
	var h uint32 = 0x811c9dc5
	for _, b := range data {
		h ^= uint32(b)
		h *= 0x1000193
	}
	return h
}

func getAudioPronunciationURL(word string) string {
	trimmed := strings.ToLower(strings.TrimSpace(word))
	t := []byte(trimmed)
	n := append(t, byte(35)) // '#' is ASCII 35
	h1 := fmt.Sprintf("%08x", fnv1a(t))
	h2 := fmt.Sprintf("%08x", fnv1a(n))
	return fmt.Sprintf("https://rcfbuqdpqascyvhpknod.supabase.co/storage/v1/object/public/pronunciation/%s%s.mp3?v=8", h1, h2)
}

func enableCORS(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization, Accept")

		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusOK)
			return
		}

		next.ServeHTTP(w, r)
	})
}

func (s *Server) RegisterRoutes(mux *http.ServeMux) {
	// 0a. Auth Register
	mux.HandleFunc("POST /api/auth/register", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		var req struct {
			Email    string `json:"email"`
			Password string `json:"password"`
			Name     string `json:"name"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, `{"error":"Dữ liệu yêu cầu không hợp lệ"}`, http.StatusBadRequest)
			return
		}

		email := strings.ToLower(strings.TrimSpace(req.Email))
		name := strings.TrimSpace(req.Name)
		if email == "" || len(req.Password) < 6 {
			http.Error(w, `{"error":"Email hợp lệ và mật khẩu tối thiểu 6 ký tự"}`, http.StatusBadRequest)
			return
		}
		if name == "" {
			name = strings.Split(email, "@")[0]
		}

		// Check if user already exists
		var existingId string
		err := s.db.QueryRow("SELECT id FROM users WHERE LOWER(email) = $1", email).Scan(&existingId)
		if err == nil {
			http.Error(w, `{"error":"Email này đã được đăng ký trên hệ thống. Vui lòng đăng nhập."}`, http.StatusConflict)
			return
		}

		userId := fmt.Sprintf("user_%d", time.Now().UnixNano())
		pwdHash := hashPassword(req.Password)
		avatarUrl := fmt.Sprintf("https://api.dicebear.com/7.x/bottts/svg?seed=%s", url.QueryEscape(name))

		_, err = s.db.Exec(`
			INSERT INTO users (id, email, display_name, password_hash, avatar_url, xp, streak, tree_stage, created_at, updated_at)
			VALUES ($1, $2, $3, $4, $5, 50, 1, 1, NOW(), NOW())
		`, userId, email, name, pwdHash, avatarUrl)
		if err != nil {
			http.Error(w, fmt.Sprintf(`{"error":"Không thể tạo tài khoản: %v"}`, err), http.StatusInternalServerError)
			return
		}

		token := fmt.Sprintf("vivid_tk_%s_%d", userId, time.Now().Unix())

		json.NewEncoder(w).Encode(map[string]any{
			"status":  "ok",
			"token":   token,
			"message": "Đăng ký tài khoản thành công!",
			"user": map[string]any{
				"id":        userId,
				"email":     email,
				"name":      name,
				"avatarUrl": avatarUrl,
				"xp":        50,
				"streak":    1,
				"treeStage": 1,
			},
		})
	})

	// 0b. Auth Login
	mux.HandleFunc("POST /api/auth/login", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		var req struct {
			Email    string `json:"email"`
			Password string `json:"password"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, `{"error":"Dữ liệu yêu cầu không hợp lệ"}`, http.StatusBadRequest)
			return
		}

		email := strings.ToLower(strings.TrimSpace(req.Email))
		if email == "" || req.Password == "" {
			http.Error(w, `{"error":"Vui lòng nhập đầy đủ email và mật khẩu"}`, http.StatusBadRequest)
			return
		}

		var id, displayName, storedHash, avatarUrl string
		var xp, streak, treeStage int
		err := s.db.QueryRow(`
			SELECT id, display_name, COALESCE(password_hash, ''), COALESCE(avatar_url, ''), xp, streak, tree_stage
			FROM users
			WHERE LOWER(email) = $1
		`, email).Scan(&id, &displayName, &storedHash, &avatarUrl, &xp, &streak, &treeStage)

		if err == sql.ErrNoRows || !checkPassword(req.Password, storedHash) {
			http.Error(w, `{"error":"Email hoặc mật khẩu không chính xác"}`, http.StatusUnauthorized)
			return
		} else if err != nil {
			http.Error(w, fmt.Sprintf(`{"error":"Lỗi truy vấn: %v"}`, err), http.StatusInternalServerError)
			return
		}

		if avatarUrl == "" {
			avatarUrl = fmt.Sprintf("https://api.dicebear.com/7.x/bottts/svg?seed=%s", url.QueryEscape(displayName))
		}

		token := fmt.Sprintf("vivid_tk_%s_%d", id, time.Now().Unix())

		json.NewEncoder(w).Encode(map[string]any{
			"status":  "ok",
			"token":   token,
			"message": "Đăng nhập thành công!",
			"user": map[string]any{
				"id":        id,
				"email":     email,
				"name":      displayName,
				"avatarUrl": avatarUrl,
				"xp":        xp,
				"streak":    streak,
				"treeStage": treeStage,
			},
		})
	})

	// 0c. Auth Me (Current User)
	mux.HandleFunc("GET /api/auth/me", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		userId := r.URL.Query().Get("user_id")
		if userId == "" {
			authHeader := r.Header.Get("Authorization")
			if strings.HasPrefix(authHeader, "Bearer vivid_tk_") {
				tokenBody := strings.TrimPrefix(authHeader, "Bearer vivid_tk_")
				lastUnderscore := strings.LastIndex(tokenBody, "_")
				if lastUnderscore != -1 {
					userId = tokenBody[:lastUnderscore]
				} else {
					userId = tokenBody
				}
			}
		}
		if userId == "" {
			userId = "user_student_demo"
		}

		var id, email, displayName, avatarUrl string
		var xp, streak, treeStage int
		err := s.db.QueryRow(`
			SELECT id, email, display_name, COALESCE(avatar_url, ''), xp, streak, tree_stage
			FROM users
			WHERE id = $1
		`, userId).Scan(&id, &email, &displayName, &avatarUrl, &xp, &streak, &treeStage)

		if err != nil {
			http.Error(w, `{"error":"User not found"}`, http.StatusNotFound)
			return
		}

		if avatarUrl == "" {
			avatarUrl = fmt.Sprintf("https://api.dicebear.com/7.x/bottts/svg?seed=%s", url.QueryEscape(displayName))
		}

		json.NewEncoder(w).Encode(map[string]any{
			"status": "ok",
			"user": map[string]any{
				"id":        id,
				"email":     email,
				"name":      displayName,
				"avatarUrl": avatarUrl,
				"xp":        xp,
				"streak":    streak,
				"treeStage": treeStage,
			},
		})
	})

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
			Message:   "VividEnglish PostgreSQL Go Server is healthy",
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

		if incoming.UserId == "" {
			incoming.UserId = "user_student_demo"
		}
		if incoming.XpReward <= 0 {
			incoming.XpReward = 40
		}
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

		// 2. Add XP to user
		var newXp, streak, treeStage int
		err = tx.QueryRow(`
			UPDATE users 
			SET xp = xp + $2, updated_at = NOW()
			WHERE id = $1
			RETURNING xp, streak, tree_stage
		`, incoming.UserId, incoming.XpReward).Scan(&newXp, &streak, &treeStage)
		if err != nil {
			http.Error(w, `{"error":"Failed to update user XP"}`, http.StatusInternalServerError)
			return
		}

		// Update plant stage if needed
		stage := 1
		switch {
		case newXp >= 1500:
			stage = 6
		case newXp >= 1000:
			stage = 5
		case newXp >= 600:
			stage = 4
		case newXp >= 300:
			stage = 3
		case newXp >= 100:
			stage = 2
		default:
			stage = 1
		}
		if stage != treeStage {
			_, _ = tx.Exec("UPDATE users SET tree_stage = $2 WHERE id = $1", incoming.UserId, stage)
			treeStage = stage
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
			"xpEarned":     incoming.XpReward,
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

	// 10. User Progress (Get & Save in PostgreSQL)
	mux.HandleFunc("GET /api/user/progress", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		userId := r.URL.Query().Get("user_id")
		if userId == "" {
			userId = "user_student_demo"
		}

		var id, email, displayName string
		var xp, streak, treeStage int
		var updatedAt time.Time

		err := s.db.QueryRow(`
			SELECT id, email, display_name, xp, streak, tree_stage, updated_at
			FROM users WHERE id = $1
		`, userId).Scan(&id, &email, &displayName, &xp, &streak, &treeStage, &updatedAt)

		if err != nil {
			// Auto-provision user if not exists
			id = userId
			email = "duongvanhai2202@gmail.com"
			displayName = "Hải Dương"
			xp = 450
			streak = 4
			treeStage = 1
			s.db.Exec(`
				INSERT INTO users (id, email, display_name, xp, streak, tree_stage)
				VALUES ($1, $2, $3, $4, $5, $6)
				ON CONFLICT (id) DO NOTHING
			`, id, email, displayName, xp, streak, treeStage)
		}

		// Get completed lessons from PostgreSQL
		rows, _ := s.db.Query("SELECT lesson_id, score_percent FROM user_lesson_progress WHERE user_id = $1", userId)
		defer rows.Close()
		completedLessons := []string{}
		lessonScores := make(map[string]int)
		for rows.Next() {
			var lId string
			var score int
			if err := rows.Scan(&lId, &score); err == nil {
				completedLessons = append(completedLessons, lId)
				lessonScores[lId] = score
			}
		}

		// Get saved words with full metadata from PostgreSQL
		wordRows, _ := s.db.Query("SELECT id, word, COALESCE(meaning, ''), COALESCE(phonetic, ''), COALESCE(note, '') FROM user_wordbook WHERE user_id = $1 ORDER BY id DESC", userId)
		defer wordRows.Close()
		savedWords := []string{}
		wordbookItems := []map[string]any{}
		for wordRows.Next() {
			var wid int64
			var wStr, meaning, phonetic, note string
			if err := wordRows.Scan(&wid, &wStr, &meaning, &phonetic, &note); err == nil {
				savedWords = append(savedWords, wStr)
				wordbookItems = append(wordbookItems, map[string]any{
					"id":       fmt.Sprintf("wb-%d", wid),
					"word":     wStr,
					"meaning":  meaning,
					"phonetic": phonetic,
					"note":     note,
				})
			}
		}

		json.NewEncoder(w).Encode(map[string]any{
			"id":               id,
			"email":            email,
			"displayName":      displayName,
			"xp":               xp,
			"streak":           streak,
			"treeStage":        treeStage,
			"completedLessons": completedLessons,
			"lessonScores":     lessonScores,
			"savedWords":       savedWords,
			"wordbookItems":    wordbookItems,
			"updatedAt":        updatedAt,
		})
	})

	// 10b. Save Word to Personal Wordbook in PostgreSQL
	mux.HandleFunc("POST /api/wordbook/save", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		var req struct {
			UserId   string `json:"userId"`
			Word     string `json:"word"`
			Meaning  string `json:"meaning"`
			Phonetic string `json:"phonetic"`
			Note     string `json:"note"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil || strings.TrimSpace(req.Word) == "" {
			http.Error(w, `{"error":"Invalid wordbook payload"}`, http.StatusBadRequest)
			return
		}
		if req.UserId == "" {
			req.UserId = "user_student_demo"
		}
		cleanWord := strings.TrimSpace(req.Word)

		var existingId int64
		err := s.db.QueryRow("SELECT id FROM user_wordbook WHERE user_id = $1 AND LOWER(word) = LOWER($2) LIMIT 1", req.UserId, cleanWord).Scan(&existingId)
		if err == sql.ErrNoRows {
			_, err = s.db.Exec(`
				INSERT INTO user_wordbook (user_id, word, meaning, phonetic, note, created_at)
				VALUES ($1, $2, $3, $4, $5, NOW())
			`, req.UserId, cleanWord, req.Meaning, req.Phonetic, req.Note)
			if err != nil {
				http.Error(w, fmt.Sprintf(`{"error":"Failed to save word: %v"}`, err), http.StatusInternalServerError)
				return
			}
		}

		json.NewEncoder(w).Encode(map[string]any{"status": "ok", "word": cleanWord})
	})

	// 10c. Remove Word from Personal Wordbook
	mux.HandleFunc("POST /api/wordbook/remove", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		var req struct {
			UserId string `json:"userId"`
			Word   string `json:"word"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, `{"error":"Invalid payload"}`, http.StatusBadRequest)
			return
		}
		if req.UserId == "" {
			req.UserId = "user_student_demo"
		}
		_, _ = s.db.Exec("DELETE FROM user_wordbook WHERE user_id = $1 AND LOWER(word) = LOWER($2)", req.UserId, strings.TrimSpace(req.Word))
		json.NewEncoder(w).Encode(map[string]any{"status": "ok"})
	})

	mux.HandleFunc("POST /api/user/progress", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		var incoming struct {
			UserId           string         `json:"userId"`
			XP               int            `json:"xp"`
			Streak           int            `json:"streak"`
			TreeStage        int            `json:"treeStage"`
			CompletedLessons []string       `json:"completedLessons"`
			LessonScores     map[string]int `json:"lessonScores"`
			SavedWords       []string       `json:"savedWords"`
		}

		if err := json.NewDecoder(r.Body).Decode(&incoming); err != nil {
			http.Error(w, `{"error":"Invalid payload"}`, http.StatusBadRequest)
			return
		}

		if incoming.UserId == "" {
			incoming.UserId = "user_student_demo"
		}

		tx, err := s.db.Begin()
		if err != nil {
			http.Error(w, `{"error":"Transaction begin error"}`, http.StatusInternalServerError)
			return
		}
		defer tx.Rollback()

		// Upsert user
		_, err = tx.Exec(`
			INSERT INTO users (id, xp, streak, tree_stage, updated_at)
			VALUES ($1, $2, $3, $4, NOW())
			ON CONFLICT (id) DO UPDATE SET
				xp = EXCLUDED.xp, streak = EXCLUDED.streak, tree_stage = EXCLUDED.tree_stage, updated_at = NOW()
		`, incoming.UserId, incoming.XP, incoming.Streak, incoming.TreeStage)
		if err != nil {
			http.Error(w, `{"error":"Failed to update user"}`, http.StatusInternalServerError)
			return
		}

		// Insert completed lessons
		for _, lId := range incoming.CompletedLessons {
			score := 100
			if s, ok := incoming.LessonScores[lId]; ok {
				score = s
			}
			_, _ = tx.Exec(`
				INSERT INTO user_lesson_progress (user_id, lesson_id, score_percent, completed_at)
				VALUES ($1, $2, $3, NOW())
				ON CONFLICT (user_id, lesson_id) DO UPDATE SET score_percent = $3
			`, incoming.UserId, lId, score)
		}

		// Insert saved words
		for _, w := range incoming.SavedWords {
			_, _ = tx.Exec(`
				INSERT INTO user_wordbook (user_id, word, created_at)
				VALUES ($1, $2, NOW())
			`, incoming.UserId, w)
		}

		if err := tx.Commit(); err != nil {
			http.Error(w, `{"error":"Transaction commit error"}`, http.StatusInternalServerError)
			return
		}

		json.NewEncoder(w).Encode(map[string]any{
			"status":  "ok",
			"message": "Progress persisted into PostgreSQL successfully",
		})
	})

	// 11. Spaced Repetition (SRS SM-2) Endpoint from PostgreSQL
	mux.HandleFunc("GET /api/srs/due", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		userId := r.URL.Query().Get("user_id")
		if userId == "" {
			userId = "user_student_demo"
		}

		rows, err := s.db.Query(`
			SELECT word, topic, ease_factor, interval_days, reps, lapses, due_at, last_grade
			FROM user_srs_cards
			WHERE user_id = $1 AND (due_at IS NULL OR due_at <= NOW())
			ORDER BY due_at ASC NULLS FIRST
			LIMIT 50
		`, userId)
		if err != nil {
			http.Error(w, `{"error":"Database query error"}`, http.StatusInternalServerError)
			return
		}
		defer rows.Close()

		dueCards := []map[string]any{}
		for rows.Next() {
			var word, topic, lastGrade string
			var easeFactor float64
			var intervalDays, reps, lapses int
			var dueAt sql.NullTime

			if err := rows.Scan(&word, &topic, &easeFactor, &intervalDays, &reps, &lapses, &dueAt, &lastGrade); err == nil {
				meaningVi := ""
				phonetic := ""
				note := topic
				exampleEn := ""

				if match := lookupWordInDB(s.db, word); match != nil {
					meaningVi = match.Meaning
					phonetic = "/" + strings.Trim(match.Phonetic, "/") + "/"
					note = match.Note
					if len(match.Examples) > 0 {
						exampleEn = match.Examples[0]
					}
				} else {
					var mMeaning, mPhonetic, mNote string
					if err2 := s.db.QueryRow("SELECT COALESCE(meaning,''), COALESCE(phonetic,''), COALESCE(note,'') FROM user_wordbook WHERE user_id=$1 AND LOWER(word)=LOWER($2) LIMIT 1", userId, word).Scan(&mMeaning, &mPhonetic, &mNote); err2 == nil && mMeaning != "" {
						meaningVi = mMeaning
						phonetic = mPhonetic
						if mNote != "" {
							note = mNote
						}
					} else {
						var qText, qRule string
						if err3 := s.db.QueryRow("SELECT question_text, quick_rule FROM user_mistakes WHERE user_id=$1 AND LOWER(correct_answer)=LOWER($2) ORDER BY created_at DESC LIMIT 1", userId, word).Scan(&qText, &qRule); err3 == nil {
							meaningVi = qRule
							exampleEn = qText
						}
					}
				}

				hardInt := 1
				if intervalDays > 0 {
					hardInt = int(float64(intervalDays) * 1.2)
					if hardInt < 1 {
						hardInt = 1
					}
				}
				goodInt := 1
				if reps == 1 {
					goodInt = 6
				} else if reps > 1 {
					goodInt = int(float64(intervalDays) * easeFactor)
					if goodInt < 1 {
						goodInt = 6
					}
				}
				easyInt := 4
				if reps > 0 {
					easyInt = int(float64(intervalDays)*easeFactor*1.3) + 1
				}

				dueCards = append(dueCards, map[string]any{
					"word":         word,
					"topic":        topic,
					"meaningVi":    meaningVi,
					"phonetic":     phonetic,
					"note":         note,
					"exampleEn":    exampleEn,
					"easeFactor":   easeFactor,
					"intervalDays": intervalDays,
					"reps":         reps,
					"lapses":       lapses,
					"dueAt":        dueAt.Time,
					"lastGrade":    lastGrade,
					"audioUrl":     getAudioPronunciationURL(word),
					"nextIntervals": map[string]int{
						"again": 0,
						"hard":  hardInt,
						"good":  goodInt,
						"easy":  easyInt,
					},
				})
			}
		}
		json.NewEncoder(w).Encode(dueCards)
	})

	// 11c. SRS Statistics Dashboard Endpoint
	mux.HandleFunc("GET /api/srs/stats", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		userId := r.URL.Query().Get("user_id")
		if userId == "" {
			userId = "user_student_demo"
		}

		var totalCards, dueNow, masteredCount, reviewedToday int
		_ = s.db.QueryRow(`
			SELECT
				COUNT(*),
				COUNT(*) FILTER (WHERE due_at IS NULL OR due_at <= NOW()),
				COUNT(*) FILTER (WHERE reps >= 2 AND interval_days >= 6),
				COUNT(*) FILTER (WHERE last_reviewed_at >= CURRENT_DATE)
			FROM user_srs_cards
			WHERE user_id = $1
		`, userId).Scan(&totalCards, &dueNow, &masteredCount, &reviewedToday)

		wordReps := map[string]int{}
		repRows, repErr := s.db.Query(`SELECT LOWER(word), reps FROM user_srs_cards WHERE user_id = $1`, userId)
		if repErr == nil {
			defer repRows.Close()
			for repRows.Next() {
				var wKey string
				var rVal int
				if err := repRows.Scan(&wKey, &rVal); err == nil && wKey != "" {
					wordReps[wKey] = rVal
				}
			}
		}

		json.NewEncoder(w).Encode(map[string]any{
			"totalCards":    totalCards,
			"dueNow":        dueNow,
			"masteredCount": masteredCount,
			"learningCount": totalCards - masteredCount,
			"reviewedToday": reviewedToday,
			"wordReps":      wordReps,
		})
	})

	// 11b. Submit SM-2 Flashcard Review Rating to PostgreSQL
	mux.HandleFunc("POST /api/srs/review", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		var req struct {
			UserId  string `json:"userId"`
			Word    string `json:"word"`
			Topic   string `json:"topic"`
			Quality string `json:"quality"` // again | hard | good | easy
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil || strings.TrimSpace(req.Word) == "" {
			http.Error(w, `{"error":"Invalid SRS review payload"}`, http.StatusBadRequest)
			return
		}
		if req.UserId == "" {
			req.UserId = "user_student_demo"
		}
		if len(req.Topic) > 60 {
			req.Topic = req.Topic[:60]
		}

		var ease float64 = 2.5
		var interval, reps, lapses int
		err := s.db.QueryRow(`
			SELECT ease_factor, interval_days, reps, lapses
			FROM user_srs_cards
			WHERE user_id = $1 AND LOWER(word) = LOWER($2)
		`, req.UserId, req.Word).Scan(&ease, &interval, &reps, &lapses)
		if err == sql.ErrNoRows {
			ease = 2.5
			interval = 0
			reps = 0
			lapses = 0
		}

		var nextDue time.Time
		xpGain := 10
		switch req.Quality {
		case "again":
			interval = 0
			reps = 0
			lapses++
			ease = ease - 0.2
			if ease < 1.3 {
				ease = 1.3
			}
			nextDue = time.Now().Add(1 * time.Minute)
			xpGain = 5
		case "hard":
			if interval == 0 {
				interval = 1
			} else {
				interval = int(float64(interval) * 1.2)
				if interval < 1 {
					interval = 1
				}
			}
			ease = ease - 0.15
			if ease < 1.3 {
				ease = 1.3
			}
			nextDue = time.Now().AddDate(0, 0, interval)
			xpGain = 10
		case "easy":
			if reps == 0 {
				interval = 4
			} else {
				interval = int(float64(interval)*ease*1.3) + 1
			}
			reps++
			ease += 0.15
			nextDue = time.Now().AddDate(0, 0, interval)
			xpGain = 20
		default: // "good"
			if reps == 0 {
				interval = 1
			} else if reps == 1 {
				interval = 6
			} else {
				interval = int(float64(interval) * ease)
			}
			reps++
			nextDue = time.Now().AddDate(0, 0, interval)
			xpGain = 15
		}

		_, err = s.db.Exec(`
			INSERT INTO user_srs_cards (user_id, word, topic, ease_factor, interval_days, reps, lapses, due_at, last_grade, last_reviewed_at)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
			ON CONFLICT (user_id, word) DO UPDATE SET
				ease_factor = EXCLUDED.ease_factor,
				interval_days = EXCLUDED.interval_days,
				reps = EXCLUDED.reps,
				lapses = EXCLUDED.lapses,
				due_at = EXCLUDED.due_at,
				last_grade = EXCLUDED.last_grade,
				last_reviewed_at = NOW()
		`, req.UserId, req.Word, req.Topic, ease, interval, reps, lapses, nextDue, req.Quality)
		if err != nil {
			http.Error(w, fmt.Sprintf(`{"error":"Failed to persist review: %v"}`, err), http.StatusInternalServerError)
			return
		}

		_, _ = s.db.Exec("UPDATE users SET xp = xp + $2, updated_at = NOW() WHERE id = $1", req.UserId, xpGain)

		json.NewEncoder(w).Encode(map[string]any{
			"status":       "ok",
			"word":         req.Word,
			"intervalDays": interval,
			"reps":         reps,
			"nextDue":      nextDue,
			"xpEarned":     xpGain,
		})
	})

	// 12. AI Error Diagnosis & Mistake Analysis
	mux.HandleFunc("POST /api/ai/diagnose", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		var req struct {
			Question      string `json:"question"`
			ChosenAnswer  string `json:"chosenAnswer"`
			CorrectAnswer string `json:"correctAnswer"`
			ContextRule   string `json:"contextRule"`
			Lang          string `json:"lang"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, `{"error":"Invalid payload"}`, http.StatusBadRequest)
			return
		}

		isVi := req.Lang != "en"
		if llmRes, err := callLLMDiagnose(req.Question, req.ChosenAnswer, req.CorrectAnswer, req.ContextRule, isVi); err == nil {
			json.NewEncoder(w).Encode(llmRes)
			return
		}
		json.NewEncoder(w).Encode(buildGrammarDiagnosis(req.Question, req.ChosenAnswer, req.CorrectAnswer, req.ContextRule, isVi))
	})

	// 13. AI Step-by-Step Question Guidance
	mux.HandleFunc("POST /api/ai/hint", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		var req struct {
			Question string   `json:"question"`
			Options  []string `json:"options"`
			Formula  string   `json:"formula"`
			Lang     string   `json:"lang"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, `{"error":"Invalid payload"}`, http.StatusBadRequest)
			return
		}

		isVi := req.Lang != "en"
		if llmRes, err := callLLMHint(req.Question, req.Options, req.Formula, isVi); err == nil {
			json.NewEncoder(w).Encode(llmRes)
			return
		}

		step1 := "Quan sát từ đứng trước và sau chỗ trống để xác định từ loại cần điền."
		step2 := "Loại bỏ các đáp án sai thì hoặc không khớp số ít / số nhiều với chủ ngữ."
		tip := "Đọc ghép từng đáp án vào câu để kiểm tra độ tự nhiên."

		if !isVi {
			step1 = "Look right before and after the blank to identify the needed part of speech."
			step2 = "Cross out choices that conflict with the sentence tense or subject number."
			tip = "Read the completed sentence once to check if it sounds natural."
		}

		if req.Formula != "" {
			if isVi {
				tip = fmt.Sprintf("Công thức: %s", req.Formula)
			} else {
				tip = fmt.Sprintf("Pattern: %s", req.Formula)
			}
		}

		json.NewEncoder(w).Encode(map[string]any{
			"coreFocus":       step1,
			"eliminationClue": step2,
			"sentenceContext": req.Question,
			"helpfulTip":      tip,
		})
	})

	// 13b. AI Engine Status Endpoint (checks whether Gemini/Groq/OpenAI/Ollama is active)
	mux.HandleFunc("GET /api/ai/status", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(getAIProviderInfo())
	})

	// 14. AI Speaking Assessment & Multi-turn Coaching
	mux.HandleFunc("POST /api/ai/speaking", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		var req struct {
			Transcript           string         `json:"transcript"`
			TopicTitle           string         `json:"topicTitle"`
			StarterQuestion      string         `json:"starterQuestion"`
			TargetWords          []string       `json:"targetWords"`
			History              []SpeakingTurn `json:"history"`
			TurnIndex            int            `json:"turnIndex"`
			Lang                 string         `json:"lang"`
			UserLevel            string         `json:"userLevel"`
			Persona              string         `json:"persona"`
			CorrectionStrictness string         `json:"correctionStrictness"`
			ReplyLength          string         `json:"replyLength"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, `{"error":"Invalid payload"}`, http.StatusBadRequest)
			return
		}

		opts := SpeakingCoachOptions{
			UserLevel:            req.UserLevel,
			Persona:              req.Persona,
			CorrectionStrictness: req.CorrectionStrictness,
			ReplyLength:          req.ReplyLength,
		}
		isVi := req.Lang != "en"
		if llmRes, err := callLLMSpeakingEvaluation(req.Transcript, req.TopicTitle, req.StarterQuestion, req.TargetWords, req.History, opts, isVi); err == nil {
			json.NewEncoder(w).Encode(llmRes)
			return
		} else {
			log.Printf("ℹ️ AI Speaking fallback to built-in coach: %v\n", err)
		}
		json.NewEncoder(w).Encode(evaluateSpeakingTranscript(req.Transcript, req.TopicTitle, req.TargetWords, req.History, req.TurnIndex, opts, isVi))
	})

	// 14b. Vietnamese-to-English Speaking Assist ("Bí từ? Hỏi cách nói")
	mux.HandleFunc("POST /api/ai/translate-assist", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		var req struct {
			VietnameseText string `json:"vietnameseText"`
			TopicTitle     string `json:"topicTitle"`
			UserLevel      string `json:"userLevel"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil || strings.TrimSpace(req.VietnameseText) == "" {
			http.Error(w, `{"error":"Invalid payload"}`, http.StatusBadRequest)
			return
		}
		if llmRes, err := callLLMTranslateAssist(req.VietnameseText, req.TopicTitle, req.UserLevel); err == nil {
			json.NewEncoder(w).Encode(llmRes)
			return
		}
		json.NewEncoder(w).Encode(buildTranslateAssist(s.db, req.VietnameseText, req.TopicTitle, req.UserLevel))
	})

	// 14b-tts. Neural Gemini Text-to-Speech WAV Endpoint
	mux.HandleFunc("POST /api/ai/tts", func(w http.ResponseWriter, r *http.Request) {
		var req struct {
			Text  string `json:"text"`
			Voice string `json:"voice"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil || strings.TrimSpace(req.Text) == "" {
			http.Error(w, `{"error":"Invalid TTS payload"}`, http.StatusBadRequest)
			return
		}
		wavBytes, err := callGeminiTTS(req.Text, req.Voice)
		if err != nil {
			http.Error(w, fmt.Sprintf(`{"error":%q}`, err.Error()), http.StatusServiceUnavailable)
			return
		}
		w.Header().Set("Content-Type", "audio/wav")
		w.Header().Set("Cache-Control", "public, max-age=3600")
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write(wavBytes)
	})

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
		if req.UserId == "" {
			req.UserId = "user_student_demo"
		}
		_, err := s.db.Exec(`
			INSERT INTO speaking_sessions (user_id, topic_id, topic_title, turns_count, avg_score, cefr_level, created_at)
			VALUES ($1, $2, $3, $4, $5, $6, NOW())
		`, req.UserId, req.TopicId, req.TopicTitle, req.TurnsCount, req.AvgScore, req.CefrLevel)
		if err != nil {
			http.Error(w, `{"error":"Failed to save speaking session"}`, http.StatusInternalServerError)
			return
		}
		json.NewEncoder(w).Encode(map[string]any{"status": "ok"})
	})

	// 14d. Get Recent Speaking Sessions
	mux.HandleFunc("GET /api/speaking/history", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		userId := r.URL.Query().Get("user_id")
		if userId == "" {
			userId = "user_student_demo"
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

	// 15. Record User Mistake (Lưu vết lỗi sai)
	mux.HandleFunc("POST /api/mistakes/record", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		var req struct {
			UserId         string `json:"userId"`
			Category       string `json:"category"`
			TopicId        string `json:"topicId"`
			TopicTitle     string `json:"topicTitle"`
			QuestionText   string `json:"questionText"`
			WrongAnswer    string `json:"wrongAnswer"`
			CorrectAnswer  string `json:"correctAnswer"`
			QuickRule      string `json:"quickRule"`
			SimilarExample string `json:"similarExample"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, `{"error":"Invalid payload"}`, http.StatusBadRequest)
			return
		}
		if req.UserId == "" {
			req.UserId = "user_student_demo"
		}

		var mistakeId int
		err := s.db.QueryRow(`
			INSERT INTO user_mistakes (user_id, category, topic_id, topic_title, question_text, wrong_answer, correct_answer, quick_rule, similar_example, is_resolved, created_at)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, false, NOW())
			RETURNING id
		`, req.UserId, req.Category, req.TopicId, req.TopicTitle, req.QuestionText, req.WrongAnswer, req.CorrectAnswer, req.QuickRule, req.SimilarExample).Scan(&mistakeId)
		if err != nil {
			http.Error(w, fmt.Sprintf(`{"error":"Failed to record mistake: %v"}`, err), http.StatusInternalServerError)
			return
		}

		json.NewEncoder(w).Encode(map[string]any{
			"status":    "ok",
			"mistakeId": mistakeId,
			"message":   "Mistake persisted to diagnostic engine",
		})
	})

	// 16. Get Mistakes Vault (Trung tâm Lỗ hổng & Tóm tắt vi mô)
	mux.HandleFunc("GET /api/mistakes/vault", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		userId := r.URL.Query().Get("user_id")
		if userId == "" {
			userId = "user_student_demo"
		}

		rows, err := s.db.Query(`
			SELECT id, category, topic_id, topic_title, question_text, wrong_answer, correct_answer, quick_rule, COALESCE(similar_example, ''), is_resolved, created_at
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
			Id             int       `json:"id"`
			Category       string    `json:"category"`
			TopicId        string    `json:"topicId"`
			TopicTitle     string    `json:"topicTitle"`
			QuestionText   string    `json:"questionText"`
			WrongAnswer    string    `json:"wrongAnswer"`
			CorrectAnswer  string    `json:"correctAnswer"`
			QuickRule      string    `json:"quickRule"`
			SimilarExample string    `json:"similarExample"`
			IsResolved     bool      `json:"isResolved"`
			CreatedAt      time.Time `json:"createdAt"`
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
			if err := rows.Scan(&m.Id, &m.Category, &m.TopicId, &m.TopicTitle, &m.QuestionText, &m.WrongAnswer, &m.CorrectAnswer, &m.QuickRule, &m.SimilarExample, &m.IsResolved, &m.CreatedAt); err == nil {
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
	mux.HandleFunc("POST /api/mistakes/resolve", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		var req struct {
			UserId       string `json:"userId"`
			MistakeId    int    `json:"mistakeId"`
			QuestionText string `json:"questionText"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, `{"error":"Invalid payload"}`, http.StatusBadRequest)
			return
		}
		if req.UserId == "" {
			req.UserId = "user_student_demo"
		}

		_, err := s.db.Exec(`
			UPDATE user_mistakes
			SET is_resolved = true, resolved_at = NOW()
			WHERE user_id = $1 AND (id = $2 OR question_text = $3)
		`, req.UserId, req.MistakeId, req.QuestionText)
		if err != nil {
			http.Error(w, fmt.Sprintf(`{"error":"Update failed: %v"}`, err), http.StatusInternalServerError)
			return
		}

		json.NewEncoder(w).Encode(map[string]any{
			"status":  "ok",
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
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, `{"error":"Invalid payload"}`, http.StatusBadRequest)
			return
		}
		if req.UserId == "" {
			req.UserId = "user_student_demo"
		}
		topicShort := req.Topic
		if len(topicShort) > 60 {
			topicShort = topicShort[:60]
		}

		// Insert or update in user_srs_cards
		_, err := s.db.Exec(`
			INSERT INTO user_srs_cards (user_id, word, topic, ease_factor, interval_days, reps, lapses, due_at, last_grade, last_reviewed_at)
			VALUES ($1, $2, $3, 2.5, 0, 0, 0, NOW(), 'again', NOW())
			ON CONFLICT (user_id, word) DO UPDATE SET
				due_at = NOW(),
				lapses = user_srs_cards.lapses + 1
		`, req.UserId, req.Word, topicShort)
		if err != nil {
			http.Error(w, fmt.Sprintf(`{"error":"Failed to save card: %v"}`, err), http.StatusInternalServerError)
			return
		}

		// Also record into wordbook
		_, _ = s.db.Exec(`
			INSERT INTO user_wordbook (user_id, word, created_at)
			VALUES ($1, $2, NOW())
			ON CONFLICT DO NOTHING
		`, req.UserId, req.Word)

		json.NewEncoder(w).Encode(map[string]any{
			"status":  "ok",
			"message": "Instant Flashcard created and scheduled in SRS",
			"dueNow":  true,
		})
	})

	// 19. Weekly Error Recovery Analytics (Biểu đồ Tỷ lệ Khắc phục Lỗi Tuần)
	mux.HandleFunc("GET /api/analytics/weekly-recovery", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		userId := r.URL.Query().Get("user_id")
		if userId == "" {
			userId = "user_student_demo"
		}

		now := time.Now()
		weeks := make([]map[string]any, 4)

		for i := 0; i < 4; i++ {
			weekOffset := 3 - i
			start := now.AddDate(0, 0, -7*(weekOffset+1))
			end := now.AddDate(0, 0, -7*weekOffset)

			label := fmt.Sprintf("Tuần %d", i+1)
			if weekOffset == 0 {
				label = "Tuần này"
			}

			var totalCreated, resolved int
			_ = s.db.QueryRow(`
				SELECT 
					COUNT(*),
					COUNT(*) FILTER (WHERE is_resolved = true)
				FROM user_mistakes
				WHERE user_id = $1 AND created_at >= $2 AND created_at < $3
			`, userId, start, end).Scan(&totalCreated, &resolved)

			rate := 0
			if totalCreated > 0 {
				rate = int(float64(resolved) / float64(totalCreated) * 100.0)
			} else {
				// Simulated baseline for realistic visual presentation
				baseRates := []int{65, 74, 82, 88}
				rate = baseRates[i]
				totalCreated = 5 - i
				resolved = int(float64(totalCreated) * float64(rate) / 100.0)
			}

			weeks[i] = map[string]any{
				"weekLabel":        label,
				"totalMistakes":    totalCreated,
				"resolvedMistakes": resolved,
				"recoveryRate":     rate,
				"targetBenchmark":  85,
			}
		}

		// Overall stats
		var totalAll, resolvedAll int
		_ = s.db.QueryRow(`
			SELECT COUNT(*), COUNT(*) FILTER (WHERE is_resolved = true)
			FROM user_mistakes WHERE user_id = $1
		`, userId).Scan(&totalAll, &resolvedAll)

		json.NewEncoder(w).Encode(map[string]any{
			"weeks":           weeks,
			"overallTotal":    totalAll,
			"overallResolved": resolvedAll,
			"activeDeficits":  totalAll - resolvedAll,
			"currentRate":     weeks[3]["recoveryRate"],
		})
	})

	// 20. Send 1-Click Email Nudge (Hệ thống Nhắc học Một chạm qua Thư điện tử)
	mux.HandleFunc("POST /api/email/send-nudge", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		var req struct {
			UserId    string `json:"userId"`
			UserEmail string `json:"userEmail"`
		}
		_ = json.NewDecoder(r.Body).Decode(&req)
		if req.UserId == "" {
			req.UserId = "user_student_demo"
		}
		if req.UserEmail == "" {
			req.UserEmail = "duongvanhai2202@gmail.com"
		}

		// Gather active deficits to review
		rows, _ := s.db.Query(`
			SELECT id, topic_title, question_text, wrong_answer, correct_answer, quick_rule
			FROM user_mistakes
			WHERE user_id = $1 AND is_resolved = false
			ORDER BY created_at DESC
			LIMIT 5
		`, req.UserId)
		defer rows.Close()

		type NudgeItem struct {
			Id            int      `json:"id"`
			TopicTitle    string   `json:"topicTitle"`
			QuestionText  string   `json:"questionText"`
			WrongAnswer   string   `json:"wrongAnswer"`
			CorrectAnswer string   `json:"correctAnswer"`
			Options       []string `json:"options"`
			QuickRule     string   `json:"quickRule"`
		}

		var items []NudgeItem
		for rows.Next() {
			var it NudgeItem
			if err := rows.Scan(&it.Id, &it.TopicTitle, &it.QuestionText, &it.WrongAnswer, &it.CorrectAnswer, &it.QuickRule); err == nil {
				opts := []string{it.CorrectAnswer}
				if it.WrongAnswer != "" && it.WrongAnswer != it.CorrectAnswer {
					opts = append(opts, it.WrongAnswer)
				}
				fillers := []string{"is", "were", "has been", "make"}
				for _, f := range fillers {
					if len(opts) >= 4 {
						break
					}
					if f != it.CorrectAnswer && f != it.WrongAnswer {
						opts = append(opts, f)
					}
				}
				if it.Id%2 == 0 && len(opts) >= 2 {
					opts[0], opts[1] = opts[1], opts[0]
				}
				it.Options = opts
				items = append(items, it)
			}
		}

		// Fallback items if student has no mistakes yet
		if len(items) == 0 {
			items = append(items, NudgeItem{
				Id:            1,
				TopicTitle:    "Hiện tại hoàn thành",
				QuestionText:  "She ___ in London since 2020.",
				WrongAnswer:   "lives",
				CorrectAnswer: "has lived",
				Options:       []string{"lives", "has lived", "is living", "lived"},
				QuickRule:     "Dùng Present Perfect (have/has + V3/ed) với mốc thời gian 'since'.",
			})
			items = append(items, NudgeItem{
				Id:            2,
				TopicTitle:    "Mạo từ a/an/the",
				QuestionText:  "He is ___ honest scholar.",
				WrongAnswer:   "a",
				CorrectAnswer: "an",
				Options:       []string{"a", "an", "the", "no article"},
				QuickRule:     "Dùng 'an' trước từ bắt đầu bằng âm nguyên âm ('h' trong honest là âm câm).",
			})
		}

		uidPart := req.UserId
		if len(uidPart) > 8 {
			uidPart = uidPart[:8]
		}
		token := fmt.Sprintf("workout-%d-%s", time.Now().Unix(), uidPart)

		// Save into user_daily_workouts
		itemsJson, _ := json.Marshal(items)
		_, _ = s.db.Exec(`
			INSERT INTO user_daily_workouts (id, user_id, token, items, completed, created_at)
			VALUES ($1, $2, $3, $4, false, NOW())
			ON CONFLICT (id) DO NOTHING
		`, token, req.UserId, token, string(itemsJson))

		directLink := fmt.Sprintf("http://localhost:3000?workout=daily&token=%s", token)

		// Render clean Warm Editorial HTML Email Template
		htmlBody := fmt.Sprintf(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background: #F7F4EF; color: #1A2332; margin: 0; padding: 24px; }
    .container { max-width: 560px; margin: 0 auto; background: #ffffff; border: 1px solid #E5DED5; border-radius: 16px; padding: 32px; }
    .brand { font-size: 17px; font-weight: 800; color: #1A2332; margin-bottom: 20px; }
    .title { font-size: 20px; font-weight: 800; color: #1A2332; margin-bottom: 8px; }
    .desc { font-size: 14px; color: #526071; line-height: 1.55; margin-bottom: 20px; }
    .card { background: #FAF8F5; border: 1px solid #E5DED5; border-radius: 12px; padding: 14px 16px; margin-bottom: 12px; font-size: 13px; }
    .card-topic { font-size: 11px; font-weight: 700; color: #C86945; text-transform: uppercase; margin-bottom: 4px; }
    .card-q { font-weight: 600; color: #1A2332; }
    .card-rule { font-size: 12px; color: #526071; margin-top: 4px; }
    .btn { display: inline-block; width: 100%%; box-sizing: border-box; text-align: center; background: #C86945; color: #ffffff !important; font-size: 14px; font-weight: 700; text-decoration: none; padding: 14px 24px; border-radius: 12px; margin-top: 20px; }
    .footer { text-align: center; font-size: 11px; color: #8A94A3; margin-top: 24px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="brand">Vivid<span style="color:#C86945">English</span></div>
    <div class="title">Ôn tập nhanh 2 phút hôm nay</div>
    <div class="desc">Bạn có <strong>%d điểm kiến thức</strong> cần củng cố để nhớ lâu hơn. Bấm nút bên dưới để làm bài kiểm tra ngắn ngay:</div>
`, len(items))

		for _, it := range items {
			htmlBody += fmt.Sprintf(`
    <div class="card">
      <div class="card-topic">%s</div>
      <div class="card-q">%s</div>
      <div class="card-rule">Quy tắc: %s</div>
    </div>`, it.TopicTitle, it.QuestionText, it.QuickRule)
		}

		htmlBody += fmt.Sprintf(`
    <a href="%s" class="btn">Làm bài ôn tập 2 phút ngay</a>
    <div class="footer">Email nhắc học tự động theo chu kỳ trí nhớ · VividEnglish</div>
  </div>
</body>
</html>`, directLink)

		// Send email if SMTP is configured
		emailSent := false
		smtpHost := os.Getenv("SMTP_HOST")
		smtpPort := os.Getenv("SMTP_PORT")
		smtpUser := os.Getenv("SMTP_USER")
		smtpPass := os.Getenv("SMTP_PASS")

		if smtpHost != "" && smtpPort != "" && smtpUser != "" && smtpPass != "" {
			auth := smtp.PlainAuth("", smtpUser, smtpPass, smtpHost)
			msg := []byte(fmt.Sprintf("To: %s\r\nSubject: VividEnglish: %d lỗ hổng kiến thức bạn sắp quên hôm nay\r\nMIME-Version: 1.0\r\nContent-Type: text/html; charset=UTF-8\r\n\r\n%s", req.UserEmail, len(items), htmlBody))
			err := smtp.SendMail(fmt.Sprintf("%s:%s", smtpHost, smtpPort), auth, smtpUser, []string{req.UserEmail}, msg)
			if err == nil {
				emailSent = true
			} else {
				log.Printf("SMTP send error: %v", err)
			}
		}

		json.NewEncoder(w).Encode(map[string]any{
			"status":      "ok",
			"emailSent":   emailSent,
			"recipient":   req.UserEmail,
			"directLink":  directLink,
			"token":       token,
			"itemsCount":  len(items),
			"previewHtml": htmlBody,
			"notice":      "1-Click Nudge session created. Ready for direct workout or student demo.",
		})
	})

	// 21. Get 1-Click Workout Session (Lấy bài luyện tập ngắn một chạm)
	mux.HandleFunc("GET /api/workout/one-click", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		token := r.URL.Query().Get("token")
		userId := r.URL.Query().Get("user_id")
		if userId == "" {
			userId = "user_student_demo"
		}

		var itemsJson string
		var completed bool
		var err error

		if token != "" {
			err = s.db.QueryRow(`
				SELECT items, completed FROM user_daily_workouts WHERE token = $1
			`, token).Scan(&itemsJson, &completed)
		}

		if err != nil || itemsJson == "" {
			// Dynamically construct workout from active user mistakes
			rows, _ := s.db.Query(`
				SELECT id, topic_title, question_text, wrong_answer, correct_answer, quick_rule
				FROM user_mistakes
				WHERE user_id = $1 AND is_resolved = false
				ORDER BY created_at DESC
				LIMIT 5
			`, userId)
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

			if len(dynamicList) == 0 {
				dynamicList = append(dynamicList, DynamicQ{
					Id:            101,
					TopicTitle:    "Hiện tại hoàn thành",
					QuestionText:  "They ___ in this neighborhood since 2018.",
					CorrectAnswer: "have lived",
					Options:       []string{"lived", "have lived", "living", "are living"},
					QuickRule:     "Dùng present perfect với 'since + mốc thời gian'.",
				})
				dynamicList = append(dynamicList, DynamicQ{
					Id:            102,
					TopicTitle:    "Lượng từ",
					QuestionText:  "I have ___ friends in New York.",
					CorrectAnswer: "a few",
					Options:       []string{"a little", "a few", "much", "any"},
					QuickRule:     "Dùng 'a few' với danh từ đếm được số nhiều.",
				})
			}

			json.NewEncoder(w).Encode(map[string]any{
				"token":     token,
				"completed": false,
				"items":     dynamicList,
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
			ResolvedTexts []string `json:"resolvedTexts"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, `{"error":"Invalid payload"}`, http.StatusBadRequest)
			return
		}
		if req.UserId == "" {
			req.UserId = "user_student_demo"
		}

		if req.Token != "" {
			_, _ = s.db.Exec(`
				UPDATE user_daily_workouts
				SET completed = true, completed_at = NOW()
				WHERE token = $1
			`, req.Token)
		}

		// Mark any matching mistakes as resolved
		for _, qText := range req.ResolvedTexts {
			_, _ = s.db.Exec(`
				UPDATE user_mistakes
				SET is_resolved = true, resolved_at = NOW()
				WHERE user_id = $1 AND question_text = $2
			`, req.UserId, qText)
		}

		// Award 50 XP
		_, _ = s.db.Exec(`
			UPDATE users SET xp = xp + 50, updated_at = NOW() WHERE id = $1
		`, req.UserId)

		json.NewEncoder(w).Encode(map[string]any{
			"status":        "ok",
			"xpEarned":      50,
			"recoveryBoost": true,
			"message":       "Workout completed! Recovery rate increased and 50 XP awarded.",
		})
	})
}

func main() {
	loadDotEnv()
	aiInfo := detectAIProvider()
	log.Printf("🤖 AI Engine mode: %s (model: %s, external LLM: %v)\n", aiInfo.Provider, aiInfo.Model, aiInfo.Configured)

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	connStr := os.Getenv("DATABASE_URL")
	if connStr == "" {
		connStr = "postgres://postgres:123456@localhost:5432/vivid_english?sslmode=disable"
	}

	srv, err := NewServer(connStr)
	if err != nil {
		log.Fatalf("Fatal: could not initialize PostgreSQL server: %v", err)
	}

	mux := http.NewServeMux()
	srv.RegisterRoutes(mux)

	handler := enableCORS(mux)
	addr := fmt.Sprintf(":%s", port)
	log.Printf("🚀 VividEnglish Go Server (PostgreSQL) listening on http://localhost%s\n", addr)
	if err := http.ListenAndServe(addr, handler); err != nil {
		log.Fatalf("Server error: %v", err)
	}
}
