package api_test

import (
	api "learning-english-server/internal/api"
	"strings"
	"testing"
)

func TestTutorResponsePlanUsesConcreteAnchorAndAvoidsRepeat(t *testing.T) {
	opts := api.SpeakingCoachOptions{TurnIndex: 1, TeachingMode: "free_tutor", UserLevel: "B1"}
	history := []api.SpeakingTurn{{Sender: "assistant", Text: "Could you give one specific example involving remote work?"}}
	plan := api.BuildTutorResponsePlanForTest(
		"I prefer remote work because I can focus better.",
		"Career confidence",
		[]string{"remote work"},
		history,
		nil,
		opts,
		true,
	)

	if !strings.Contains(strings.ToLower(plan.Anchor), "remote work") {
		t.Fatalf("plan anchor = %q, want the learner's concrete target phrase", plan.Anchor)
	}
	if plan.Question == history[0].Text {
		t.Fatalf("planner repeated the previous question: %q", plan.Question)
	}
	if !strings.Contains(strings.ToLower(plan.Question), "remote") {
		t.Fatalf("planned question = %q, want it grounded in the remote-work context", plan.Question)
	}
}

func TestImproveTutorResponseRepairsGenericFallback(t *testing.T) {
	opts := api.SpeakingCoachOptions{TurnIndex: 2, TeachingMode: "free_tutor", UserLevel: "B1"}
	mistakes := []api.CategorizedMistake{{
		Original:   "depend of",
		Correction: "depend on",
		Category:   "preposition",
		Reason:     "depend collocates with on",
	}}
	res := map[string]any{
		"aiReplyText":   "That's interesting! Tell me more.",
		"aiReplyTextVi": "Ồ, thú vị đấy! Kể thêm đi.",
	}

	api.ImproveTutorResponseForTest(res, "It depend of my manager.", "Work", nil, nil, mistakes, opts, true, true)
	reply := api.JSONStringFieldForTest(res, "aiReplyText")
	if strings.Contains(strings.ToLower(reply), "tell me more") {
		t.Fatalf("generic fallback reply was not replaced: %q", reply)
	}
	if !strings.Contains(reply, "depend of") || !strings.Contains(reply, "depend on") {
		t.Fatalf("reply did not surface the single high-impact repair: %q", reply)
	}
	if !api.TutorContainsQuestionForTest(reply) {
		t.Fatalf("reply did not advance the conversation with a question: %q", reply)
	}
	if api.JSONStringFieldForTest(res, "followUpType") == "" || api.JSONStringFieldForTest(res, "responseAnchor") == "" {
		t.Fatalf("response plan metadata was not attached: %#v", res)
	}
}

func TestImproveTutorResponseUsesConversationalCoachLanguage(t *testing.T) {
	opts := api.SpeakingCoachOptions{TurnIndex: 1, TeachingMode: "free_tutor", UserLevel: "B1"}
	mistakes := []api.CategorizedMistake{{
		Original:   "depend of",
		Correction: "depend on",
		Category:   "preposition",
		Reason:     "depend collocates with on",
	}}
	res := map[string]any{
		"aiReplyText": "You gave a clear reason for my manager: it helps me focus. That makes your point easy to follow. One useful correction: depend of to depend on.",
	}

	api.ImproveTutorResponseForTest(res, "It depend of my manager because it helps me focus.", "Work", nil, nil, mistakes, opts, true, false)
	reply := api.JSONStringFieldForTest(res, "aiReplyText")
	lower := strings.ToLower(reply)
	for _, canned := range []string{"one useful correction", "you gave a clear reason", "easy to follow", "try the corrected pattern"} {
		if strings.Contains(lower, canned) {
			t.Fatalf("reply still sounds like an evaluation template (%q): %q", canned, reply)
		}
	}
	if !strings.Contains(reply, "depend on") || !strings.Contains(reply, "specific situation") {
		t.Fatalf("reply lost the repair or the grounded follow-up: %q", reply)
	}
}

func TestImproveTutorResponseKeepsGroundedLLMReply(t *testing.T) {
	opts := api.SpeakingCoachOptions{TurnIndex: 1, TeachingMode: "free_tutor", UserLevel: "B2"}
	res := map[string]any{
		"aiReplyText":   "Your point about evening walks is clear. What makes that routine easy to maintain?",
		"aiReplyTextVi": "Ý của bạn về việc đi bộ buổi tối khá rõ. Điều gì khiến bạn duy trì được thói quen đó?",
		"nextQuestion":  "What makes that routine easy to maintain?",
	}

	api.ImproveTutorResponseForTest(res, "I enjoy evening walks after work.", "Daily habits", nil, nil, nil, opts, true, false)
	reply := api.JSONStringFieldForTest(res, "aiReplyText")
	if !strings.Contains(reply, "evening walks") {
		t.Fatalf("grounded LLM reply lost its concrete evidence: %q", reply)
	}
	if strings.Contains(strings.ToLower(reply), "tell me more") {
		t.Fatalf("grounded LLM reply regressed to a canned phrase: %q", reply)
	}
}

func TestTutorResponseCoverageMovesBeyondAnsweredReason(t *testing.T) {
	opts := api.SpeakingCoachOptions{
		TurnIndex:       1,
		TeachingMode:    "free_tutor",
		UserLevel:       "B1",
		SuccessCriteria: []string{"Add one specific example"},
	}
	history := []api.SpeakingTurn{{Sender: "user", Text: "I prefer remote work because it helps me focus."}}
	plan := api.BuildTutorResponsePlanForTest("It also gives me more control over my schedule.", "Career confidence", nil, history, nil, opts, true)
	if plan.NextFocus != "concrete_example" {
		t.Fatalf("next focus = %q, want concrete_example", plan.NextFocus)
	}
	if !strings.Contains(strings.ToLower(plan.Question), "specific situation") {
		t.Fatalf("question = %q, want a concrete situation prompt", plan.Question)
	}
}

func TestTutorResponseTreatsGoalConnectorAsCoveredReason(t *testing.T) {
	opts := api.SpeakingCoachOptions{TurnIndex: 1, TeachingMode: "free_tutor", UserLevel: "B1"}
	plan := api.BuildTutorResponsePlanForTest(
		"It depends on my manager, so I want to improve communication.",
		"Work",
		[]string{"manager communication"},
		nil,
		nil,
		opts,
		true,
	)
	if plan.NextFocus != "concrete_example" {
		t.Fatalf("next focus = %q, want concrete_example after a stated goal", plan.NextFocus)
	}
	if !strings.Contains(plan.Evidence, "clear goal") || !strings.Contains(plan.Evidence, "I want to improve communication") {
		t.Fatalf("evidence = %q, want the learner's goal and discourse relation", plan.Evidence)
	}
	if !strings.Contains(plan.Question, "manager") || !strings.Contains(plan.Question, "task") {
		t.Fatalf("question = %q, want a workplace example prompt", plan.Question)
	}
}

func TestTutorResponseAnswersConcreteQuestionBeforeFollowUp(t *testing.T) {
	opts := api.SpeakingCoachOptions{TurnIndex: 0, TeachingMode: "free_tutor", UserLevel: "B1"}
	plan := api.BuildTutorResponsePlanForTest(
		"What do you think about remote work?",
		"Work",
		[]string{"remote work"},
		nil,
		nil,
		opts,
		true,
	)
	if !strings.Contains(plan.DirectAnswer, "focused tasks") {
		t.Fatalf("direct answer = %q, want a concrete balanced answer", plan.DirectAnswer)
	}
	if !strings.Contains(plan.Question, "remote") || !api.TutorContainsQuestionForTest(plan.Question) {
		t.Fatalf("question = %q, want one anchored follow-up", plan.Question)
	}
}

func TestTutorCorrectionRequestUsesRepairFollowUp(t *testing.T) {
	opts := api.SpeakingCoachOptions{TurnIndex: 1, TeachingMode: "free_tutor", UserLevel: "B1"}
	mistakes := []api.CategorizedMistake{{Original: "depend of", Correction: "depend on", Category: "preposition", Reason: "depend đi với on"}}
	plan := api.BuildTutorResponsePlanForTest("Can you correct my sentence: It depend of my manager?", "Work", nil, nil, mistakes, opts, true)
	if plan.FollowUpType != "repair_and_reuse" {
		t.Fatalf("follow-up type = %q, want repair_and_reuse", plan.FollowUpType)
	}
	if !strings.Contains(plan.DirectAnswer, "natural version") || !strings.Contains(plan.DirectAnswer, "depend on") {
		t.Fatalf("direct answer = %q, want the corrected sentence", plan.DirectAnswer)
	}
}

func TestTutorResponseConfirmsLowConfidenceVoice(t *testing.T) {
	opts := api.SpeakingCoachOptions{
		TurnIndex:            1,
		TeachingMode:         "free_tutor",
		InputMode:            "voice",
		TranscriptConfidence: 0.31,
	}
	res := map[string]any{
		"aiReplyText": "That is interesting. You used the past tense incorrectly.",
	}
	api.ImproveTutorResponseForTest(res, "I went to the market yesterday", "Daily life", nil, nil, []api.CategorizedMistake{{Original: "went", Correction: "go", Category: "grammar"}}, opts, true, false)
	if api.JSONStringFieldForTest(res, "dialogueMove") != "confirm_transcript" {
		t.Fatalf("dialogueMove = %q, want confirm_transcript", api.JSONStringFieldForTest(res, "dialogueMove"))
	}
	if strings.Contains(strings.ToLower(api.JSONStringFieldForTest(res, "aiReplyText")), "incorrectly") {
		t.Fatalf("low-confidence response should not diagnose language: %q", api.JSONStringFieldForTest(res, "aiReplyText"))
	}
}

func TestTutorPriorityMistakePrefersMeaningfulGrammar(t *testing.T) {
	got, ok := api.TutorPriorityMistakeForTest([]api.CategorizedMistake{
		{Original: "teh", Correction: "the", Category: "spelling"},
		{Original: "depend of", Correction: "depend on", Category: "preposition"},
	})
	if !ok || got.Correction != "depend on" {
		t.Fatalf("priority mistake = %#v, want the preposition repair", got)
	}
}

func TestTutorAnchorKeepsNaturalPhrase(t *testing.T) {
	anchor := api.TutorAnchorForTest("I work from home and I usually collaborate with my team online.", "Career confidence", []string{"collaborate"})
	if anchor != "work from home" {
		t.Fatalf("anchor = %q, want the natural phrase from the transcript", anchor)
	}
}

func TestTutorAnchorNormalisesRelationshipPhrase(t *testing.T) {
	anchor := api.TutorAnchorForTest("It depend of my manager, so I want improve communication.", "Work", []string{"manager communication"})
	if anchor != "communication with my manager" {
		t.Fatalf("anchor = %q, want a natural relationship phrase", anchor)
	}
}

func TestImproveTutorResponseCreatesRepairAndReuseAction(t *testing.T) {
	opts := api.SpeakingCoachOptions{TurnIndex: 1, TeachingMode: "free_tutor", UserLevel: "B1"}
	mistakes := []api.CategorizedMistake{{
		Original:   "depend of",
		Correction: "depend on",
		Category:   "preposition",
		Reason:     "depend collocates with on",
	}}
	res := map[string]any{}
	api.ImproveTutorResponseForTest(res, "It depend of my manager.", "Work", nil, nil, mistakes, opts, true, true)
	action := api.NextLearningActionForTest(res)
	if action.Type != "repair_and_reuse" {
		t.Fatalf("action type = %q, want repair_and_reuse", action.Type)
	}
	if action.TargetPattern != "depend on" {
		t.Fatalf("target pattern = %q, want the highest-impact correction", action.TargetPattern)
	}
	if !strings.Contains(action.TargetSentence, "depend on") {
		t.Fatalf("target sentence = %q, want a reusable corrected sentence", action.TargetSentence)
	}
	if len(action.SuccessCriteria) < 2 {
		t.Fatalf("success criteria = %#v, want observable repair and transfer checks", action.SuccessCriteria)
	}
}

func TestImproveTutorResponseCreatesTransferActionAfterReason(t *testing.T) {
	opts := api.SpeakingCoachOptions{
		TurnIndex:       1,
		TeachingMode:    "free_tutor",
		UserLevel:       "B1",
		SuccessCriteria: []string{"Add one specific example"},
	}
	res := map[string]any{}
	api.ImproveTutorResponseForTest(res, "I prefer remote work because it helps me focus.", "Career confidence", []string{"remote work"}, nil, nil, opts, true, true)
	action := api.NextLearningActionForTest(res)
	if action.Type != "transfer" {
		t.Fatalf("action type = %q, want transfer after the learner already supplied a reason", action.Type)
	}
	if !strings.Contains(action.TargetPattern, "for example") {
		t.Fatalf("target pattern = %q, want example transfer pattern", action.TargetPattern)
	}
	if !strings.Contains(strings.ToLower(action.Instruction), "real example") {
		t.Fatalf("instruction = %q, want a concrete example task", action.Instruction)
	}
}

func TestImproveTutorResponseUsesConfirmActionForLowConfidenceVoice(t *testing.T) {
	opts := api.SpeakingCoachOptions{
		TurnIndex:            1,
		TeachingMode:         "free_tutor",
		InputMode:            "voice",
		TranscriptConfidence: 0.31,
	}
	res := map[string]any{}
	api.ImproveTutorResponseForTest(res, "I went to the market yesterday.", "Daily life", nil, nil, nil, opts, true, false)
	action := api.NextLearningActionForTest(res)
	if action.Type != "confirm_transcript" {
		t.Fatalf("action type = %q, want confirm_transcript", action.Type)
	}
	if action.TargetPattern != "clear key idea + one detail" {
		t.Fatalf("target pattern = %q, want a safe repeat task", action.TargetPattern)
	}
}
