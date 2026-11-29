package main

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
	UserLevel            string `json:"userLevel"`            // A2 | B1-B2 | C1
	Persona              string `json:"persona"`              // friendly | examiner | business
	CorrectionStrictness string `json:"correctionStrictness"` // gentle | detailed
	ReplyLength          string `json:"replyLength"`          // short | detailed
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
	return map[string]any{
		"configured": cfg.Configured,
		"provider":   cfg.Provider,
		"model":      cfg.Model,
	}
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
	cfg := detectAIProvider()
	if !cfg.Configured {
		return nil, cfg.Provider, fmt.Errorf("no external LLM API key configured")
	}

	var rawText string
	var err error

	if cfg.Provider == "gemini" {
		rawText, err = callGeminiJSON(cfg, systemPrompt, userPrompt)
	} else {
		rawText, err = callOpenAICompatJSON(cfg, systemPrompt, userPrompt)
	}
	if err != nil {
		return nil, cfg.Provider, err
	}

	cleaned := cleanJSONEnvelope(rawText)
	var parsed map[string]any
	if err := json.Unmarshal([]byte(cleaned), &parsed); err != nil {
		return nil, cfg.Provider, fmt.Errorf("invalid LLM JSON: %w", err)
	}
	return parsed, cfg.Provider, nil
}

func callGeminiJSON(cfg AIProviderConfig, systemPrompt, userPrompt string) (string, error) {
	endpoint := fmt.Sprintf("https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent?key=%s", cfg.Model, cfg.APIKey)
	payload := map[string]any{
		"systemInstruction": map[string]any{
			"parts": []map[string]string{{"text": systemPrompt}},
		},
		"contents": []map[string]any{
			{
				"role":  "user",
				"parts": []map[string]string{{"text": userPrompt}},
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
			role = "Emma (Tutor)"
		}
		histBuilder.WriteString(fmt.Sprintf("%s: %s\n", role, h.Text))
	}

	explainLang := "Vietnamese"
	if !isVi {
		explainLang = "English"
	}

	personaDesc := "warm, encouraging daily conversation partner"
	switch opts.Persona {
	case "examiner":
		personaDesc = "focused IELTS Speaking Examiner who evaluates precision, coherence, and Band 7.5+ vocabulary"
	case "business":
		personaDesc = "polite corporate communication coach who refines workplace clarity and diplomatic tone"
	}

	levelDesc := "intermediate B1-B2 natural vocabulary"
	switch opts.UserLevel {
	case "A2":
		levelDesc = "beginner-friendly A2 English: keep questions clear, short, and use common everyday words"
	case "C1":
		levelDesc = "advanced C1-C2 academic and idiomatic English"
	}

	strictDesc := "Focus only on clear grammar or collocation errors (up to 3 items)."
	if opts.CorrectionStrictness == "gentle" {
		strictDesc = "Only mention at most 1-2 major errors that hurt meaning; keep encouragement high."
	} else if opts.CorrectionStrictness == "detailed" {
		strictDesc = "Flag up to 4 grammar, article, tense, preposition, or word-choice slips with crisp corrections."
	}

	lengthDesc := "2 sentences max"
	if opts.ReplyLength == "detailed" {
		lengthDesc = "3-4 rich sentences with brief commentary"
	}

	systemPrompt := `You are Emma Crawford, a ` + personaDesc + `.
Target student level: ` + levelDesc + `.
Respond ONLY with a valid JSON object matching this exact schema:
{
  "overallScore": integer (40-98),
  "cefrLevel": string ("A2"|"B1"|"B1+"|"B2"|"C1"),
  "fluencyScore": integer (40-98),
  "grammarScore": integer (40-98),
  "vocabularyScore": integer (40-98),
  "targetVocabScore": integer (0-100),
  "targetWordsMatched": string[],
  "diagnosedMistakes": [
    { "original": string, "correction": string, "reason": string }
  ],
  "nativeUpgrade": string,
  "aiReplyText": string,
  "aiReplyTextVi": string,
  "nextQuestion": string,
  "suggestedResponses": string[]
}
Rules:
1. "aiReplyText" MUST directly respond to what the student just said and include one natural follow-up question in English (` + lengthDesc + `). Match the target level!
2. "aiReplyTextVi" MUST be a natural Vietnamese translation of "aiReplyText".
3. "diagnosedMistakes": ` + strictDesc + ` Leave [] if there are no real mistakes. Write "reason" concisely in ` + explainLang + `.
4. "nativeUpgrade" rewrites the student's exact idea into natural English suited for the target level (one concise sentence/paragraph).
5. "nextQuestion" duplicates the follow-up question from "aiReplyText".
6. "suggestedResponses" provides 3 natural, varied English replies tailored specifically to "nextQuestion" and the student's target level.`

	userPrompt := fmt.Sprintf(
		"Topic: %s\nStarter question: %s\nTarget collocations: %s\n\nRecent conversation:\n%s\nLatest student utterance:\n%q",
		topicTitle,
		starterQuestion,
		strings.Join(targetWords, ", "),
		histBuilder.String(),
		transcript,
	)

	res, provider, err := requestJSONCompletion(systemPrompt, userPrompt)
	if err != nil {
		return nil, err
	}
	res["engineMode"] = "llm"
	res["provider"] = provider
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
