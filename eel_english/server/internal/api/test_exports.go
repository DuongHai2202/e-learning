package api

import (
	"net/http"
	"time"
)

// The project-level tests live under server/test so the production package is
// easier to scan. These deliberately narrow ForTest adapters keep coverage for
// normalization, auth and tutor rules without exposing implementation details
// as part of the HTTP contract.

const (
	AuthTokenPrefixForTest            = authTokenPrefix
	AIProviderFailureThresholdForTest = aiProviderFailureThreshold
)

type ExamAttemptQuestion = examAttemptQuestion
type LearnerPreferences = learnerPreferences
type TutorResponsePlan = tutorResponsePlan
type TutorLearningAction = tutorLearningAction

func IssueAuthTokenForTest(userID string) (string, error) { return issueAuthToken(userID) }
func ParseAuthTokenForTest(authHeader string) (string, error) {
	return parseAuthToken(authHeader)
}
func RequestedUserIDForTest(authHeader, requested string) (string, error) {
	return requestedUserID(authHeader, requested)
}
func HashPasswordForTest(raw string) string            { return hashPassword(raw) }
func LegacyHashPasswordForTest(raw string) string      { return legacyHashPassword(raw) }
func CheckPasswordForTest(raw, storedHash string) bool { return checkPassword(raw, storedHash) }
func ShouldUpgradePasswordHashForTest(storedHash string) bool {
	return shouldUpgradePasswordHash(storedHash)
}

func CoachRepairScoreForTest(target, submitted string) int {
	return coachRepairScore(target, submitted)
}
func NormalizeCoachModeForTest(mode string) string        { return normalizeCoachMode(mode) }
func NormalizeCoachLevelForTest(level string) string      { return normalizeCoachLevel(level) }
func NormalizeCoachTaskStateForTest(state string) string  { return normalizeCoachTaskState(state) }
func NormalizeCoachSupportLevelForTest(level int) int     { return normalizeCoachSupportLevel(level) }
func CoachTaskTypeForTest(mode string) string             { return coachTaskType(mode) }
func CoachCommunicationGoalsForTest(mode string) []string { return coachCommunicationGoals(mode) }
func CoachSupportPolicyForTest() []string                 { return coachSupportPolicy() }

func NormalizeDiagnosticSkillForTest(raw string) string { return normalizeDiagnosticSkill(raw) }
func DiagnosticSeverityWeightForTest(raw string) (string, int) {
	return diagnosticSeverityWeight(raw)
}

func ExamAnswersMatchForTest(answer, correct string) bool { return examAnswersMatch(answer, correct) }
func NormalizeExamSkillForTest(item ExamAttemptQuestion) string {
	return normalizeExamSkill(item)
}

func NewAPIRateLimiterForTest() *apiRateLimiter { return newAPIRateLimiter() }
func (l *apiRateLimiter) AllowForTest(key string, max int, window time.Duration) bool {
	return l.allow(key, max, window)
}
func (l *apiRateLimiter) SetEntriesForTest(key string, entries []time.Time) {
	l.entries[key] = entries
}
func RequestClientIPForTest(r *http.Request) string { return requestClientIP(r) }

func ResetAIProviderCircuitForTest() {
	aiProviderCircuit.Lock()
	defer aiProviderCircuit.Unlock()
	aiProviderCircuit.providers = map[string]aiProviderCircuitState{}
}
func AIProviderCircuitOpenForTest(provider string) bool { return aiProviderCircuitOpen(provider) }
func NoteAIProviderFailureForTest(provider string)      { noteAIProviderFailure(provider) }
func NoteAIProviderSuccessForTest(provider string)      { noteAIProviderSuccess(provider) }

func DefaultLearnerPreferencesForTest() LearnerPreferences {
	return defaultLearnerPreferences()
}
func NormalizeLearnerPreferencesForTest(value LearnerPreferences) (LearnerPreferences, error) {
	return normalizeLearnerPreferences(value)
}

func CalculateLearningStreakForTest(activeDays []string, today string) int {
	return calculateLearningStreak(activeDays, today)
}

func JSONStringFieldForTest(values map[string]any, key string) string {
	return jsonStringField(values, key)
}
func TutorContainsQuestionForTest(text string) bool { return tutorContainsQuestion(text) }
func BuildTutorResponsePlanForTest(transcript, topicTitle string, targetWords []string, history []SpeakingTurn, mistakes []CategorizedMistake, opts SpeakingCoachOptions, isVi bool) TutorResponsePlan {
	return buildTutorResponsePlan(transcript, topicTitle, targetWords, history, mistakes, opts, isVi)
}

func NextLearningActionForTest(res map[string]any) TutorLearningAction {
	action, _ := res["nextLearningAction"].(tutorLearningAction)
	return action
}
func ImproveTutorResponseForTest(res map[string]any, transcript, topicTitle string, targetWords []string, history []SpeakingTurn, mistakes []CategorizedMistake, opts SpeakingCoachOptions, isVi bool, preferPlanner bool) {
	improveTutorResponse(res, transcript, topicTitle, targetWords, history, mistakes, opts, isVi, preferPlanner)
}
func TutorPriorityMistakeForTest(mistakes []CategorizedMistake) (CategorizedMistake, bool) {
	return tutorPriorityMistake(mistakes)
}
func TutorAnchorForTest(transcript, topicTitle string, targetWords []string) string {
	return tutorAnchor(transcript, topicTitle, targetWords)
}
