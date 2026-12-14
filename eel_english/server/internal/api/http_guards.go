package api

import (
	"log"
	"net"
	"net/http"
	"strings"
	"sync"
	"time"
)

type apiRateLimiter struct {
	mu      sync.Mutex
	entries map[string][]time.Time
}

func newAPIRateLimiter() *apiRateLimiter {
	return &apiRateLimiter{entries: map[string][]time.Time{}}
}

func (l *apiRateLimiter) allow(key string, max int, window time.Duration) bool {
	now := time.Now()
	cutoff := now.Add(-window)
	l.mu.Lock()
	defer l.mu.Unlock()
	previous := l.entries[key]
	kept := previous[:0]
	for _, timestamp := range previous {
		if timestamp.After(cutoff) {
			kept = append(kept, timestamp)
		}
	}
	if len(kept) >= max {
		l.entries[key] = kept
		return false
	}
	l.entries[key] = append(kept, now)
	return true
}

func requestClientIP(r *http.Request) string {
	if forwarded := strings.TrimSpace(strings.Split(r.Header.Get("X-Forwarded-For"), ",")[0]); forwarded != "" {
		return forwarded
	}
	host, _, err := net.SplitHostPort(strings.TrimSpace(r.RemoteAddr))
	if err == nil && host != "" {
		return host
	}
	return strings.TrimSpace(r.RemoteAddr)
}

func requestTrace(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		requestID := strings.TrimSpace(r.Header.Get("X-Request-ID"))
		if requestID == "" {
			requestID = "eel-" + time.Now().Format("20060102150405.000000000")
		}
		w.Header().Set("X-Request-ID", requestID)
		started := time.Now()
		next.ServeHTTP(w, r)
		log.Printf("request_id=%s method=%s path=%s duration_ms=%d", requestID, r.Method, r.URL.Path, time.Since(started).Milliseconds())
	})
}

func protectAPI(next http.Handler, limiter *apiRateLimiter) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		path := r.URL.Path
		key := requestClientIP(r)
		max := 0
		switch {
		case r.Method == http.MethodPost && (path == "/api/auth/login" || path == "/api/auth/register"):
			max = 12
		case r.Method == http.MethodPost && (strings.HasPrefix(path, "/api/ai/") || strings.HasPrefix(path, "/api/coach/")):
			max = 40
		case r.Method == http.MethodPost && path == "/api/email/send-nudge":
			max = 5
		case r.Method == http.MethodPut && path == "/api/reminders/preferences":
			max = 30
		case r.Method == http.MethodPut && path == "/api/user/preferences":
			max = 30
		}
		if max > 0 && !limiter.allow(path+":"+key, max, time.Minute) {
			w.Header().Set("Retry-After", "60")
			http.Error(w, `{"error":"Too many requests. Please try again shortly.","code":"rate_limited"}`, http.StatusTooManyRequests)
			return
		}
		next.ServeHTTP(w, r)
	})
}
