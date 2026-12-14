package api

import (
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"strings"
)

func (s *Server) registerAIRoutes(mux *http.ServeMux) {
	// 12. AI Error Diagnosis & Mistake Analysis
	mux.HandleFunc("POST /api/ai/diagnose", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		var req struct {
			Question      string `json:"question"`
			ChosenAnswer  string `json:"chosenAnswer"`
			CorrectAnswer string `json:"correctAnswer"`
			ContextRule   string `json:"contextRule"`
			Lang          string `json:"lang"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, `{"error":"Invalid payload"}`, http.StatusBadRequest)
			return
		}

		isVi := req.Lang != "en"
		if llmRes, err := callLLMDiagnose(req.Question, req.ChosenAnswer, req.CorrectAnswer, req.ContextRule, isVi); err == nil {
			json.NewEncoder(w).Encode(llmRes)
			return
		}
		json.NewEncoder(w).Encode(buildGrammarDiagnosis(req.Question, req.ChosenAnswer, req.CorrectAnswer, req.ContextRule, isVi))
	})

	// 13. AI Step-by-Step Question Guidance
	mux.HandleFunc("POST /api/ai/hint", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		var req struct {
			Question string   `json:"question"`
			Options  []string `json:"options"`
			Formula  string   `json:"formula"`
			Lang     string   `json:"lang"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, `{"error":"Invalid payload"}`, http.StatusBadRequest)
			return
		}

		isVi := req.Lang != "en"
		if llmRes, err := callLLMHint(req.Question, req.Options, req.Formula, isVi); err == nil {
			json.NewEncoder(w).Encode(llmRes)
			return
		}

		step1 := "Quan sát từ đứng trước và sau chỗ trống để xác định từ loại cần điền."
		step2 := "Loại bỏ các đáp án sai thì hoặc không khớp số ít / số nhiều với chủ ngữ."
		tip := "Đọc ghép từng đáp án vào câu để kiểm tra độ tự nhiên."

		if !isVi {
			step1 = "Look right before and after the blank to identify the needed part of speech."
			step2 = "Cross out choices that conflict with the sentence tense or subject number."
			tip = "Read the completed sentence once to check if it sounds natural."
		}

		if req.Formula != "" {
			if isVi {
				tip = fmt.Sprintf("Công thức: %s", req.Formula)
			} else {
				tip = fmt.Sprintf("Pattern: %s", req.Formula)
			}
		}

		json.NewEncoder(w).Encode(map[string]any{
			"coreFocus":       step1,
			"eliminationClue": step2,
			"sentenceContext": req.Question,
			"helpfulTip":      tip,
		})
	})

	// 13b. AI Engine Status Endpoint (checks whether Gemini/Groq/OpenAI/Ollama is active)
	mux.HandleFunc("GET /api/ai/status", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(getAIProviderInfo())
	})

	// 14. AI Speaking Assessment & Multi-turn Coaching
	mux.HandleFunc("POST /api/ai/speaking", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		var req struct {
			UserId               string         `json:"userId"`
			Transcript           string         `json:"transcript"`
			TopicTitle           string         `json:"topicTitle"`
			StarterQuestion      string         `json:"starterQuestion"`
			TargetWords          []string       `json:"targetWords"`
			History              []SpeakingTurn `json:"history"`
			TurnIndex            int            `json:"turnIndex"`
			Lang                 string         `json:"lang"`
			UserLevel            string         `json:"userLevel"`
			LevelMode            string         `json:"levelMode"`
			PreviousDetectedCefr string         `json:"previousDetectedCefr"`
			TeachingMode         string         `json:"teachingMode"`
			TaskType             string         `json:"taskType"`
			Scenario             string         `json:"scenario"`
			CommunicationGoals   []string       `json:"communicationGoals"`
			SuccessCriteria      []string       `json:"successCriteria"`
			SupportPolicy        []string       `json:"supportPolicy"`
			InputMode            string         `json:"inputMode"`
			TranscriptConfidence float64        `json:"transcriptConfidence"`
			Persona              string         `json:"persona"`
			CorrectionStrictness string         `json:"correctionStrictness"`
			ReplyLength          string         `json:"replyLength"`
			AudioBase64          string         `json:"audioBase64"`
			AudioMimeType        string         `json:"audioMimeType"`
			DurationSeconds      float64        `json:"durationSeconds"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, `{"error":"Invalid payload"}`, http.StatusBadRequest)
			return
		}

		uid, authErr := requestedUserID(r.Header.Get("Authorization"), req.UserId)
		if authErr != nil {
			http.Error(w, `{"error":"Authenticated user does not match payload user"}`, http.StatusForbidden)
			return
		}
		weakSpots := []string{}
		if rows, err := s.db.Query(`
			SELECT COALESCE(correct_answer, ''), COALESCE(quick_rule, '')
			FROM user_mistakes
			WHERE user_id = $1 AND is_resolved = FALSE
			ORDER BY created_at DESC LIMIT 3
		`, uid); err == nil {
			for rows.Next() {
				var ca, qr string
				if rows.Scan(&ca, &qr) == nil && ca != "" {
					weakSpots = append(weakSpots, ca)
				}
			}
			rows.Close()
		}
		srsTargets := []string{}
		if rows, err := s.db.Query(`
			SELECT word FROM user_srs_cards
			WHERE user_id = $1
			ORDER BY COALESCE(due_at, NOW()) ASC LIMIT 3
		`, uid); err == nil {
			for rows.Next() {
				var wText string
				if rows.Scan(&wText) == nil && wText != "" {
					srsTargets = append(srsTargets, wText)
				}
			}
			rows.Close()
		}

		inputMode := strings.TrimSpace(req.InputMode)
		if inputMode == "" {
			inputMode = "text"
		}
		if strings.TrimSpace(req.AudioBase64) != "" {
			inputMode = "voice"
		}
		opts := SpeakingCoachOptions{
			UserLevel:            req.UserLevel,
			LevelMode:            req.LevelMode,
			PreviousDetectedCefr: req.PreviousDetectedCefr,
			TeachingMode:         req.TeachingMode,
			TaskType:             req.TaskType,
			Scenario:             req.Scenario,
			CommunicationGoals:   req.CommunicationGoals,
			SuccessCriteria:      req.SuccessCriteria,
			SupportPolicy:        req.SupportPolicy,
			InputMode:            inputMode,
			TranscriptConfidence: req.TranscriptConfidence,
			TurnIndex:            req.TurnIndex,
			Persona:              req.Persona,
			CorrectionStrictness: req.CorrectionStrictness,
			ReplyLength:          req.ReplyLength,
			AudioBase64:          req.AudioBase64,
			AudioMimeType:        req.AudioMimeType,
			DurationSeconds:      req.DurationSeconds,
			KnownWeakSpots:       weakSpots,
			TargetSrsWords:       srsTargets,
		}
		isVi := req.Lang != "en"
		if llmRes, err := callLLMSpeakingEvaluation(req.Transcript, req.TopicTitle, req.StarterQuestion, req.TargetWords, req.History, opts, isVi); err == nil {
			json.NewEncoder(w).Encode(llmRes)
			return
		} else {
			log.Printf("ℹ️ AI Speaking fallback to built-in coach: %s\n", redactAIError(err))
		}
		fallback := evaluateSpeakingTranscript(req.Transcript, req.TopicTitle, req.TargetWords, req.History, req.TurnIndex, opts, isVi)
		if detectAIProvider().Configured {
			fallback["fallbackReason"] = "external_provider_unavailable"
		} else {
			fallback["fallbackReason"] = "no_external_provider"
		}
		json.NewEncoder(w).Encode(fallback)
	})

	// 14b. Vietnamese-to-English Speaking Assist ("Bí từ? Hỏi cách nói")
	mux.HandleFunc("POST /api/ai/translate-assist", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		var req struct {
			VietnameseText string `json:"vietnameseText"`
			TopicTitle     string `json:"topicTitle"`
			UserLevel      string `json:"userLevel"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil || strings.TrimSpace(req.VietnameseText) == "" {
			http.Error(w, `{"error":"Invalid payload"}`, http.StatusBadRequest)
			return
		}
		if llmRes, err := callLLMTranslateAssist(req.VietnameseText, req.TopicTitle, req.UserLevel); err == nil {
			json.NewEncoder(w).Encode(llmRes)
			return
		}
		json.NewEncoder(w).Encode(buildTranslateAssist(s.db, req.VietnameseText, req.TopicTitle, req.UserLevel))
	})

	// 14b-tts. Neural Gemini Text-to-Speech WAV Endpoint
	mux.HandleFunc("POST /api/ai/tts", func(w http.ResponseWriter, r *http.Request) {
		var req struct {
			Text  string `json:"text"`
			Voice string `json:"voice"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil || strings.TrimSpace(req.Text) == "" {
			http.Error(w, `{"error":"Invalid TTS payload"}`, http.StatusBadRequest)
			return
		}
		wavBytes, err := callGeminiTTS(req.Text, req.Voice)
		if err != nil {
			http.Error(w, fmt.Sprintf(`{"error":%q}`, redactAIError(err)), http.StatusServiceUnavailable)
			return
		}
		w.Header().Set("Content-Type", "audio/wav")
		w.Header().Set("Cache-Control", "public, max-age=3600")
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write(wavBytes)
	})
}
