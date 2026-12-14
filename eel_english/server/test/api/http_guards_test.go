package api_test

import (
	api "learning-english-server/internal/api"
	"net/http/httptest"
	"testing"
	"time"
)

func TestAPIRateLimiterExpiresEntries(t *testing.T) {
	limiter := api.NewAPIRateLimiterForTest()
	if !limiter.AllowForTest("auth:127.0.0.1", 1, time.Millisecond) {
		t.Fatal("first request should be allowed")
	}
	if limiter.AllowForTest("auth:127.0.0.1", 1, time.Minute) {
		t.Fatal("second request should be rate limited")
	}
	limiter.SetEntriesForTest("auth:127.0.0.1", []time.Time{time.Now().Add(-time.Second)})
	if !limiter.AllowForTest("auth:127.0.0.1", 1, time.Millisecond) {
		t.Fatal("expired request should be allowed")
	}
}

func TestRequestClientIP(t *testing.T) {
	req := httptest.NewRequest("GET", "/api/health", nil)
	req.RemoteAddr = "10.0.0.4:54321"
	if got := api.RequestClientIPForTest(req); got != "10.0.0.4" {
		t.Fatalf("api.RequestClientIPForTest() = %q", got)
	}
	req.Header.Set("X-Forwarded-For", "203.0.113.8, 10.0.0.4")
	if got := api.RequestClientIPForTest(req); got != "203.0.113.8" {
		t.Fatalf("api.RequestClientIPForTest() forwarded = %q", got)
	}
}
