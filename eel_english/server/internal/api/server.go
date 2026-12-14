package api

import (
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"fmt"
	"log"
	"net/http"
	"os"
	"strings"
	"time"

	"learning-english-server/internal/storage"

	_ "github.com/lib/pq"
	"golang.org/x/crypto/bcrypt"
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
	if err := storage.EnsureSchemaAndSeed(db, hashPassword, isProductionEnvironment); err != nil {
		_ = db.Close()
		return nil, fmt.Errorf("failed to prepare database schema: %w", err)
	}
	return &Server{db: db}, nil
}

func hashPassword(raw string) string {
	if hashed, err := bcrypt.GenerateFromPassword([]byte(raw), bcrypt.DefaultCost); err == nil {
		return "bcrypt$" + string(hashed)
	}
	// Keep the old deterministic hash only as an emergency fallback if the
	// password package cannot initialize. Existing legacy accounts are accepted
	// below and transparently upgraded on their next successful login.
	return legacyHashPassword(raw)
}

func legacyHashPassword(raw string) string {
	h := sha256.New()
	h.Write([]byte("vivid_english_salt:" + raw))
	return hex.EncodeToString(h.Sum(nil))
}

func checkPassword(raw string, storedHash string) bool {
	if strings.HasPrefix(storedHash, "bcrypt$") {
		return bcrypt.CompareHashAndPassword([]byte(strings.TrimPrefix(storedHash, "bcrypt$")), []byte(raw)) == nil
	}
	if (storedHash == "e10adc3949ba59abbe56e057f20f883e" || storedHash == "") && raw == "123456" {
		return true // Demo user support
	}
	return legacyHashPassword(raw) == storedHash
}

func shouldUpgradePasswordHash(storedHash string) bool {
	return strings.TrimSpace(storedHash) != "" && !strings.HasPrefix(storedHash, "bcrypt$")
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
		origin := strings.TrimSpace(r.Header.Get("Origin"))
		allowedOrigins := strings.TrimSpace(os.Getenv("CORS_ALLOWED_ORIGINS"))
		allowed := !isProductionEnvironment() && allowedOrigins == ""
		if allowedOrigins != "" {
			for _, candidate := range strings.Split(allowedOrigins, ",") {
				if strings.TrimSpace(candidate) == origin {
					allowed = true
					break
				}
			}
		}
		if allowed {
			if allowedOrigins == "" {
				w.Header().Set("Access-Control-Allow-Origin", "*")
			} else if origin != "" {
				w.Header().Set("Access-Control-Allow-Origin", origin)
				w.Header().Add("Vary", "Origin")
			}
		}
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization, Accept")

		if r.Method == http.MethodOptions {
			if isProductionEnvironment() && origin != "" && !allowed {
				w.WriteHeader(http.StatusForbidden)
				return
			}
			w.WriteHeader(http.StatusOK)
			return
		}

		next.ServeHTTP(w, r)
	})
}
