package api

import (
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"errors"
	"strings"
)

func nullableTimeValue(value sql.NullTime) any {
	if !value.Valid {
		return nil
	}
	return value.Time
}

func jsonBytesValue(raw []byte) any {
	if len(raw) == 0 {
		return map[string]any{}
	}
	var value any
	if err := json.Unmarshal(raw, &value); err != nil {
		return map[string]any{}
	}
	return value
}

// normalizeLearningText is intentionally conservative: it is used only for
// deduplicating learner evidence, never for rewriting what the learner said.
func normalizeLearningText(value string) string {
	return strings.Join(strings.Fields(strings.ToLower(strings.TrimSpace(value))), " ")
}

// deriveMistakeConcept creates a stable concept key for the small rule engine.
// The LLM may provide a richer taxonomy later, but the server always has a
// deterministic key so repeated evidence can be merged safely.
func deriveMistakeConcept(category, wrong, correct, topic string) string {
	w := normalizeLearningText(wrong)
	c := normalizeLearningText(correct)
	joined := w + " -> " + c

	switch {
	case strings.Contains(joined, "depend of") || strings.Contains(joined, "depend on"):
		return "vocabulary.collocation.depend_on"
	case strings.Contains(joined, "listen music") || strings.Contains(joined, "listen to music"):
		return "vocabulary.collocation.listen_to"
	case strings.Contains(w, "i am agree") || strings.Contains(c, "i agree"):
		return "grammar.verb.agree"
	case strings.Contains(w, "didn't") && strings.Contains(w, " "):
		return "grammar.tense.did_not_base_verb"
	case strings.Contains(w, "he/she + v") || strings.Contains(c, "v-s"):
		return "grammar.subject_verb_agreement.third_person"
	}

	prefix := "grammar"
	if strings.EqualFold(strings.TrimSpace(category), "vocabulary") || strings.EqualFold(strings.TrimSpace(category), "spelling") {
		prefix = "vocabulary"
	}
	if topic != "" {
		topicKey := normalizeLearningText(topic)
		h := sha256.Sum256([]byte(joined + "|" + topicKey))
		return prefix + ".evidence." + hex.EncodeToString(h[:])[:12]
	}
	h := sha256.Sum256([]byte(joined))
	return prefix + ".evidence." + hex.EncodeToString(h[:])[:12]
}

// requestedUserID resolves the identity only from the authenticated bearer
// token. The optional requested value is retained for backwards-compatible
// request payloads, but it can only be used as a consistency check.
func requestedUserID(authHeader, requested string) (string, error) {
	authID, err := authenticatedUserID(authHeader)
	if err != nil {
		return "", err
	}
	requestedID := strings.TrimSpace(requested)
	if requestedID != "" && requestedID != authID {
		return "", errors.New("authenticated user does not match requested user")
	}
	return authID, nil
}
