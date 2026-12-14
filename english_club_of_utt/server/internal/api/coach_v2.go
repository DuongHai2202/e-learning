package api

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"math"
	"net/http"
	"strconv"
	"strings"
	"time"
)

// Coach V2 is the canonical, server-owned speaking flow. The legacy speaking
// endpoints remain available for compatibility, but new clients should use
// mission -> session -> turn -> repair so the coach can learn from the same
// events as grammar, vocabulary and SRS.

type coachMissionRecord struct {
	ID                 int64
	UserID             string
	Title              string
	Scenario           string
	Mode               string
	TaskType           string
	CommunicationGoals []string
	SupportPolicy      []string
	EstimatedMinutes   int
	TargetSkill        string
	TargetConcepts     []string
	TargetWords        []string
	CEFRLevel          string
	Difficulty         string
	SuccessCriteria    []string
	Status             string
	CreatedAt          time.Time
	CompletedAt        *time.Time
}

type coachMissionRequest struct {
	ForceNew    bool     `json:"forceNew"`
	Mode        string   `json:"mode"`
	UserLevel   string   `json:"userLevel"`
	TopicTitle  string   `json:"topicTitle"`
	Scenario    string   `json:"scenario"`
	TargetWords []string `json:"targetWords"`
}

type coachSessionRequest struct {
	MissionID *int64 `json:"missionId"`
	Mode      string `json:"mode"`
}

type coachTurnRequest struct {
	RequestID            string         `json:"requestId"`
	TurnIndex            int            `json:"turnIndex"`
	Transcript           string         `json:"transcript"`
	InputMode            string         `json:"inputMode"`
	TranscriptConfidence float64        `json:"transcriptConfidence"`
	AudioMetadata        map[string]any `json:"audioMetadata"`
	Lang                 string         `json:"lang"`
	UserLevel            string         `json:"userLevel"`
	LevelMode            string         `json:"levelMode"`
	PreviousDetectedCEFR string         `json:"previousDetectedCefr"`
	TeachingMode         string         `json:"teachingMode"`
	Persona              string         `json:"persona"`
	CorrectionStrictness string         `json:"correctionStrictness"`
	ReplyLength          string         `json:"replyLength"`
	SupportLevel         int            `json:"supportLevel"`
	TaskState            string         `json:"taskState"`
	AudioBase64          string         `json:"audioBase64"`
	AudioMimeType        string         `json:"audioMimeType"`
	DurationSeconds      float64        `json:"durationSeconds"`
}

type coachRepairRequest struct {
	TurnID         int64  `json:"turnId"`
	MistakeID      int64  `json:"mistakeId"`
	TargetSentence string `json:"targetSentence"`
	SubmittedText  string `json:"submittedText"`
	AttemptNumber  int    `json:"attemptNumber"`
}

func writeCoachJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func coachError(w http.ResponseWriter, status int, message string) {
	writeCoachJSON(w, status, map[string]any{"error": message})
}

func decodeCoachJSON(r *http.Request, target any) error {
	decoder := json.NewDecoder(io.LimitReader(r.Body, 2<<20))
	decoder.DisallowUnknownFields()
	return decoder.Decode(target)
}

func normalizeCoachMode(mode string) string {
	switch strings.TrimSpace(strings.ToLower(mode)) {
	case "guided", "free_tutor", "placement_check", "ielts_coach", "pronunciation_drill":
		return strings.TrimSpace(strings.ToLower(mode))
	default:
		return "guided"
	}
}

func normalizeCoachLevel(level string) string {
	switch strings.TrimSpace(strings.ToUpper(level)) {
	case "A1", "A2", "B1", "B1-B2", "B2", "C1", "C2":
		return strings.TrimSpace(strings.ToUpper(level))
	default:
		return "auto"
	}
}

func normalizeCoachTaskState(state string) string {
	switch strings.TrimSpace(strings.ToLower(state)) {
	case "pre_task", "active", "support", "repair", "summary", "complete", "uncertain":
		return strings.TrimSpace(strings.ToLower(state))
	default:
		return "active"
	}
}

func normalizeCoachSupportLevel(level int) int {
	if level < 0 {
		return 0
	}
	if level > 4 {
		return 4
	}
	return level
}

func coachTaskType(mode string) string {
	switch normalizeCoachMode(mode) {
	case "ielts_coach":
		return "exam_simulation"
	case "pronunciation_drill":
		return "pronunciation_drill"
	case "placement_check":
		return "placement_check"
	case "free_tutor":
		return "open_practice"
	default:
		return "guided_scenario"
	}
}

func coachCommunicationGoals(mode string) []string {
	switch normalizeCoachMode(mode) {
	case "ielts_coach":
		return []string{"answer the question directly", "extend with a reason or example", "manage a follow-up question"}
	case "pronunciation_drill":
		return []string{"produce the target phrase clearly", "repeat after feedback", "use the phrase in a new sentence"}
	case "placement_check":
		return []string{"answer naturally", "extend the answer", "handle a follow-up question"}
	case "free_tutor":
		return []string{"express one clear idea", "add one supporting detail", "keep the exchange going"}
	default:
		return []string{"complete the situation naturally", "use the target language", "respond to one follow-up"}
	}
}

func coachSupportPolicy() []string {
	return []string{"repeat", "keyword", "sentence_frame", "model"}
}

func decodeStringArray(raw []byte) []string {
	if len(raw) == 0 {
		return []string{}
	}
	var values []string
	if err := json.Unmarshal(raw, &values); err != nil || values == nil {
		return []string{}
	}
	return values
}

func loadCoachMission(db *sql.DB, missionID int64, userID string) (*coachMissionRecord, error) {
	var mission coachMissionRecord
	var goalsJSON, supportJSON, conceptsJSON, wordsJSON, criteriaJSON []byte
	var completedAt sql.NullTime
	err := db.QueryRow(`
		SELECT id, user_id, title, scenario, mode, COALESCE(target_skill, ''),
			COALESCE(task_type, 'guided_scenario'), COALESCE(communication_goals, '[]'::jsonb),
			COALESCE(support_policy, '["repeat", "keyword", "sentence_frame", "model"]'::jsonb),
			COALESCE(estimated_minutes, 6),
			COALESCE(target_concepts, '[]'::jsonb), COALESCE(target_words, '[]'::jsonb),
			COALESCE(cefr_level, ''), COALESCE(difficulty, ''),
			COALESCE(success_criteria, '[]'::jsonb), status, created_at, completed_at
		FROM coach_missions
		WHERE id = $1 AND user_id = $2
	`, missionID, userID).Scan(
		&mission.ID, &mission.UserID, &mission.Title, &mission.Scenario, &mission.Mode,
		&mission.TargetSkill, &mission.TaskType, &goalsJSON, &supportJSON, &mission.EstimatedMinutes,
		&conceptsJSON, &wordsJSON, &mission.CEFRLevel,
		&mission.Difficulty, &criteriaJSON, &mission.Status, &mission.CreatedAt, &completedAt,
	)
	if err != nil {
		return nil, err
	}
	mission.TargetConcepts = decodeStringArray(conceptsJSON)
	mission.TargetWords = decodeStringArray(wordsJSON)
	mission.CommunicationGoals = decodeStringArray(goalsJSON)
	mission.SupportPolicy = decodeStringArray(supportJSON)
	if len(mission.CommunicationGoals) == 0 {
		mission.CommunicationGoals = coachCommunicationGoals(mission.Mode)
	}
	if len(mission.SupportPolicy) == 0 {
		mission.SupportPolicy = coachSupportPolicy()
	}
	if mission.EstimatedMinutes <= 0 {
		mission.EstimatedMinutes = 6
	}
	mission.SuccessCriteria = decodeStringArray(criteriaJSON)
	if completedAt.Valid {
		mission.CompletedAt = &completedAt.Time
	}
	normalizeCoachMissionCopy(db, &mission)
	return &mission, nil
}

// normalizeCoachMissionCopy keeps older persisted missions aligned with the
// product language. Missions are user-facing learning records, so a copy
// refresh should not require the learner to discard an active session.
func normalizeCoachMissionCopy(db *sql.DB, mission *coachMissionRecord) {
	if mission == nil {
		return
	}
	oldTitle := mission.Title
	oldScenario := mission.Scenario
	lowerCopy := strings.ToLower(oldTitle + " " + oldScenario)
	if strings.Contains(lowerCopy, "emma") ||
		strings.Contains(lowerCopy, "giảng viên tiếng anh ai") ||
		strings.Contains(lowerCopy, "ai english lecturer") {
		mission.Title = "Speaking practice · personal goal"
		mission.Scenario = "Speak freely about your day in 3–5 complete sentences, then answer one thoughtful follow-up question."
	}
	if mission.Title != oldTitle || mission.Scenario != oldScenario {
		_, _ = db.Exec(`UPDATE coach_missions SET title = $1, scenario = $2 WHERE id = $3 AND user_id = $4`, mission.Title, mission.Scenario, mission.ID, mission.UserID)
	}
}

func coachMissionJSON(mission *coachMissionRecord) map[string]any {
	return map[string]any{
		"id":                 mission.ID,
		"title":              mission.Title,
		"scenario":           mission.Scenario,
		"mode":               mission.Mode,
		"taskType":           mission.TaskType,
		"communicationGoals": mission.CommunicationGoals,
		"supportPolicy":      mission.SupportPolicy,
		"estimatedMinutes":   mission.EstimatedMinutes,
		"targetSkill":        mission.TargetSkill,
		"targetConcepts":     mission.TargetConcepts,
		"targetWords":        mission.TargetWords,
		"cefrLevel":          mission.CEFRLevel,
		"difficulty":         mission.Difficulty,
		"successCriteria":    mission.SuccessCriteria,
		"status":             mission.Status,
		"createdAt":          mission.CreatedAt,
	}
}

func (s *Server) registerCoachV2Routes(mux *http.ServeMux) {
	mux.HandleFunc("GET /api/coach/overview", func(w http.ResponseWriter, r *http.Request) {
		userID, authErr := authenticatedUserID(r.Header.Get("Authorization"))
		if authErr != nil {
			coachError(w, http.StatusUnauthorized, "Đăng nhập để xem tổng quan luyện nói")
			return
		}
		var unresolved, dueCards, turnsLast7, repairsPassed, xpLast7 int
		_ = s.db.QueryRow(`SELECT COUNT(*) FROM user_mistakes WHERE user_id = $1 AND is_resolved = FALSE`, userID).Scan(&unresolved)
		_ = s.db.QueryRow(`SELECT COUNT(*) FROM user_srs_cards WHERE user_id = $1 AND (due_at IS NULL OR due_at <= NOW())`, userID).Scan(&dueCards)
		_ = s.db.QueryRow(`SELECT COUNT(*) FROM coach_turns t JOIN coach_sessions s ON s.id = t.session_id WHERE s.user_id = $1 AND t.created_at >= NOW() - INTERVAL '7 days'`, userID).Scan(&turnsLast7)
		_ = s.db.QueryRow(`SELECT COUNT(*) FROM coach_repairs r JOIN coach_sessions s ON s.id = r.session_id WHERE s.user_id = $1 AND r.passed = TRUE AND r.created_at >= NOW() - INTERVAL '7 days'`, userID).Scan(&repairsPassed)
		_ = s.db.QueryRow(`SELECT COALESCE(SUM(xp_awarded), 0) FROM learning_events WHERE user_id = $1 AND created_at >= NOW() - INTERVAL '7 days'`, userID).Scan(&xpLast7)

		skillStates := []map[string]any{}
		if rows, err := s.db.Query(`
			SELECT skill, concept_id, mastery_score, attempt_count, success_count, last_seen_at
			FROM learner_skill_states WHERE user_id = $1
			ORDER BY mastery_score ASC, last_seen_at DESC NULLS LAST LIMIT 8
		`, userID); err == nil {
			for rows.Next() {
				var skill, concept string
				var mastery, attempts, successes int
				var lastSeen sql.NullTime
				if rows.Scan(&skill, &concept, &mastery, &attempts, &successes, &lastSeen) == nil {
					state := map[string]any{"skill": skill, "conceptId": concept, "masteryScore": mastery, "attemptCount": attempts, "successCount": successes}
					if lastSeen.Valid {
						state["lastSeenAt"] = lastSeen.Time
					}
					skillStates = append(skillStates, state)
				}
			}
			rows.Close()
		}

		var mission *coachMissionRecord
		var activeMissionID int64
		if err := s.db.QueryRow(`SELECT id FROM coach_missions WHERE user_id = $1 AND status IN ('ready', 'in_progress') ORDER BY CASE status WHEN 'in_progress' THEN 0 ELSE 1 END, created_at DESC LIMIT 1`, userID).Scan(&activeMissionID); err == nil {
			mission, _ = loadCoachMission(s.db, activeMissionID, userID)
		}
		response := map[string]any{
			"unresolvedMistakes": unresolved,
			"dueCards":           dueCards,
			"turnsLast7Days":     turnsLast7,
			"repairsPassed":      repairsPassed,
			"xpLast7Days":        xpLast7,
			"skillStates":        skillStates,
		}
		if mission != nil {
			response["activeMission"] = coachMissionJSON(mission)
		}
		writeCoachJSON(w, http.StatusOK, response)
	})

	// Create or reuse the next adaptive speaking mission. A mission is based on
	// the highest-priority unresolved error first, then on due SRS vocabulary.
	mux.HandleFunc("POST /api/coach/missions/next", func(w http.ResponseWriter, r *http.Request) {
		userID, authErr := authenticatedUserID(r.Header.Get("Authorization"))
		if authErr != nil {
			coachError(w, http.StatusUnauthorized, "Đăng nhập để bắt đầu nhiệm vụ luyện nói")
			return
		}
		var req coachMissionRequest
		if err := decodeCoachJSON(r, &req); err != nil {
			coachError(w, http.StatusBadRequest, "Dữ liệu nhiệm vụ không hợp lệ")
			return
		}
		mode := normalizeCoachMode(req.Mode)
		level := normalizeCoachLevel(req.UserLevel)
		topicTitle := strings.TrimSpace(req.TopicTitle)
		scenarioHint := strings.TrimSpace(req.Scenario)
		topicWords := []string{}
		for _, word := range req.TargetWords {
			word = strings.TrimSpace(word)
			if word != "" && len(topicWords) < 6 {
				topicWords = append(topicWords, word)
			}
		}

		if !req.ForceNew {
			var existingID int64
			err := s.db.QueryRow(`
				SELECT id FROM coach_missions
				WHERE user_id = $1 AND status IN ('ready', 'in_progress')
				ORDER BY CASE status WHEN 'in_progress' THEN 0 ELSE 1 END, created_at DESC
				LIMIT 1
			`, userID).Scan(&existingID)
			if err == nil {
				if existing, loadErr := loadCoachMission(s.db, existingID, userID); loadErr == nil {
					writeCoachJSON(w, http.StatusOK, map[string]any{"mission": coachMissionJSON(existing), "reused": true})
					return
				}
			}
		}

		var mistake struct {
			ID            int64
			Category      string
			TopicTitle    string
			WrongAnswer   string
			CorrectAnswer string
			QuickRule     string
			ConceptID     string
			Skill         string
			Severity      string
		}
		mistakeErr := s.db.QueryRow(`
			SELECT id, COALESCE(category, ''), COALESCE(topic_title, ''),
				COALESCE(wrong_answer, ''), COALESCE(correct_answer, ''), COALESCE(quick_rule, ''),
				COALESCE(concept_id, ''), COALESCE(skill, category), COALESCE(severity, 'medium')
			FROM user_mistakes
			WHERE user_id = $1 AND is_resolved = FALSE
			ORDER BY CASE COALESCE(severity, 'medium') WHEN 'high' THEN 0 WHEN 'medium' THEN 1 ELSE 2 END,
				COALESCE(occurrence_count, 1) DESC, COALESCE(last_seen_at, created_at) DESC
			LIMIT 1
		`, userID).Scan(&mistake.ID, &mistake.Category, &mistake.TopicTitle, &mistake.WrongAnswer, &mistake.CorrectAnswer, &mistake.QuickRule, &mistake.ConceptID, &mistake.Skill, &mistake.Severity)

		targetWords := []string{}
		if rows, err := s.db.Query(`
			SELECT word FROM user_srs_cards
			WHERE user_id = $1 AND (due_at IS NULL OR due_at <= NOW())
			ORDER BY COALESCE(due_at, NOW()) ASC, reps ASC, word ASC
			LIMIT 3
		`, userID); err == nil {
			for rows.Next() {
				var word string
				if rows.Scan(&word) == nil && strings.TrimSpace(word) != "" {
					targetWords = append(targetWords, strings.TrimSpace(word))
				}
			}
			rows.Close()
		}

		title := "Speaking practice · adaptive goal"
		scenario := "Share a real experience in 3–5 complete sentences, then respond to one natural follow-up question."
		targetSkill := "speaking"
		targetConcepts := []string{"speaking.fluency"}
		difficulty := "adaptive"
		success := []string{"Answer in complete sentences", "Add one supporting detail", "Ask one natural follow-up question"}
		if mistakeErr == nil {
			targetSkill = strings.TrimSpace(mistake.Skill)
			if targetSkill == "" {
				targetSkill = "grammar"
			}
			targetConcepts = []string{mistake.ConceptID}
			if strings.TrimSpace(mistake.ConceptID) == "" {
				targetConcepts = []string{deriveMistakeConcept(mistake.Category, mistake.WrongAnswer, mistake.CorrectAnswer, mistake.TopicTitle)}
			}
			title = fmt.Sprintf("Repair focus · %s", firstNonEmpty(mistake.TopicTitle, "your recurring error"))
			scenario = fmt.Sprintf("Talk about %s. Naturally use the corrected pattern: %s. Then explain your idea with one extra detail.", firstNonEmpty(mistake.TopicTitle, "a familiar topic"), firstNonEmpty(mistake.CorrectAnswer, mistake.QuickRule))
			if mistake.Severity == "high" {
				difficulty = "priority-repair"
			}
			success = []string{"Use the corrected pattern once", "Add one supporting detail", "Complete a repair retry after feedback"}
		} else if len(targetWords) > 0 {
			targetSkill = "vocabulary"
			targetConcepts = []string{"vocabulary.speaking_recall"}
			title = "Recall focus · due vocabulary"
			scenario = fmt.Sprintf("Speak naturally about your day and use at least one of these target words: %s.", strings.Join(targetWords, ", "))
			difficulty = "retrieval"
			success = []string{"Use one target word accurately", "Add one supporting detail", "Ask one natural follow-up question"}
		}
		if topicTitle != "" {
			title = "Speaking practice · " + topicTitle
			if scenarioHint != "" {
				scenario = scenarioHint
			} else {
				scenario = "Speak naturally about " + topicTitle + " in 3–5 complete sentences, then answer one thoughtful follow-up question."
			}
			targetSkill = "speaking"
			targetConcepts = []string{"speaking.topic." + strings.ToLower(strings.ReplaceAll(topicTitle, " ", "_"))}
			difficulty = "adaptive"
			success = []string{"Answer the scenario naturally", "Use one specific example", "Ask one thoughtful follow-up question"}
			if len(topicWords) > 0 {
				targetWords = topicWords
				success = []string{"Answer the scenario naturally", "Use one target word accurately", "Use one specific example"}
			}
		}

		taskType := coachTaskType(mode)
		communicationGoals := coachCommunicationGoals(mode)
		supportPolicy := coachSupportPolicy()
		estimatedMinutes := 6
		if taskType == "exam_simulation" {
			estimatedMinutes = 12
		}
		conceptsJSON, _ := json.Marshal(targetConcepts)
		wordsJSON, _ := json.Marshal(targetWords)
		goalsJSON, _ := json.Marshal(communicationGoals)
		supportJSON, _ := json.Marshal(supportPolicy)
		successJSON, _ := json.Marshal(success)
		var missionID int64
		err := s.db.QueryRow(`
			INSERT INTO coach_missions (user_id, title, scenario, mode, task_type, communication_goals, support_policy, estimated_minutes, target_skill, target_concepts, target_words, cefr_level, difficulty, success_criteria, status)
			VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7::jsonb, $8, $9, $10::jsonb, $11::jsonb, NULLIF($12, ''), $13, $14::jsonb, 'ready')
			RETURNING id
		`, userID, title, scenario, mode, taskType, string(goalsJSON), string(supportJSON), estimatedMinutes, targetSkill, string(conceptsJSON), string(wordsJSON), level, difficulty, string(successJSON)).Scan(&missionID)
		if err != nil {
			coachError(w, http.StatusInternalServerError, "Không thể tạo nhiệm vụ luyện nói")
			return
		}
		mission, err := loadCoachMission(s.db, missionID, userID)
		if err != nil {
			coachError(w, http.StatusInternalServerError, "Không thể tải nhiệm vụ vừa tạo")
			return
		}
		writeCoachJSON(w, http.StatusCreated, map[string]any{"mission": coachMissionJSON(mission), "reused": false})
	})

	mux.HandleFunc("POST /api/coach/sessions", func(w http.ResponseWriter, r *http.Request) {
		userID, authErr := authenticatedUserID(r.Header.Get("Authorization"))
		if authErr != nil {
			coachError(w, http.StatusUnauthorized, "Đăng nhập để mở buổi luyện nói")
			return
		}
		var req coachSessionRequest
		if err := decodeCoachJSON(r, &req); err != nil || req.MissionID == nil || *req.MissionID <= 0 {
			coachError(w, http.StatusBadRequest, "missionId là bắt buộc")
			return
		}
		mission, err := loadCoachMission(s.db, *req.MissionID, userID)
		if err != nil {
			coachError(w, http.StatusNotFound, "Không tìm thấy nhiệm vụ của tài khoản này")
			return
		}
		mode := strings.TrimSpace(req.Mode)
		if mode == "" {
			mode = mission.Mode
		}
		provider := detectAIProvider()
		providerName := provider.Provider
		if providerName == "" {
			providerName = "smart-rules"
		}
		var sessionID int64
		err = s.db.QueryRow(`
			INSERT INTO coach_sessions (user_id, mission_id, mode, status, task_state, provider, engine_mode)
			VALUES ($1, $2, $3, 'active', 'pre_task', $4, 'coach-v3')
			RETURNING id
		`, userID, mission.ID, mode, providerName).Scan(&sessionID)
		if err != nil {
			coachError(w, http.StatusInternalServerError, "Không thể mở buổi luyện nói")
			return
		}
		_, _ = s.db.Exec(`UPDATE coach_missions SET status = 'in_progress' WHERE id = $1 AND user_id = $2 AND status = 'ready'`, mission.ID, userID)
		writeCoachJSON(w, http.StatusCreated, map[string]any{
			"session": map[string]any{"id": sessionID, "missionId": mission.ID, "mode": mode, "status": "active", "provider": providerName},
			"mission": coachMissionJSON(mission),
		})
	})

	mux.HandleFunc("GET /api/coach/sessions/{id}", func(w http.ResponseWriter, r *http.Request) {
		userID, authErr := authenticatedUserID(r.Header.Get("Authorization"))
		if authErr != nil {
			coachError(w, http.StatusUnauthorized, "Đăng nhập để xem buổi luyện nói")
			return
		}
		sessionID, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
		if err != nil || sessionID <= 0 {
			coachError(w, http.StatusBadRequest, "session id không hợp lệ")
			return
		}
		var owner string
		var missionID sql.NullInt64
		var mode, status, provider, engine string
		var aggregate []byte
		var startedAt time.Time
		var endedAt sql.NullTime
		err = s.db.QueryRow(`
			SELECT user_id, mission_id, mode, status, COALESCE(provider, ''), COALESCE(engine_mode, ''), aggregate_evaluation, started_at, ended_at
			FROM coach_sessions WHERE id = $1
		`, sessionID).Scan(&owner, &missionID, &mode, &status, &provider, &engine, &aggregate, &startedAt, &endedAt)
		if err == sql.ErrNoRows || owner != userID {
			coachError(w, http.StatusNotFound, "Không tìm thấy buổi luyện nói")
			return
		}
		if err != nil {
			coachError(w, http.StatusInternalServerError, "Không thể tải buổi luyện nói")
			return
		}
		turns := []map[string]any{}
		rows, err := s.db.Query(`
			SELECT t.id, t.turn_index, t.input_mode, t.transcript, COALESCE(t.assistant_text, ''),
				COALESCE(t.status, 'evaluated'), t.created_at, COALESCE(e.raw_evaluation, '{}'::jsonb)
			FROM coach_turns t
			LEFT JOIN coach_evaluations e ON e.turn_id = t.id
			WHERE t.session_id = $1 ORDER BY t.turn_index ASC
		`, sessionID)
		if err == nil {
			for rows.Next() {
				var id int64
				var turnIndex int
				var inputMode, transcript, assistant, turnStatus string
				var createdAt time.Time
				var raw []byte
				if rows.Scan(&id, &turnIndex, &inputMode, &transcript, &assistant, &turnStatus, &createdAt, &raw) == nil {
					var evaluation map[string]any
					_ = json.Unmarshal(raw, &evaluation)
					turns = append(turns, map[string]any{"id": id, "turnIndex": turnIndex, "inputMode": inputMode, "transcript": transcript, "assistantText": assistant, "status": turnStatus, "createdAt": createdAt, "evaluation": evaluation})
				}
			}
			rows.Close()
		}
		var evaluation map[string]any
		_ = json.Unmarshal(aggregate, &evaluation)
		response := map[string]any{"id": sessionID, "missionId": nil, "mode": mode, "status": status, "provider": provider, "engineMode": engine, "startedAt": startedAt, "turns": turns, "aggregateEvaluation": evaluation}
		if missionID.Valid {
			response["missionId"] = missionID.Int64
		}
		if endedAt.Valid {
			response["endedAt"] = endedAt.Time
		}
		writeCoachJSON(w, http.StatusOK, response)
	})

	mux.HandleFunc("POST /api/coach/sessions/{id}/turns", func(w http.ResponseWriter, r *http.Request) {
		userID, authErr := authenticatedUserID(r.Header.Get("Authorization"))
		if authErr != nil {
			coachError(w, http.StatusUnauthorized, "Đăng nhập để gửi lượt luyện nói")
			return
		}
		sessionID, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
		if err != nil || sessionID <= 0 {
			coachError(w, http.StatusBadRequest, "session id không hợp lệ")
			return
		}
		var req coachTurnRequest
		if err := decodeCoachJSON(r, &req); err != nil {
			coachError(w, http.StatusBadRequest, "Dữ liệu lượt nói không hợp lệ")
			return
		}
		req.RequestID = strings.TrimSpace(req.RequestID)
		if req.RequestID == "" {
			req.RequestID = strings.TrimSpace(r.Header.Get("Idempotency-Key"))
		}
		req.Transcript = strings.TrimSpace(req.Transcript)
		if req.Transcript == "" && strings.TrimSpace(req.AudioBase64) == "" {
			coachError(w, http.StatusBadRequest, "transcript hoặc audioBase64 là bắt buộc")
			return
		}
		if req.InputMode != "voice" {
			req.InputMode = "text"
		}

		var owner string
		var missionID sql.NullInt64
		var sessionMode, sessionStatus string
		err = s.db.QueryRow(`SELECT user_id, mission_id, mode, status FROM coach_sessions WHERE id = $1`, sessionID).Scan(&owner, &missionID, &sessionMode, &sessionStatus)
		if err == sql.ErrNoRows || owner != userID {
			coachError(w, http.StatusNotFound, "Không tìm thấy buổi luyện nói")
			return
		}
		if err != nil {
			coachError(w, http.StatusInternalServerError, "Không thể đọc buổi luyện nói")
			return
		}
		if sessionStatus != "active" {
			coachError(w, http.StatusConflict, "Buổi luyện nói đã kết thúc")
			return
		}
		if missionID.Valid == false {
			coachError(w, http.StatusConflict, "Phiên chưa gắn nhiệm vụ")
			return
		}
		mission, err := loadCoachMission(s.db, missionID.Int64, userID)
		if err != nil {
			coachError(w, http.StatusInternalServerError, "Không thể tải mục tiêu buổi học")
			return
		}

		if req.RequestID != "" {
			var existingID int64
			var existingIndex int
			var assistant string
			var raw []byte
			if lookupErr := s.db.QueryRow(`
				SELECT t.id, t.turn_index, COALESCE(t.assistant_text, ''), COALESCE(e.raw_evaluation, '{}'::jsonb)
				FROM coach_turns t LEFT JOIN coach_evaluations e ON e.turn_id = t.id
				WHERE t.session_id = $1 AND t.request_id = $2
			`, sessionID, req.RequestID).Scan(&existingID, &existingIndex, &assistant, &raw); lookupErr == nil {
				var previousEvaluation map[string]any
				_ = json.Unmarshal(raw, &previousEvaluation)
				writeCoachJSON(w, http.StatusOK, map[string]any{"sessionId": sessionID, "turnId": existingID, "turnIndex": existingIndex, "assistantText": assistant, "evaluation": previousEvaluation, "xpAwarded": 0, "duplicate": true})
				return
			}
		}

		history := []SpeakingTurn{}
		if rows, historyErr := s.db.Query(`SELECT transcript, COALESCE(assistant_text, '') FROM coach_turns WHERE session_id = $1 ORDER BY turn_index ASC`, sessionID); historyErr == nil {
			for rows.Next() {
				var transcript, assistant string
				if rows.Scan(&transcript, &assistant) == nil {
					history = append(history, SpeakingTurn{Sender: "user", Text: transcript})
					if strings.TrimSpace(assistant) != "" {
						history = append(history, SpeakingTurn{Sender: "assistant", Text: assistant})
					}
				}
			}
			rows.Close()
		}
		turnIndex := req.TurnIndex
		if turnIndex < 0 {
			turnIndex = len(history) / 2
		}

		weakSpots := []string{}
		if rows, weakErr := s.db.Query(`
			SELECT COALESCE(correct_answer, '') FROM user_mistakes
			WHERE user_id = $1 AND is_resolved = FALSE
			ORDER BY CASE COALESCE(severity, 'medium') WHEN 'high' THEN 0 WHEN 'medium' THEN 1 ELSE 2 END, last_seen_at DESC
			LIMIT 5
		`, userID); weakErr == nil {
			for rows.Next() {
				var phrase string
				if rows.Scan(&phrase) == nil && strings.TrimSpace(phrase) != "" {
					weakSpots = append(weakSpots, phrase)
				}
			}
			rows.Close()
		}
		teachingMode := strings.TrimSpace(req.TeachingMode)
		if teachingMode == "" || teachingMode == "guided" {
			teachingMode = "free_tutor"
		}
		transcript := req.Transcript
		if transcript == "" {
			transcript = "(Voice recording attached; transcribe the learner's speech from audio.)"
		}
		opts := SpeakingCoachOptions{
			UserLevel:            normalizeCoachLevel(req.UserLevel),
			LevelMode:            req.LevelMode,
			PreviousDetectedCefr: req.PreviousDetectedCEFR,
			TeachingMode:         teachingMode,
			TaskType:             mission.TaskType,
			Scenario:             mission.Scenario,
			CommunicationGoals:   mission.CommunicationGoals,
			SuccessCriteria:      mission.SuccessCriteria,
			SupportPolicy:        mission.SupportPolicy,
			InputMode:            req.InputMode,
			TranscriptConfidence: req.TranscriptConfidence,
			TurnIndex:            turnIndex,
			Persona:              req.Persona,
			CorrectionStrictness: req.CorrectionStrictness,
			ReplyLength:          req.ReplyLength,
			AudioBase64:          req.AudioBase64,
			AudioMimeType:        req.AudioMimeType,
			DurationSeconds:      req.DurationSeconds,
			KnownWeakSpots:       weakSpots,
			TargetSrsWords:       mission.TargetWords,
		}
		isVi := strings.ToLower(strings.TrimSpace(req.Lang)) != "en"
		starter := mission.Scenario
		evaluation, evalErr := callLLMSpeakingEvaluation(transcript, mission.Title, starter, mission.TargetWords, history, opts, isVi)
		engineMode := "llm"
		provider := detectAIProvider().Provider
		if provider == "" {
			provider = "smart-rules"
		}
		if evalErr != nil {
			evaluation = evaluateSpeakingTranscript(transcript, mission.Title, mission.TargetWords, history, turnIndex, opts, isVi)
			engineMode = "smart-rules"
			provider = "smart-rules"
			evaluation["fallbackReason"] = "external_provider_unavailable"
		}
		if evaluation == nil {
			coachError(w, http.StatusServiceUnavailable, "Chưa tạo được đánh giá cho lượt này")
			return
		}
		evaluation["engineMode"] = engineMode
		evaluation["provider"] = provider
		if _, ok := evaluation["evaluationStatus"]; !ok {
			if engineMode == "llm" {
				evaluation["evaluationStatus"] = "ai"
			} else {
				evaluation["evaluationStatus"] = "fallback"
			}
		}
		assistantText := jsonStringField(evaluation, "aiReplyText")
		if assistantText == "" {
			assistantText = "Tell me one more detail so we can make the idea clearer."
		}
		if req.Transcript == "" {
			if heard := jsonStringField(evaluation, "heardTranscript"); heard != "" {
				transcript = heard
			}
		}

		transcriptUncertain := req.InputMode == "voice" && req.TranscriptConfidence > 0 && req.TranscriptConfidence < 0.55
		if transcriptUncertain {
			// A low-confidence browser transcript is not reliable evidence for a
			// grammar diagnosis. Keep the raw turn for replay, but do not create
			// a false Error Vault item or score the learner from a misheard word.
			evaluation["diagnosedMistakes"] = []any{}
			evaluation["scoringAvailable"] = false
			evaluation["scoreSource"] = "transcript_uncertain"
			evaluation["evaluationStatus"] = "uncertain"
		}
		diagnosed := evaluation["diagnosedMistakes"]
		if diagnosed == nil {
			diagnosed = []any{}
		}
		diagnosedItems := coachMistakeItems(diagnosed)
		supportLevel := normalizeCoachSupportLevel(req.SupportLevel)
		requestedTaskState := normalizeCoachTaskState(req.TaskState)
		turnState := requestedTaskState
		if turnState == "pre_task" || turnState == "summary" || turnState == "complete" {
			turnState = "active"
		}
		if transcriptUncertain {
			turnState = "uncertain"
		} else if len(diagnosedItems) > 0 {
			turnState = "repair"
		} else {
			turnState = "active"
		}
		scoringAvailable := turnIndex >= 2 && !transcriptUncertain
		scoreSource := "reference_rubric"
		if engineMode == "llm" {
			scoreSource = "llm_reference"
		}
		if transcriptUncertain {
			scoreSource = "transcript_uncertain"
		}
		evaluation["turnState"] = turnState
		evaluation["supportLevel"] = supportLevel
		evaluation["scoringAvailable"] = scoringAvailable
		evaluation["scoreSource"] = scoreSource
		evidence, _ := json.Marshal(map[string]any{
			"correctedSentence": jsonStringField(evaluation, "correctedSentence"),
			"nativeUpgrade":     jsonStringField(evaluation, "nativeUpgrade"),
			"coachingFocus":     jsonStringField(evaluation, "coachingFocus"),
			"wordDiff":          evaluation["wordDiff"],
			"turnState":         turnState,
			"supportLevel":      supportLevel,
			"scoringAvailable":  scoringAvailable,
		})
		rawEvaluation, _ := json.Marshal(evaluation)
		diagnosedJSON, _ := json.Marshal(diagnosed)
		nextAction, _ := json.Marshal(map[string]any{
			"reply":             assistantText,
			"nextQuestion":      jsonStringField(evaluation, "nextQuestion"),
			"coachingFocus":     jsonStringField(evaluation, "coachingFocus"),
			"adaptedTargetCefr": jsonStringField(evaluation, "adaptedTargetCefr"),
			"turnState":         turnState,
			"learningAction":    evaluation["nextLearningAction"],
		})
		audioMeta, _ := json.Marshal(req.AudioMetadata)
		if len(audioMeta) == 0 || string(audioMeta) == "null" {
			audioMeta = []byte(`{}`)
		}
		confidence := jsonFloatField(evaluation, "confidence")
		if req.TranscriptConfidence > 0 {
			confidence = req.TranscriptConfidence
		}
		overall := jsonIntField(evaluation, "overallScore")
		fluency := jsonIntField(evaluation, "fluencyScore")
		grammar := jsonIntField(evaluation, "grammarScore")
		vocabulary := jsonIntField(evaluation, "vocabularyScore")
		pronunciation := jsonIntField(evaluation, "pronunciationScore")
		if pronunciation == 0 {
			if audioAnalysis, ok := evaluation["audioPronunciationAnalysis"].(map[string]any); ok {
				pronunciation = jsonIntField(audioAnalysis, "pronunciationScore")
			}
		}
		taskScore := jsonIntField(evaluation, "targetVocabScore")

		tx, err := s.db.Begin()
		if err != nil {
			coachError(w, http.StatusInternalServerError, "Không thể lưu lượt Coach")
			return
		}
		defer tx.Rollback()
		var lockedOwner, lockedStatus string
		if err := tx.QueryRow(`SELECT user_id, status FROM coach_sessions WHERE id = $1 FOR UPDATE`, sessionID).Scan(&lockedOwner, &lockedStatus); err != nil || lockedOwner != userID {
			coachError(w, http.StatusNotFound, "Không tìm thấy phiên Coach")
			return
		}
		if lockedStatus != "active" {
			coachError(w, http.StatusConflict, "Phiên Coach đã kết thúc")
			return
		}
		var existingTurnID int64
		if req.RequestID != "" {
			if scanErr := tx.QueryRow(`SELECT id FROM coach_turns WHERE session_id = $1 AND request_id = $2`, sessionID, req.RequestID).Scan(&existingTurnID); scanErr == nil {
				_ = tx.Commit()
				writeCoachJSON(w, http.StatusOK, map[string]any{"sessionId": sessionID, "turnId": existingTurnID, "turnIndex": turnIndex, "evaluation": evaluation, "assistantText": assistantText, "xpAwarded": 0, "duplicate": true})
				return
			}
		}
		var maxTurnIndex int
		if err := tx.QueryRow(`SELECT COALESCE(MAX(turn_index), -1) FROM coach_turns WHERE session_id = $1`, sessionID).Scan(&maxTurnIndex); err != nil {
			coachError(w, http.StatusInternalServerError, "Không thể xếp thứ tự lượt Coach")
			return
		}
		if req.TurnIndex >= 0 && req.TurnIndex > maxTurnIndex+1 {
			coachError(w, http.StatusConflict, "turnIndex không liên tục với phiên hiện tại")
			return
		}
		if req.TurnIndex < 0 {
			turnIndex = maxTurnIndex + 1
		}
		var turnID int64
		err = tx.QueryRow(`
			INSERT INTO coach_turns (session_id, turn_index, request_id, input_mode, transcript, transcript_confidence, support_level, task_state, audio_metadata, assistant_text, status)
			VALUES ($1, $2, NULLIF($3, ''), $4, $5, NULLIF($6::real, 0), $7, $8, $9::jsonb, $10, 'evaluated')
			RETURNING id
		`, sessionID, turnIndex, req.RequestID, req.InputMode, transcript, confidence, supportLevel, turnState, string(audioMeta), assistantText).Scan(&turnID)
		if err != nil {
			log.Printf("Coach V2 turn insert failed (session=%d turn=%d request=%q): %v", sessionID, turnIndex, req.RequestID, err)
			coachError(w, http.StatusInternalServerError, "Không thể lưu lượt nói Coach")
			return
		}
		if _, err := tx.Exec(`
			INSERT INTO coach_evaluations (turn_id, overall_score, fluency_score, grammar_score, vocabulary_score, pronunciation_score, task_score, confidence, scoring_available, score_source, evidence, diagnosed_errors, next_action, provider, engine_mode, evaluation_status, raw_evaluation)
			VALUES ($1, NULLIF($2, 0), NULLIF($3, 0), NULLIF($4, 0), NULLIF($5, 0), NULLIF($6, 0), NULLIF($7, 0), NULLIF($8::real, 0), $9, $10, $11::jsonb, $12::jsonb, $13::jsonb, $14, $15, $16, $17::jsonb)
		`, turnID, overall, fluency, grammar, vocabulary, pronunciation, taskScore, confidence, scoringAvailable, scoreSource, string(evidence), string(diagnosedJSON), string(nextAction), provider, engineMode, jsonStringField(evaluation, "evaluationStatus"), string(rawEvaluation)); err != nil {
			coachError(w, http.StatusInternalServerError, "Không thể lưu đánh giá Coach")
			return
		}
		for index, item := range diagnosedItems {
			if err := recordCoachMistakeTx(tx, userID, mission, transcript, item, confidence); err != nil {
				coachError(w, http.StatusInternalServerError, "Không thể đồng bộ Error Vault")
				return
			}
			if index < 2 {
				priority := "normal"
				if index == 0 {
					priority = "high"
				}
				if _, feedbackErr := tx.Exec(`
					INSERT INTO coach_feedback_items (user_id, session_id, turn_id, category, priority, evidence, original_text, corrected_text, explanation, repair_type)
					VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'self_correction')
				`, userID, sessionID, turnID, firstNonEmpty(jsonStringField(item, "category"), "language"), priority, transcript, jsonStringField(item, "original"), jsonStringField(item, "correction"), jsonStringField(item, "reason")); feedbackErr != nil {
					coachError(w, http.StatusInternalServerError, "Không thể lưu điểm cần sửa")
					return
				}
			}
		}
		conceptID := "speaking.fluency"
		if len(mission.TargetConcepts) > 0 && strings.TrimSpace(mission.TargetConcepts[0]) != "" {
			conceptID = mission.TargetConcepts[0]
		}
		learning, err := recordLearningEventTx(tx, userID, "speaking_turn_evaluated", "coach", fmt.Sprintf("%d:%d", sessionID, turnID), conceptID, map[string]any{
			"skill":        mission.TargetSkill,
			"success":      overall >= 70,
			"overallScore": overall,
			"sessionId":    sessionID,
			"turnId":       turnID,
		}, 10, fmt.Sprintf("coach:%d:turn:%d", sessionID, turnIndex))
		if err != nil {
			coachError(w, http.StatusInternalServerError, "Không thể ghi nhận tiến bộ Coach")
			return
		}
		fallbackIncrement := 0
		if engineMode != "llm" {
			fallbackIncrement = 1
		}
		if _, err := tx.Exec(`UPDATE coach_sessions SET fallback_count = fallback_count + $2, support_count = support_count + CASE WHEN $5 > 0 THEN 1 ELSE 0 END, task_state = $6, provider = $3, engine_mode = $4 WHERE id = $1`, sessionID, fallbackIncrement, provider, engineMode, supportLevel, turnState); err != nil {
			coachError(w, http.StatusInternalServerError, "Không thể cập nhật trạng thái phiên Coach")
			return
		}
		if _, err := tx.Exec(`UPDATE coach_missions SET status = 'in_progress' WHERE id = $1 AND user_id = $2 AND status = 'ready'`, mission.ID, userID); err != nil {
			coachError(w, http.StatusInternalServerError, "Không thể cập nhật nhiệm vụ Coach")
			return
		}
		if err := tx.Commit(); err != nil {
			coachError(w, http.StatusInternalServerError, "Không thể hoàn tất lưu lượt Coach")
			return
		}
		var priorityFeedback any
		if len(diagnosedItems) > 0 {
			priorityFeedback = map[string]any{
				"original":   jsonStringField(diagnosedItems[0], "original"),
				"correction": jsonStringField(diagnosedItems[0], "correction"),
				"category":   jsonStringField(diagnosedItems[0], "category"),
				"reason":     jsonStringField(diagnosedItems[0], "reason"),
			}
		}
		writeCoachJSON(w, http.StatusCreated, map[string]any{"sessionId": sessionID, "turnId": turnID, "turnIndex": turnIndex, "evaluation": evaluation, "assistantText": assistantText, "xpAwarded": learning.XPAwarded, "engineMode": engineMode, "provider": provider, "state": turnState, "supportLevel": supportLevel, "transcriptConfidence": confidence, "scoringAvailable": scoringAvailable, "priorityFeedback": priorityFeedback, "duplicate": false})
	})

	mux.HandleFunc("POST /api/coach/sessions/{id}/repairs", func(w http.ResponseWriter, r *http.Request) {
		userID, authErr := authenticatedUserID(r.Header.Get("Authorization"))
		if authErr != nil {
			coachError(w, http.StatusUnauthorized, "Đăng nhập để làm bài sửa lỗi")
			return
		}
		sessionID, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
		if err != nil || sessionID <= 0 {
			coachError(w, http.StatusBadRequest, "session id không hợp lệ")
			return
		}
		var req coachRepairRequest
		if err := decodeCoachJSON(r, &req); err != nil || req.TurnID <= 0 || strings.TrimSpace(req.TargetSentence) == "" || strings.TrimSpace(req.SubmittedText) == "" {
			coachError(w, http.StatusBadRequest, "turnId, targetSentence và submittedText là bắt buộc")
			return
		}
		var owner string
		if err := s.db.QueryRow(`SELECT user_id FROM coach_sessions WHERE id = $1`, sessionID).Scan(&owner); err != nil || owner != userID {
			coachError(w, http.StatusNotFound, "Không tìm thấy phiên Coach")
			return
		}
		var turnOwner int64
		if err := s.db.QueryRow(`SELECT id FROM coach_turns WHERE id = $1 AND session_id = $2`, req.TurnID, sessionID).Scan(&turnOwner); err != nil {
			coachError(w, http.StatusNotFound, "Không tìm thấy lượt cần sửa")
			return
		}
		if req.AttemptNumber <= 0 {
			_ = s.db.QueryRow(`SELECT COALESCE(MAX(attempt_number), 0) + 1 FROM coach_repairs WHERE session_id = $1 AND turn_id = $2`, sessionID, req.TurnID).Scan(&req.AttemptNumber)
		}
		score := coachRepairScore(req.TargetSentence, req.SubmittedText)
		passed := score >= 85
		tx, err := s.db.Begin()
		if err != nil {
			coachError(w, http.StatusInternalServerError, "Không thể lưu bài sửa")
			return
		}
		defer tx.Rollback()
		var repairID int64
		err = tx.QueryRow(`
			INSERT INTO coach_repairs (session_id, turn_id, mistake_id, target_sentence, attempt_number, submitted_text, score, passed)
			VALUES ($1, $2, NULLIF($3, 0), $4, $5, $6, $7, $8)
			RETURNING id
		`, sessionID, req.TurnID, req.MistakeID, req.TargetSentence, req.AttemptNumber, req.SubmittedText, score, passed).Scan(&repairID)
		if err != nil {
			coachError(w, http.StatusInternalServerError, "Không thể lưu bài sửa")
			return
		}
		if passed && req.MistakeID > 0 {
			_, _ = tx.Exec(`UPDATE user_mistakes SET is_resolved = TRUE, mastery_status = 'resolved', resolved_at = NOW(), resolved_by = 'coach_repair' WHERE id = $1 AND user_id = $2`, req.MistakeID, userID)
		}
		feedbackStatus := "open"
		if passed {
			feedbackStatus = "resolved"
		}
		_, _ = tx.Exec(`UPDATE coach_feedback_items SET status = $1, resolved_at = CASE WHEN $2 THEN NOW() ELSE resolved_at END WHERE session_id = $3 AND turn_id = $4 AND status = 'open'`, feedbackStatus, passed, sessionID, req.TurnID)
		_, _ = tx.Exec(`UPDATE coach_sessions SET repair_count = repair_count + 1, task_state = CASE WHEN $2 THEN 'active' ELSE 'repair' END WHERE id = $1`, sessionID, passed)
		learning := learningEventResult{}
		if passed {
			learning, err = recordLearningEventTx(tx, userID, "speaking_repair_passed", "coach", fmt.Sprintf("%d", repairID), "speaking.repair", map[string]any{"skill": "speaking", "success": true, "score": score, "sessionId": sessionID, "turnId": req.TurnID}, 15, fmt.Sprintf("coach:%d:repair:%d", sessionID, repairID))
			if err != nil {
				coachError(w, http.StatusInternalServerError, "Không thể ghi nhận bài sửa")
				return
			}
		}
		if err := tx.Commit(); err != nil {
			coachError(w, http.StatusInternalServerError, "Không thể hoàn tất bài sửa")
			return
		}
		writeCoachJSON(w, http.StatusCreated, map[string]any{"repairId": repairID, "score": score, "passed": passed, "xpAwarded": learning.XPAwarded, "attemptNumber": req.AttemptNumber})
	})

	mux.HandleFunc("POST /api/coach/sessions/{id}/complete", func(w http.ResponseWriter, r *http.Request) {
		userID, authErr := authenticatedUserID(r.Header.Get("Authorization"))
		if authErr != nil {
			coachError(w, http.StatusUnauthorized, "Đăng nhập để chốt phiên Coach")
			return
		}
		sessionID, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
		if err != nil || sessionID <= 0 {
			coachError(w, http.StatusBadRequest, "session id không hợp lệ")
			return
		}
		tx, err := s.db.Begin()
		if err != nil {
			coachError(w, http.StatusInternalServerError, "Không thể chốt phiên Coach")
			return
		}
		defer tx.Rollback()
		var owner string
		var missionID sql.NullInt64
		if err := tx.QueryRow(`SELECT user_id, mission_id FROM coach_sessions WHERE id = $1 FOR UPDATE`, sessionID).Scan(&owner, &missionID); err != nil || owner != userID {
			coachError(w, http.StatusNotFound, "Không tìm thấy phiên Coach")
			return
		}
		var turns int
		var avg, fluency, grammar, vocabulary, pronunciation float64
		_ = tx.QueryRow(`
			SELECT COUNT(*), COALESCE(AVG(overall_score), 0), COALESCE(AVG(fluency_score), 0), COALESCE(AVG(grammar_score), 0), COALESCE(AVG(vocabulary_score), 0), COALESCE(AVG(pronunciation_score), 0)
			FROM coach_turns t JOIN coach_evaluations e ON e.turn_id = t.id WHERE t.session_id = $1
		`, sessionID).Scan(&turns, &avg, &fluency, &grammar, &vocabulary, &pronunciation)
		scoringAvailable := turns >= 3
		scoreLabel := "reference_rubric"
		if !scoringAvailable {
			scoreLabel = "insufficient_evidence"
		}
		aggregate := map[string]any{"turns": turns, "overall": int(math.Round(avg)), "fluency": int(math.Round(fluency)), "grammar": int(math.Round(grammar)), "vocabulary": int(math.Round(vocabulary)), "pronunciation": int(math.Round(pronunciation)), "scoringAvailable": scoringAvailable, "scoringLabel": scoreLabel, "evidenceSummary": fmt.Sprintf("%d meaningful speaking turn(s) recorded", turns)}
		if missionID.Valid {
			if mission, missionErr := loadCoachMission(s.db, missionID.Int64, userID); missionErr == nil {
				aggregate["outcome"] = evaluateCoachMissionOutcomeTx(tx, mission, sessionID)
			}
		}
		aggregateJSON, _ := json.Marshal(aggregate)
		if _, err := tx.Exec(`UPDATE coach_sessions SET status = 'completed', ended_at = NOW(), aggregate_evaluation = $2::jsonb WHERE id = $1`, sessionID, string(aggregateJSON)); err != nil {
			coachError(w, http.StatusInternalServerError, "Không thể cập nhật trạng thái phiên Coach")
			return
		}
		if missionID.Valid {
			_, _ = tx.Exec(`UPDATE coach_missions SET status = 'completed', completed_at = NOW() WHERE id = $1 AND user_id = $2`, missionID.Int64, userID)
		}
		if err := tx.Commit(); err != nil {
			coachError(w, http.StatusInternalServerError, "Không thể hoàn tất phiên Coach")
			return
		}
		writeCoachJSON(w, http.StatusOK, map[string]any{"sessionId": sessionID, "status": "completed", "aggregateEvaluation": aggregate})
	})
}

// evaluateCoachMissionOutcomeTx turns the persisted session evidence into a
// small, user-facing outcome report. The client may show a live estimate while
// the learner is speaking, but completion is evaluated from server-owned turns
// and repairs so the final report is stable across devices and refreshes.
func evaluateCoachMissionOutcomeTx(tx *sql.Tx, mission *coachMissionRecord, sessionID int64) map[string]any {
	if mission == nil {
		return map[string]any{"status": "not_started", "metCount": 0, "total": 0, "criteria": []any{}}
	}

	transcripts := []string{}
	corrections := []string{}
	rows, err := tx.Query(`
		SELECT t.transcript, COALESCE(e.raw_evaluation, '{}'::jsonb)
		FROM coach_turns t
		LEFT JOIN coach_evaluations e ON e.turn_id = t.id
		WHERE t.session_id = $1
		ORDER BY t.turn_index ASC
	`, sessionID)
	if err == nil {
		for rows.Next() {
			var transcript string
			var raw []byte
			if rows.Scan(&transcript, &raw) != nil {
				continue
			}
			transcript = strings.TrimSpace(transcript)
			if transcript != "" {
				transcripts = append(transcripts, transcript)
			}
			var evaluation map[string]any
			if json.Unmarshal(raw, &evaluation) == nil {
				for _, item := range coachMistakeItems(evaluation["diagnosedMistakes"]) {
					if correction := jsonStringField(item, "correction"); correction != "" {
						corrections = append(corrections, correction)
					}
				}
			}
		}
		rows.Close()
	}

	allText := strings.ToLower(strings.Join(transcripts, " "))
	wordCount := 0
	for _, transcript := range transcripts {
		wordCount += len(strings.Fields(transcript))
	}
	hasCompleteSentence := false
	for _, transcript := range transcripts {
		if len(strings.Fields(transcript)) >= 6 {
			hasCompleteSentence = true
			break
		}
	}
	var repairPasses int
	_ = tx.QueryRow(`SELECT COUNT(*) FROM coach_repairs WHERE session_id = $1 AND passed = TRUE`, sessionID).Scan(&repairPasses)
	repairPassed := repairPasses > 0
	targetWordUsed := false
	for _, word := range mission.TargetWords {
		if strings.TrimSpace(word) != "" && strings.Contains(allText, strings.ToLower(strings.TrimSpace(word))) {
			targetWordUsed = true
			break
		}
	}
	correctedPatternUsed := false
	for _, correction := range corrections {
		if len(strings.Fields(correction)) >= 2 && strings.Contains(allText, strings.ToLower(strings.TrimSpace(correction))) {
			correctedPatternUsed = true
			break
		}
	}
	hasSupportingDetail := strings.Contains(allText, "for example") ||
		strings.Contains(allText, "for instance") ||
		strings.Contains(allText, "because") ||
		strings.Contains(allText, "since") ||
		strings.Contains(allText, "such as") ||
		wordCount >= 12
	hasFollowUpQuestion := strings.Contains(allText, "?") ||
		strings.Contains(allText, "what do you") ||
		strings.Contains(allText, "how do you") ||
		strings.Contains(allText, "have you") ||
		strings.Contains(allText, "do you") ||
		strings.Contains(allText, "would you")

	criteria := make([]map[string]any, 0, len(mission.SuccessCriteria))
	metCount := 0
	for _, criterion := range mission.SuccessCriteria {
		lowerCriterion := strings.ToLower(strings.TrimSpace(criterion))
		met := false
		switch {
		case strings.Contains(lowerCriterion, "repair") || strings.Contains(lowerCriterion, "sửa") || strings.Contains(lowerCriterion, "highlighted"):
			met = repairPassed
		case strings.Contains(lowerCriterion, "target word") || strings.Contains(lowerCriterion, "target vocabulary") || strings.Contains(lowerCriterion, "từ mục tiêu"):
			met = targetWordUsed
		case strings.Contains(lowerCriterion, "example") || strings.Contains(lowerCriterion, "detail") || strings.Contains(lowerCriterion, "supporting") || strings.Contains(lowerCriterion, "chi tiết") || strings.Contains(lowerCriterion, "ví dụ"):
			met = hasSupportingDetail
		case strings.Contains(lowerCriterion, "corrected pattern") || strings.Contains(lowerCriterion, "use the corrected") || strings.Contains(lowerCriterion, "đúng mẫu") || strings.Contains(lowerCriterion, "áp dụng"):
			met = correctedPatternUsed || repairPassed
		case strings.Contains(lowerCriterion, "follow-up") || strings.Contains(lowerCriterion, "thoughtful question") || strings.Contains(lowerCriterion, "natural question") || strings.Contains(lowerCriterion, "hỏi lại") || strings.Contains(lowerCriterion, "câu hỏi"):
			met = hasFollowUpQuestion
		case strings.Contains(lowerCriterion, "complete sentence") || strings.Contains(lowerCriterion, "natural") || strings.Contains(lowerCriterion, "câu hoàn chỉnh") || strings.Contains(lowerCriterion, "tự nhiên"):
			met = hasCompleteSentence
		default:
			met = len(transcripts) > 0 && hasCompleteSentence
		}
		if met {
			metCount++
		}
		criteria = append(criteria, map[string]any{"criterion": criterion, "met": met})
	}

	status := "partial"
	if len(criteria) == 0 {
		status = "not_started"
	} else if metCount == len(criteria) {
		status = "met"
	} else if len(transcripts) == 0 {
		status = "not_started"
	}
	nextAction := "Speak one more complete answer with a concrete supporting detail."
	nextActionVi := "Nói thêm một câu hoàn chỉnh có kèm một chi tiết cụ thể."
	if !hasCompleteSentence {
		nextAction = "Say one complete sentence of at least six words."
		nextActionVi = "Nói một câu hoàn chỉnh có ít nhất sáu từ."
	} else if !hasSupportingDetail {
		nextAction = "Add one reason or real example to make the answer more useful."
		nextActionVi = "Thêm một lý do hoặc ví dụ thật để câu trả lời rõ hơn."
	} else if !targetWordUsed && len(mission.TargetWords) > 0 {
		nextAction = fmt.Sprintf("Reuse one target word: %s.", mission.TargetWords[0])
		nextActionVi = fmt.Sprintf("Dùng lại một từ mục tiêu: %s.", mission.TargetWords[0])
	} else if !repairPassed && len(mission.SuccessCriteria) > 0 {
		nextAction = "Retry the highlighted sentence once so the correction becomes automatic."
		nextActionVi = "Nói lại câu được đánh dấu một lần để ghi nhớ cách sửa."
	} else if status == "met" {
		nextAction = "Keep the same pattern in your next short speaking session."
		nextActionVi = "Giữ lại mẫu câu này trong buổi luyện nói ngắn tiếp theo."
	}

	return map[string]any{
		"status":       status,
		"metCount":     metCount,
		"total":        len(criteria),
		"criteria":     criteria,
		"repairPasses": repairPasses,
		"nextAction":   nextAction,
		"nextActionVi": nextActionVi,
	}
}

func firstNonEmpty(values ...string) string {
	for _, value := range values {
		if strings.TrimSpace(value) != "" {
			return strings.TrimSpace(value)
		}
	}
	return ""
}

func jsonStringField(values map[string]any, key string) string {
	value, _ := values[key].(string)
	return strings.TrimSpace(value)
}

func jsonIntField(values map[string]any, key string) int {
	value := values[key]
	switch typed := value.(type) {
	case int:
		return typed
	case int64:
		return int(typed)
	case float64:
		return int(math.Round(typed))
	case json.Number:
		parsed, _ := typed.Int64()
		return int(parsed)
	}
	return 0
}

func jsonFloatField(values map[string]any, key string) float64 {
	value := values[key]
	switch typed := value.(type) {
	case float64:
		return typed
	case float32:
		return float64(typed)
	case int:
		return float64(typed)
	}
	return 0
}

func coachMistakeItems(raw any) []map[string]any {
	items := []map[string]any{}
	switch values := raw.(type) {
	case []any:
		for _, value := range values {
			if item, ok := value.(map[string]any); ok {
				items = append(items, item)
			}
		}
	case []CategorizedMistake:
		for _, value := range values {
			items = append(items, map[string]any{
				"original":   value.Original,
				"correction": value.Correction,
				"category":   value.Category,
				"reason":     value.Reason,
			})
		}
	}
	return items
}

func recordCoachMistakeTx(tx *sql.Tx, userID string, mission *coachMissionRecord, transcript string, item map[string]any, confidence float64) error {
	original := jsonStringField(item, "original")
	correction := jsonStringField(item, "correction")
	reason := jsonStringField(item, "reason")
	category := jsonStringField(item, "category")
	if original == "" || correction == "" {
		return nil
	}
	if category == "" {
		category = "grammar"
	}
	skill := mission.TargetSkill
	if skill == "" {
		skill = "grammar"
	}
	conceptID := deriveMistakeConcept(category, original, correction, mission.Title)
	var mistakeID, occurrence int
	err := tx.QueryRow(`SELECT id, COALESCE(occurrence_count, 1) FROM user_mistakes WHERE user_id = $1 AND concept_id = $2 AND is_resolved = FALSE ORDER BY last_seen_at DESC NULLS LAST LIMIT 1`, userID, conceptID).Scan(&mistakeID, &occurrence)
	if err == nil {
		_, err = tx.Exec(`UPDATE user_mistakes SET occurrence_count = $1, last_seen_at = NOW(), wrong_answer = $2, correct_answer = $3, quick_rule = $4, source = 'speaking', skill = $5, severity = 'medium', confidence = CASE WHEN $6::real > 0 THEN $6::real ELSE confidence END, mastery_status = 'open' WHERE id = $7 AND user_id = $8`, occurrence+1, original, correction, reason, skill, confidence, mistakeID, userID)
		return err
	}
	if err != sql.ErrNoRows {
		return err
	}
	_, err = tx.Exec(`
		INSERT INTO user_mistakes (user_id, category, topic_id, topic_title, question_text, wrong_answer, correct_answer, quick_rule, similar_example, concept_id, occurrence_count, last_seen_at, is_resolved, created_at, source, skill, severity, confidence, mastery_status)
		VALUES ($1, $2, 'coach', $3, $4, $5, $6, $7, $8, $9, 1, NOW(), FALSE, NOW(), 'speaking', $10, 'medium', NULLIF($11::real, 0), 'open')
	`, userID, category, mission.Title, transcript, original, correction, reason, mission.Scenario, conceptID, skill, confidence)
	return err
}

func coachRepairScore(target, submitted string) int {
	normalize := func(value string) []string {
		value = strings.ToLower(strings.TrimSpace(value))
		value = strings.NewReplacer(".", "", ",", "", "!", "", "?", "", "'", "", "\"", "").Replace(value)
		return strings.Fields(value)
	}
	targetWords := normalize(target)
	submittedWords := normalize(submitted)
	if len(targetWords) == 0 || len(submittedWords) == 0 {
		return 0
	}
	if strings.Join(targetWords, " ") == strings.Join(submittedWords, " ") {
		return 100
	}
	matched := 0
	for _, word := range targetWords {
		for _, candidate := range submittedWords {
			if word == candidate {
				matched++
				break
			}
		}
	}
	score := int(math.Round(float64(matched) / float64(len(targetWords)) * 100))
	if score > 100 {
		return 100
	}
	return score
}
