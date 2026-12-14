package api_test

import (
	api "learning-english-server/internal/api"
	"testing"
)

func TestExamAnswersMatch(t *testing.T) {
	cases := []struct {
		answer  string
		correct string
		want    bool
	}{
		{answer: "  She is ready. ", correct: "she is ready", want: true},
		{answer: "early childhood education", correct: "Early childhood education", want: true},
		{answer: "is", correct: "are", want: false},
		{answer: "", correct: "is", want: false},
	}
	for _, tc := range cases {
		if got := api.ExamAnswersMatchForTest(tc.answer, tc.correct); got != tc.want {
			t.Errorf("api.ExamAnswersMatchForTest(%q, %q) = %t, want %t", tc.answer, tc.correct, got, tc.want)
		}
	}
}

func TestNormalizeExamSkill(t *testing.T) {
	if got := api.NormalizeExamSkillForTest(api.ExamAttemptQuestion{Category: "từ vựng"}); got != "vocabulary" {
		t.Fatalf("api.NormalizeExamSkillForTest() = %q, want vocabulary", got)
	}
	if got := api.NormalizeExamSkillForTest(api.ExamAttemptQuestion{Skill: "grammar"}); got != "grammar" {
		t.Fatalf("api.NormalizeExamSkillForTest() = %q, want grammar", got)
	}
}
