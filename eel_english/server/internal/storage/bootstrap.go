package storage

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"log"
	"os"
	"path/filepath"
)

// ensureSchemaAndSeed guarantees that a fresh PostgreSQL database on any machine
// automatically gets every table, the 101 CEFR grammar units, 31 Oxford/IELTS vocab topics,
// and the demo student account on server startup.
func EnsureSchemaAndSeed(db *sql.DB, passwordHasher func(string) string, productionCheck func() bool) error {
	if db == nil {
		return fmt.Errorf("database is nil")
	}

	ddlStatements := []string{
		`CREATE TABLE IF NOT EXISTS users (
			id VARCHAR(64) PRIMARY KEY,
			email VARCHAR(255),
			display_name VARCHAR(255),
			password_hash VARCHAR(255),
			avatar_url TEXT,
			xp INT DEFAULT 0,
			streak INT DEFAULT 0,
			tree_stage INT DEFAULT 1,
			created_at TIMESTAMPTZ DEFAULT NOW(),
			updated_at TIMESTAMPTZ DEFAULT NOW()
		)`,
		`ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255)`,
		`ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url TEXT`,
		`CREATE TABLE IF NOT EXISTS grammar_lessons (
			id VARCHAR(64) PRIMARY KEY,
			level VARCHAR(10) NOT NULL,
			title VARCHAR(255) NOT NULL,
			title_vi VARCHAR(255),
			lesson_group VARCHAR(100),
			formula TEXT,
			summary TEXT,
			example TEXT,
			mistake TEXT,
			data JSONB NOT NULL,
			created_at TIMESTAMPTZ DEFAULT NOW()
		)`,
		`CREATE INDEX IF NOT EXISTS idx_grammar_level ON grammar_lessons(level)`,
		`CREATE TABLE IF NOT EXISTS vocabulary_topics (
			id VARCHAR(64) PRIMARY KEY,
			title VARCHAR(255) NOT NULL,
			eyebrow VARCHAR(100),
			accent VARCHAR(50),
			description TEXT,
			word_count INT DEFAULT 200,
			cards_data JSONB,
			exercises_data JSONB,
			created_at TIMESTAMPTZ DEFAULT NOW()
		)`,
		`CREATE TABLE IF NOT EXISTS user_lesson_progress (
			user_id VARCHAR(64) REFERENCES users(id) ON DELETE CASCADE,
			lesson_id VARCHAR(64) REFERENCES grammar_lessons(id) ON DELETE CASCADE,
			score_percent INT DEFAULT 100,
			stars INT DEFAULT 3,
			completed_at TIMESTAMPTZ DEFAULT NOW(),
			PRIMARY KEY (user_id, lesson_id)
		)`,
		`CREATE TABLE IF NOT EXISTS user_srs_cards (
			user_id VARCHAR(64) REFERENCES users(id) ON DELETE CASCADE,
			word VARCHAR(255) NOT NULL,
			topic VARCHAR(64),
			front_text TEXT,
			back_text TEXT,
			meaning TEXT,
			note TEXT,
			example TEXT,
			source VARCHAR(64) DEFAULT 'manual',
			concept_id VARCHAR(160),
			ease_factor REAL DEFAULT 2.5,
			interval_days INT DEFAULT 0,
			reps INT DEFAULT 0,
			lapses INT DEFAULT 0,
			due_at TIMESTAMPTZ,
			last_grade VARCHAR(20),
			last_reviewed_at TIMESTAMPTZ,
			PRIMARY KEY (user_id, word)
		)`,
		`ALTER TABLE user_srs_cards ADD COLUMN IF NOT EXISTS front_text TEXT`,
		`ALTER TABLE user_srs_cards ADD COLUMN IF NOT EXISTS back_text TEXT`,
		`ALTER TABLE user_srs_cards ADD COLUMN IF NOT EXISTS meaning TEXT`,
		`ALTER TABLE user_srs_cards ADD COLUMN IF NOT EXISTS note TEXT`,
		`ALTER TABLE user_srs_cards ADD COLUMN IF NOT EXISTS example TEXT`,
		`ALTER TABLE user_srs_cards ADD COLUMN IF NOT EXISTS source VARCHAR(64) DEFAULT 'manual'`,
		`ALTER TABLE user_srs_cards ADD COLUMN IF NOT EXISTS concept_id VARCHAR(160)`,
		`CREATE INDEX IF NOT EXISTS idx_srs_due ON user_srs_cards(user_id, due_at)`,
		`CREATE TABLE IF NOT EXISTS user_wordbook (
			id BIGSERIAL PRIMARY KEY,
			user_id VARCHAR(64) REFERENCES users(id) ON DELETE CASCADE,
			word VARCHAR(255) NOT NULL,
			meaning TEXT,
			phonetic VARCHAR(100),
			note TEXT,
			created_at TIMESTAMPTZ DEFAULT NOW()
		)`,
		`CREATE TABLE IF NOT EXISTS app_metadata (
			key VARCHAR(64) PRIMARY KEY,
			data JSONB NOT NULL,
			updated_at TIMESTAMPTZ DEFAULT NOW()
		)`,
		`CREATE TABLE IF NOT EXISTS speaking_sessions (
			id BIGSERIAL PRIMARY KEY,
			user_id VARCHAR(64) NOT NULL,
			topic_id VARCHAR(64),
			topic_title VARCHAR(255),
			turns_count INT DEFAULT 0,
			avg_score INT DEFAULT 0,
			cefr_level VARCHAR(16),
			created_at TIMESTAMPTZ DEFAULT NOW()
		)`,
		`CREATE TABLE IF NOT EXISTS speaking_turns (
			id BIGSERIAL PRIMARY KEY,
			user_id VARCHAR(64) NOT NULL,
			client_session_id VARCHAR(128) NOT NULL,
			turn_index INT NOT NULL,
			transcript TEXT NOT NULL,
			assistant_text TEXT,
			corrected_sentence TEXT,
			evaluation JSONB,
			engine_mode VARCHAR(64),
			provider VARCHAR(64),
			created_at TIMESTAMPTZ DEFAULT NOW(),
			UNIQUE (user_id, client_session_id, turn_index)
		)`,
		`CREATE INDEX IF NOT EXISTS idx_speaking_turns_user ON speaking_turns(user_id, created_at DESC)`,
		`CREATE TABLE IF NOT EXISTS user_mistakes (
			id BIGSERIAL PRIMARY KEY,
			user_id VARCHAR(64) NOT NULL,
			category VARCHAR(64),
			topic_id VARCHAR(64),
			topic_title VARCHAR(255),
			question_text TEXT,
			wrong_answer TEXT,
			correct_answer TEXT,
			quick_rule TEXT,
			similar_example TEXT,
			concept_id VARCHAR(160),
			occurrence_count INT DEFAULT 1,
			last_seen_at TIMESTAMPTZ DEFAULT NOW(),
			is_resolved BOOLEAN DEFAULT FALSE,
			resolved_at TIMESTAMPTZ,
			created_at TIMESTAMPTZ DEFAULT NOW()
		)`,
		`ALTER TABLE user_mistakes ADD COLUMN IF NOT EXISTS concept_id VARCHAR(160)`,
		`ALTER TABLE user_mistakes ADD COLUMN IF NOT EXISTS occurrence_count INT DEFAULT 1`,
		`ALTER TABLE user_mistakes ADD COLUMN IF NOT EXISTS last_seen_at TIMESTAMPTZ DEFAULT NOW()`,
		`CREATE INDEX IF NOT EXISTS idx_mistakes_concept ON user_mistakes(user_id, concept_id, is_resolved)`,
		`CREATE TABLE IF NOT EXISTS user_daily_workouts (
			id VARCHAR(128) PRIMARY KEY,
			user_id VARCHAR(64) NOT NULL,
			token VARCHAR(128) UNIQUE NOT NULL,
			items JSONB NOT NULL,
			completed BOOLEAN DEFAULT FALSE,
			completed_at TIMESTAMPTZ,
			created_at TIMESTAMPTZ DEFAULT NOW()
		)`,
		`CREATE TABLE IF NOT EXISTS user_reminder_preferences (
			user_id VARCHAR(64) PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
			enabled BOOLEAN NOT NULL DEFAULT FALSE,
			local_time VARCHAR(5) NOT NULL DEFAULT '20:00',
			timezone VARCHAR(64) NOT NULL DEFAULT 'Asia/Bangkok',
			last_sent_on DATE,
			last_attempt_at TIMESTAMPTZ,
			updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
		)`,
		`ALTER TABLE user_reminder_preferences ADD COLUMN IF NOT EXISTS last_attempt_at TIMESTAMPTZ`,
		`CREATE INDEX IF NOT EXISTS idx_reminder_preferences_due ON user_reminder_preferences(enabled, local_time, timezone)`,
		`CREATE TABLE IF NOT EXISTS learner_preferences (
			user_id VARCHAR(64) PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
			target_level VARCHAR(10) NOT NULL DEFAULT 'B1-B2',
			daily_xp_goal INT NOT NULL DEFAULT 60,
			preferred_accent VARCHAR(10) NOT NULL DEFAULT 'en-US',
			preferred_speech_rate REAL NOT NULL DEFAULT 0.95,
			preferred_neural_voice VARCHAR(16) NOT NULL DEFAULT 'Aoede',
			preferred_silence_pause_ms INT NOT NULL DEFAULT 2000,
			language VARCHAR(5) NOT NULL DEFAULT 'vi',
			text_size VARCHAR(1) NOT NULL DEFAULT 'm',
			updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
		)`,
		`CREATE INDEX IF NOT EXISTS idx_learner_preferences_updated ON learner_preferences(updated_at DESC)`,
	}

	for _, stmt := range ddlStatements {
		if _, err := db.Exec(stmt); err != nil {
			log.Printf("⚠️ Schema bootstrap notice: %v", err)
		}
	}

	if err := ApplyEmbeddedMigrations(db); err != nil {
		return fmt.Errorf("apply database migrations: %w", err)
	}

	// Resolve crawled data directory (works whether run from server/ or repo root)
	dataDir := filepath.Join("data", "crawled")
	if _, err := os.Stat(dataDir); err != nil {
		alt := filepath.Join("server", "data", "crawled")
		if _, err2 := os.Stat(alt); err2 == nil {
			dataDir = alt
		}
	}

	// 1. Seed grammar_lessons if empty
	var grammarCount int
	if err := db.QueryRow("SELECT COUNT(*) FROM grammar_lessons").Scan(&grammarCount); err == nil && grammarCount == 0 {
		levels := []string{"a1", "a2", "b1", "b2", "c1", "c2"}
		seeded := 0
		for _, lvl := range levels {
			raw, err := os.ReadFile(filepath.Join(dataDir, "grammar", lvl+".json"))
			if err != nil {
				continue
			}
			var doc struct {
				Units []json.RawMessage `json:"units"`
			}
			if json.Unmarshal(raw, &doc) != nil {
				continue
			}
			for _, uRaw := range doc.Units {
				var meta struct {
					ID      string `json:"id"`
					Title   string `json:"title"`
					TitleVi string `json:"titleVi"`
					Group   string `json:"group"`
					Formula string `json:"formula"`
					Summary string `json:"summary"`
					Example string `json:"example"`
					Mistake string `json:"mistake"`
				}
				_ = json.Unmarshal(uRaw, &meta)
				if meta.ID == "" {
					continue
				}
				_, err := db.Exec(`
					INSERT INTO grammar_lessons (id, level, title, title_vi, lesson_group, formula, summary, example, mistake, data)
					VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb)
					ON CONFLICT (id) DO NOTHING
				`, meta.ID, lvl, meta.Title, meta.TitleVi, meta.Group, meta.Formula, meta.Summary, meta.Example, meta.Mistake, string(uRaw))
				if err == nil {
					seeded++
				}
			}
		}
		if seeded > 0 {
			log.Printf("✓ Auto-seeded %d CEFR grammar lessons into PostgreSQL", seeded)
		}
	}

	// 2. Seed vocabulary_topics & app_metadata if empty
	var vocabCount int
	if err := db.QueryRow("SELECT COUNT(*) FROM vocabulary_topics").Scan(&vocabCount); err == nil && vocabCount == 0 {
		metaBytes, err := os.ReadFile(filepath.Join(dataDir, "metadata.json"))
		if err == nil {
			var metaDoc struct {
				Worlds json.RawMessage `json:"worlds"`
				Topics []struct {
					ID          string `json:"id"`
					Title       string `json:"title"`
					Eyebrow     string `json:"eyebrow"`
					Accent      string `json:"accent"`
					Description string `json:"description"`
					Count       int    `json:"count"`
				} `json:"topics"`
			}
			if json.Unmarshal(metaBytes, &metaDoc) == nil {
				if len(metaDoc.Worlds) > 0 {
					_, _ = db.Exec(`INSERT INTO app_metadata (key, data) VALUES ('worlds', $1::jsonb) ON CONFLICT (key) DO NOTHING`, string(metaDoc.Worlds))
				}
				topicsJSON, _ := json.Marshal(metaDoc.Topics)
				_, _ = db.Exec(`INSERT INTO app_metadata (key, data) VALUES ('topics', $1::jsonb) ON CONFLICT (key) DO NOTHING`, string(topicsJSON))

				seededTopics := 0
				for _, t := range metaDoc.Topics {
					cardsBytes, _ := os.ReadFile(filepath.Join(dataDir, "vocabulary_cards", t.ID+".json"))
					exBytes, _ := os.ReadFile(filepath.Join(dataDir, "vocabulary_exercises", t.ID+".json"))
					cardsStr := "{}"
					if len(cardsBytes) > 0 {
						cardsStr = string(cardsBytes)
					}
					exStr := "{}"
					if len(exBytes) > 0 {
						exStr = string(exBytes)
					}
					count := t.Count
					if count == 0 {
						count = 200
					}
					_, err := db.Exec(`
						INSERT INTO vocabulary_topics (id, title, eyebrow, accent, description, word_count, cards_data, exercises_data)
						VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8::jsonb)
						ON CONFLICT (id) DO NOTHING
					`, t.ID, t.Title, t.Eyebrow, t.Accent, t.Description, count, cardsStr, exStr)
					if err == nil {
						seededTopics++
					}
				}
				if seededTopics > 0 {
					log.Printf("✓ Auto-seeded %d Oxford/IELTS vocabulary topics into PostgreSQL", seededTopics)
				}
			}
		}
	}

	// 3. Ensure default demo student account exists only outside production.
	var userExists int
	if !productionCheck() {
		if err := db.QueryRow("SELECT COUNT(*) FROM users WHERE id = 'user_student_demo'").Scan(&userExists); err == nil && userExists == 0 {
			demoPass := passwordHasher("123456")
			avatar := fmt.Sprintf("https://api.dicebear.com/7.x/bottts/svg?seed=%s", "HaiDuong")
			_, _ = db.Exec(`
			INSERT INTO users (id, email, display_name, password_hash, avatar_url, xp, streak, tree_stage, created_at, updated_at)
			VALUES ('user_student_demo', 'student@vividenglish.edu.vn', 'Hải Dương', $1, $2, 450, 4, 2, NOW(), NOW())
			ON CONFLICT (id) DO NOTHING
		`, demoPass, avatar)

			for _, w := range []string{"resilience", "mitigate", "ubiquitous", "meet a deadline"} {
				_, _ = db.Exec(`
				INSERT INTO user_srs_cards (user_id, word, topic, ease_factor, interval_days, reps, lapses, due_at)
				VALUES ('user_student_demo', $1, 'Core Vocabulary', 2.5, 0, 0, 0, NOW())
				ON CONFLICT (user_id, word) DO NOTHING
			`, w)
			}
			log.Println("✓ Seeded default demo account (student@vividenglish.edu.vn / 123456)")
		}
	}
	return nil
}
