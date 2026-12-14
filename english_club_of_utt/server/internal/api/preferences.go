package api

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"net/http"
	"strings"
	"time"
)

type learnerPreferences struct {
	TargetLevel          string  `json:"targetLevel"`
	DailyXpGoal          int     `json:"dailyXpGoal"`
	PreferredAccent      string  `json:"preferredAccent"`
	PreferredSpeechRate  float64 `json:"preferredSpeechRate"`
	PreferredNeuralVoice string  `json:"preferredNeuralVoice"`
	PreferredSilenceMs   int     `json:"preferredSilencePauseMs"`
	Language             string  `json:"language"`
	TextSize             string  `json:"textSize"`
	UpdatedAt            string  `json:"updatedAt,omitempty"`
}

func defaultLearnerPreferences() learnerPreferences {
	return learnerPreferences{
		TargetLevel:          "B1-B2",
		DailyXpGoal:          60,
		PreferredAccent:      "en-US",
		PreferredSpeechRate:  0.95,
		PreferredNeuralVoice: "Aoede",
		PreferredSilenceMs:   2000,
		Language:             "vi",
		TextSize:             "m",
	}
}

func normalizeLearnerPreferences(value learnerPreferences) (learnerPreferences, error) {
	defaults := defaultLearnerPreferences()
	value.TargetLevel = strings.TrimSpace(strings.ToUpper(value.TargetLevel))
	value.PreferredAccent = strings.TrimSpace(value.PreferredAccent)
	value.PreferredNeuralVoice = strings.TrimSpace(value.PreferredNeuralVoice)
	value.Language = strings.TrimSpace(strings.ToLower(value.Language))
	value.TextSize = strings.TrimSpace(strings.ToLower(value.TextSize))

	if value.TargetLevel == "" {
		value.TargetLevel = defaults.TargetLevel
	}
	if value.DailyXpGoal == 0 {
		value.DailyXpGoal = defaults.DailyXpGoal
	}
	if value.PreferredAccent == "" {
		value.PreferredAccent = defaults.PreferredAccent
	}
	if value.PreferredSpeechRate == 0 {
		value.PreferredSpeechRate = defaults.PreferredSpeechRate
	}
	if value.PreferredNeuralVoice == "" {
		value.PreferredNeuralVoice = defaults.PreferredNeuralVoice
	}
	if value.PreferredSilenceMs == 0 {
		value.PreferredSilenceMs = defaults.PreferredSilenceMs
	}
	if value.Language == "" {
		value.Language = defaults.Language
	}
	if value.TextSize == "" {
		value.TextSize = defaults.TextSize
	}

	switch value.TargetLevel {
	case "A2", "B1-B2", "C1":
	default:
		return learnerPreferences{}, fmt.Errorf("targetLevel must be A2, B1-B2 or C1")
	}
	if value.DailyXpGoal != 30 && value.DailyXpGoal != 60 && value.DailyXpGoal != 120 {
		return learnerPreferences{}, fmt.Errorf("dailyXpGoal must be 30, 60 or 120")
	}
	if value.PreferredAccent != "en-US" && value.PreferredAccent != "en-GB" {
		return learnerPreferences{}, fmt.Errorf("preferredAccent is not supported")
	}
	if value.PreferredSpeechRate < 0.7 || value.PreferredSpeechRate > 1.2 {
		return learnerPreferences{}, fmt.Errorf("preferredSpeechRate must be between 0.7 and 1.2")
	}
	switch value.PreferredNeuralVoice {
	case "browser", "Aoede", "Kore", "Puck":
	default:
		return learnerPreferences{}, fmt.Errorf("preferredNeuralVoice is not supported")
	}
	if value.PreferredSilenceMs != 1400 && value.PreferredSilenceMs != 2000 && value.PreferredSilenceMs != 2800 {
		return learnerPreferences{}, fmt.Errorf("preferredSilencePauseMs must be 1400, 2000 or 2800")
	}
	if value.Language != "vi" && value.Language != "en" {
		return learnerPreferences{}, fmt.Errorf("language must be vi or en")
	}
	if value.TextSize != "s" && value.TextSize != "m" && value.TextSize != "l" {
		return learnerPreferences{}, fmt.Errorf("textSize must be s, m or l")
	}
	return value, nil
}

func (s *Server) registerLearnerPreferenceRoutes(mux *http.ServeMux) {
	mux.HandleFunc("GET /api/user/preferences", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		userID, authErr := requestedUserID(r.Header.Get("Authorization"), "")
		if authErr != nil {
			http.Error(w, `{"error":"Authenticated user is required"}`, http.StatusUnauthorized)
			return
		}

		defaults := defaultLearnerPreferences()
		var preferences learnerPreferences
		var updatedAt time.Time
		err := s.db.QueryRow(`
			SELECT COALESCE(p.target_level, $2),
			       COALESCE(p.daily_xp_goal, $3),
			       COALESCE(p.preferred_accent, $4),
			       COALESCE(p.preferred_speech_rate, $5),
			       COALESCE(p.preferred_neural_voice, $6),
			       COALESCE(p.preferred_silence_pause_ms, $7),
			       COALESCE(p.language, $8),
			       COALESCE(p.text_size, $9),
			       COALESCE(p.updated_at, NOW())
			FROM users u
			LEFT JOIN learner_preferences p ON p.user_id = u.id
			WHERE u.id = $1
		`, userID, defaults.TargetLevel, defaults.DailyXpGoal, defaults.PreferredAccent,
			defaults.PreferredSpeechRate, defaults.PreferredNeuralVoice, defaults.PreferredSilenceMs,
			defaults.Language, defaults.TextSize).Scan(
			&preferences.TargetLevel,
			&preferences.DailyXpGoal,
			&preferences.PreferredAccent,
			&preferences.PreferredSpeechRate,
			&preferences.PreferredNeuralVoice,
			&preferences.PreferredSilenceMs,
			&preferences.Language,
			&preferences.TextSize,
			&updatedAt,
		)
		if err == sql.ErrNoRows {
			http.Error(w, `{"error":"User account was not found"}`, http.StatusNotFound)
			return
		}
		if err != nil {
			http.Error(w, `{"error":"Could not load learner preferences"}`, http.StatusInternalServerError)
			return
		}
		preferences.UpdatedAt = updatedAt.UTC().Format(time.RFC3339)
		_ = json.NewEncoder(w).Encode(preferences)
	})

	mux.HandleFunc("PUT /api/user/preferences", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		userID, authErr := requestedUserID(r.Header.Get("Authorization"), "")
		if authErr != nil {
			http.Error(w, `{"error":"Authenticated user is required"}`, http.StatusUnauthorized)
			return
		}

		var request learnerPreferences
		decoder := json.NewDecoder(r.Body)
		decoder.DisallowUnknownFields()
		if err := decoder.Decode(&request); err != nil {
			http.Error(w, `{"error":"Invalid learner preferences payload"}`, http.StatusBadRequest)
			return
		}
		preferences, err := normalizeLearnerPreferences(request)
		if err != nil {
			http.Error(w, fmt.Sprintf(`{"error":%q}`, err.Error()), http.StatusBadRequest)
			return
		}

		var updatedAt time.Time
		err = s.db.QueryRow(`
			INSERT INTO learner_preferences (
				user_id, target_level, daily_xp_goal, preferred_accent, preferred_speech_rate,
				preferred_neural_voice, preferred_silence_pause_ms, language, text_size, updated_at
			)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
			ON CONFLICT (user_id) DO UPDATE SET
				target_level = EXCLUDED.target_level,
				daily_xp_goal = EXCLUDED.daily_xp_goal,
				preferred_accent = EXCLUDED.preferred_accent,
				preferred_speech_rate = EXCLUDED.preferred_speech_rate,
				preferred_neural_voice = EXCLUDED.preferred_neural_voice,
				preferred_silence_pause_ms = EXCLUDED.preferred_silence_pause_ms,
				language = EXCLUDED.language,
				text_size = EXCLUDED.text_size,
				updated_at = NOW()
			RETURNING updated_at
		`, userID, preferences.TargetLevel, preferences.DailyXpGoal, preferences.PreferredAccent,
			preferences.PreferredSpeechRate, preferences.PreferredNeuralVoice, preferences.PreferredSilenceMs,
			preferences.Language, preferences.TextSize).Scan(&updatedAt)
		if err != nil {
			http.Error(w, `{"error":"Could not save learner preferences"}`, http.StatusInternalServerError)
			return
		}
		preferences.UpdatedAt = updatedAt.UTC().Format(time.RFC3339)
		_ = json.NewEncoder(w).Encode(preferences)
	})
}
