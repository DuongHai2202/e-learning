package api_test

import (
	api "learning-english-server/internal/api"
	"testing"
)

func TestNormalizeDiagnosticSkill(t *testing.T) {
	cases := map[string]string{
		"grammar":          "grammar",
		"vocabulary":       "vocabulary",
		"từ vựng":          "vocabulary",
		"pronunciation":    "pronunciation",
		"phát âm":          "pronunciation",
		"fluency":          "fluency",
		"speaking fluency": "fluency",
	}
	for input, want := range cases {
		if got := api.NormalizeDiagnosticSkillForTest(input); got != want {
			t.Fatalf("api.NormalizeDiagnosticSkillForTest(%q) = %q, want %q", input, got, want)
		}
	}
}

func TestDiagnosticSeverityWeight(t *testing.T) {
	cases := map[string]struct {
		label  string
		weight int
	}{
		"low":      {label: "low", weight: 1},
		"medium":   {label: "medium", weight: 2},
		"high":     {label: "high", weight: 3},
		"critical": {label: "critical", weight: 4},
		"unknown":  {label: "medium", weight: 2},
	}
	for input, want := range cases {
		label, weight := api.DiagnosticSeverityWeightForTest(input)
		if label != want.label || weight != want.weight {
			t.Fatalf("api.DiagnosticSeverityWeightForTest(%q) = (%q, %d), want (%q, %d)", input, label, weight, want.label, want.weight)
		}
	}
}
