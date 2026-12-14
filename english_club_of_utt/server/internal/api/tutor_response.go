package api

import (
	"fmt"
	"strings"
	"unicode"
)

// tutorResponsePlan is the small, observable dialogue decision that sits
// between evaluation and the visible tutor reply. Keeping it explicit makes
// the response useful even when the external model is unavailable, and gives
// the UI/analytics a stable explanation of why the tutor asked its question.
type tutorResponsePlan struct {
	DialogueMove      string
	Anchor            string
	TurnStage         string
	NextFocus         string
	FollowUpType      string
	Question          string
	QuestionVi        string
	Evidence          string
	EvidenceVi        string
	DirectAnswer      string
	DirectAnswerVi    string
	MicroCorrection   string
	MicroCorrectionVi string
	Suggestions       []string
	TieredSuggestions []TieredSuggestion
}

// tutorLearningAction is the smallest executable learning step after a turn.
// The reply can stay conversational, while the UI gets a deterministic,
// observable action that turns feedback into retrieval and transfer practice.
type tutorLearningAction struct {
	Type              string   `json:"type"`
	Title             string   `json:"title"`
	TitleVi           string   `json:"titleVi"`
	Instruction       string   `json:"instruction"`
	InstructionVi     string   `json:"instructionVi"`
	TargetSentence    string   `json:"targetSentence"`
	SentenceFrame     string   `json:"sentenceFrame"`
	TargetPattern     string   `json:"targetPattern"`
	SuccessCriteria   []string `json:"successCriteria"`
	SuccessCriteriaVi []string `json:"successCriteriaVi"`
	SupportHint       string   `json:"supportHint"`
	SupportHintVi     string   `json:"supportHintVi"`
	Reason            string   `json:"reason"`
	ReasonVi          string   `json:"reasonVi"`
}

var tutorResponseStopWords = map[string]bool{
	"a": true, "an": true, "and": true, "are": true, "as": true, "at": true,
	"be": true, "because": true, "but": true, "can": true, "could": true,
	"do": true, "for": true, "from": true, "had": true, "has": true, "have": true,
	"how": true, "i": true, "if": true, "in": true, "is": true, "it": true,
	"just": true, "like": true, "love": true, "enjoy": true, "prefer": true, "think": true, "believe": true,
	"want": true, "need": true, "feel": true, "make": true, "makes": true, "help": true, "helps": true,
	"use": true, "using": true, "started": true, "start": true, "choose": true, "chose": true,
	"about": true, "me": true, "my": true, "of": true, "on": true,
	"depend": true, "improve": true,
	"also": true, "gives": true, "more": true, "over": true,
	"usually": true, "often": true, "sometimes": true, "always": true, "really": true, "very": true,
	"or": true, "so": true, "that": true, "the": true, "their": true, "them": true,
	"there": true, "they": true, "this": true, "to": true, "was": true,
	"we": true, "were": true, "what": true, "when": true, "where": true,
	"which": true, "who": true, "why": true, "will": true, "with": true,
	"would": true, "you": true, "your": true,
}

type tutorConversationCoverage struct {
	Reason   bool
	Example  bool
	Time     bool
	Feeling  bool
	Future   bool
	Contrast bool
	Question bool
}

func tutorWords(text string) []string {
	words := make([]string, 0, len(strings.Fields(text)))
	var current []rune
	flush := func() {
		if len(current) == 0 {
			return
		}
		words = append(words, string(current))
		current = current[:0]
	}
	for _, r := range text {
		if unicode.IsLetter(r) || unicode.IsDigit(r) || r == '\'' {
			current = append(current, r)
		} else {
			flush()
		}
	}
	flush()
	return words
}

func tutorContentWords(text string) []string {
	result := []string{}
	for _, raw := range tutorWords(text) {
		word := strings.ToLower(strings.Trim(raw, "'"))
		if word == "" || tutorResponseStopWords[word] || len([]rune(word)) <= 2 {
			continue
		}
		result = append(result, raw)
	}
	return result
}

func tutorLowerInitial(text string) string {
	text = strings.TrimSpace(text)
	if text == "" {
		return text
	}
	runes := []rune(text)
	runes[0] = unicode.ToLower(runes[0])
	return string(runes)
}

func tutorContainsQuestion(text string) bool {
	lower := strings.ToLower(strings.TrimSpace(text))
	if strings.Contains(lower, "?") {
		return true
	}
	for _, prefix := range []string{"what ", "when ", "where ", "why ", "how ", "do you ", "does ", "did ", "can you ", "could you ", "would you ", "have you ", "is ", "are "} {
		if strings.HasPrefix(lower, prefix) {
			return true
		}
	}
	return false
}

func tutorQuestionIntent(transcript string) bool {
	return tutorContainsQuestion(transcript)
}

func tutorHasReasonConnector(text string) bool {
	lower := strings.ToLower(strings.TrimSpace(text))
	return strings.Contains(lower, "because") ||
		strings.Contains(lower, "since ") ||
		strings.Contains(lower, "that's why") ||
		strings.Contains(lower, "so that") ||
		strings.Contains(lower, " therefore ") ||
		strings.Contains(lower, " as a result") ||
		strings.Contains(lower, " so ") ||
		strings.HasPrefix(lower, "so ")
}

// tutorReasonClause extracts the smallest useful causal/goal clause. It is
// intentionally conservative: it gives the tutor one concrete piece of
// evidence without pretending to understand details that were not said.
func tutorReasonClause(text string) string {
	raw := strings.TrimSpace(text)
	lower := strings.ToLower(raw)
	markers := []string{"because ", "since ", "so that ", "therefore ", "as a result ", " so "}
	bestIndex := -1
	bestMarker := ""
	for _, marker := range markers {
		if index := strings.Index(lower, marker); index >= 0 && (bestIndex < 0 || index < bestIndex) {
			bestIndex = index
			bestMarker = marker
		}
	}
	if strings.HasPrefix(lower, "so ") {
		bestIndex = 0
		bestMarker = "so "
	}
	if bestIndex < 0 {
		return ""
	}
	clause := strings.TrimSpace(raw[bestIndex+len(bestMarker):])
	clause = strings.Trim(clause, " \t\r\n.,!?;:")
	if comma := strings.IndexAny(clause, ",;.!?"); comma >= 0 {
		clause = strings.TrimSpace(clause[:comma])
	}
	if len(tutorWords(clause)) > 12 {
		words := tutorWords(clause)
		clause = strings.Join(words[:12], " ") + "…"
	}
	return clause
}

func tutorResponseIntent(transcript string) string {
	lower := strings.ToLower(strings.TrimSpace(transcript))
	if strings.Contains(lower, "correct my") || strings.Contains(lower, "fix my") || strings.Contains(lower, "is this correct") || strings.Contains(lower, "how do i say") {
		return "correction_request"
	}
	if tutorQuestionIntent(lower) {
		return "question"
	}
	if strings.Contains(lower, "yesterday") || strings.Contains(lower, "last ") || strings.Contains(lower, "ago") || strings.Contains(lower, "when i ") || strings.Contains(lower, "recently") || strings.Contains(lower, "used to") {
		return "story"
	}
	if strings.Contains(lower, "i think") || strings.Contains(lower, "i believe") || strings.Contains(lower, "in my opinion") || strings.Contains(lower, "important") || strings.Contains(lower, "should ") || strings.Contains(lower, "because") || strings.Contains(lower, "prefer") {
		return "opinion"
	}
	if strings.Contains(lower, "i will") || strings.Contains(lower, "going to") || strings.Contains(lower, "plan to") || strings.Contains(lower, "want to") || strings.Contains(lower, "want ") || strings.Contains(lower, "hope to") || strings.Contains(lower, "next year") || strings.Contains(lower, "next month") {
		return "plan"
	}
	if strings.Contains(lower, "i like") || strings.Contains(lower, "i love") || strings.Contains(lower, "i enjoy") || strings.Contains(lower, "i prefer") || strings.Contains(lower, "my favorite") {
		return "preference"
	}
	if len(tutorWords(lower)) <= 5 {
		return "short"
	}
	return "statement"
}

func tutorConversationStage(history []SpeakingTurn, opts SpeakingCoachOptions) string {
	userTurns := 0
	for _, turn := range history {
		if turn.Sender == "user" {
			userTurns++
		}
	}
	turn := opts.TurnIndex
	if userTurns > turn {
		turn = userTurns
	}
	switch {
	case turn <= 0:
		return "establish"
	case turn == 1:
		return "deepen"
	case turn == 2:
		return "transfer"
	default:
		return "synthesise"
	}
}

func tutorCoverage(text string) tutorConversationCoverage {
	lower := strings.ToLower(strings.TrimSpace(text))
	return tutorConversationCoverage{
		Reason:   tutorHasReasonConnector(lower),
		Example:  strings.Contains(lower, "for example") || strings.Contains(lower, "for instance") || strings.Contains(lower, "such as") || strings.Contains(lower, "one time") || strings.Contains(lower, "once "),
		Time:     strings.Contains(lower, "usually") || strings.Contains(lower, "every ") || strings.Contains(lower, "yesterday") || strings.Contains(lower, "last ") || strings.Contains(lower, "recently") || strings.Contains(lower, "when i ") || strings.Contains(lower, "after "),
		Feeling:  strings.Contains(lower, "feel ") || strings.Contains(lower, "felt ") || strings.Contains(lower, "happy") || strings.Contains(lower, "tired") || strings.Contains(lower, "excited") || strings.Contains(lower, "worried") || strings.Contains(lower, "confident"),
		Future:   strings.Contains(lower, "will ") || strings.Contains(lower, "going to") || strings.Contains(lower, "plan to") || strings.Contains(lower, "hope to") || strings.Contains(lower, "next "),
		Contrast: strings.Contains(lower, "but ") || strings.Contains(lower, "however") || strings.Contains(lower, "although") || strings.Contains(lower, "while ") || strings.Contains(lower, "on the other hand"),
		Question: strings.Contains(lower, "?") || tutorContainsQuestion(lower),
	}
}

func buildTutorConversationCoverage(transcript string, history []SpeakingTurn) tutorConversationCoverage {
	coverage := tutorCoverage(transcript)
	for _, turn := range history {
		if turn.Sender != "user" {
			continue
		}
		previous := tutorCoverage(turn.Text)
		coverage.Reason = coverage.Reason || previous.Reason
		coverage.Example = coverage.Example || previous.Example
		coverage.Time = coverage.Time || previous.Time
		coverage.Feeling = coverage.Feeling || previous.Feeling
		coverage.Future = coverage.Future || previous.Future
		coverage.Contrast = coverage.Contrast || previous.Contrast
		coverage.Question = coverage.Question || previous.Question
	}
	return coverage
}

func tutorNextFocus(transcript string, history []SpeakingTurn, opts SpeakingCoachOptions) string {
	if opts.InputMode == "voice" && opts.TranscriptConfidence > 0 && opts.TranscriptConfidence < 0.55 {
		return "confirm_transcript"
	}
	coverage := buildTutorConversationCoverage(transcript, history)
	criteria := append(append([]string{}, opts.SuccessCriteria...), opts.CommunicationGoals...)
	for _, criterion := range criteria {
		lower := strings.ToLower(criterion)
		switch {
		case strings.Contains(lower, "example") && !coverage.Example:
			return "concrete_example"
		case (strings.Contains(lower, "reason") || strings.Contains(lower, "why")) && !coverage.Reason:
			return "reason"
		case strings.Contains(lower, "follow-up") && !coverage.Question:
			return "question_control"
		case strings.Contains(lower, "phrase") && !coverage.Example:
			return "concrete_example"
		}
	}
	stage := tutorConversationStage(history, opts)
	switch {
	case stage == "transfer" && !coverage.Contrast:
		return "contrast"
	case !coverage.Reason:
		return "reason"
	case !coverage.Example:
		return "concrete_example"
	case stage == "synthesise":
		return "synthesis"
	case !coverage.Future:
		return "next_step"
	default:
		return "concrete_example"
	}
}

func tutorAnchorFromTarget(transcript string, targetWords []string) string {
	lower := strings.ToLower(transcript)
	for _, target := range targetWords {
		clean := strings.TrimSpace(target)
		if clean == "" {
			continue
		}
		if !strings.Contains(clean, " ") && tutorBareVerbAnchor(strings.ToLower(clean)) {
			continue
		}
		if strings.Contains(lower, strings.ToLower(clean)) {
			return tutorLowerInitial(clean)
		}
	}
	return ""
}

func tutorBareVerbAnchor(word string) bool {
	switch strings.TrimSpace(strings.ToLower(word)) {
	case "collaborate", "communicate", "negotiate", "improve", "manage", "explain", "discuss", "practise", "practice", "organise", "organize":
		return true
	default:
		return false
	}
}

func tutorAnchorPhrase(text string) string {
	if phrase := tutorNaturalAnchorPhrase(text); phrase != "" {
		return phrase
	}
	tokens := tutorWords(text)
	contentIndexes := []int{}
	for index, raw := range tokens {
		word := strings.ToLower(strings.Trim(raw, "'"))
		if word == "" || tutorResponseStopWords[word] || tutorBareVerbAnchor(word) || len([]rune(word)) <= 2 {
			continue
		}
		contentIndexes = append(contentIndexes, index)
	}
	if len(contentIndexes) == 0 {
		return ""
	}
	runs := [][]int{}
	current := []int{contentIndexes[0]}
	for _, index := range contentIndexes[1:] {
		// Keep short prepositional links ("from", "at", "to") inside a
		// natural noun phrase, but stop before the next separate idea.
		if index-current[len(current)-1] > 3 || index-current[0] >= 7 {
			runs = append(runs, current)
			current = []int{index}
			continue
		}
		current = append(current, index)
	}
	runs = append(runs, current)
	best := runs[0]
	for _, run := range runs[1:] {
		if len(run) > len(best) || (len(run) == 1 && len(best) == 1) {
			best = run
		}
	}
	start := best[0]
	end := best[len(best)-1]
	return tutorLowerInitial(strings.Join(tokens[start:end+1], " "))
}

func tutorNaturalAnchorPhrase(text string) string {
	lower := strings.ToLower(text)
	if !strings.Contains(lower, "communication") {
		return ""
	}
	if strings.Contains(lower, "my manager") {
		return "communication with my manager"
	}
	if strings.Contains(lower, "manager") {
		return "communication with the manager"
	}
	if strings.Contains(lower, "my team") {
		return "communication with my team"
	}
	if strings.Contains(lower, "team") {
		return "communication with the team"
	}
	return ""
}

func tutorAnchor(transcript, topicTitle string, targetWords []string) string {
	if phrase := tutorNaturalAnchorPhrase(transcript); phrase != "" {
		return phrase
	}
	if target := tutorAnchorFromTarget(transcript, targetWords); target != "" {
		return target
	}
	if phrase := tutorAnchorPhrase(transcript); phrase != "" {
		return phrase
	}
	content := tutorContentWords(topicTitle)
	if len(content) > 0 {
		limit := 3
		if len(content) < limit {
			limit = len(content)
		}
		return tutorLowerInitial(strings.Join(content[:limit], " "))
	}
	return "this topic"
}

func tutorQuestionSignature(question string) string {
	content := tutorContentWords(question)
	if len(content) > 5 {
		content = content[:5]
	}
	return strings.ToLower(strings.Join(content, " "))
}

func tutorQuestionUsed(question string, history []SpeakingTurn) bool {
	signature := tutorQuestionSignature(question)
	if signature == "" {
		return false
	}
	for _, turn := range history {
		if turn.Sender != "assistant" {
			continue
		}
		previous := strings.ToLower(strings.TrimSpace(turn.Text))
		if strings.Contains(previous, strings.ToLower(strings.TrimSpace(question))) {
			return true
		}
		previousSignature := tutorQuestionSignature(previous)
		if previousSignature != "" && (strings.Contains(previousSignature, signature) || strings.Contains(signature, previousSignature)) {
			return true
		}
	}
	return false
}

func tutorQuestionCandidates(intent, anchor string, opts SpeakingCoachOptions) [][2]string {
	anchor = tutorLowerInitial(strings.TrimSpace(anchor))
	if anchor == "" {
		anchor = "this topic"
	}
	if intent == "confirm_transcript" {
		return [][2]string{
			{"I may have missed part of that. Could you say the key idea again a little more slowly?", "Mình có thể đã nghe thiếu một phần. Bạn nói lại ý chính chậm hơn một chút được không?"},
			{"Could you repeat the last phrase and add one short detail?", "Bạn có thể nhắc lại cụm cuối và thêm một chi tiết ngắn không?"},
		}
	}
	switch intent {
	case "concrete_example":
		anchorLower := strings.ToLower(anchor)
		if strings.Contains(anchorLower, "remote work") || strings.Contains(anchorLower, "work from home") {
			return [][2]string{
				{"Can you describe one recent task you handled more effectively because you were working remotely?", "Bạn có thể kể một nhiệm vụ gần đây bạn xử lý hiệu quả hơn vì được làm việc từ xa không?"},
				{"When did working remotely help you focus, and what was the result?", "Có lần nào làm việc từ xa giúp bạn tập trung hơn không, và kết quả thế nào?"},
				{"What is one drawback you noticed, and how did you deal with it?", "Bạn nhận thấy một hạn chế nào, và bạn đã xử lý nó thế nào?"},
			}
		}
		if strings.Contains(anchorLower, "communication with") && strings.Contains(anchorLower, "manager") {
			return [][2]string{
				{"Can you describe one situation where clear communication with your manager helped move a task forward?", "Bạn có thể kể một tình huống mà giao tiếp rõ ràng với quản lý giúp công việc tiến triển không?"},
				{"What did you need to clarify with your manager, and what changed afterwards?", "Bạn cần làm rõ điều gì với quản lý, và sau đó điều gì đã thay đổi?"},
				{"How did that communication affect the result or your confidence?", "Cuộc trao đổi đó ảnh hưởng thế nào đến kết quả hoặc sự tự tin của bạn?"},
			}
		}
		if strings.Contains(anchorLower, "manager") {
			return [][2]string{
				{"Can you tell me about one specific situation when your manager's feedback or support made a difference?", "Bạn có thể kể một tình huống cụ thể khi phản hồi hoặc sự hỗ trợ của quản lý tạo ra khác biệt không?"},
				{"What did you need from your manager in that situation, and what happened next?", "Trong tình huống đó bạn cần điều gì từ quản lý, và sau đó chuyện gì đã xảy ra?"},
				{"How did that experience change the way you work with your manager?", "Trải nghiệm đó đã thay đổi cách bạn làm việc với quản lý như thế nào?"},
			}
		}
		if strings.Contains(anchorLower, "english") || strings.Contains(anchorLower, "speaking") {
			return [][2]string{
				{"Tell me about one real moment when your English helped you communicate more clearly.", "Hãy kể một khoảnh khắc thực tế khi tiếng Anh giúp bạn giao tiếp rõ ràng hơn."},
				{"What did you say, and what response did you receive?", "Bạn đã nói gì và nhận được phản hồi thế nào?"},
				{"What would you say differently next time?", "Lần tới bạn sẽ diễn đạt khác đi điều gì?"},
			}
		}
		return [][2]string{
			{fmt.Sprintf("Can you tell me about one specific situation when %s really mattered?", anchor), fmt.Sprintf("Bạn có thể kể một tình huống cụ thể khi %s thực sự quan trọng không?", anchor)},
			{fmt.Sprintf("What happened the last time %s affected your decision?", anchor), fmt.Sprintf("Lần gần nhất %s ảnh hưởng đến quyết định của bạn là khi nào?", anchor)},
			{fmt.Sprintf("What happened, who was involved, and what did you learn about %s?", anchor), fmt.Sprintf("Đã xảy ra chuyện gì, ai liên quan và bạn học được gì về %s?", anchor)},
		}
	case "reason":
		return [][2]string{
			{fmt.Sprintf("Why does %s matter to you personally?", anchor), fmt.Sprintf("Vì sao %s quan trọng với riêng bạn?", anchor)},
			{fmt.Sprintf("What is the main reason you feel that way about %s?", anchor), fmt.Sprintf("Lý do chính khiến bạn nghĩ như vậy về %s là gì?", anchor)},
			{fmt.Sprintf("What would change your view of %s?", anchor), fmt.Sprintf("Điều gì có thể khiến bạn thay đổi quan điểm về %s?", anchor)},
		}
	case "contrast":
		return [][2]string{
			{fmt.Sprintf("What is one advantage and one limitation of %s?", anchor), fmt.Sprintf("Một ưu điểm và một hạn chế của %s là gì?", anchor)},
			{fmt.Sprintf("How would your view of %s change in a different situation?", anchor), fmt.Sprintf("Quan điểm của bạn về %s sẽ thay đổi thế nào trong hoàn cảnh khác?", anchor)},
			{fmt.Sprintf("What might someone who disagrees with you say about %s?", anchor), fmt.Sprintf("Người không đồng ý với bạn có thể nói gì về %s?", anchor)},
		}
	case "question_control":
		return [][2]string{
			{fmt.Sprintf("What follow-up question would you ask someone about %s?", anchor), fmt.Sprintf("Bạn sẽ hỏi tiếp điều gì với một người về %s?", anchor)},
			{fmt.Sprintf("If I asked for one example of %s, what would you say?", anchor), fmt.Sprintf("Nếu mình hỏi một ví dụ về %s, bạn sẽ trả lời thế nào?", anchor)},
		}
	case "correction_request":
		return [][2]string{
			{fmt.Sprintf("Can you say the corrected pattern once in a new sentence about %s?", anchor), fmt.Sprintf("Bạn có thể dùng lại mẫu đã sửa một lần trong câu mới về %s không?", anchor)},
			{fmt.Sprintf("Can you keep the same meaning and say the sentence again more naturally around %s?", anchor), fmt.Sprintf("Bạn có thể giữ nguyên ý và nói lại câu tự nhiên hơn về %s không?", anchor)},
		}
	case "synthesis":
		return [][2]string{
			{fmt.Sprintf("How would you summarise your view of %s in one clear sentence?", anchor), fmt.Sprintf("Bạn sẽ tóm tắt quan điểm về %s bằng một câu rõ ràng thế nào?", anchor)},
			{fmt.Sprintf("What is the one idea you want the listener to remember about %s?", anchor), fmt.Sprintf("Ý chính nào về %s bạn muốn người nghe nhớ nhất?", anchor)},
		}
	case "next_step":
		return [][2]string{
			{fmt.Sprintf("What is the first small step you could take with %s this week?", anchor), fmt.Sprintf("Tuần này bước nhỏ đầu tiên bạn có thể làm với %s là gì?", anchor)},
			{fmt.Sprintf("How will you know that your plan for %s is working?", anchor), fmt.Sprintf("Bạn sẽ biết kế hoạch về %s hiệu quả bằng cách nào?", anchor)},
		}
	}
	if opts.TeachingMode == "pronunciation_drill" {
		return [][2]string{
			{fmt.Sprintf("Can you say one more sentence about %s, stressing the key content word?", anchor), fmt.Sprintf("Bạn có thể nói thêm một câu về %s và nhấn rõ từ khóa chính không?", anchor)},
			{fmt.Sprintf("Which word in %s feels hardest to pronounce clearly?", anchor), fmt.Sprintf("Từ nào trong %s khiến bạn thấy khó phát âm rõ nhất?", anchor)},
		}
	}
	if opts.TeachingMode == "business" || opts.Persona == "business" {
		return [][2]string{
			{fmt.Sprintf("What would be the practical impact of %s on your team or customer?", anchor), fmt.Sprintf("%s sẽ tạo tác động thực tế gì với nhóm hoặc khách hàng của bạn?", anchor)},
			{fmt.Sprintf("How would you explain %s to a colleague who disagrees?", anchor), fmt.Sprintf("Bạn sẽ giải thích %s thế nào với một đồng nghiệp chưa đồng ý?", anchor)},
			{fmt.Sprintf("What is the next action you would take with %s?", anchor), fmt.Sprintf("Bước tiếp theo bạn sẽ làm với %s là gì?", anchor)},
		}
	}

	switch intent {
	case "story":
		return [][2]string{
			{fmt.Sprintf("What happened after %s, and how did you feel?", anchor), fmt.Sprintf("Sau %s đã xảy ra chuyện gì và bạn cảm thấy thế nào?", anchor)},
			{fmt.Sprintf("What made %s memorable for you?", anchor), fmt.Sprintf("Điều gì khiến %s đáng nhớ với bạn?", anchor)},
			{fmt.Sprintf("What is one concrete detail you remember about %s?", anchor), fmt.Sprintf("Bạn nhớ chi tiết cụ thể nào về %s?", anchor)},
		}
	case "opinion":
		return [][2]string{
			{fmt.Sprintf("What is one real example that supports your view of %s?", anchor), fmt.Sprintf("Ví dụ thực tế nào ủng hộ quan điểm của bạn về %s?", anchor)},
			{fmt.Sprintf("Which part of %s matters most to you, and why?", anchor), fmt.Sprintf("Phần nào của %s quan trọng nhất với bạn, và vì sao?", anchor)},
			{fmt.Sprintf("What might someone who disagrees with %s need to understand?", anchor), fmt.Sprintf("Người không đồng ý với %s cần hiểu điều gì?", anchor)},
		}
	case "plan":
		return [][2]string{
			{fmt.Sprintf("What is the first small step you could take with %s this week?", anchor), fmt.Sprintf("Tuần này bước nhỏ đầu tiên bạn có thể làm với %s là gì?", anchor)},
			{fmt.Sprintf("What could make %s difficult, and how would you handle it?", anchor), fmt.Sprintf("Điều gì có thể khiến %s khó thực hiện, và bạn sẽ xử lý thế nào?", anchor)},
			{fmt.Sprintf("How would you know that your plan for %s is working?", anchor), fmt.Sprintf("Bạn sẽ biết kế hoạch về %s hiệu quả bằng cách nào?", anchor)},
		}
	case "preference":
		return [][2]string{
			{fmt.Sprintf("What makes %s work well for you?", anchor), fmt.Sprintf("Điều gì khiến %s phù hợp với bạn?", anchor)},
			{fmt.Sprintf("When did you start choosing %s, and what keeps you interested?", anchor), fmt.Sprintf("Bạn bắt đầu chọn %s từ khi nào và điều gì khiến bạn tiếp tục?", anchor)},
			{fmt.Sprintf("Would your choice of %s change in a different situation?", anchor), fmt.Sprintf("Lựa chọn %s của bạn có thay đổi trong hoàn cảnh khác không?", anchor)},
		}
	case "question":
		return [][2]string{
			{fmt.Sprintf("What part of %s would you like to explore in more detail?", anchor), fmt.Sprintf("Bạn muốn đào sâu phần nào về %s?", anchor)},
			{fmt.Sprintf("Can you connect %s to one experience from your own life?", anchor), fmt.Sprintf("Bạn có thể liên hệ %s với một trải nghiệm của mình không?", anchor)},
			{fmt.Sprintf("What would be the clearest example of %s for you?", anchor), fmt.Sprintf("Ví dụ rõ nhất về %s với bạn là gì?", anchor)},
		}
	case "short":
		return [][2]string{
			{fmt.Sprintf("When did you start with %s, and what keeps you interested?", anchor), fmt.Sprintf("Bạn bắt đầu với %s từ khi nào và điều gì khiến bạn hứng thú?", anchor)},
			{fmt.Sprintf("Why is %s useful in your daily life?", anchor), fmt.Sprintf("Vì sao %s hữu ích trong cuộc sống hằng ngày của bạn?", anchor)},
			{fmt.Sprintf("Can you add one specific place, person, or time connected to %s?", anchor), fmt.Sprintf("Bạn có thể thêm một địa điểm, người hoặc thời điểm cụ thể gắn với %s không?", anchor)},
		}
	default:
		return [][2]string{
			{fmt.Sprintf("Could you give one specific example involving %s?", anchor), fmt.Sprintf("Bạn có thể đưa ra một ví dụ cụ thể liên quan đến %s không?", anchor)},
			{fmt.Sprintf("Why does %s matter in your own experience?", anchor), fmt.Sprintf("Vì sao %s quan trọng trong trải nghiệm của bạn?", anchor)},
			{fmt.Sprintf("What would you change or improve about %s?", anchor), fmt.Sprintf("Bạn sẽ thay đổi hoặc cải thiện điều gì về %s?", anchor)},
		}
	}
}

func tutorFollowUpType(intent string) string {
	switch intent {
	case "confirm_transcript":
		return "confirm_transcript"
	case "concrete_example":
		return "concrete_example"
	case "reason":
		return "personal_reason"
	case "contrast":
		return "tradeoff"
	case "question_control":
		return "question_control"
	case "synthesis":
		return "synthesis"
	case "next_step":
		return "next_step"
	case "story":
		return "sequence_and_feeling"
	case "opinion":
		return "evidence"
	case "plan":
		return "next_step"
	case "preference":
		return "reason_and_condition"
	case "question":
		return "clarify_and_personalise"
	case "short":
		return "why_or_when"
	case "correction_request":
		return "repair_and_reuse"
	default:
		return "concrete_example"
	}
}

func tutorPriorityMistake(mistakes []CategorizedMistake) (CategorizedMistake, bool) {
	best := CategorizedMistake{}
	bestScore := -1
	priority := map[string]int{
		"tense":          100,
		"grammar":        95,
		"preposition":    90,
		"word_choice":    80,
		"article":        70,
		"contraction":    45,
		"capitalization": 30,
		"spelling":       25,
	}
	for _, mistake := range mistakes {
		if strings.TrimSpace(mistake.Original) == "" || strings.TrimSpace(mistake.Correction) == "" {
			continue
		}
		score := priority[strings.ToLower(strings.TrimSpace(mistake.Category))]
		if score > bestScore {
			best = mistake
			bestScore = score
		}
	}
	return best, bestScore >= 0
}

func tutorApplyCorrections(transcript string, mistakes []CategorizedMistake) string {
	corrected := strings.TrimSpace(transcript)
	for _, mistake := range mistakes {
		original := strings.TrimSpace(mistake.Original)
		replacement := strings.TrimSpace(mistake.Correction)
		if original == "" || replacement == "" {
			continue
		}
		corrected = strings.ReplaceAll(corrected, original, replacement)
		corrected = strings.ReplaceAll(corrected, strings.ToLower(original), replacement)
	}
	return strings.TrimSpace(corrected)
}

func tutorCorrectionReasonEn(category, original, correction string) string {
	switch strings.ToLower(strings.TrimSpace(category)) {
	case "preposition":
		return fmt.Sprintf("In English, we say “%s”, not “%s”.", correction, original)
	case "tense":
		return "After the past auxiliary, use the base verb."
	case "grammar":
		return "This keeps the subject, verb, and sentence pattern aligned."
	case "word_choice":
		return "This is the more natural word choice in this context."
	case "article":
		return "The article needs to match the noun and the context."
	case "spelling", "capitalization", "contraction":
		return "Fix the word form before repeating the sentence."
	default:
		return "This keeps the sentence natural and precise."
	}
}

func tutorDirectAnswer(transcript, anchor string, mistakes []CategorizedMistake) (string, string) {
	lower := strings.ToLower(strings.TrimSpace(transcript))
	anchor = tutorLowerInitial(anchor)
	if strings.Contains(lower, "correct my") || strings.Contains(lower, "fix my") || strings.Contains(lower, "is this correct") || strings.Contains(lower, "how do i say") {
		corrected := tutorApplyCorrections(transcript, mistakes)
		if corrected != "" && !strings.EqualFold(corrected, strings.TrimSpace(transcript)) {
			return fmt.Sprintf("A natural version is: “%s”. The key pattern is worth reusing once in your own example.", corrected), fmt.Sprintf("Một cách diễn đạt tự nhiên hơn là: “%s”. Bạn hãy dùng lại mẫu chính xác này một lần trong ví dụ của mình.", corrected)
		}
		return "Your sentence is understandable. Keep the same idea, but make the key pattern more precise before extending it.", "Câu của bạn vẫn hiểu được. Hãy giữ nguyên ý nhưng làm chính xác mẫu câu chính trước khi mở rộng."
	}
	if strings.Contains(lower, "how can i improve") || strings.Contains(lower, "how do i improve") {
		return "Use a short loop: answer for 30 seconds, replay it, fix one repeated pattern, then say the same idea again with one new detail.", "Hãy dùng một vòng ngắn: trả lời 30 giây, nghe lại, sửa một mẫu lỗi lặp, rồi nói lại cùng ý với một chi tiết mới."
	}
	if strings.Contains(lower, "remote work") || strings.Contains(lower, "work from home") {
		if strings.Contains(lower, "what do you think") || strings.Contains(lower, "do you prefer") || strings.Contains(lower, "would you choose") {
			return "I would lean toward remote work for focused tasks, as long as regular check-ins protect collaboration.", "Mình nghiêng về làm việc từ xa khi cần tập trung, miễn là vẫn có những lần trao đổi đều để giữ sự phối hợp."
		}
	}
	if strings.Contains(lower, "communication") && strings.Contains(lower, "manager") && (strings.Contains(lower, "what do you think") || strings.HasPrefix(lower, "why ")) {
		return "Clear communication with a manager matters because it makes expectations, feedback, and next actions visible.", "Giao tiếp rõ ràng với quản lý quan trọng vì nó làm rõ kỳ vọng, phản hồi và bước tiếp theo."
	}
	if strings.Contains(lower, "what do you think") || strings.Contains(lower, "do you think") {
		return fmt.Sprintf("A balanced view is that %s can work well when you protect focused time and keep regular contact with your team.", anchor), fmt.Sprintf("Một góc nhìn cân bằng là %s có thể hiệu quả khi bạn giữ thời gian tập trung và vẫn kết nối đều với đội nhóm.", anchor)
	}
	if strings.Contains(lower, "do you prefer") || strings.Contains(lower, "would you choose") || strings.Contains(lower, "do you like") {
		return fmt.Sprintf("I would choose %s when it makes the routine more focused and practical.", anchor), fmt.Sprintf("Mình sẽ chọn %s khi lựa chọn đó giúp nhịp sinh hoạt tập trung và thực tế hơn.", anchor)
	}
	if strings.HasPrefix(lower, "why ") || strings.Contains(lower, " why ") {
		return fmt.Sprintf("The main reason is that %s can change how people organise their time and communicate.", anchor), fmt.Sprintf("Lý do chính là %s có thể thay đổi cách mọi người sắp xếp thời gian và giao tiếp.", anchor)
	}
	if strings.HasPrefix(lower, "how ") || strings.Contains(lower, " how ") {
		return fmt.Sprintf("A practical way to approach %s is to start with one small, repeatable habit.", anchor), fmt.Sprintf("Một cách thực tế để tiếp cận %s là bắt đầu bằng một thói quen nhỏ có thể lặp lại.", anchor)
	}
	return "", ""
}

func tutorRepairTargetSentence(transcript, original, correction string) string {
	transcript = strings.TrimSpace(transcript)
	original = strings.TrimSpace(original)
	correction = strings.TrimSpace(correction)
	if transcript == "" || original == "" || correction == "" {
		return correction
	}
	if strings.Contains(transcript, original) {
		return strings.TrimSpace(strings.Replace(transcript, original, correction, 1))
	}
	lowerTranscript := strings.ToLower(transcript)
	lowerOriginal := strings.ToLower(original)
	if index := strings.Index(lowerTranscript, lowerOriginal); index >= 0 {
		return strings.TrimSpace(transcript[:index] + correction + transcript[index+len(original):])
	}
	return correction
}

func tutorFirstUnusedTarget(transcript string, targetWords []string) string {
	lower := strings.ToLower(transcript)
	for _, target := range targetWords {
		clean := strings.TrimSpace(target)
		if clean != "" && !strings.Contains(lower, strings.ToLower(clean)) {
			return clean
		}
	}
	return ""
}

// buildTutorLearningAction makes the next learning move explicit. It is
// deliberately deterministic so an external model cannot turn feedback into
// a vague compliment or a list of disconnected tips.
func buildTutorLearningAction(
	transcript, anchor string,
	plan tutorResponsePlan,
	targetWords []string,
	mistakes []CategorizedMistake,
	opts SpeakingCoachOptions,
	isVi bool,
) tutorLearningAction {
	anchor = tutorLowerInitial(strings.TrimSpace(anchor))
	if anchor == "" {
		anchor = "this topic"
	}
	unusedTarget := tutorFirstUnusedTarget(transcript, targetWords)

	if plan.NextFocus == "confirm_transcript" {
		return tutorLearningAction{
			Type:              "confirm_transcript",
			Title:             "Confirm the key idea",
			TitleVi:           "Xác nhận lại ý chính",
			Instruction:       "Repeat the key idea a little more slowly, then add one short detail.",
			InstructionVi:     "Hãy nói lại ý chính chậm hơn một chút, rồi thêm một chi tiết ngắn.",
			SentenceFrame:     "My main point is ...",
			TargetPattern:     "clear key idea + one detail",
			SuccessCriteria:   []string{"clear transcript", "one complete sentence", "one concrete detail"},
			SuccessCriteriaVi: []string{"bản ghi rõ", "một câu hoàn chỉnh", "một chi tiết cụ thể"},
			SupportHint:       "Speak in two short chunks instead of one long sentence.",
			SupportHintVi:     "Chia thành hai cụm ngắn thay vì nói một câu quá dài.",
			Reason:            "The transcript is not reliable enough for a fair language correction yet.",
			ReasonVi:          "Bản ghi chưa đủ rõ để sửa ngôn ngữ một cách công bằng.",
		}
	}

	if first, ok := tutorPriorityMistake(mistakes); ok && strings.TrimSpace(first.Correction) != "" {
		target := tutorRepairTargetSentence(transcript, first.Original, first.Correction)
		return tutorLearningAction{
			Type:              "repair_and_reuse",
			Title:             "Repair one pattern, then reuse it",
			TitleVi:           "Sửa một mẫu, rồi dùng lại",
			Instruction:       fmt.Sprintf("Say the corrected idea once, then change one detail about %s.", anchor),
			InstructionVi:     fmt.Sprintf("Nói lại ý đã sửa một lần, rồi thay đổi một chi tiết về %s.", anchor),
			TargetSentence:    target,
			SentenceFrame:     fmt.Sprintf("Keep \"%s\", then add one new detail.", first.Correction),
			TargetPattern:     first.Correction,
			SuccessCriteria:   []string{fmt.Sprintf("use \"%s\" correctly", first.Correction), "keep the original meaning", "add one new detail"},
			SuccessCriteriaVi: []string{fmt.Sprintf("dùng đúng \"%s\"", first.Correction), "giữ nguyên ý chính", "thêm một chi tiết mới"},
			SupportHint:       fmt.Sprintf("Start with: \"%s\".", first.Correction),
			SupportHintVi:     fmt.Sprintf("Bắt đầu bằng mẫu: \"%s\".", first.Correction),
			Reason:            first.Reason,
			ReasonVi:          first.Reason,
		}
	}

	action := tutorLearningAction{TargetPattern: "complete answer + one meaningful link"}
	switch plan.NextFocus {
	case "reason":
		action = tutorLearningAction{
			Type:              "extend",
			Title:             "Add the reason",
			TitleVi:           "Thêm lý do",
			Instruction:       fmt.Sprintf("Answer in one sentence about %s using because or since.", anchor),
			InstructionVi:     fmt.Sprintf("Trả lời bằng một câu về %s và dùng because hoặc since.", anchor),
			TargetSentence:    fmt.Sprintf("I chose %s because it helps me stay focused.", anchor),
			SentenceFrame:     fmt.Sprintf("I chose %s because ...", anchor),
			TargetPattern:     "because/since + specific reason",
			SuccessCriteria:   []string{"one complete sentence", "because or since", "a personal reason"},
			SuccessCriteriaVi: []string{"một câu hoàn chỉnh", "because hoặc since", "một lý do cá nhân"},
			SupportHint:       "Give a reason, not another general opinion.",
			SupportHintVi:     "Nêu một lý do cụ thể, đừng lặp lại nhận xét chung.",
			Reason:            "A reason makes the learner's point easier to follow and remember.",
			ReasonVi:          "Một lý do cụ thể giúp ý của bạn dễ theo dõi và ghi nhớ hơn.",
		}
	case "concrete_example":
		action = tutorLearningAction{
			Type:              "transfer",
			Title:             "Move from idea to example",
			TitleVi:           "Chuyển từ ý kiến sang ví dụ",
			Instruction:       fmt.Sprintf("Give one real example connected to %s: situation, action, and result.", anchor),
			InstructionVi:     fmt.Sprintf("Đưa một ví dụ thật gắn với %s theo 3 bước: tình huống, hành động và kết quả.", anchor),
			TargetSentence:    fmt.Sprintf("For example, %s helped me finish a real task on time.", anchor),
			SentenceFrame:     "For example, when ..., I ..., so ...",
			TargetPattern:     "for example + situation + result",
			SuccessCriteria:   []string{"one real situation", "one action", "one result"},
			SuccessCriteriaVi: []string{"một tình huống thật", "một hành động", "một kết quả"},
			SupportHint:       "Use a recent task, place, person, or time marker.",
			SupportHintVi:     "Chọn một nhiệm vụ, địa điểm, người hoặc mốc thời gian gần đây.",
			Reason:            "Concrete evidence is the fastest way to make a speaking answer sound developed.",
			ReasonVi:          "Bằng chứng cụ thể là cách nhanh nhất để câu trả lời có chiều sâu hơn.",
		}
	case "contrast":
		action = tutorLearningAction{
			Type:              "transfer",
			Title:             "Add a balanced contrast",
			TitleVi:           "Thêm một ý đối chiếu cân bằng",
			Instruction:       fmt.Sprintf("Compare %s with one alternative using although, however, or while.", anchor),
			InstructionVi:     fmt.Sprintf("So sánh %s với một lựa chọn khác bằng although, however hoặc while.", anchor),
			TargetSentence:    fmt.Sprintf("Although %s has limits, I still find it useful in daily life.", anchor),
			SentenceFrame:     fmt.Sprintf("Although %s ..., I still ...", anchor),
			TargetPattern:     "although/however + contrast + position",
			SuccessCriteria:   []string{"name one advantage", "name one limitation", "keep a clear position"},
			SuccessCriteriaVi: []string{"nêu một ưu điểm", "nêu một hạn chế", "giữ quan điểm rõ"},
			SupportHint:       "Do not change your opinion; add the other side first.",
			SupportHintVi:     "Không cần đổi quan điểm; chỉ cần thêm mặt còn lại trước.",
			Reason:            "Contrast trains the learner to move from a simple opinion to a balanced answer.",
			ReasonVi:          "Đối chiếu giúp bạn chuyển từ ý kiến đơn sang câu trả lời cân bằng hơn.",
		}
	case "next_step":
		action = tutorLearningAction{
			Type:              "extend",
			Title:             "Turn the idea into an action",
			TitleVi:           "Biến ý tưởng thành hành động",
			Instruction:       fmt.Sprintf("State one realistic next step for %s with a time marker.", anchor),
			InstructionVi:     fmt.Sprintf("Nêu một bước tiếp theo thực tế cho %s và thêm mốc thời gian.", anchor),
			TargetSentence:    fmt.Sprintf("This week, I will practise %s in one real situation.", anchor),
			SentenceFrame:     "This week, I will ... so that ...",
			TargetPattern:     "time marker + will/plan to + action",
			SuccessCriteria:   []string{"a time marker", "one realistic action", "a clear purpose"},
			SuccessCriteriaVi: []string{"một mốc thời gian", "một hành động thực tế", "một mục đích rõ"},
			SupportHint:       "Make the step small enough to do this week.",
			SupportHintVi:     "Chọn bước đủ nhỏ để bạn thực sự làm được trong tuần này.",
			Reason:            "A time-bound next step turns speaking practice into a repeatable habit.",
			ReasonVi:          "Một bước có mốc thời gian biến luyện nói thành thói quen có thể lặp lại.",
		}
	case "question_control":
		action = tutorLearningAction{
			Type:              "extend",
			Title:             "Keep the conversation moving",
			TitleVi:           "Giữ cuộc hội thoại tiếp tục",
			Instruction:       fmt.Sprintf("Ask one natural follow-up question about %s.", anchor),
			InstructionVi:     fmt.Sprintf("Đặt một câu hỏi tiếp tự nhiên về %s.", anchor),
			TargetSentence:    "What would you recommend if I faced the same situation?",
			SentenceFrame:     "What would you recommend if ...?",
			TargetPattern:     "open follow-up question",
			SuccessCriteria:   []string{"one open question", "use the current topic", "invite a useful answer"},
			SuccessCriteriaVi: []string{"một câu hỏi mở", "bám đúng chủ đề hiện tại", "mời người kia trả lời"},
			SupportHint:       "Ask about an action, reason, result, or alternative.",
			SupportHintVi:     "Hỏi về hành động, lý do, kết quả hoặc lựa chọn khác.",
			Reason:            "Conversation control is part of real speaking, not just grammar accuracy.",
			ReasonVi:          "Điều khiển lượt hội thoại là năng lực nói thật, không chỉ là độ đúng ngữ pháp.",
		}
	case "synthesis":
		action = tutorLearningAction{
			Type:              "synthesis",
			Title:             "Synthesize the point",
			TitleVi:           "Chốt lại ý chính",
			Instruction:       fmt.Sprintf("Summarise your view of %s in one clear sentence with a reason or result.", anchor),
			InstructionVi:     fmt.Sprintf("Tóm tắt quan điểm về %s bằng một câu rõ, có lý do hoặc kết quả.", anchor),
			TargetSentence:    fmt.Sprintf("Overall, %s matters because it improves my daily routine.", anchor),
			SentenceFrame:     "Overall, ... because ...",
			TargetPattern:     "summary + reason/result",
			SuccessCriteria:   []string{"one concise summary", "one reason or result", "no new unrelated idea"},
			SuccessCriteriaVi: []string{"một câu tóm tắt ngắn", "một lý do hoặc kết quả", "không mở ý mới ngoài chủ đề"},
			SupportHint:       "Choose the one idea you want the listener to remember.",
			SupportHintVi:     "Chọn một ý duy nhất bạn muốn người nghe nhớ.",
			Reason:            "Synthesis shows whether the learner can control and close an answer.",
			ReasonVi:          "Tóm tắt cho thấy bạn có kiểm soát và kết thúc câu trả lời được hay không.",
		}
	default:
		action = tutorLearningAction{
			Type:              "extend",
			Title:             "Add one meaningful layer",
			TitleVi:           "Thêm một lớp ý có nghĩa",
			Instruction:       fmt.Sprintf("Keep your idea about %s and add one reason or real detail.", anchor),
			InstructionVi:     fmt.Sprintf("Giữ ý về %s và thêm một lý do hoặc chi tiết thật.", anchor),
			TargetSentence:    fmt.Sprintf("I find %s useful because it helps me in real life.", anchor),
			SentenceFrame:     "I find ... useful because ...",
			TargetPattern:     "idea + because + real-life link",
			SuccessCriteria:   []string{"one complete sentence", "one meaningful link", "stay on topic"},
			SuccessCriteriaVi: []string{"một câu hoàn chỉnh", "một mối liên hệ có nghĩa", "bám đúng chủ đề"},
			SupportHint:       "Start with the frame, then replace only one part.",
			SupportHintVi:     "Bắt đầu bằng khung câu, rồi chỉ thay một phần bằng ý của bạn.",
			Reason:            "One controlled extension is more useful than several new corrections at once.",
			ReasonVi:          "Một lần mở rộng có kiểm soát hữu ích hơn nhiều lỗi mới cùng lúc.",
		}
	}

	if unusedTarget != "" {
		action.TargetPattern = fmt.Sprintf("%s + your own meaning", unusedTarget)
		action.Instruction = strings.TrimSpace(action.Instruction + fmt.Sprintf(" If it fits, include \"%s\".", unusedTarget))
		action.InstructionVi = strings.TrimSpace(action.InstructionVi + fmt.Sprintf(" Nếu phù hợp, hãy lồng ghép \"%s\".", unusedTarget))
		action.SuccessCriteria = append(action.SuccessCriteria, fmt.Sprintf("use target phrase: %s", unusedTarget))
		action.SuccessCriteriaVi = append(action.SuccessCriteriaVi, fmt.Sprintf("dùng cụm mục tiêu: %s", unusedTarget))
	}
	if opts.TeachingMode == "pronunciation_drill" {
		action.SupportHint = strings.TrimSpace(action.SupportHint + " Say the target phrase slowly once, then at your natural pace.")
		action.SupportHintVi = strings.TrimSpace(action.SupportHintVi + " Đọc cụm mục tiêu chậm một lần, rồi nói ở tốc độ tự nhiên.")
	}
	_ = isVi // Both language variants are returned so the client can switch instantly.
	return action
}

func buildTutorResponsePlan(transcript, topicTitle string, targetWords []string, history []SpeakingTurn, mistakes []CategorizedMistake, opts SpeakingCoachOptions, isVi bool) tutorResponsePlan {
	intent := tutorResponseIntent(transcript)
	anchor := tutorAnchor(transcript, topicTitle, targetWords)
	stage := tutorConversationStage(history, opts)
	focus := tutorNextFocus(transcript, history, opts)
	questionIntent := focus
	if intent == "correction_request" && focus != "confirm_transcript" {
		questionIntent = "correction_request"
	}
	if questionIntent == "" {
		questionIntent = intent
	}
	dialogueMove := "extend"
	if focus == "confirm_transcript" {
		dialogueMove = "confirm_transcript"
	} else if len(mistakes) > 0 {
		dialogueMove = "repair_and_extend"
	} else if intent == "question" || intent == "correction_request" {
		dialogueMove = "answer_and_extend"
	} else if stage == "establish" {
		dialogueMove = "establish_context"
	} else if stage == "transfer" || stage == "synthesise" {
		dialogueMove = "challenge_and_transfer"
	}

	candidates := tutorQuestionCandidates(questionIntent, anchor, opts)
	selected := candidates[0]
	for _, candidate := range candidates {
		if !tutorQuestionUsed(candidate[0], history) {
			selected = candidate
			break
		}
	}

	plan := tutorResponsePlan{
		DialogueMove: dialogueMove,
		Anchor:       anchor,
		TurnStage:    stage,
		NextFocus:    focus,
		FollowUpType: tutorFollowUpType(questionIntent),
		Question:     selected[0],
		QuestionVi:   selected[1],
		Evidence:     tutorEvidenceEn(intent, anchor, transcript),
		EvidenceVi:   tutorEvidenceVi(intent, anchor, transcript),
	}
	if focus == "confirm_transcript" {
		plan.Evidence = "I may have missed part of your recording, so I do not want to correct the wrong words."
		plan.EvidenceVi = "Mình có thể đã nghe thiếu một phần bản ghi nên không muốn sửa nhầm câu của bạn."
	} else if intent == "question" || intent == "correction_request" {
		plan.DirectAnswer, plan.DirectAnswerVi = tutorDirectAnswer(transcript, anchor, mistakes)
	}
	if focus != "confirm_transcript" {
		first, hasMistake := tutorPriorityMistake(mistakes)
		if !hasMistake {
			first = CategorizedMistake{}
		}
		if strings.TrimSpace(first.Original) != "" && strings.TrimSpace(first.Correction) != "" {
			plan.MicroCorrection, plan.MicroCorrectionVi = tutorNaturalMicroCorrection(first)
		}
	}

	plan.Suggestions = buildTutorSuggestions(anchor, targetWords, intent, transcript)
	targetCefr := opts.UserLevel
	if targetCefr == "" || targetCefr == "auto" {
		targetCefr = "B1"
	}
	plan.TieredSuggestions = []TieredSuggestion{
		{Tier: "comfort", Cefr: targetCefr, Text: plan.Suggestions[0]},
		{Tier: "target", Cefr: nextStretchCefr(targetCefr), Text: plan.Suggestions[1]},
		{Tier: "stretch", Cefr: nextStretchCefr(nextStretchCefr(targetCefr)), Text: plan.Suggestions[2]},
	}
	return plan
}

func tutorEvidenceEn(intent, anchor, transcript string) string {
	anchor = tutorLowerInitial(anchor)
	reason := tutorReasonClause(transcript)
	if reason != "" {
		if strings.Contains(strings.ToLower(transcript), " so ") || strings.HasPrefix(strings.ToLower(strings.TrimSpace(transcript)), "so ") {
			return fmt.Sprintf("You linked %s to a clear goal: “%s”. That makes your point easy to follow.", anchor, reason)
		}
		return fmt.Sprintf("You gave a clear reason for %s: “%s”. That makes your point easy to follow.", anchor, reason)
	}
	switch intent {
	case "story":
		if tutorCoverage(transcript).Time {
			return fmt.Sprintf("You gave the listener a time marker around %s, so the story already has a clear starting point.", anchor)
		}
		return fmt.Sprintf("The detail about %s gives your story a clear shape; add the next event and result.", anchor)
	case "opinion":
		return fmt.Sprintf("You made a clear point about %s. Adding a comparison or consequence would make the opinion more convincing.", anchor)
	case "plan":
		return fmt.Sprintf("You stated a concrete intention around %s. Adding a time marker or success measure would make the plan more actionable.", anchor)
	case "preference":
		return fmt.Sprintf("You made a clear choice about %s. A real situation would show why that choice works for you.", anchor)
	case "question":
		return fmt.Sprintf("You raised a useful question about %s.", anchor)
	case "statement":
		return fmt.Sprintf("You introduced %s clearly. The next useful layer is the result it creates in your real life.", anchor)
	default:
		return fmt.Sprintf("Your answer gives us a clear starting point around %s.", anchor)
	}
}

func tutorEvidenceVi(intent, anchor, transcript string) string {
	anchor = tutorLowerInitial(anchor)
	reason := tutorReasonClause(transcript)
	if reason != "" {
		if strings.Contains(strings.ToLower(transcript), " so ") || strings.HasPrefix(strings.ToLower(strings.TrimSpace(transcript)), "so ") {
			return fmt.Sprintf("Bạn đã nối %s với một mục tiêu cụ thể: “%s”. Vì vậy ý của bạn có hướng khá rõ.", anchor, reason)
		}
		return fmt.Sprintf("Bạn đã nêu rõ lý do cho %s: “%s”. Mối liên hệ giữa ý chính và lý do giúp câu dễ theo dõi hơn.", anchor, reason)
	}
	switch intent {
	case "story":
		if tutorCoverage(transcript).Time {
			return fmt.Sprintf("Bạn đã đưa một mốc thời gian quanh %s nên câu chuyện đã có điểm bắt đầu khá rõ.", anchor)
		}
		return fmt.Sprintf("Chi tiết về %s giúp câu chuyện rõ hình hơn; hãy thêm sự kiện tiếp theo và kết quả.", anchor)
	case "opinion":
		return fmt.Sprintf("Bạn đã nêu rõ quan điểm về %s. Thêm một so sánh hoặc hệ quả sẽ làm lập luận thuyết phục hơn.", anchor)
	case "plan":
		return fmt.Sprintf("Bạn đã nêu một ý định cụ thể quanh %s. Thêm mốc thời gian hoặc tiêu chí kết quả sẽ làm kế hoạch thực tế hơn.", anchor)
	case "preference":
		return fmt.Sprintf("Bạn đã đưa ra lựa chọn rõ ràng về %s. Một tình huống thật sẽ cho thấy vì sao lựa chọn đó phù hợp với bạn.", anchor)
	case "question":
		return fmt.Sprintf("Bạn vừa đặt một câu hỏi khá hữu ích về %s.", anchor)
	case "statement":
		return fmt.Sprintf("Bạn đã giới thiệu %s khá rõ. Lớp ý tiếp theo nên là kết quả của điều đó trong đời sống thật.", anchor)
	default:
		return fmt.Sprintf("Câu trả lời của bạn tạo một điểm bắt đầu rõ ràng quanh %s.", anchor)
	}
}

func buildTutorSuggestions(anchor string, targetWords []string, intent, transcript string) []string {
	anchor = tutorLowerInitial(strings.TrimSpace(anchor))
	phrase := anchor
	if strings.TrimSpace(phrase) == "" && len(targetWords) > 0 && strings.TrimSpace(targetWords[0]) != "" {
		phrase = tutorLowerInitial(strings.TrimSpace(targetWords[0]))
	}
	if strings.TrimSpace(phrase) == "" {
		phrase = "this topic"
	}
	lowerPhrase := strings.ToLower(phrase)
	reason := tutorReasonClause(transcript)
	if strings.Contains(lowerPhrase, "remote work") || strings.Contains(lowerPhrase, "work from home") {
		return []string{
			"I would lean toward remote work for focused tasks, as long as I keep regular check-ins.",
			"In my experience, working remotely is most useful when I need uninterrupted time.",
			"Although remote work gives me more focus, I still make time for clear team communication.",
		}
	}
	if strings.Contains(lowerPhrase, "communication with") && strings.Contains(lowerPhrase, "manager") {
		return []string{
			"I want to improve communication with my manager because it helps me clarify priorities.",
			"I can communicate more clearly by explaining the situation and agreeing on the next step.",
			"Although these conversations can feel difficult, clear communication helps us avoid confusion.",
		}
	}
	switch intent {
	case "opinion":
		if reason != "" {
			return []string{
				fmt.Sprintf("I prefer %s because %s.", phrase, reason),
				fmt.Sprintf("For example, %s helps me when I need to handle a real task.", phrase),
				fmt.Sprintf("Although %s has some limits, I still value it because %s.", phrase, reason),
			}
		}
		return []string{
			fmt.Sprintf("I think %s is useful because it helps me handle a real task.", phrase),
			fmt.Sprintf("In my experience, %s matters most when I need a practical solution.", phrase),
			fmt.Sprintf("Although %s has some limits, I still value it because it supports a longer-term goal.", phrase),
		}
	case "story":
		return []string{
			fmt.Sprintf("I first experienced %s a few years ago, and it stayed with me.", phrase),
			fmt.Sprintf("After %s happened, I realised how much it affected my routine.", phrase),
			fmt.Sprintf("Looking back, %s was memorable because it changed the way I approached the situation.", phrase),
		}
	case "plan":
		return []string{
			fmt.Sprintf("I will start with one small step related to %s this week.", phrase),
			fmt.Sprintf("My plan is to practise %s consistently and review the result each weekend.", phrase),
			"If the first approach does not work, I will adjust it while keeping the same goal.",
		}
	default:
		return []string{
			fmt.Sprintf("I chose %s because it is useful in my daily life.", phrase),
			fmt.Sprintf("For me, %s works best when I need a clear and practical option.", phrase),
			fmt.Sprintf("What makes %s valuable is the way it supports a longer-term goal.", phrase),
		}
	}
}

func tutorHasAnchor(reply, anchor string) bool {
	anchorWords := tutorContentWords(anchor)
	if len(anchorWords) == 0 {
		return true
	}
	lower := strings.ToLower(reply)
	matched := 0
	for _, word := range anchorWords {
		if strings.Contains(lower, strings.ToLower(word)) {
			matched++
		}
	}
	return matched >= len(anchorWords) || matched >= 2
}

func tutorWeakQuestion(question string, history []SpeakingTurn) bool {
	clean := strings.TrimSpace(question)
	if clean == "" || tutorQuestionUsed(clean, history) {
		return true
	}
	lower := strings.ToLower(clean)
	for _, generic := range []string{"tell me more", "what about you", "how about you", "can you elaborate", "say more"} {
		if strings.Contains(lower, generic) {
			return true
		}
	}
	return false
}

func tutorGenericReply(reply string) bool {
	lower := strings.ToLower(strings.TrimSpace(reply))
	if lower == "" || len(tutorWords(lower)) < 5 {
		return true
	}
	genericPhrases := []string{
		"tell me more",
		"that's interesting",
		"that sounds interesting",
		"great example",
		"that's a thoughtful perspective",
		"how about you",
		"i'm curious",
	}
	for _, phrase := range genericPhrases {
		if strings.Contains(lower, phrase) {
			return true
		}
	}
	return false
}

// tutorCannedReply catches prose that is technically valid but still sounds
// like an evaluation template. The learner should hear a short human reply;
// detailed evidence remains available in the structured response fields.
func tutorCannedReply(reply string) bool {
	lower := strings.ToLower(strings.TrimSpace(reply))
	if lower == "" {
		return true
	}
	for _, phrase := range []string{
		"one useful correction",
		"one important correction",
		"you gave a clear reason",
		"that makes your point easy to follow",
		"try the corrected pattern",
		"your answer gives us a clear starting point",
		"the next useful layer is",
		"mối liên hệ giữa ý chính và lý do",
		"một chỉnh sửa quan trọng",
	} {
		if strings.Contains(lower, phrase) {
			return true
		}
	}
	return false
}

func tutorNaturalMicroCorrection(mistake CategorizedMistake) (string, string) {
	original := strings.TrimSpace(mistake.Original)
	correction := strings.TrimSpace(mistake.Correction)
	if original == "" || correction == "" {
		return "", ""
	}

	switch strings.ToLower(strings.TrimSpace(mistake.Category)) {
	case "preposition":
		return fmt.Sprintf("Small fix: say “%s”, not “%s”.", correction, original), fmt.Sprintf("Một chỗ nhỏ cần sửa: dùng “%s”, không phải “%s”.", correction, original)
	case "tense":
		return fmt.Sprintf("For this sentence, use “%s” instead of “%s”.", correction, original), fmt.Sprintf("Với câu này, dùng “%s” thay cho “%s”.", correction, original)
	case "spelling", "capitalization", "contraction":
		return fmt.Sprintf("Tiny form fix: “%s” → “%s”.", original, correction), fmt.Sprintf("Một chỉnh sửa nhỏ về dạng từ: “%s” → “%s”.", original, correction)
	default:
		return fmt.Sprintf("A quick fix: “%s” → “%s”.", original, correction), fmt.Sprintf("Một chỉnh sửa nhanh: “%s” → “%s”.", original, correction)
	}
}

func tutorNaturalLead(intent, stage string, hasReason bool) (string, string) {
	if hasReason {
		switch intent {
		case "opinion", "preference":
			return "I see what you mean.", "Mình hiểu ý bạn."
		case "plan":
			return "That sounds like a workable plan.", "Nghe như một kế hoạch khá thực tế."
		case "story":
			return "That sounds like a memorable moment.", "Nghe như một khoảnh khắc đáng nhớ."
		default:
			return "I get the main idea.", "Mình nắm được ý chính rồi."
		}
	}

	switch intent {
	case "story":
		return "That sounds like a useful moment to explore.", "Đó là một khoảnh khắc đáng để đào sâu thêm."
	case "opinion":
		return "I see your point.", "Mình hiểu quan điểm của bạn."
	case "plan":
		return "That gives us a clear direction.", "Ý đó cho mình một hướng khá rõ."
	case "preference":
		return "That sounds like a good fit for you.", "Nghe như một lựa chọn khá hợp với bạn."
	case "short":
		return "I get the main idea.", "Mình nắm được ý chính rồi."
	default:
		if stage == "transfer" || stage == "synthesise" {
			return "I see where you are going with this.", "Mình hiểu hướng bạn đang triển khai."
		}
		return "I get the idea.", "Mình hiểu ý bạn."
	}
}

// tutorNaturalReply keeps the visible prose conversational while the plan and
// learning action carry the deeper diagnosis. This prevents the tutor from
// sounding like it is reading an assessment report aloud.
func tutorNaturalReply(plan tutorResponsePlan, transcript string, mistakes []CategorizedMistake) (string, string) {
	if plan.DialogueMove == "confirm_transcript" || plan.NextFocus == "confirm_transcript" {
		return strings.TrimSpace(plan.Evidence + " " + plan.Question), strings.TrimSpace(plan.EvidenceVi + " " + plan.QuestionVi)
	}

	intent := tutorResponseIntent(transcript)
	partsEn := make([]string, 0, 3)
	partsVi := make([]string, 0, 3)
	if plan.DirectAnswer != "" {
		partsEn = append(partsEn, plan.DirectAnswer)
		partsVi = append(partsVi, plan.DirectAnswerVi)
	} else {
		leadEn, leadVi := tutorNaturalLead(intent, plan.TurnStage, tutorReasonClause(transcript) != "")
		partsEn = append(partsEn, leadEn)
		partsVi = append(partsVi, leadVi)
	}

	if intent != "correction_request" {
		if first, ok := tutorPriorityMistake(mistakes); ok {
			if correctionEn, correctionVi := tutorNaturalMicroCorrection(first); correctionEn != "" {
				partsEn = append(partsEn, correctionEn)
				partsVi = append(partsVi, correctionVi)
			}
		}
	}
	if strings.TrimSpace(plan.Question) != "" {
		partsEn = append(partsEn, plan.Question)
		partsVi = append(partsVi, plan.QuestionVi)
	}
	return strings.TrimSpace(strings.Join(partsEn, " ")), strings.TrimSpace(strings.Join(partsVi, " "))
}

func tutorReplyWithPlan(plan tutorResponsePlan) (string, string) {
	replyEn := plan.Evidence
	replyVi := plan.EvidenceVi
	if plan.DirectAnswer != "" {
		replyEn = plan.DirectAnswer
		replyVi = plan.DirectAnswerVi
	}
	if plan.MicroCorrection != "" {
		replyEn += " " + plan.MicroCorrection
		replyVi += " " + plan.MicroCorrectionVi
	}
	replyEn += " " + plan.Question
	replyVi += " " + plan.QuestionVi
	return strings.TrimSpace(replyEn), strings.TrimSpace(replyVi)
}

func tutorMap(plan tutorResponsePlan) map[string]any {
	return map[string]any{
		"dialogueMove":      plan.DialogueMove,
		"turnStage":         plan.TurnStage,
		"nextFocus":         plan.NextFocus,
		"responseEvidence":  plan.Evidence,
		"directAnswer":      plan.DirectAnswer,
		"followUpType":      plan.FollowUpType,
		"microCorrection":   plan.MicroCorrection,
		"microCorrectionVi": plan.MicroCorrectionVi,
	}
}

// improveTutorResponse is deliberately deterministic around the LLM. The
// model can write the natural prose, but this guard prevents generic/repeated
// questions from reaching the learner and supplies a grounded reply on the
// fallback path.
func improveTutorResponse(res map[string]any, transcript, topicTitle string, targetWords []string, history []SpeakingTurn, mistakes []CategorizedMistake, opts SpeakingCoachOptions, isVi bool, preferPlanner bool) {
	plan := buildTutorResponsePlan(transcript, topicTitle, targetWords, history, mistakes, opts, isVi)
	for key, value := range tutorMap(plan) {
		res[key] = value
	}
	// Keep the next move explicit and testable. The prose reply remains short;
	// the client renders this action as the learner's one-step practice loop.
	action := buildTutorLearningAction(transcript, plan.Anchor, plan, targetWords, mistakes, opts, isVi)
	res["nextLearningAction"] = action
	res["responseAnchor"] = plan.Anchor
	res["nextQuestion"] = plan.Question

	llmReply := jsonStringField(res, "aiReplyText")
	llmReplyVi := jsonStringField(res, "aiReplyTextVi")
	naturalReplyEn, naturalReplyVi := tutorNaturalReply(plan, transcript, mistakes)
	if preferPlanner || plan.DialogueMove == "confirm_transcript" || tutorGenericReply(llmReply) || tutorCannedReply(llmReply) {
		llmReply, llmReplyVi = naturalReplyEn, naturalReplyVi
	} else {
		if !tutorHasAnchor(llmReply, plan.Anchor) {
			leadEn, _ := tutorNaturalLead(tutorResponseIntent(transcript), plan.TurnStage, tutorReasonClause(transcript) != "")
			llmReply = strings.TrimSpace(leadEn + " " + llmReply)
		}
		if first, ok := tutorPriorityMistake(mistakes); ok {
			correctionEn, _ := tutorNaturalMicroCorrection(first)
			if correctionEn != "" && !strings.Contains(strings.ToLower(llmReply), strings.ToLower(first.Correction)) {
				llmReply = strings.TrimSpace(llmReply + " " + correctionEn)
			}
		}
		if !tutorContainsQuestion(llmReply) {
			llmReply = strings.TrimSpace(llmReply + " " + plan.Question)
		}
		if strings.TrimSpace(llmReplyVi) == "" || tutorGenericReply(llmReplyVi) || tutorCannedReply(llmReplyVi) {
			llmReplyVi = naturalReplyVi
		}
	}
	res["aiReplyText"] = strings.TrimSpace(llmReply)
	res["aiReplyTextVi"] = strings.TrimSpace(llmReplyVi)
	if preferPlanner {
		res["suggestedResponses"] = plan.Suggestions
		res["tieredSuggestions"] = plan.TieredSuggestions
	}
}
