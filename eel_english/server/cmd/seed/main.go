package main

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"log"
	"os"
	"path/filepath"

	_ "github.com/lib/pq"
)

func main() {
	connStr := os.Getenv("DATABASE_URL")
	if connStr == "" {
		connStr = "postgres://postgres:123456@localhost:5432/vivid_english?sslmode=disable"
	}

	db, err := sql.Open("postgres", connStr)
	if err != nil {
		log.Fatalf("Failed to open DB: %v", err)
	}
	defer db.Close()

	if err := db.Ping(); err != nil {
		log.Fatalf("Failed to ping DB: %v", err)
	}
	log.Println("✓ Connected to PostgreSQL vivid_english successfully")

	dataDir := filepath.Join("data", "crawled")
	if _, err := os.Stat(dataDir); os.IsNotExist(err) {
		dataDir = filepath.Join("server", "data", "crawled")
	}

	// 1. Seed Metadata
	metaPath := filepath.Join(dataDir, "metadata.json")
	if metaBytes, err := os.ReadFile(metaPath); err == nil {
		var meta map[string]any
		json.Unmarshal(metaBytes, &meta)

		for k, v := range meta {
			jsonVal, _ := json.Marshal(v)
			_, err := db.Exec(`
				INSERT INTO app_metadata (key, data, updated_at) 
				VALUES ($1, $2, NOW())
				ON CONFLICT (key) DO UPDATE SET data = $2, updated_at = NOW()
			`, k, string(jsonVal))
			if err != nil {
				log.Printf("Error inserting metadata key %s: %v", k, err)
			}
		}
		log.Printf("✓ Seeded app_metadata (%d keys)", len(meta))
	}

	// 2. Seed 101 Grammar Lessons
	levels := []string{"a1", "a2", "b1", "b2", "c1", "c2"}
	grammarCount := 0
	for _, lvl := range levels {
		lvlPath := filepath.Join(dataDir, "grammar", lvl+".json")
		lvlBytes, err := os.ReadFile(lvlPath)
		if err != nil {
			continue
		}

		var lvlData struct {
			Units []map[string]any `json:"units"`
		}
		if err := json.Unmarshal(lvlBytes, &lvlData); err != nil {
			continue
		}

		for _, u := range lvlData.Units {
			id, _ := u["id"].(string)
			title, _ := u["title"].(string)
			titleVi, _ := u["titleVi"].(string)
			group, _ := u["group"].(string)
			formula, _ := u["formula"].(string)
			summary, _ := u["summary"].(string)
			example, _ := u["example"].(string)
			mistake, _ := u["mistake"].(string)

			fullJson, _ := json.Marshal(u)

			_, err := db.Exec(`
				INSERT INTO grammar_lessons (id, level, title, title_vi, lesson_group, formula, summary, example, mistake, data)
				VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
				ON CONFLICT (id) DO UPDATE SET
					title = $3, title_vi = $4, lesson_group = $5, formula = $6, summary = $7, example = $8, mistake = $9, data = $10
			`, id, lvl, title, titleVi, group, formula, summary, example, mistake, string(fullJson))

			if err != nil {
				log.Printf("Error inserting lesson %s: %v", id, err)
			} else {
				grammarCount++
			}
		}
	}
	log.Printf("✓ Seeded %d grammar lessons into PostgreSQL grammar_lessons table", grammarCount)

	// 3. Seed 31 Vocabulary Topics
	metaBytes, _ := os.ReadFile(metaPath)
	var meta struct {
		Topics []struct {
			ID          string `json:"id"`
			Title       string `json:"title"`
			Eyebrow     string `json:"eyebrow"`
			Accent      string `json:"accent"`
			Description string `json:"description"`
			Count       int    `json:"count"`
		} `json:"topics"`
	}
	json.Unmarshal(metaBytes, &meta)

	vocabCount := 0
	for _, t := range meta.Topics {
		cardsPath := filepath.Join(dataDir, "vocabulary_cards", t.ID+".json")
		exsPath := filepath.Join(dataDir, "vocabulary_exercises", t.ID+".json")

		cardsBytes, _ := os.ReadFile(cardsPath)
		exsBytes, _ := os.ReadFile(exsPath)

		cardsJson := string(cardsBytes)
		if cardsJson == "" {
			cardsJson = "{}"
		}
		exsJson := string(exsBytes)
		if exsJson == "" {
			exsJson = "{}"
		}

		_, err := db.Exec(`
			INSERT INTO vocabulary_topics (id, title, eyebrow, accent, description, word_count, cards_data, exercises_data)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
			ON CONFLICT (id) DO UPDATE SET
				title = $2, eyebrow = $3, accent = $4, description = $5, word_count = $6, cards_data = $7, exercises_data = $8
		`, t.ID, t.Title, t.Eyebrow, t.Accent, t.Description, t.Count, cardsJson, exsJson)

		if err != nil {
			log.Printf("Error inserting topic %s: %v", t.ID, err)
		} else {
			vocabCount++
		}
	}
	log.Printf("✓ Seeded %d vocabulary topics into PostgreSQL vocabulary_topics table", vocabCount)

	// 4. Seed User Account
	defaultUserId := "4e6340c3-2974-4e03-b59d-e73ffde001c9"
	_, err = db.Exec(`
		INSERT INTO users (id, email, display_name, xp, streak, tree_stage)
		VALUES ($1, 'duongvanhai2202@gmail.com', 'Hải Dương', 450, 4, 1)
		ON CONFLICT (id) DO NOTHING
	`, defaultUserId)
	if err == nil {
		log.Printf("✓ Seeded initial user %s (Hải Dương)", defaultUserId)
	}

	fmt.Println("\n🎉 SEEDING COMPLETED SUCCESSFULLY!")
}

