package api_test

import (
	api "learning-english-server/internal/api"
	"testing"
)

func TestNormalizeLearnerPreferencesDefaults(t *testing.T) {
	got, err := api.NormalizeLearnerPreferencesForTest(api.LearnerPreferences{})
	if err != nil {
		t.Fatalf("normalize defaults returned error: %v", err)
	}
	want := api.DefaultLearnerPreferencesForTest()
	if got.TargetLevel != want.TargetLevel || got.DailyXpGoal != want.DailyXpGoal || got.PreferredAccent != want.PreferredAccent || got.PreferredNeuralVoice != want.PreferredNeuralVoice || got.PreferredSilenceMs != want.PreferredSilenceMs || got.Language != want.Language || got.TextSize != want.TextSize {
		t.Fatalf("normalize defaults = %#v, want %#v", got, want)
	}
}

func TestNormalizeLearnerPreferencesRejectsInvalidValues(t *testing.T) {
	invalid := api.DefaultLearnerPreferencesForTest()
	invalid.TargetLevel = "C3"
	if _, err := api.NormalizeLearnerPreferencesForTest(invalid); err == nil {
		t.Fatal("expected invalid target level to be rejected")
	}

	invalid = api.DefaultLearnerPreferencesForTest()
	invalid.PreferredSpeechRate = 2
	if _, err := api.NormalizeLearnerPreferencesForTest(invalid); err == nil {
		t.Fatal("expected invalid speech rate to be rejected")
	}
}

func TestNormalizeLearnerPreferencesTrimsAndUppercases(t *testing.T) {
	value := api.DefaultLearnerPreferencesForTest()
	value.TargetLevel = " b1-b2 "
	value.Language = " EN "
	value.TextSize = " L "
	got, err := api.NormalizeLearnerPreferencesForTest(value)
	if err != nil {
		t.Fatalf("normalize valid preferences returned error: %v", err)
	}
	if got.TargetLevel != "B1-B2" || got.Language != "en" || got.TextSize != "l" {
		t.Fatalf("normalized values = %#v", got)
	}
}
