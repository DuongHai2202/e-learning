package api_test

import (
	api "learning-english-server/internal/api"
	"testing"
)

func TestCalculateLearningStreakUsesTodayAndConsecutiveDays(t *testing.T) {
	got := api.CalculateLearningStreakForTest([]string{
		"2026-12-08",
		"2026-12-07",
		"2026-12-06",
		"2026-12-04",
	}, "2026-12-08")
	if got != 3 {
		t.Fatalf("streak = %d, want 3", got)
	}
}

func TestCalculateLearningStreakAllowsYesterdayAsAnchor(t *testing.T) {
	got := api.CalculateLearningStreakForTest([]string{"2026-12-07", "2026-12-06"}, "2026-12-08")
	if got != 2 {
		t.Fatalf("streak = %d, want 2", got)
	}
}

func TestCalculateLearningStreakResetsAfterGap(t *testing.T) {
	got := api.CalculateLearningStreakForTest([]string{"2026-12-05", "2026-12-04"}, "2026-12-08")
	if got != 0 {
		t.Fatalf("streak = %d, want 0", got)
	}
}

func TestCalculateLearningStreakDeduplicatesAndIgnoresInvalidDates(t *testing.T) {
	got := api.CalculateLearningStreakForTest([]string{"2026-12-08", "2026-12-08", "invalid", "2026-12-07"}, "2026-12-08")
	if got != 2 {
		t.Fatalf("streak = %d, want 2", got)
	}
}
