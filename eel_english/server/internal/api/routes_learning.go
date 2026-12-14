package api

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"net/http"
	"strings"
	"time"
)

func (s *Server) registerLearningRoutes(mux *http.ServeMux) {
	// 10. User Progress (Get & Save in PostgreSQL)
	mux.HandleFunc("GET /api/user/progress", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		userId, authErr := requestedUserID(r.Header.Get("Authorization"), r.URL.Query().Get("user_id"))
		if authErr != nil {
			http.Error(w, `{"error":"Authenticated user does not match requested user"}`, http.StatusForbidden)
			return
		}

		var id, email, displayName string
		var xp, streak, treeStage int
		var updatedAt time.Time

		err := s.db.QueryRow(`
			SELECT id, email, display_name, xp, streak, tree_stage, updated_at
			FROM users WHERE id = $1
		`, userId).Scan(&id, &email, &displayName, &xp, &streak, &treeStage, &updatedAt)

		if err != nil {
			// Auto-provision user if not exists
			id = userId
			email = fmt.Sprintf("%s@eel.local", id)
			displayName = "EEL Learner"
			xp = 0
			streak = 0
			treeStage = 1
			s.db.Exec(`
				INSERT INTO users (id, email, display_name, xp, streak, tree_stage)
				VALUES ($1, $2, $3, $4, $5, $6)
				ON CONFLICT (id) DO NOTHING
			`, id, email, displayName, xp, streak, treeStage)
		}

		// The stored streak is a cache for quick reads. Recompute it from
		// learning events so a missed day cannot leave a stale number visible.
		if derivedStreak, hasActivity, streakErr := learningActivityStreak(s.db, userId); streakErr == nil && hasActivity {
			streak = derivedStreak
			_, _ = s.db.Exec("UPDATE users SET streak = $2, updated_at = NOW() WHERE id = $1 AND streak <> $2", userId, derivedStreak)
		}

		// Get completed lessons from PostgreSQL
		rows, _ := s.db.Query("SELECT lesson_id, score_percent FROM user_lesson_progress WHERE user_id = $1", userId)
		defer rows.Close()
		completedLessons := []string{}
		lessonScores := make(map[string]int)
		for rows.Next() {
			var lId string
			var score int
			if err := rows.Scan(&lId, &score); err == nil {
				completedLessons = append(completedLessons, lId)
				lessonScores[lId] = score
			}
		}

		// Get saved words with full metadata from PostgreSQL
		wordRows, _ := s.db.Query("SELECT id, word, COALESCE(meaning, ''), COALESCE(phonetic, ''), COALESCE(note, '') FROM user_wordbook WHERE user_id = $1 ORDER BY id DESC", userId)
		defer wordRows.Close()
		savedWords := []string{}
		wordbookItems := []map[string]any{}
		for wordRows.Next() {
			var wid int64
			var wStr, meaning, phonetic, note string
			if err := wordRows.Scan(&wid, &wStr, &meaning, &phonetic, &note); err == nil {
				savedWords = append(savedWords, wStr)
				wordbookItems = append(wordbookItems, map[string]any{
					"id":       fmt.Sprintf("wb-%d", wid),
					"word":     wStr,
					"meaning":  meaning,
					"phonetic": phonetic,
					"note":     note,
				})
			}
		}

		var todayXP int
		_ = s.db.QueryRow(`
			SELECT COALESCE(SUM(xp_awarded), 0)
			FROM learning_events
			WHERE user_id = $1 AND created_at >= CURRENT_DATE
		`, userId).Scan(&todayXP)
		var lastActivityDate, databaseToday string
		_ = s.db.QueryRow(`
			SELECT COALESCE(MAX((created_at::date)::text), '')
			FROM learning_events WHERE user_id = $1
		`, userId).Scan(&lastActivityDate)
		_ = s.db.QueryRow("SELECT CURRENT_DATE::text").Scan(&databaseToday)

		json.NewEncoder(w).Encode(map[string]any{
			"id":               id,
			"email":            email,
			"displayName":      displayName,
			"xp":               xp,
			"todayXp":          todayXP,
			"streak":           streak,
			"lastActivityDate": lastActivityDate,
			"activeToday":      lastActivityDate != "" && lastActivityDate == databaseToday,
			"treeStage":        treeStage,
			"completedLessons": completedLessons,
			"lessonScores":     lessonScores,
			"savedWords":       savedWords,
			"wordbookItems":    wordbookItems,
			"updatedAt":        updatedAt,
		})
	})

	// 10a. Portable learner data export. The export deliberately excludes
	// password hashes and is scoped to the authenticated user.
	mux.HandleFunc("GET /api/user/export", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		userId, authErr := requestedUserID(r.Header.Get("Authorization"), r.URL.Query().Get("user_id"))
		if authErr != nil {
			http.Error(w, `{"error":"Authenticated user does not match requested user"}`, http.StatusForbidden)
			return
		}

		var id, email, displayName, avatarURL string
		var xp, streak, treeStage int
		var createdAt, updatedAt time.Time
		if err := s.db.QueryRow(`
			SELECT id, COALESCE(email, ''), COALESCE(display_name, ''), COALESCE(avatar_url, ''),
				xp, streak, tree_stage, created_at, updated_at
			FROM users WHERE id = $1
		`, userId).Scan(&id, &email, &displayName, &avatarURL, &xp, &streak, &treeStage, &createdAt, &updatedAt); err != nil {
			http.Error(w, `{"error":"Learner profile not found"}`, http.StatusNotFound)
			return
		}
		if derivedStreak, hasActivity, streakErr := learningActivityStreak(s.db, userId); streakErr == nil && hasActivity {
			streak = derivedStreak
			_, _ = s.db.Exec("UPDATE users SET streak = $2, updated_at = NOW() WHERE id = $1 AND streak <> $2", userId, derivedStreak)
		}

		lessonProgress := []map[string]any{}
		lessonRows, err := s.db.Query(`
			SELECT lesson_id, score_percent, stars, completed_at
			FROM user_lesson_progress WHERE user_id = $1 ORDER BY completed_at DESC
		`, userId)
		if err != nil {
			http.Error(w, `{"error":"Could not export lesson progress"}`, http.StatusInternalServerError)
			return
		}
		for lessonRows.Next() {
			var lessonId string
			var score, stars int
			var completedAt time.Time
			if scanErr := lessonRows.Scan(&lessonId, &score, &stars, &completedAt); scanErr == nil {
				lessonProgress = append(lessonProgress, map[string]any{
					"lessonId": lessonId, "scorePercent": score, "stars": stars, "completedAt": completedAt,
				})
			}
		}
		lessonRows.Close()

		wordbook := []map[string]any{}
		wordRows, err := s.db.Query(`
			SELECT id, word, COALESCE(meaning, ''), COALESCE(phonetic, ''), COALESCE(note, ''), created_at
			FROM user_wordbook WHERE user_id = $1 ORDER BY created_at DESC, id DESC
		`, userId)
		if err != nil {
			http.Error(w, `{"error":"Could not export wordbook"}`, http.StatusInternalServerError)
			return
		}
		for wordRows.Next() {
			var wordId int64
			var word, meaning, phonetic, note string
			var savedAt time.Time
			if scanErr := wordRows.Scan(&wordId, &word, &meaning, &phonetic, &note, &savedAt); scanErr == nil {
				wordbook = append(wordbook, map[string]any{
					"id": wordId, "word": word, "meaning": meaning, "phonetic": phonetic, "note": note, "savedAt": savedAt,
				})
			}
		}
		wordRows.Close()

		srsCards := []map[string]any{}
		srsRows, err := s.db.Query(`
			SELECT word, COALESCE(topic, ''), COALESCE(front_text, ''), COALESCE(back_text, ''),
				COALESCE(meaning, ''), COALESCE(note, ''), COALESCE(example, ''), COALESCE(source, ''),
				COALESCE(concept_id, ''), ease_factor, interval_days, reps, lapses,
				due_at, last_grade, last_reviewed_at
			FROM user_srs_cards WHERE user_id = $1 ORDER BY COALESCE(last_reviewed_at, due_at) DESC NULLS LAST, word
		`, userId)
		if err != nil {
			http.Error(w, `{"error":"Could not export SRS cards"}`, http.StatusInternalServerError)
			return
		}
		for srsRows.Next() {
			var word, topic, frontText, backText, meaning, note, example, source, conceptId, lastGrade string
			var easeFactor float64
			var intervalDays, reps, lapses int
			var dueAt, lastReviewedAt sql.NullTime
			if scanErr := srsRows.Scan(&word, &topic, &frontText, &backText, &meaning, &note, &example, &source, &conceptId, &easeFactor, &intervalDays, &reps, &lapses, &dueAt, &lastGrade, &lastReviewedAt); scanErr == nil {
				srsCards = append(srsCards, map[string]any{
					"word": word, "topic": topic, "frontText": frontText, "backText": backText,
					"meaning": meaning, "note": note, "example": example, "source": source, "conceptId": conceptId,
					"easeFactor": easeFactor, "intervalDays": intervalDays, "reps": reps, "lapses": lapses,
					"dueAt": nullableTimeValue(dueAt), "lastGrade": lastGrade, "lastReviewedAt": nullableTimeValue(lastReviewedAt),
				})
			}
		}
		srsRows.Close()

		speakingSessions := []map[string]any{}
		sessionRows, err := s.db.Query(`
			SELECT topic_id, COALESCE(topic_title, ''), turns_count, avg_score, COALESCE(cefr_level, ''), created_at
			FROM speaking_sessions WHERE user_id = $1 ORDER BY created_at DESC
		`, userId)
		if err != nil {
			http.Error(w, `{"error":"Could not export speaking sessions"}`, http.StatusInternalServerError)
			return
		}
		for sessionRows.Next() {
			var topicId, topicTitle, cefr string
			var turnsCount, avgScore int
			var sessionCreatedAt time.Time
			if scanErr := sessionRows.Scan(&topicId, &topicTitle, &turnsCount, &avgScore, &cefr, &sessionCreatedAt); scanErr == nil {
				speakingSessions = append(speakingSessions, map[string]any{
					"topicId": topicId, "topicTitle": topicTitle, "turnsCount": turnsCount,
					"avgScore": avgScore, "cefrLevel": cefr, "createdAt": sessionCreatedAt,
				})
			}
		}
		sessionRows.Close()

		speakingTurns := []map[string]any{}
		turnRows, err := s.db.Query(`
			SELECT client_session_id, turn_index, transcript, COALESCE(assistant_text, ''),
				COALESCE(corrected_sentence, ''), evaluation, COALESCE(engine_mode, ''), COALESCE(provider, ''), created_at
			FROM speaking_turns WHERE user_id = $1 ORDER BY created_at ASC
		`, userId)
		if err != nil {
			http.Error(w, `{"error":"Could not export speaking turns"}`, http.StatusInternalServerError)
			return
		}
		for turnRows.Next() {
			var sessionId, transcript, assistantText, correctedSentence, engineMode, provider string
			var turnIndex int
			var evaluation []byte
			var turnCreatedAt time.Time
			if scanErr := turnRows.Scan(&sessionId, &turnIndex, &transcript, &assistantText, &correctedSentence, &evaluation, &engineMode, &provider, &turnCreatedAt); scanErr == nil {
				var evaluationValue any = map[string]any{}
				if len(evaluation) > 0 && json.Unmarshal(evaluation, &evaluationValue) != nil {
					evaluationValue = string(evaluation)
				}
				speakingTurns = append(speakingTurns, map[string]any{
					"clientSessionId": sessionId, "turnIndex": turnIndex, "transcript": transcript,
					"assistantText": assistantText, "correctedSentence": correctedSentence, "evaluation": evaluationValue,
					"engineMode": engineMode, "provider": provider, "createdAt": turnCreatedAt,
				})
			}
		}
		turnRows.Close()

		mistakes := []map[string]any{}
		mistakeRows, err := s.db.Query(`
			SELECT id, COALESCE(category, ''), COALESCE(topic_id, ''), COALESCE(topic_title, ''),
				COALESCE(question_text, ''), COALESCE(wrong_answer, ''), COALESCE(correct_answer, ''),
				COALESCE(quick_rule, ''), COALESCE(similar_example, ''), COALESCE(concept_id, ''),
				COALESCE(occurrence_count, 1), is_resolved, resolved_at, last_seen_at, created_at,
				COALESCE(source, 'unknown'), COALESCE(skill, category), COALESCE(severity, 'medium'),
				COALESCE(confidence, 0), COALESCE(mastery_status, CASE WHEN is_resolved THEN 'resolved' ELSE 'open' END), COALESCE(resolved_by, '')
			FROM user_mistakes WHERE user_id = $1 ORDER BY created_at DESC
		`, userId)
		if err != nil {
			http.Error(w, `{"error":"Could not export diagnostic history"}`, http.StatusInternalServerError)
			return
		}
		for mistakeRows.Next() {
			var mistakeId int64
			var category, topicId, topicTitle, questionText, wrongAnswer, correctAnswer, quickRule, similarExample, conceptId string
			var source, skill, severity, masteryStatus, resolvedBy string
			var confidence float64
			var occurrenceCount int
			var isResolved bool
			var resolvedAt, lastSeenAt, mistakeCreatedAt sql.NullTime
			if scanErr := mistakeRows.Scan(&mistakeId, &category, &topicId, &topicTitle, &questionText, &wrongAnswer, &correctAnswer, &quickRule, &similarExample, &conceptId, &occurrenceCount, &isResolved, &resolvedAt, &lastSeenAt, &mistakeCreatedAt, &source, &skill, &severity, &confidence, &masteryStatus, &resolvedBy); scanErr == nil {
				mistakes = append(mistakes, map[string]any{
					"id": mistakeId, "category": category, "topicId": topicId, "topicTitle": topicTitle,
					"questionText": questionText, "wrongAnswer": wrongAnswer, "correctAnswer": correctAnswer, "quickRule": quickRule,
					"similarExample": similarExample, "conceptId": conceptId, "occurrenceCount": occurrenceCount, "isResolved": isResolved,
					"resolvedAt": nullableTimeValue(resolvedAt), "lastSeenAt": nullableTimeValue(lastSeenAt), "createdAt": nullableTimeValue(mistakeCreatedAt),
					"source": source, "skill": skill, "severity": severity, "confidence": confidence, "masteryStatus": masteryStatus, "resolvedBy": resolvedBy,
				})
			}
		}
		mistakeRows.Close()

		coachMissions := []map[string]any{}
		if rows, queryErr := s.db.Query(`
			SELECT id, title, scenario, mode, COALESCE(target_skill, ''), target_concepts, target_words,
				COALESCE(cefr_level, ''), COALESCE(difficulty, ''), success_criteria, status, created_at, completed_at
			FROM coach_missions WHERE user_id = $1 ORDER BY created_at ASC
		`, userId); queryErr == nil {
			for rows.Next() {
				var missionID int64
				var title, scenario, mode, targetSkill, cefr, difficulty, status string
				var concepts, targetWords, criteria []byte
				var createdAt time.Time
				var completedAt sql.NullTime
				if scanErr := rows.Scan(&missionID, &title, &scenario, &mode, &targetSkill, &concepts, &targetWords, &cefr, &difficulty, &criteria, &status, &createdAt, &completedAt); scanErr == nil {
					mission := map[string]any{"id": missionID, "title": title, "scenario": scenario, "mode": mode, "targetSkill": targetSkill, "targetConcepts": jsonBytesValue(concepts), "targetWords": jsonBytesValue(targetWords), "cefrLevel": cefr, "difficulty": difficulty, "successCriteria": jsonBytesValue(criteria), "status": status, "createdAt": createdAt}
					if completedAt.Valid {
						mission["completedAt"] = completedAt.Time
					}
					coachMissions = append(coachMissions, mission)
				}
			}
			rows.Close()
		}

		coachSessions := []map[string]any{}
		if rows, queryErr := s.db.Query(`
			SELECT id, mission_id, mode, status, COALESCE(provider, ''), COALESCE(engine_mode, ''), fallback_count, aggregate_evaluation, started_at, ended_at
			FROM coach_sessions WHERE user_id = $1 ORDER BY started_at ASC
		`, userId); queryErr == nil {
			for rows.Next() {
				var sessionID int64
				var missionID sql.NullInt64
				var mode, status, provider, engine string
				var fallbackCount int
				var aggregate []byte
				var startedAt time.Time
				var endedAt sql.NullTime
				if scanErr := rows.Scan(&sessionID, &missionID, &mode, &status, &provider, &engine, &fallbackCount, &aggregate, &startedAt, &endedAt); scanErr == nil {
					session := map[string]any{"id": sessionID, "mode": mode, "status": status, "provider": provider, "engineMode": engine, "fallbackCount": fallbackCount, "aggregateEvaluation": jsonBytesValue(aggregate), "startedAt": startedAt}
					if missionID.Valid {
						session["missionId"] = missionID.Int64
					}
					if endedAt.Valid {
						session["endedAt"] = endedAt.Time
					}
					coachSessions = append(coachSessions, session)
				}
			}
			rows.Close()
		}

		coachTurns := []map[string]any{}
		if rows, queryErr := s.db.Query(`
			SELECT t.id, t.session_id, t.turn_index, t.input_mode, t.transcript, COALESCE(t.assistant_text, ''), t.status, t.created_at, COALESCE(e.raw_evaluation, '{}'::jsonb)
			FROM coach_turns t JOIN coach_sessions s ON s.id = t.session_id
			LEFT JOIN coach_evaluations e ON e.turn_id = t.id
			WHERE s.user_id = $1 ORDER BY t.created_at ASC
		`, userId); queryErr == nil {
			for rows.Next() {
				var turnID, sessionID int64
				var turnIndex int
				var inputMode, transcript, assistantText, status string
				var createdAt time.Time
				var evaluation []byte
				if scanErr := rows.Scan(&turnID, &sessionID, &turnIndex, &inputMode, &transcript, &assistantText, &status, &createdAt, &evaluation); scanErr == nil {
					coachTurns = append(coachTurns, map[string]any{"id": turnID, "sessionId": sessionID, "turnIndex": turnIndex, "inputMode": inputMode, "transcript": transcript, "assistantText": assistantText, "status": status, "createdAt": createdAt, "evaluation": jsonBytesValue(evaluation)})
				}
			}
			rows.Close()
		}

		learningEvents := []map[string]any{}
		if rows, queryErr := s.db.Query(`
			SELECT event_type, source, COALESCE(entity_id, ''), COALESCE(concept_id, ''), payload, xp_awarded, created_at
			FROM learning_events WHERE user_id = $1 ORDER BY created_at ASC
		`, userId); queryErr == nil {
			for rows.Next() {
				var eventType, source, entityID, conceptID string
				var payload []byte
				var xpAwarded int
				var createdAt time.Time
				if scanErr := rows.Scan(&eventType, &source, &entityID, &conceptID, &payload, &xpAwarded, &createdAt); scanErr == nil {
					learningEvents = append(learningEvents, map[string]any{"eventType": eventType, "source": source, "entityId": entityID, "conceptId": conceptID, "payload": jsonBytesValue(payload), "xpAwarded": xpAwarded, "createdAt": createdAt})
				}
			}
			rows.Close()
		}

		skillStates := []map[string]any{}
		if rows, queryErr := s.db.Query(`
			SELECT skill, concept_id, mastery_score, attempt_count, success_count, last_seen_at, last_success_at, next_review_at, updated_at
			FROM learner_skill_states WHERE user_id = $1 ORDER BY updated_at ASC
		`, userId); queryErr == nil {
			for rows.Next() {
				var skill, conceptID string
				var mastery, attempts, successes int
				var lastSeen, lastSuccess, nextReview sql.NullTime
				var updatedAt time.Time
				if scanErr := rows.Scan(&skill, &conceptID, &mastery, &attempts, &successes, &lastSeen, &lastSuccess, &nextReview, &updatedAt); scanErr == nil {
					state := map[string]any{"skill": skill, "conceptId": conceptID, "masteryScore": mastery, "attemptCount": attempts, "successCount": successes, "updatedAt": updatedAt}
					if lastSeen.Valid {
						state["lastSeenAt"] = lastSeen.Time
					}
					if lastSuccess.Valid {
						state["lastSuccessAt"] = lastSuccess.Time
					}
					if nextReview.Valid {
						state["nextReviewAt"] = nextReview.Time
					}
					skillStates = append(skillStates, state)
				}
			}
			rows.Close()
		}

		learnerPreferencesExport := map[string]any{}
		var preferenceUpdatedAt time.Time
		var preferenceRate float64
		var preferenceTargetLevel, preferenceAccent, preferenceVoice, preferenceLanguage, preferenceTextSize string
		var preferenceDailyGoal, preferenceSilenceMs int
		if scanErr := s.db.QueryRow(`
			SELECT target_level, daily_xp_goal, preferred_accent, preferred_speech_rate,
			       preferred_neural_voice, preferred_silence_pause_ms, language, text_size, updated_at
			FROM learner_preferences WHERE user_id = $1
		`, userId).Scan(
			&preferenceTargetLevel,
			&preferenceDailyGoal,
			&preferenceAccent,
			&preferenceRate,
			&preferenceVoice,
			&preferenceSilenceMs,
			&preferenceLanguage,
			&preferenceTextSize,
			&preferenceUpdatedAt,
		); scanErr == nil {
			learnerPreferencesExport["targetLevel"] = preferenceTargetLevel
			learnerPreferencesExport["dailyXpGoal"] = preferenceDailyGoal
			learnerPreferencesExport["preferredAccent"] = preferenceAccent
			learnerPreferencesExport["preferredSpeechRate"] = preferenceRate
			learnerPreferencesExport["preferredNeuralVoice"] = preferenceVoice
			learnerPreferencesExport["preferredSilencePauseMs"] = preferenceSilenceMs
			learnerPreferencesExport["language"] = preferenceLanguage
			learnerPreferencesExport["textSize"] = preferenceTextSize
			learnerPreferencesExport["updatedAt"] = preferenceUpdatedAt
		}

		w.Header().Set("Content-Disposition", `attachment; filename="eel-learning-data.json"`)
		json.NewEncoder(w).Encode(map[string]any{
			"schemaVersion": "2.0",
			"exportedAt":    time.Now().UTC(),
			"user": map[string]any{
				"id": id, "email": email, "displayName": displayName, "avatarUrl": avatarURL,
				"xp": xp, "streak": streak, "treeStage": treeStage, "createdAt": createdAt, "updatedAt": updatedAt,
			},
			"lessonProgress":     lessonProgress,
			"wordbook":           wordbook,
			"srsCards":           srsCards,
			"speakingSessions":   speakingSessions,
			"speakingTurns":      speakingTurns,
			"diagnosticMistakes": mistakes,
			"coachMissions":      coachMissions,
			"coachSessions":      coachSessions,
			"coachTurns":         coachTurns,
			"learningEvents":     learningEvents,
			"skillStates":        skillStates,
			"learnerPreferences": learnerPreferencesExport,
		})
	})

	// 10b. Save Word to Personal Wordbook in PostgreSQL
	mux.HandleFunc("POST /api/wordbook/save", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		var req struct {
			UserId   string `json:"userId"`
			Word     string `json:"word"`
			Meaning  string `json:"meaning"`
			Phonetic string `json:"phonetic"`
			Note     string `json:"note"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil || strings.TrimSpace(req.Word) == "" {
			http.Error(w, `{"error":"Invalid wordbook payload"}`, http.StatusBadRequest)
			return
		}
		userId, authErr := requestedUserID(r.Header.Get("Authorization"), req.UserId)
		if authErr != nil {
			http.Error(w, `{"error":"Authenticated user does not match payload user"}`, http.StatusForbidden)
			return
		}
		req.UserId = userId
		cleanWord := strings.TrimSpace(req.Word)

		var existingId int64
		err := s.db.QueryRow("SELECT id FROM user_wordbook WHERE user_id = $1 AND LOWER(word) = LOWER($2) LIMIT 1", req.UserId, cleanWord).Scan(&existingId)
		if err == sql.ErrNoRows {
			_, err = s.db.Exec(`
				INSERT INTO user_wordbook (user_id, word, meaning, phonetic, note, created_at)
				VALUES ($1, $2, $3, $4, $5, NOW())
			`, req.UserId, cleanWord, req.Meaning, req.Phonetic, req.Note)
			if err != nil {
				http.Error(w, fmt.Sprintf(`{"error":"Failed to save word: %v"}`, err), http.StatusInternalServerError)
				return
			}
		}

		json.NewEncoder(w).Encode(map[string]any{"status": "ok", "word": cleanWord})
	})

	// 10c. Remove Word from Personal Wordbook
	mux.HandleFunc("POST /api/wordbook/remove", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		var req struct {
			UserId string `json:"userId"`
			Word   string `json:"word"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, `{"error":"Invalid payload"}`, http.StatusBadRequest)
			return
		}
		userId, authErr := requestedUserID(r.Header.Get("Authorization"), req.UserId)
		if authErr != nil {
			http.Error(w, `{"error":"Authenticated user does not match payload user"}`, http.StatusForbidden)
			return
		}
		req.UserId = userId
		_, _ = s.db.Exec("DELETE FROM user_wordbook WHERE user_id = $1 AND LOWER(word) = LOWER($2)", userId, strings.TrimSpace(req.Word))
		json.NewEncoder(w).Encode(map[string]any{"status": "ok"})
	})

	// 10d. Mark one authenticated learning day. The idempotency key makes
	// repeated UI actions on the same calendar day count only once, while the
	// streak is always derived from server-side learning events.
	mux.HandleFunc("POST /api/user/activity", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		var incoming struct {
			UserId string `json:"userId"`
			Source string `json:"source"`
		}
		if err := json.NewDecoder(r.Body).Decode(&incoming); err != nil {
			http.Error(w, `{"error":"Invalid payload"}`, http.StatusBadRequest)
			return
		}
		userId, authErr := requestedUserID(r.Header.Get("Authorization"), incoming.UserId)
		if authErr != nil {
			http.Error(w, `{"error":"Authenticated user does not match payload user"}`, http.StatusForbidden)
			return
		}

		tx, err := s.db.Begin()
		if err != nil {
			http.Error(w, `{"error":"Transaction begin error"}`, http.StatusInternalServerError)
			return
		}
		defer tx.Rollback()

		var activityDate string
		if err := tx.QueryRow("SELECT CURRENT_DATE::text").Scan(&activityDate); err != nil {
			http.Error(w, `{"error":"Could not determine activity date"}`, http.StatusInternalServerError)
			return
		}
		source := strings.TrimSpace(incoming.Source)
		if source == "" {
			source = "learning_session"
		}
		result, err := recordLearningEventTx(
			tx,
			userId,
			"study_day_active",
			source,
			activityDate,
			"",
			map[string]any{"calendarDate": activityDate},
			0,
			"study-day:"+activityDate,
		)
		if err != nil {
			http.Error(w, fmt.Sprintf(`{"error":"Failed to record study activity: %v"}`, err), http.StatusInternalServerError)
			return
		}

		streak := result.Streak
		if derived, hasActivity, streakErr := learningActivityStreak(tx, userId); streakErr != nil {
			http.Error(w, fmt.Sprintf(`{"error":"Failed to calculate streak: %v"}`, streakErr), http.StatusInternalServerError)
			return
		} else if hasActivity {
			streak = derived
			if _, err := tx.Exec("UPDATE users SET streak = $2, updated_at = NOW() WHERE id = $1", userId, streak); err != nil {
				http.Error(w, `{"error":"Failed to persist streak"}`, http.StatusInternalServerError)
				return
			}
		}
		if err := tx.Commit(); err != nil {
			http.Error(w, `{"error":"Transaction commit error"}`, http.StatusInternalServerError)
			return
		}

		json.NewEncoder(w).Encode(map[string]any{
			"status":          "ok",
			"activityDate":    activityDate,
			"streak":          streak,
			"alreadyRecorded": !result.Inserted,
		})
	})

	mux.HandleFunc("POST /api/user/progress", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		var incoming struct {
			UserId           string         `json:"userId"`
			XP               int            `json:"xp"`
			Streak           int            `json:"streak"`
			TreeStage        int            `json:"treeStage"`
			CompletedLessons []string       `json:"completedLessons"`
			LessonScores     map[string]int `json:"lessonScores"`
			SavedWords       []string       `json:"savedWords"`
		}

		if err := json.NewDecoder(r.Body).Decode(&incoming); err != nil {
			http.Error(w, `{"error":"Invalid payload"}`, http.StatusBadRequest)
			return
		}
		userId, authErr := requestedUserID(r.Header.Get("Authorization"), incoming.UserId)
		if authErr != nil {
			http.Error(w, `{"error":"Authenticated user does not match payload user"}`, http.StatusForbidden)
			return
		}
		incoming.UserId = userId

		tx, err := s.db.Begin()
		if err != nil {
			http.Error(w, `{"error":"Transaction begin error"}`, http.StatusInternalServerError)
			return
		}
		defer tx.Rollback()

		// Progress sync is only allowed to persist learner-owned evidence. XP,
		// streak and tree stage are server-owned and must never be overwritten by
		// values arriving from localStorage or a modified browser request.
		_, err = tx.Exec(`
			INSERT INTO users (id, xp, streak, tree_stage, updated_at)
			VALUES ($1, 0, 1, 1, NOW())
			ON CONFLICT (id) DO NOTHING
		`, incoming.UserId)
		if err != nil {
			http.Error(w, `{"error":"Failed to update user"}`, http.StatusInternalServerError)
			return
		}

		// Insert completed lessons
		for _, lId := range incoming.CompletedLessons {
			score := 100
			if s, ok := incoming.LessonScores[lId]; ok {
				score = s
			}
			_, _ = tx.Exec(`
				INSERT INTO user_lesson_progress (user_id, lesson_id, score_percent, completed_at)
				VALUES ($1, $2, $3, NOW())
				ON CONFLICT (user_id, lesson_id) DO UPDATE SET score_percent = $3
			`, incoming.UserId, lId, score)
		}

		// Insert saved words
		for _, w := range incoming.SavedWords {
			_, _ = tx.Exec(`
				INSERT INTO user_wordbook (user_id, word, created_at)
				VALUES ($1, $2, NOW())
			`, incoming.UserId, w)
		}

		if err := tx.Commit(); err != nil {
			http.Error(w, `{"error":"Transaction commit error"}`, http.StatusInternalServerError)
			return
		}

		json.NewEncoder(w).Encode(map[string]any{
			"status":  "ok",
			"message": "Progress persisted into PostgreSQL successfully",
		})
	})

	// 11. Spaced Repetition (SRS SM-2) Endpoint from PostgreSQL
	mux.HandleFunc("GET /api/srs/due", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		userId, authErr := requestedUserID(r.Header.Get("Authorization"), r.URL.Query().Get("user_id"))
		if authErr != nil {
			http.Error(w, `{"error":"Authenticated user does not match requested user"}`, http.StatusForbidden)
			return
		}

		rows, err := s.db.Query(`
			SELECT word, topic, COALESCE(front_text, ''), COALESCE(back_text, ''), COALESCE(meaning, ''), COALESCE(note, ''), COALESCE(example, ''), COALESCE(source, 'manual'), COALESCE(concept_id, ''), ease_factor, interval_days, reps, lapses, due_at, last_grade
			FROM user_srs_cards
			WHERE user_id = $1 AND (due_at IS NULL OR due_at <= NOW())
			ORDER BY due_at ASC NULLS FIRST
			LIMIT 50
		`, userId)
		if err != nil {
			http.Error(w, `{"error":"Database query error"}`, http.StatusInternalServerError)
			return
		}
		defer rows.Close()

		dueCards := []map[string]any{}
		for rows.Next() {
			var word, topic, frontText, backText, meaning, cardNote, cardExample, source, conceptID, lastGrade string
			var easeFactor float64
			var intervalDays, reps, lapses int
			var dueAt sql.NullTime

			if err := rows.Scan(&word, &topic, &frontText, &backText, &meaning, &cardNote, &cardExample, &source, &conceptID, &easeFactor, &intervalDays, &reps, &lapses, &dueAt, &lastGrade); err == nil {
				meaningVi := meaning
				phonetic := ""
				note := cardNote
				exampleEn := cardExample

				if match := lookupWordInDB(s.db, word); match != nil {
					if meaningVi == "" {
						meaningVi = match.Meaning
					}
					phonetic = "/" + strings.Trim(match.Phonetic, "/") + "/"
					if note == "" {
						note = match.Note
					}
					if exampleEn == "" && len(match.Examples) > 0 {
						exampleEn = match.Examples[0]
					}
				} else {
					var mMeaning, mPhonetic, mNote string
					if err2 := s.db.QueryRow("SELECT COALESCE(meaning,''), COALESCE(phonetic,''), COALESCE(note,'') FROM user_wordbook WHERE user_id=$1 AND LOWER(word)=LOWER($2) LIMIT 1", userId, word).Scan(&mMeaning, &mPhonetic, &mNote); err2 == nil && mMeaning != "" {
						if meaningVi == "" {
							meaningVi = mMeaning
						}
						phonetic = mPhonetic
						if note == "" && mNote != "" {
							note = mNote
						}
					} else {
						var qText, qRule string
						if err3 := s.db.QueryRow("SELECT question_text, quick_rule FROM user_mistakes WHERE user_id=$1 AND LOWER(correct_answer)=LOWER($2) ORDER BY created_at DESC LIMIT 1", userId, word).Scan(&qText, &qRule); err3 == nil {
							if meaningVi == "" {
								meaningVi = qRule
							}
							if exampleEn == "" {
								exampleEn = qText
							}
						}
					}
				}
				if frontText == "" {
					frontText = exampleEn
				}
				if backText == "" {
					backText = word
				}

				hardInt := 1
				if intervalDays > 0 {
					hardInt = int(float64(intervalDays) * 1.2)
					if hardInt < 1 {
						hardInt = 1
					}
				}
				goodInt := 1
				if reps == 1 {
					goodInt = 6
				} else if reps > 1 {
					goodInt = int(float64(intervalDays) * easeFactor)
					if goodInt < 1 {
						goodInt = 6
					}
				}
				easyInt := 4
				if reps > 0 {
					easyInt = int(float64(intervalDays)*easeFactor*1.3) + 1
				}

				dueCards = append(dueCards, map[string]any{
					"word":         word,
					"topic":        topic,
					"frontText":    frontText,
					"backText":     backText,
					"meaningVi":    meaningVi,
					"phonetic":     phonetic,
					"note":         note,
					"exampleEn":    exampleEn,
					"source":       source,
					"conceptId":    conceptID,
					"easeFactor":   easeFactor,
					"intervalDays": intervalDays,
					"reps":         reps,
					"lapses":       lapses,
					"dueAt":        dueAt.Time,
					"lastGrade":    lastGrade,
					"audioUrl":     getAudioPronunciationURL(word),
					"nextIntervals": map[string]int{
						"again": 0,
						"hard":  hardInt,
						"good":  goodInt,
						"easy":  easyInt,
					},
				})
			}
		}
		json.NewEncoder(w).Encode(dueCards)
	})

	// 11c. SRS Statistics Dashboard Endpoint
	mux.HandleFunc("GET /api/srs/stats", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		userId, authErr := requestedUserID(r.Header.Get("Authorization"), r.URL.Query().Get("user_id"))
		if authErr != nil {
			http.Error(w, `{"error":"Authenticated user does not match requested user"}`, http.StatusForbidden)
			return
		}

		var totalCards, dueNow, masteredCount, reviewedToday int
		_ = s.db.QueryRow(`
			SELECT
				COUNT(*),
				COUNT(*) FILTER (WHERE due_at IS NULL OR due_at <= NOW()),
				COUNT(*) FILTER (WHERE reps >= 2 AND interval_days >= 6),
				COUNT(*) FILTER (WHERE last_reviewed_at >= CURRENT_DATE)
			FROM user_srs_cards
			WHERE user_id = $1
		`, userId).Scan(&totalCards, &dueNow, &masteredCount, &reviewedToday)

		wordReps := map[string]int{}
		repRows, repErr := s.db.Query(`SELECT LOWER(word), reps FROM user_srs_cards WHERE user_id = $1`, userId)
		if repErr == nil {
			defer repRows.Close()
			for repRows.Next() {
				var wKey string
				var rVal int
				if err := repRows.Scan(&wKey, &rVal); err == nil && wKey != "" {
					wordReps[wKey] = rVal
				}
			}
		}

		json.NewEncoder(w).Encode(map[string]any{
			"totalCards":    totalCards,
			"dueNow":        dueNow,
			"masteredCount": masteredCount,
			"learningCount": totalCards - masteredCount,
			"reviewedToday": reviewedToday,
			"wordReps":      wordReps,
		})
	})

	// 11b. Submit SM-2 Flashcard Review Rating to PostgreSQL
	mux.HandleFunc("POST /api/srs/review", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		var req struct {
			UserId   string `json:"userId"`
			Word     string `json:"word"`
			Topic    string `json:"topic"`
			Quality  string `json:"quality"` // again | hard | good | easy
			ReviewID string `json:"reviewId"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil || strings.TrimSpace(req.Word) == "" {
			http.Error(w, `{"error":"Invalid SRS review payload"}`, http.StatusBadRequest)
			return
		}
		userId, authErr := requestedUserID(r.Header.Get("Authorization"), req.UserId)
		if authErr != nil {
			http.Error(w, `{"error":"Authenticated user does not match payload user"}`, http.StatusForbidden)
			return
		}
		req.UserId = userId
		if len(req.Topic) > 60 {
			req.Topic = req.Topic[:60]
		}
		if req.Quality != "again" && req.Quality != "hard" && req.Quality != "good" && req.Quality != "easy" {
			http.Error(w, `{"error":"quality must be again, hard, good or easy"}`, http.StatusBadRequest)
			return
		}
		req.ReviewID = strings.TrimSpace(req.ReviewID)
		if req.ReviewID == "" {
			req.ReviewID = fmt.Sprintf("srs:%s:%s:%d", strings.ToLower(strings.TrimSpace(req.Word)), req.Quality, time.Now().UnixNano())
		}
		if len(req.ReviewID) > 180 {
			req.ReviewID = req.ReviewID[:180]
		}

		tx, err := s.db.Begin()
		if err != nil {
			http.Error(w, `{"error":"Transaction begin error"}`, http.StatusInternalServerError)
			return
		}
		defer tx.Rollback()

		var alreadyRecorded bool
		if err := tx.QueryRow("SELECT EXISTS (SELECT 1 FROM learning_events WHERE idempotency_key = $1 AND user_id = $2)", req.ReviewID, req.UserId).Scan(&alreadyRecorded); err != nil {
			http.Error(w, `{"error":"Could not verify review idempotency"}`, http.StatusInternalServerError)
			return
		}
		if alreadyRecorded {
			_ = tx.Commit()
			json.NewEncoder(w).Encode(map[string]any{
				"status":    "ok",
				"duplicate": true,
				"word":      req.Word,
				"xpEarned":  0,
				"reviewId":  req.ReviewID,
			})
			return
		}

		var ease float64 = 2.5
		var interval, reps, lapses int
		err = tx.QueryRow(`
			SELECT ease_factor, interval_days, reps, lapses
			FROM user_srs_cards
			WHERE user_id = $1 AND LOWER(word) = LOWER($2)
		`, req.UserId, req.Word).Scan(&ease, &interval, &reps, &lapses)
		if err == sql.ErrNoRows {
			ease = 2.5
			interval = 0
			reps = 0
			lapses = 0
		}

		var nextDue time.Time
		xpGain := 10
		switch req.Quality {
		case "again":
			interval = 0
			reps = 0
			lapses++
			ease = ease - 0.2
			if ease < 1.3 {
				ease = 1.3
			}
			nextDue = time.Now().Add(1 * time.Minute)
			xpGain = 5
		case "hard":
			if interval == 0 {
				interval = 1
			} else {
				interval = int(float64(interval) * 1.2)
				if interval < 1 {
					interval = 1
				}
			}
			ease = ease - 0.15
			if ease < 1.3 {
				ease = 1.3
			}
			nextDue = time.Now().AddDate(0, 0, interval)
			xpGain = 10
		case "easy":
			if reps == 0 {
				interval = 4
			} else {
				interval = int(float64(interval)*ease*1.3) + 1
			}
			reps++
			ease += 0.15
			nextDue = time.Now().AddDate(0, 0, interval)
			xpGain = 20
		default: // "good"
			if reps == 0 {
				interval = 1
			} else if reps == 1 {
				interval = 6
			} else {
				interval = int(float64(interval) * ease)
			}
			reps++
			nextDue = time.Now().AddDate(0, 0, interval)
			xpGain = 15
		}

		_, err = tx.Exec(`
			INSERT INTO user_srs_cards (user_id, word, topic, ease_factor, interval_days, reps, lapses, due_at, last_grade, last_reviewed_at)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
			ON CONFLICT (user_id, word) DO UPDATE SET
				ease_factor = EXCLUDED.ease_factor,
				interval_days = EXCLUDED.interval_days,
				reps = EXCLUDED.reps,
				lapses = EXCLUDED.lapses,
				due_at = EXCLUDED.due_at,
				last_grade = EXCLUDED.last_grade,
				last_reviewed_at = NOW()
		`, req.UserId, req.Word, req.Topic, ease, interval, reps, lapses, nextDue, req.Quality)
		if err != nil {
			http.Error(w, fmt.Sprintf(`{"error":"Failed to persist review: %v"}`, err), http.StatusInternalServerError)
			return
		}

		eventResult, err := recordLearningEventTx(
			tx,
			req.UserId,
			"srs_review_"+req.Quality,
			"srs",
			req.Word,
			"vocabulary.word."+normalizeLearningText(req.Word),
			map[string]any{
				"skill":   "vocabulary",
				"quality": req.Quality,
				"success": req.Quality != "again",
			},
			xpGain,
			req.ReviewID,
		)
		if err != nil {
			http.Error(w, `{"error":"Failed to record review learning event"}`, http.StatusInternalServerError)
			return
		}
		if err := tx.Commit(); err != nil {
			http.Error(w, `{"error":"Transaction commit error"}`, http.StatusInternalServerError)
			return
		}

		json.NewEncoder(w).Encode(map[string]any{
			"status":       "ok",
			"word":         req.Word,
			"intervalDays": interval,
			"reps":         reps,
			"nextDue":      nextDue,
			"xpEarned":     eventResult.XPAwarded,
			"reviewId":     req.ReviewID,
		})
	})
}
