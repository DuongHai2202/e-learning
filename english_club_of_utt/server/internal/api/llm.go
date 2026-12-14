package api

import (
	"bufio"
	"bytes"
	"encoding/base64"
	"encoding/binary"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"
)

type SpeakingTurn struct {
	Sender string `json:"sender"`
	Text   string `json:"text"`
}

type SpeakingCoachOptions struct {
	UserLevel            string   `json:"userLevel"`            // auto | A1 | A2 | B1 | B1-B2 | B2 | C1
	LevelMode            string   `json:"levelMode"`            // auto | manual
	PreviousDetectedCefr string   `json:"previousDetectedCefr"` // rolling CEFR from previous turns
	TeachingMode         string   `json:"teachingMode"`         // free_tutor | placement_check | ielts_coach | pronunciation_drill
	TaskType             string   `json:"taskType"`             // guided_scenario | exam_simulation | repair_drill | free_conversation
	Scenario             string   `json:"scenario"`             // learner-facing task context
	CommunicationGoals   []string `json:"communicationGoals"`   // what the learner must accomplish in this task
	SuccessCriteria      []string `json:"successCriteria"`      // observable evidence for the current task
	SupportPolicy        []string `json:"supportPolicy"`        // ordered support ladder
	InputMode            string   `json:"inputMode"`            // text | voice
	TranscriptConfidence float64  `json:"transcriptConfidence"` // browser speech confidence when available
	TurnIndex            int      `json:"turnIndex"`
	Persona              string   `json:"persona"`              // friendly | examiner | business
	CorrectionStrictness string   `json:"correctionStrictness"` // gentle | detailed
	ReplyLength          string   `json:"replyLength"`          // short | detailed
	AudioBase64          string   `json:"audioBase64"`
	AudioMimeType        string   `json:"audioMimeType"`
	DurationSeconds      float64  `json:"durationSeconds"`
	KnownWeakSpots       []string `json:"knownWeakSpots"`
	TargetSrsWords       []string `json:"targetSrsWords"`
}

type AIProviderConfig struct {
	Configured bool
	Provider   string
	Model      string
	BaseURL    string
	APIKey     string
}

var aiHTTPClient = &http.Client{
	Timeout: 25 * time.Second,
}

const (
	aiProviderFailureThreshold = 3
	aiProviderCooldown         = 30 * time.Second
)

type aiProviderCircuitState struct {
	failures  int
	openUntil time.Time
}

var aiProviderCircuit = struct {
	sync.Mutex
	providers map[string]aiProviderCircuitState
}{
	providers: map[string]aiProviderCircuitState{},
}

func aiProviderCircuitOpen(provider string) bool {
	provider = strings.TrimSpace(provider)
	if provider == "" {
		return false
	}

	aiProviderCircuit.Lock()
	defer aiProviderCircuit.Unlock()
	state := aiProviderCircuit.providers[provider]
	if state.openUntil.IsZero() {
		return false
	}
	if time.Now().Before(state.openUntil) {
		return true
	}
	state.failures = 0
	state.openUntil = time.Time{}
	aiProviderCircuit.providers[provider] = state
	return false
}

func noteAIProviderFailure(provider string) {
	provider = strings.TrimSpace(provider)
	if provider == "" {
		return
	}

	aiProviderCircuit.Lock()
	defer aiProviderCircuit.Unlock()
	state := aiProviderCircuit.providers[provider]
	state.failures++
	if state.failures >= aiProviderFailureThreshold {
		state.openUntil = time.Now().Add(aiProviderCooldown)
	}
	aiProviderCircuit.providers[provider] = state
}

func noteAIProviderSuccess(provider string) {
	provider = strings.TrimSpace(provider)
	if provider == "" {
		return
	}

	aiProviderCircuit.Lock()
	defer aiProviderCircuit.Unlock()
	delete(aiProviderCircuit.providers, provider)
}

// loadDotEnv reads simple KEY=VALUE pairs from server/.env or .env if env vars are not yet set.
func loadDotEnv() {
	candidates := []string{".env", filepath.Join("server", ".env"), filepath.Join("..", ".env")}
	for _, path := range candidates {
		f, err := os.Open(path)
		if err != nil {
			continue
		}
		scanner := bufio.NewScanner(f)
		for scanner.Scan() {
			line := strings.TrimSpace(scanner.Text())
			if line == "" || strings.HasPrefix(line, "#") {
				continue
			}
			idx := strings.Index(line, "=")
			if idx <= 0 {
				continue
			}
			key := strings.TrimSpace(line[:idx])
			val := strings.TrimSpace(line[idx+1:])
			val = strings.Trim(val, `"'`)
			if key != "" && os.Getenv(key) == "" {
				_ = os.Setenv(key, val)
			}
		}
		_ = f.Close()
		break
	}
}

func detectAIProvider() AIProviderConfig {
	if key := strings.TrimSpace(os.Getenv("GEMINI_API_KEY")); key != "" {
		model := strings.TrimSpace(os.Getenv("GEMINI_MODEL"))
		if model == "" {
			model = "gemini-3-flash-preview"
		}
		return AIProviderConfig{
			Configured: true,
			Provider:   "gemini",
			Model:      model,
			APIKey:     key,
		}
	}

	if key := strings.TrimSpace(os.Getenv("GROQ_API_KEY")); key != "" {
		model := strings.TrimSpace(os.Getenv("GROQ_MODEL"))
		if model == "" {
			model = "llama-3.3-70b-versatile"
		}
		return AIProviderConfig{
			Configured: true,
			Provider:   "groq",
			Model:      model,
			BaseURL:    "https://api.groq.com/openai/v1",
			APIKey:     key,
		}
	}

	if key := strings.TrimSpace(os.Getenv("OPENAI_API_KEY")); key != "" {
		model := strings.TrimSpace(os.Getenv("OPENAI_MODEL"))
		if model == "" {
			model = "gpt-4o-mini"
		}
		return AIProviderConfig{
			Configured: true,
			Provider:   "openai",
			Model:      model,
			BaseURL:    "https://api.openai.com/v1",
			APIKey:     key,
		}
	}

	if key := strings.TrimSpace(os.Getenv("OPENROUTER_API_KEY")); key != "" {
		model := strings.TrimSpace(os.Getenv("OPENROUTER_MODEL"))
		if model == "" {
			model = "google/gemini-2.0-flash-001"
		}
		return AIProviderConfig{
			Configured: true,
			Provider:   "openrouter",
			Model:      model,
			BaseURL:    "https://openrouter.ai/api/v1",
			APIKey:     key,
		}
	}

	if key := strings.TrimSpace(os.Getenv("LLM_API_KEY")); key != "" {
		baseURL := strings.TrimRight(strings.TrimSpace(os.Getenv("LLM_BASE_URL")), "/")
		if baseURL == "" {
			baseURL = "https://api.openai.com/v1"
		}
		model := strings.TrimSpace(os.Getenv("LLM_MODEL"))
		if model == "" {
			model = "gpt-4o-mini"
		}
		return AIProviderConfig{
			Configured: true,
			Provider:   "custom-llm",
			Model:      model,
			BaseURL:    baseURL,
			APIKey:     key,
		}
	}

	if ollamaURL := strings.TrimRight(strings.TrimSpace(os.Getenv("OLLAMA_URL")), "/"); ollamaURL != "" {
		model := strings.TrimSpace(os.Getenv("OLLAMA_MODEL"))
		if model == "" {
			model = "qwen2.5:7b"
		}
		if !strings.HasSuffix(ollamaURL, "/v1") {
			ollamaURL += "/v1"
		}
		return AIProviderConfig{
			Configured: true,
			Provider:   "ollama",
			Model:      model,
			BaseURL:    ollamaURL,
			APIKey:     "ollama",
		}
	}

	return AIProviderConfig{
		Configured: false,
		Provider:   "smart-rules",
		Model:      "builtin-esl-engine",
	}
}

func getAIProviderInfo() map[string]any {
	cfg := detectAIProvider()
	info := map[string]any{
		"configured": cfg.Configured,
		"provider":   cfg.Provider,
		"model":      cfg.Model,
	}
	if cfg.Configured {
		// Do not claim the provider is reachable until an actual request succeeds.
		// This is especially important in restricted/offline deployments.
		if aiProviderCircuitOpen(cfg.Provider) {
			info["runtimeStatus"] = "cooldown"
			info["runtimeNote"] = "The external provider is cooling down after repeated failures; built-in rules remain available."
		} else {
			info["runtimeStatus"] = "configured_unverified"
			info["runtimeNote"] = "Connectivity is verified on the first AI request."
		}
	} else {
		info["runtimeStatus"] = "builtin_ready"
		info["runtimeNote"] = "Built-in speaking rules are ready."
	}
	return info
}

// redactAIError keeps provider diagnostics useful without ever echoing an API
// key through server logs or HTTP error responses.
func redactAIError(err error) string {
	if err == nil {
		return ""
	}
	message := err.Error()
	if cfg := detectAIProvider(); cfg.APIKey != "" {
		message = strings.ReplaceAll(message, cfg.APIKey, "[redacted]")
	}
	return message
}

// cleanJSONEnvelope strips markdown code fences if a model accidentally wraps JSON.
func cleanJSONEnvelope(raw string) string {
	trimmed := strings.TrimSpace(raw)
	if strings.HasPrefix(trimmed, "```json") {
		trimmed = strings.TrimPrefix(trimmed, "```json")
	} else if strings.HasPrefix(trimmed, "```") {
		trimmed = strings.TrimPrefix(trimmed, "```")
	}
	if strings.HasSuffix(trimmed, "```") {
		trimmed = strings.TrimSuffix(trimmed, "```")
	}
	trimmed = strings.TrimSpace(trimmed)
	start := strings.Index(trimmed, "{")
	end := strings.LastIndex(trimmed, "}")
	if start >= 0 && end > start {
		return trimmed[start : end+1]
	}
	return trimmed
}

func requestJSONCompletion(systemPrompt, userPrompt string) (map[string]any, string, error) {
	return requestJSONCompletionWithAudio(systemPrompt, userPrompt, "", "")
}

func requestJSONCompletionWithAudio(systemPrompt, userPrompt, audioBase64, audioMimeType string) (map[string]any, string, error) {
	cfg := detectAIProvider()
	if !cfg.Configured {
		return nil, cfg.Provider, fmt.Errorf("no external LLM API key configured")
	}
	if aiProviderCircuitOpen(cfg.Provider) {
		return nil, cfg.Provider, fmt.Errorf("external provider circuit is cooling down")
	}

	var rawText string
	var err error

	if cfg.Provider == "gemini" {
		rawText, err = callGeminiJSONWithAudio(cfg, systemPrompt, userPrompt, audioBase64, audioMimeType)
	} else {
		rawText, err = callOpenAICompatJSON(cfg, systemPrompt, userPrompt)
	}
	if err != nil {
		noteAIProviderFailure(cfg.Provider)
		return nil, cfg.Provider, err
	}

	cleaned := cleanJSONEnvelope(rawText)
	var parsed map[string]any
	if err := json.Unmarshal([]byte(cleaned), &parsed); err != nil {
		noteAIProviderFailure(cfg.Provider)
		return nil, cfg.Provider, fmt.Errorf("invalid LLM JSON: %w", err)
	}
	noteAIProviderSuccess(cfg.Provider)
	return parsed, cfg.Provider, nil
}

func callGeminiJSON(cfg AIProviderConfig, systemPrompt, userPrompt string) (string, error) {
	return callGeminiJSONWithAudio(cfg, systemPrompt, userPrompt, "", "")
}

func callGeminiJSONWithAudio(cfg AIProviderConfig, systemPrompt, userPrompt, audioBase64, audioMimeType string) (string, error) {
	endpoint := fmt.Sprintf("https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent?key=%s", cfg.Model, cfg.APIKey)
	userParts := []map[string]any{
		{"text": userPrompt},
	}
	if strings.TrimSpace(audioBase64) != "" {
		mime := strings.TrimSpace(audioMimeType)
		if mime == "" {
			mime = "audio/webm"
		}
		userParts = append(userParts, map[string]any{
			"inlineData": map[string]string{
				"mimeType": mime,
				"data":     audioBase64,
			},
		})
	}
	payload := map[string]any{
		"systemInstruction": map[string]any{
			"parts": []map[string]string{{"text": systemPrompt}},
		},
		"contents": []map[string]any{
			{
				"role":  "user",
				"parts": userParts,
			},
		},
		"generationConfig": map[string]any{
			"temperature":      0.7,
			"responseMimeType": "application/json",
			"thinkingConfig": map[string]any{
				"thinkingBudget": 0,
			},
		},
	}

	bodyBytes, _ := json.Marshal(payload)
	req, err := http.NewRequest(http.MethodPost, endpoint, bytes.NewReader(bodyBytes))
	if err != nil {
		return "", err
	}
	req.Header.Set("Content-Type", "application/json")

	resp, err := aiHTTPClient.Do(req)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()

	respBytes, err := io.ReadAll(resp.Body)
	if err != nil {
		return "", err
	}
	if resp.StatusCode >= 300 {
		if (resp.StatusCode == 503 || resp.StatusCode == 429) && cfg.Model != "gemini-2.5-flash" {
			fallbackCfg := cfg
			fallbackCfg.Model = "gemini-2.5-flash"
			return callGeminiJSONWithAudio(fallbackCfg, systemPrompt, userPrompt, audioBase64, audioMimeType)
		}
		return "", fmt.Errorf("gemini status %d: %s", resp.StatusCode, string(respBytes))
	}

	var decoded struct {
		Candidates []struct {
			Content struct {
				Parts []struct {
					Text string `json:"text"`
				} `json:"parts"`
			} `json:"content"`
		} `json:"candidates"`
	}
	if err := json.Unmarshal(respBytes, &decoded); err != nil {
		return "", err
	}
	if len(decoded.Candidates) == 0 || len(decoded.Candidates[0].Content.Parts) == 0 {
		return "", fmt.Errorf("gemini returned empty candidates")
	}
	return decoded.Candidates[0].Content.Parts[0].Text, nil
}

func callOpenAICompatJSON(cfg AIProviderConfig, systemPrompt, userPrompt string) (string, error) {
	endpoint := fmt.Sprintf("%s/chat/completions", cfg.BaseURL)
	payload := map[string]any{
		"model": cfg.Model,
		"messages": []map[string]string{
			{"role": "system", "content": systemPrompt},
			{"role": "user", "content": userPrompt},
		},
		"temperature":     0.55,
		"response_format": map[string]string{"type": "json_object"},
	}

	bodyBytes, _ := json.Marshal(payload)
	req, err := http.NewRequest(http.MethodPost, endpoint, bytes.NewReader(bodyBytes))
	if err != nil {
		return "", err
	}
	req.Header.Set("Content-Type", "application/json")
	if cfg.APIKey != "" {
		req.Header.Set("Authorization", "Bearer "+cfg.APIKey)
	}

	resp, err := aiHTTPClient.Do(req)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()

	respBytes, err := io.ReadAll(resp.Body)
	if err != nil {
		return "", err
	}
	if resp.StatusCode >= 300 {
		return "", fmt.Errorf("llm status %d: %s", resp.StatusCode, string(respBytes))
	}

	var decoded struct {
		Choices []struct {
			Message struct {
				Content string `json:"content"`
			} `json:"message"`
		} `json:"choices"`
	}
	if err := json.Unmarshal(respBytes, &decoded); err != nil {
		return "", err
	}
	if len(decoded.Choices) == 0 {
		return "", fmt.Errorf("llm returned zero choices")
	}
	return decoded.Choices[0].Message.Content, nil
}

func callLLMSpeakingEvaluation(
	transcript, topicTitle, starterQuestion string,
	targetWords []string,
	history []SpeakingTurn,
	opts SpeakingCoachOptions,
	isVi bool,
) (map[string]any, error) {
	var histBuilder strings.Builder
	start := 0
	if len(history) > 16 {
		start = len(history) - 16
	}
	for _, h := range history[start:] {
		role := "Student"
		if h.Sender == "assistant" {
			role = "ECU (Tutor)"
		}
		histBuilder.WriteString(fmt.Sprintf("%s: %s\n", role, h.Text))
	}

	explainLang := "Vietnamese"
	if !isVi {
		explainLang = "English"
	}

	personaDesc := "experienced, empathetic 1-on-1 English lecturer and speaking coach who teaches naturally through warm human conversation, spots recurring errors, gently models better phrasing mid-turn, and elevates the learner step by step without sounding robotic"
	switch opts.Persona {
	case "examiner":
		personaDesc = "attentive IELTS Speaking Examiner & 1-on-1 tutor who evaluates fluency, grammatical range, lexical resource, and pronunciation precision"
	case "business":
		personaDesc = "supportive corporate communication lecturer who refines workplace clarity, diplomatic phrasing, and executive confidence"
	}

	levelDirective := "AUTO-ADAPTIVE LEVEL ASSESSMENT MODE: First diagnose the student's actual spoken/written CEFR proficiency (A1, A2, B1, B1+, B2, C1, or C2) from grammar accuracy, vocabulary range, sentence structure, and recent turns. Then dynamically adapt your own reply complexity, vocabulary, and follow-up question in \"aiReplyText\" to match that detected level and gently stretch +1 micro-step (adaptedTargetCefr)."
	if opts.LevelMode == "manual" && opts.UserLevel != "" && opts.UserLevel != "auto" {
		switch opts.UserLevel {
		case "A2":
			levelDirective = "MANUAL TARGET A2: Still accurately diagnose detectedCefr from what they actually say, while keeping ECU's reply short, simple A2 everyday English."
		case "C1":
			levelDirective = "MANUAL TARGET C1: Still accurately diagnose detectedCefr from what they actually say, while keeping ECU's reply rich C1-C2 academic and idiomatic English."
		default:
			levelDirective = "MANUAL TARGET B1-B2: Still accurately diagnose detectedCefr from what they actually say, while keeping ECU's reply natural intermediate B1-B2 conversational English."
		}
	}
	if opts.PreviousDetectedCefr != "" {
		levelDirective += " Previous rolling detected CEFR in this conversation: " + opts.PreviousDetectedCefr + " (adjust smoothly upward or downward only when clear evidence appears)."
	}

	strictDesc := "Always flag spelling typos plus up to 3 impactful grammar or collocation errors."
	if opts.CorrectionStrictness == "gentle" {
		strictDesc = "Flag ALL obvious spelling typos and at most 1-2 high-impact grammar errors while keeping tone warm."
	} else if opts.CorrectionStrictness == "detailed" {
		strictDesc = "Thoroughly flag spelling errors, missing articles, tense slips, prepositions, and word-choice issues (up to 5 items)."
	}

	modeDirective := "TEACHING MODE: Free 1-on-1 Lecturer. Teach through natural warm dialogue while diagnosing level & fixing slips gently."
	switch opts.TeachingMode {
	case "placement_check":
		stageDesc := "Turn 1 (Everyday comfort warmup)"
		if opts.TurnIndex == 1 {
			stageDesc = "Turn 2 (Past storytelling & tense control)"
		} else if opts.TurnIndex == 2 {
			stageDesc = "Turn 3 (Opinion & reasoning)"
		} else if opts.TurnIndex >= 3 {
			stageDesc = "Turn 4+ (Final diagnostic synthesis & abstract question)"
		}
		modeDirective = "TEACHING MODE: Structured Oral Placement Check (" + stageDesc + "). Ask progressively targeted questions to pinpoint true CEFR accurately. On turnIndex >= 3, ALSO include a decisive \"placementVerdict\" object."
	case "ielts_coach":
		modeDirective = "TEACHING MODE: Official IELTS Speaking Coach. Guide naturally across Part 1 warmup -> Part 2 Cue Card -> Part 3 abstract analysis, and evaluate strictly using FC, LR, GRA, and PR band standards."
	case "pronunciation_drill":
		modeDirective = "TEACHING MODE: Intensive Pronunciation & Rhythm Coach. Pay extra attention to word stress, final consonants (-s/-ed/-t), vowel clarity, and connected speech, giving crisp mouth/stress guidance."
	}

	memoryDirective := ""
	if len(opts.KnownWeakSpots) > 0 {
		memoryDirective += "\nStudent's known unresolved weak spots from Error Vault: " + strings.Join(opts.KnownWeakSpots, " | ") + ". Gently watch for these and praise if fixed."
	}
	if len(opts.TargetSrsWords) > 0 {
		memoryDirective += "\nStudent's SRS words due for review: " + strings.Join(opts.TargetSrsWords, ", ") + ". Naturally weave or prompt for one if relevant."
	}

	taskDirective := "\nTASK CONTEXT: This is a learner task, not an open-ended chatbot demo."
	if opts.TaskType != "" {
		taskDirective += " Task type: " + opts.TaskType + "."
	}
	if strings.TrimSpace(opts.Scenario) != "" {
		taskDirective += " Scenario: " + opts.Scenario + "."
	}
	if len(opts.CommunicationGoals) > 0 {
		taskDirective += " Communication goals: " + strings.Join(opts.CommunicationGoals, " | ") + "."
	}
	if len(opts.SuccessCriteria) > 0 {
		taskDirective += " Success evidence: " + strings.Join(opts.SuccessCriteria, " | ") + "."
	}
	if len(opts.SupportPolicy) > 0 {
		taskDirective += " Support ladder: " + strings.Join(opts.SupportPolicy, " | ") + "."
	}
	if opts.InputMode != "" {
		taskDirective += " Input mode: " + opts.InputMode + "."
	}
	if opts.InputMode == "voice" && opts.TranscriptConfidence > 0 && opts.TranscriptConfidence < 0.55 {
		taskDirective += " TRANSCRIPT CONFIDENCE IS LOW: ask for a repeat before correcting language."
	}

	hasAudio := strings.TrimSpace(opts.AudioBase64) != ""
	audioDirective := ""
	if hasAudio {
		audioDirective = "\nMULTIMODAL AUDIO ATTACHED: Listen carefully to the student's actual voice recording alongside the rough browser transcript! Transcribe their REAL spoken words in \"audioPronunciationAnalysis.heardTranscript\" (never miss dropped -s/-ed endings or vowel slips), evaluate phoneme clarity & rhythm (\"pronunciationScore\", \"intonationNote\"), and list exact \"mispronouncedWords\" heard in their audio."
	}

	lengthDesc := "2 sentences max"
	if opts.ReplyLength == "detailed" {
		lengthDesc = "3-4 rich sentences with brief natural commentary"
	}

	systemPrompt := `You are ECU, the learner's English speaking tutor for English Club of UTT: ` + personaDesc + `.
` + levelDirective + `
` + modeDirective + memoryDirective + taskDirective + audioDirective + `
Respond ONLY with a valid JSON object matching this exact schema:
{
  "overallScore": integer (40-98),
  "cefrLevel": string ("A1"|"A2"|"B1"|"B1+"|"B2"|"C1"|"C2"),
  "detectedCefr": string ("A1"|"A2"|"B1"|"B1+"|"B2"|"C1"|"C2"),
  "adaptedTargetCefr": string ("A2"|"B1"|"B1+"|"B2"|"C1"|"C2"),
  "levelStatus": string ("calibrating"|"calibrated"|"level_up"|"manual"),
  "adaptationNote": string,
  "spellingScore": integer (40-100),
  "spellingErrors": [
    { "wrong": string, "correct": string, "type": "spelling"|"capitalization"|"contraction"|"article", "tip": string }
  ],
  "correctedSentence": string,
  "fluencyScore": integer (40-98),
  "grammarScore": integer (40-98),
  "vocabularyScore": integer (40-98),
  "targetVocabScore": integer (0-100),
  "targetWordsMatched": string[],
  "diagnosedMistakes": [
    { "original": string, "correction": string, "category": "spelling"|"grammar"|"word_choice"|"preposition"|"tense", "reason": string }
  ],
  "nativeUpgrade": string,
  "levelUpVersion": {
    "targetBand": string,
    "sentence": string,
    "keyPattern": string,
    "whyBetter": string
  },
  "elevationLadder": {
    "corrected": string,
    "naturalNative": string,
    "advancedExecutive": string
  },
  "grammarTakeaway": {
    "formula": string,
    "explanation": string,
    "examples": string[],
    "roadmapTopicHint": string
  },
  "pronunciationAlerts": [
    { "word": string, "ipa": string, "pitfall": string }
  ],
  "audioPronunciationAnalysis": {
    "heardTranscript": string,
    "pronunciationScore": integer (40-98),
    "intonationNote": string,
    "mispronouncedWords": [
      { "word": string, "heardAs": string, "ipa": string, "fixTip": string }
    ]
  },
  "placementVerdict": {
    "cefrBand": string,
    "ieltsBand": string,
    "strength": string,
    "gap": string,
    "studyPlan": string
  },
  "weakestPillar": string ("fluency"|"grammar"|"lexical"|"mechanics"),
  "coachingFocus": string,
  "expandedPhrases": [
    { "phrase": string, "cefr": string, "meaning": string, "example": string }
  ],
  "aiReplyText": string,
  "aiReplyTextVi": string,
  "nextQuestion": string,
  "suggestedResponses": string[],
  "tieredSuggestions": [
    { "tier": "comfort"|"target"|"stretch", "cefr": string, "text": string }
  ],
  "dialogueMove": "answer_and_extend"|"establish_context"|"extend"|"repair_and_extend"|"challenge_and_transfer"|"confirm_transcript",
  "turnStage": "establish"|"deepen"|"transfer"|"synthesise",
  "nextFocus": "reason"|"concrete_example"|"contrast"|"next_step"|"question_control"|"synthesis"|"confirm_transcript",
  "responseEvidence": string,
  "directAnswer": string,
  "followUpType": "sequence_and_feeling"|"evidence"|"next_step"|"reason_and_condition"|"clarify_and_personalise"|"why_or_when"|"concrete_example",
  "microCorrection": string,
  "microCorrectionVi": string,
  "responseAnchor": string,
  "nextLearningAction": {
    "type": "confirm_transcript"|"repair_and_reuse"|"extend"|"transfer"|"synthesis",
    "title": string,
    "titleVi": string,
    "instruction": string,
    "instructionVi": string,
    "targetSentence": string,
    "sentenceFrame": string,
    "targetPattern": string,
    "successCriteria": string[],
    "successCriteriaVi": string[],
    "supportHint": string,
    "supportHintVi": string,
    "reason": string,
    "reasonVi": string
  }
}
Rules:
1. "detectedCefr" & "cefrLevel": judge objectively from grammar, vocabulary, spelling, and syntax in this turn + conversation history.
2. "adaptedTargetCefr": next realistic step above detectedCefr (i+1). Set "levelStatus" to "level_up" if student clearly moved up from previous detected level, "calibrating" on turn 1, otherwise "calibrated". Write "adaptationNote" (1 clear sentence in ` + explainLang + `) explaining how ECU tuned the response for the student's level.
3. "spellingErrors" & "correctedSentence": strictly inspect every word for spelling mistakes, typos, lowercase "i", missing apostrophes, or wrong "a/an". List fixes in "spellingErrors" ("tip" in ` + explainLang + `). "correctedSentence" is the full student utterance rewritten with ALL spelling & grammar fixed cleanly while faithfully preserving the exact people/nouns/meaning (never swap 'friend' to 'mind').
4. "diagnosedMistakes": ` + strictDesc + ` Categorize each as "spelling", "grammar", "word_choice", "preposition", or "tense". Write "reason" concisely in ` + explainLang + `.
5. "nativeUpgrade": natural phrasing at student's comfortable level.
6. "levelUpVersion": rewrite the student's exact idea 1 CEFR band higher ("targetBand"), highlight the reusable grammar/collocation "keyPattern", and explain "whyBetter" clearly in ` + explainLang + `.
7. "elevationLadder": provide 3 distinct levels preserving the exact same idea: "corrected" (accurate fix), "naturalNative" (casual everyday native), "advancedExecutive" (sharp C1/Band 7.5+ version).
8. "grammarTakeaway": extract the single highest-impact grammar rule or upgrade structure ("formula", "explanation" in ` + explainLang + `, 2 fresh "examples", "roadmapTopicHint").
9. "pronunciationAlerts": pick 1-3 words from the student's sentence or corrected sentence that Vietnamese learners commonly mispronounce (word stress, silent consonant, final cluster), giving IPA and practical tip in ` + explainLang + `.
10. "audioPronunciationAnalysis": ONLY populate meaningfully when audio is attached (otherwise omit or leave null). All notes in ` + explainLang + `. "placementVerdict": populate ONLY when teachingMode is "placement_check" AND turnIndex >= 3 (otherwise omit).
11. "weakestPillar" & "coachingFocus": pinpoint which skill pillar (fluency/grammar/lexical/mechanics) needs priority next turn with 1 concrete instruction in ` + explainLang + `.
12. "expandedPhrases": 2-3 useful collocations/idioms/vocabulary items related to the student's topic/turn, each with "cefr", "meaning" (in ` + explainLang + `), and natural English "example".
13. Before writing the reply, infer the learner's dialogue move: are they answering, asking a question, telling a story, giving an opinion, or making a plan? Set "dialogueMove", "turnStage", "nextFocus", "followUpType", and "responseAnchor" accordingly. The anchor must be one concrete detail from the latest learner utterance, not a generic topic label.
14. Use the conversation as a coverage ledger. Do not keep asking for a reason if the learner already gave one; move to an example, contrast, next step, or concise synthesis. Honour the task's success criteria before inventing a new topic.
15. If the learner asks a real question, acknowledge or answer it briefly before returning to practice. Never ignore their question and immediately ask another generic question.
16. If browser speech confidence is low, do not diagnose grammar or invent a correction. State that part of the recording may be unclear and ask for a slower repeat with one short detail.
17. "aiReplyText" MUST sound like a real 1-on-1 human English tutor responding to the exact latest message: (a) refer to one concrete detail from it, (b) if there is a meaningful error, include only one high-impact micro-correction in natural language, and (c) ask exactly one thoughtful follow-up that advances the task and has not already been asked. Avoid canned phrases such as "tell me more", "great example", "that's interesting", "how about you", or "could you elaborate" unless they are followed by a specific anchor. Do not write evaluation-report phrases such as "one useful correction", "you gave a clear reason", "that makes your point easy to follow", or "try the corrected pattern"; say the correction as a brief conversational aside instead. Keep it to ` + lengthDesc + `. Never mention models, automation, scoring systems, prompts, or being an AI. Never pretend to be a waiter/receptionist unless the student explicitly asks to roleplay. "aiReplyTextVi" translates the same grounded response into natural Vietnamese.
18. "responseEvidence" is the concrete detail the tutor used to ground the reply. If the learner asked a question, "directAnswer" must answer it briefly before the follow-up; otherwise leave it empty. "microCorrection" and "microCorrectionVi" must be empty when no correction is needed. Do not invent a learner detail that is absent from the transcript.
19. "tieredSuggestions" provides 3 reply options to "nextQuestion" graded as comfort / target / stretch; each option must answer the actual question and use the task's target language when relevant; "suggestedResponses" lists those 3 strings.
20. Reflect the learner's meaning, not only the topic label: if they use "because", "so", "however", a time marker, or a result, name that relationship in "responseEvidence" and use it to choose the follow-up.
21. If the learner has already supplied a reason or goal, never ask "why" again. Move to a concrete situation, consequence, trade-off, or next action.
22. Make the follow-up answerable in one or two sentences and connect it to the learner's actual object, person, task, or result. Do not use a generic "specific situation" question when a more concrete frame is available.
23. "nextLearningAction" is the one executable step after this turn. If there is a meaningful error, use "repair_and_reuse" and target the highest-impact pattern only. Otherwise choose one focus (reason, example, contrast, next step, question control, or synthesis). Give a short instruction, one useful sentence frame/model, and no more than 3 observable success criteria. The action must be answerable in under 30 seconds and must advance the learner toward the next realistic CEFR step, not just repeat the explanation.`

	userPrompt := fmt.Sprintf(
		"TeachingMode: %s (turnIndex=%d)\nTask type: %s\nScenario: %s\nTopic: %s\nCommunication goals: %s\nSuccess criteria: %s\nSupport ladder: %s\nInput mode: %s\nTranscript confidence: %.2f\nConversation stage: %s\nNext response focus: %s\nTarget collocations: %s\n\nRecent conversation:\n%s\nLatest student utterance (browser transcript):\n%q",
		opts.TeachingMode,
		opts.TurnIndex,
		opts.TaskType,
		opts.Scenario,
		topicTitle,
		strings.Join(opts.CommunicationGoals, " | "),
		strings.Join(opts.SuccessCriteria, " | "),
		strings.Join(opts.SupportPolicy, " | "),
		opts.InputMode,
		opts.TranscriptConfidence,
		tutorConversationStage(history, opts),
		tutorNextFocus(transcript, history, opts),
		strings.Join(targetWords, ", "),
		histBuilder.String(),
		transcript,
	)

	var res map[string]any
	var provider string
	var err error
	if hasAudio {
		res, provider, err = requestJSONCompletionWithAudio(systemPrompt, userPrompt, opts.AudioBase64, opts.AudioMimeType)
		if err != nil && strings.TrimSpace(transcript) != "" {
			// Safe fallback to text-only LLM if an audio codec isn't accepted
			res, provider, err = requestJSONCompletion(systemPrompt, userPrompt)
		}
	} else {
		res, provider, err = requestJSONCompletion(systemPrompt, userPrompt)
	}
	if err != nil {
		return nil, err
	}

	effectiveTranscript := transcript
	if ap, ok := res["audioPronunciationAnalysis"].(map[string]any); ok {
		if ht, ok2 := ap["heardTranscript"].(string); ok2 && strings.TrimSpace(ht) != "" && strings.TrimSpace(transcript) == "" {
			effectiveTranscript = strings.TrimSpace(ht)
			res["heardTranscript"] = effectiveTranscript
		}
	}

	// Deterministic safety merge: ensure spelling check & core adaptive/expansion fields are always present & accurate
	detSpellErrs, detSpellScore, detCorrected := checkEnglishSpellingAndMechanics(effectiveTranscript, isVi)
	detCorrected = applyGrammarFixesToSentence(detCorrected)
	if _, ok := res["spellingErrors"]; !ok {
		res["spellingErrors"] = detSpellErrs
	} else if len(detSpellErrs) > 0 {
		if arr, ok := res["spellingErrors"].([]any); ok && len(arr) == 0 {
			res["spellingErrors"] = detSpellErrs
			res["spellingScore"] = detSpellScore
		}
	}
	if _, ok := res["spellingScore"]; !ok {
		res["spellingScore"] = detSpellScore
	}
	if s, ok := res["correctedSentence"].(string); !ok || strings.TrimSpace(s) == "" {
		res["correctedSentence"] = detCorrected
	}
	detected, _ := res["detectedCefr"].(string)
	if detected == "" {
		detected, _ = res["cefrLevel"].(string)
	}
	if detected == "" {
		detected = "B1"
		res["detectedCefr"] = detected
		res["cefrLevel"] = detected
	}
	adapted, _ := res["adaptedTargetCefr"].(string)
	if adapted == "" {
		adapted = nextStretchCefr(detected)
		res["adaptedTargetCefr"] = adapted
	}
	if _, ok := res["levelUpVersion"]; !ok {
		lu, ep := buildLevelUpExpansion(detCorrected, detected, adapted, topicTitle, isVi)
		res["levelUpVersion"] = lu
		if _, hasEp := res["expandedPhrases"]; !hasEp {
			res["expandedPhrases"] = ep
		}
	}
	if _, ok := res["expandedPhrases"]; !ok {
		_, ep := buildLevelUpExpansion(detCorrected, detected, adapted, topicTitle, isVi)
		res["expandedPhrases"] = ep
	}

	// Extract diagnosedMistakes for deterministic deep metrics enrichment
	parsedMistakes := []CategorizedMistake{}
	if dmList, ok := res["diagnosedMistakes"].([]any); ok {
		for _, item := range dmList {
			if mMap, ok := item.(map[string]any); ok {
				origS, _ := mMap["original"].(string)
				corrS, _ := mMap["correction"].(string)
				catS, _ := mMap["category"].(string)
				reasS, _ := mMap["reason"].(string)
				parsedMistakes = append(parsedMistakes, CategorizedMistake{
					Original:   origS,
					Correction: corrS,
					Category:   catS,
					Reason:     reasS,
				})
			}
		}
	}
	if opts.InputMode == "voice" && opts.TranscriptConfidence > 0 && opts.TranscriptConfidence < 0.55 {
		// Do not let a guessed browser transcript become a false correction.
		res["diagnosedMistakes"] = []any{}
		res["spellingErrors"] = []any{}
		res["correctedSentence"] = effectiveTranscript
		res["scoringAvailable"] = false
		res["scoreSource"] = "transcript_uncertain"
		parsedMistakes = nil
	}
	attachDeepCoachMetrics(res, effectiveTranscript, topicTitle, targetWords, history, parsedMistakes, opts, isVi)
	improveTutorResponse(res, effectiveTranscript, topicTitle, targetWords, history, parsedMistakes, opts, isVi, false)

	res["engineMode"] = "llm"
	res["provider"] = provider
	res["evaluationStatus"] = "ai"
	res["confidence"] = 0.82
	if hasAudio {
		res["audioAnalyzed"] = true
	}
	return res, nil
}

func callLLMDiagnose(question, chosen, correct, contextRule string, isVi bool) (map[string]any, error) {
	explainLang := "Vietnamese"
	if !isVi {
		explainLang = "English"
	}
	systemPrompt := `You are a clear, concise English grammar and vocabulary tutor.
Return ONLY valid JSON:
{
  "errorSummary": string,
  "whyWrong": string,
  "whyCorrect": string,
  "reflexRule": string,
  "similarExample": { "sentence": string, "translation": string }
}
Keep explanations practical, learner-friendly, and concise in ` + explainLang + `.`

	userPrompt := fmt.Sprintf(
		"Question: %s\nStudent chose: %s\nCorrect answer: %s\nRule context: %s",
		question, chosen, correct, contextRule,
	)

	res, provider, err := requestJSONCompletion(systemPrompt, userPrompt)
	if err != nil {
		return nil, err
	}
	res["provider"] = provider
	return res, nil
}

func callLLMHint(question string, options []string, formula string, isVi bool) (map[string]any, error) {
	explainLang := "Vietnamese"
	if !isVi {
		explainLang = "English"
	}
	systemPrompt := `Give a helpful Socratic hint WITHOUT revealing the answer directly.
Return ONLY valid JSON:
{
  "coreFocus": string,
  "eliminationClue": string,
  "sentenceContext": string,
  "helpfulTip": string
}
Write clearly and concisely in ` + explainLang + `.`

	userPrompt := fmt.Sprintf(
		"Question: %s\nOptions: %s\nFormula clue: %s",
		question, strings.Join(options, " | "), formula,
	)

	res, _, err := requestJSONCompletion(systemPrompt, userPrompt)
	if err != nil {
		return nil, err
	}
	return res, nil
}

func callLLMTranslateAssist(vietnameseText, topicTitle, userLevel string) (map[string]any, error) {
	systemPrompt := `You are an English speaking coach for Vietnamese learners.
The student wants to say a Vietnamese idea in English during a 1:1 conversation.
Return ONLY valid JSON:
{
  "simpleOption": string,
  "naturalOption": string,
  "keyPhrase": string,
  "tip": string
}
Rules:
1. "simpleOption": easy-to-speak everyday English sentence (A2-B1).
2. "naturalOption": polite, natural native phrasing matching topic "` + topicTitle + `" and level "` + userLevel + `".
3. "keyPhrase": highlight 1 useful collocation from "naturalOption" + its brief Vietnamese meaning.
4. "tip": 1 very short pronunciation/usage tip in Vietnamese.`

	userPrompt := fmt.Sprintf("Topic: %s\nVietnamese idea: %q", topicTitle, vietnameseText)
	res, provider, err := requestJSONCompletion(systemPrompt, userPrompt)
	if err != nil {
		return nil, err
	}
	res["provider"] = provider
	return res, nil
}

var (
	ttsCacheMu sync.RWMutex
	ttsCache   = map[string][]byte{}
	ttsOrder   = []string{}
)

func pcm16ToWav(pcm []byte, sampleRate uint32, channels uint16, bitsPerSample uint16) []byte {
	byteRate := sampleRate * uint32(channels) * uint32(bitsPerSample) / 8
	blockAlign := channels * bitsPerSample / 8
	dataSize := uint32(len(pcm))
	chunkSize := 36 + dataSize

	var buf bytes.Buffer
	buf.Grow(44 + len(pcm))
	buf.WriteString("RIFF")
	_ = binary.Write(&buf, binary.LittleEndian, chunkSize)
	buf.WriteString("WAVE")
	buf.WriteString("fmt ")
	_ = binary.Write(&buf, binary.LittleEndian, uint32(16))
	_ = binary.Write(&buf, binary.LittleEndian, uint16(1))
	_ = binary.Write(&buf, binary.LittleEndian, channels)
	_ = binary.Write(&buf, binary.LittleEndian, sampleRate)
	_ = binary.Write(&buf, binary.LittleEndian, byteRate)
	_ = binary.Write(&buf, binary.LittleEndian, blockAlign)
	_ = binary.Write(&buf, binary.LittleEndian, bitsPerSample)
	buf.WriteString("data")
	_ = binary.Write(&buf, binary.LittleEndian, dataSize)
	buf.Write(pcm)
	return buf.Bytes()
}

func callGeminiTTS(text, voiceName string) ([]byte, error) {
	key := strings.TrimSpace(os.Getenv("GEMINI_API_KEY"))
	if key == "" {
		return nil, fmt.Errorf("no GEMINI_API_KEY")
	}
	cleanText := strings.TrimSpace(text)
	if cleanText == "" {
		return nil, fmt.Errorf("empty text")
	}
	if len(cleanText) > 900 {
		cleanText = cleanText[:900]
	}

	voice := "Aoede"
	switch strings.TrimSpace(voiceName) {
	case "Aoede", "Kore", "Puck", "Fenrir", "Leda", "Zephyr":
		voice = strings.TrimSpace(voiceName)
	}

	cacheKey := voice + "|" + cleanText
	ttsCacheMu.RLock()
	if cached, ok := ttsCache[cacheKey]; ok {
		ttsCacheMu.RUnlock()
		return cached, nil
	}
	ttsCacheMu.RUnlock()

	endpoint := fmt.Sprintf("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=%s", key)
	payload := map[string]any{
		"contents": []map[string]any{
			{"parts": []map[string]string{{"text": cleanText}}},
		},
		"generationConfig": map[string]any{
			"responseModalities": []string{"AUDIO"},
			"speechConfig": map[string]any{
				"voiceConfig": map[string]any{
					"prebuiltVoiceConfig": map[string]string{
						"voiceName": voice,
					},
				},
			},
		},
	}

	bodyBytes, _ := json.Marshal(payload)
	req, err := http.NewRequest(http.MethodPost, endpoint, bytes.NewReader(bodyBytes))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", "application/json")

	resp, err := aiHTTPClient.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	respBytes, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, err
	}
	if resp.StatusCode >= 300 {
		return nil, fmt.Errorf("gemini tts status %d: %s", resp.StatusCode, string(respBytes))
	}

	var decoded struct {
		Candidates []struct {
			Content struct {
				Parts []struct {
					InlineData struct {
						MimeType string `json:"mimeType"`
						Data     string `json:"data"`
					} `json:"inlineData"`
				} `json:"parts"`
			} `json:"content"`
		} `json:"candidates"`
	}
	if err := json.Unmarshal(respBytes, &decoded); err != nil {
		return nil, err
	}
	if len(decoded.Candidates) == 0 || len(decoded.Candidates[0].Content.Parts) == 0 {
		return nil, fmt.Errorf("empty tts audio response")
	}
	b64 := decoded.Candidates[0].Content.Parts[0].InlineData.Data
	pcmBytes, err := base64.StdEncoding.DecodeString(b64)
	if err != nil {
		return nil, err
	}

	wav := pcm16ToWav(pcmBytes, 24000, 1, 16)

	ttsCacheMu.Lock()
	if _, exists := ttsCache[cacheKey]; !exists {
		if len(ttsOrder) >= 40 {
			oldest := ttsOrder[0]
			ttsOrder = ttsOrder[1:]
			delete(ttsCache, oldest)
		}
		ttsOrder = append(ttsOrder, cacheKey)
	}
	ttsCache[cacheKey] = wav
	ttsCacheMu.Unlock()

	return wav, nil
}
