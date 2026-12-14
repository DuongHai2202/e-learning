package api_test

import (
	api "learning-english-server/internal/api"
	"testing"
)

func TestCoachRepairScore(t *testing.T) {
	cases := []struct {
		name    string
		target  string
		input   string
		wantMin int
		wantMax int
	}{
		{name: "exact punctuation insensitive", target: "I enjoy reading.", input: "i enjoy reading", wantMin: 100, wantMax: 100},
		{name: "partial repair", target: "I enjoy reading books.", input: "I enjoy books.", wantMin: 60, wantMax: 80},
		{name: "empty input", target: "I enjoy reading.", input: "", wantMin: 0, wantMax: 0},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			got := api.CoachRepairScoreForTest(tc.target, tc.input)
			if got < tc.wantMin || got > tc.wantMax {
				t.Fatalf("api.CoachRepairScoreForTest() = %d, want %d..%d", got, tc.wantMin, tc.wantMax)
			}
		})
	}
}

func TestCoachMissionModeAndLevelNormalization(t *testing.T) {
	if got := api.NormalizeCoachModeForTest("pronunciation_drill"); got != "pronunciation_drill" {
		t.Fatalf("api.NormalizeCoachModeForTest() = %q", got)
	}
	if got := api.NormalizeCoachModeForTest("untrusted-mode"); got != "guided" {
		t.Fatalf("api.NormalizeCoachModeForTest() fallback = %q", got)
	}
	if got := api.NormalizeCoachLevelForTest("b1-b2"); got != "B1-B2" {
		t.Fatalf("api.NormalizeCoachLevelForTest() = %q", got)
	}
	if got := api.NormalizeCoachLevelForTest(""); got != "auto" {
		t.Fatalf("api.NormalizeCoachLevelForTest() fallback = %q", got)
	}
}

func TestCoachTaskFlowNormalization(t *testing.T) {
	if got := api.NormalizeCoachTaskStateForTest(" REPAIR "); got != "repair" {
		t.Fatalf("api.NormalizeCoachTaskStateForTest() = %q", got)
	}
	if got := api.NormalizeCoachTaskStateForTest("unknown"); got != "active" {
		t.Fatalf("api.NormalizeCoachTaskStateForTest() fallback = %q", got)
	}
	if got := api.NormalizeCoachSupportLevelForTest(9); got != 4 {
		t.Fatalf("api.NormalizeCoachSupportLevelForTest() upper bound = %d", got)
	}
	if got := api.NormalizeCoachSupportLevelForTest(-1); got != 0 {
		t.Fatalf("api.NormalizeCoachSupportLevelForTest() lower bound = %d", got)
	}
	if got := api.CoachTaskTypeForTest("ielts_coach"); got != "exam_simulation" {
		t.Fatalf("api.CoachTaskTypeForTest() = %q", got)
	}
	if len(api.CoachCommunicationGoalsForTest("guided")) != 3 || len(api.CoachSupportPolicyForTest()) != 4 {
		t.Fatalf("coach task flow policies should expose three goals and four support levels")
	}
}
