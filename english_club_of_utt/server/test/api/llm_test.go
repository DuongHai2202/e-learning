package api_test

import (
	api "learning-english-server/internal/api"
	"testing"
)

func TestAIProviderCircuitOpensAfterRepeatedFailures(t *testing.T) {
	api.ResetAIProviderCircuitForTest()
	t.Cleanup(api.ResetAIProviderCircuitForTest)

	provider := "test-provider"
	if api.AIProviderCircuitOpenForTest(provider) {
		t.Fatal("circuit should start closed")
	}

	for i := 0; i < api.AIProviderFailureThresholdForTest-1; i++ {
		api.NoteAIProviderFailureForTest(provider)
		if api.AIProviderCircuitOpenForTest(provider) {
			t.Fatalf("circuit opened after %d failures; threshold is %d", i+1, api.AIProviderFailureThresholdForTest)
		}
	}

	api.NoteAIProviderFailureForTest(provider)
	if !api.AIProviderCircuitOpenForTest(provider) {
		t.Fatal("circuit did not open after reaching the failure threshold")
	}

	api.NoteAIProviderSuccessForTest(provider)
	if api.AIProviderCircuitOpenForTest(provider) {
		t.Fatal("successful provider response did not close the circuit")
	}
}
