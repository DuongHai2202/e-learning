package api

import (
	"fmt"
	"log"
	"net/http"
	"os"
	"time"
)

// Run owns process wiring only. HTTP handlers and domain behaviour stay in the
// internal API package so the executable entrypoint remains intentionally thin.
func Run() {
	loadDotEnv()
	aiInfo := detectAIProvider()
	log.Printf("🤖 AI Engine mode: %s (model: %s, external LLM: %v)\n", aiInfo.Provider, aiInfo.Model, aiInfo.Configured)

	port := os.Getenv("PORT")
	if port == "" {
		port = "8081"
	}

	connStr := os.Getenv("DATABASE_URL")
	if connStr == "" {
		connStr = "postgres://postgres:123456@localhost:5432/ecu_english?sslmode=disable"
	}

	srv, err := NewServer(connStr)
	if err != nil {
		log.Fatalf("Fatal: could not initialize PostgreSQL server: %v", err)
	}

	mux := http.NewServeMux()
	srv.RegisterRoutes(mux)
	srv.startReminderScheduler()

	handler := enableCORS(requestTrace(protectAPI(mux, newAPIRateLimiter())))
	addr := fmt.Sprintf(":%s", port)
	log.Printf("🚀 ECU — English Club of UTT Go Server (PostgreSQL) listening on http://localhost%s\n", addr)
	server := &http.Server{
		Addr:              addr,
		Handler:           handler,
		ReadHeaderTimeout: 10 * time.Second,
		ReadTimeout:       60 * time.Second,
		WriteTimeout:      60 * time.Second,
		IdleTimeout:       120 * time.Second,
	}
	if err := server.ListenAndServe(); err != nil {
		log.Fatalf("Server error: %v", err)
	}
}
