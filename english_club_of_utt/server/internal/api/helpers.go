package api

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"math"
	"regexp"
	"strings"
)

type DBLexiconMatch struct {
	Word       string
	Meaning    string
	Note       string
	Examples   []string
	Phonetic   string
	TopicTitle string
	Eyebrow    string
}

// lookupWordInDB queries PostgreSQL vocabulary_topics (~10,000 Oxford & IELTS entries)
func lookupWordInDB(db *sql.DB, word string) *DBLexiconMatch {
	clean := strings.ToLower(strings.TrimSpace(word))
	if clean == "" || db == nil {
		return nil
	}

	var rowRaw []byte
	var topicTitle, eyebrow string
	err := db.QueryRow(`
		SELECT r, vt.title, COALESCE(vt.eyebrow, '')
		FROM vocabulary_topics vt,
		     jsonb_array_elements(vt.cards_data->'rows') AS r
		WHERE LOWER(r->>0) = $1
		LIMIT 1
	`, clean).Scan(&rowRaw, &topicTitle, &eyebrow)
	if err != nil {
		return nil
	}

	var arr []any
	if err := json.Unmarshal(rowRaw, &arr); err != nil || len(arr) < 5 {
		return nil
	}

	match := &DBLexiconMatch{
		Word:       fmt.Sprint(arr[0]),
		Meaning:    fmt.Sprint(arr[1]),
		Note:       fmt.Sprint(arr[2]),
		Phonetic:   fmt.Sprint(arr[4]),
		TopicTitle: topicTitle,
		Eyebrow:    eyebrow,
	}

	if exList, ok := arr[3].([]any); ok {
		for _, item := range exList {
			if s, ok := item.(string); ok && strings.TrimSpace(s) != "" {
				match.Examples = append(match.Examples, s)
			}
		}
	}
	return match
}

// buildGrammarDiagnosis produces accurate, concise, authentic grammar feedback and real examples
func buildGrammarDiagnosis(question, chosen, correct, contextRule string, isVi bool) map[string]any {
	cLower := strings.ToLower(strings.TrimSpace(correct))
	qLower := strings.ToLower(question)

	var whyWrong, whyCorrect, reflexRule, exEn, exVi string

	switch {
	case cLower == "is" || cLower == "are" || cLower == "am":
		if isVi {
			whyWrong = fmt.Sprintf("\"%s\" không khớp ngôi hoặc số ít/nhiều với chủ ngữ trong câu.", chosen)
			whyCorrect = fmt.Sprintf("Chủ ngữ trong câu yêu cầu dạng động từ to be \"%s\".", correct)
			reflexRule = "I -> am | He/She/It, danh từ số ít -> is | You/We/They, số nhiều -> are."
			exEn = "The students are ready, and the teacher is here."
			exVi = "Các học sinh đã sẵn sàng, và giáo viên đang ở đây."
		} else {
			whyWrong = fmt.Sprintf("\"%s\" does not agree in person or number with the subject.", chosen)
			whyCorrect = fmt.Sprintf("The subject requires the 'to be' form \"%s\".", correct)
			reflexRule = "I -> am | He/She/It, singular -> is | You/We/They, plural -> are."
			exEn = "The students are ready, and the teacher is here."
			exVi = exEn
		}
	case cLower == "a" || cLower == "an" || cLower == "the":
		if isVi {
			whyWrong = fmt.Sprintf("Mạo từ \"%s\" chưa đúng với âm đầu hoặc tính xác định của danh từ.", chosen)
			whyCorrect = fmt.Sprintf("Dùng \"%s\" ở vị trí này để phù hợp phát âm và ngữ cảnh xác định.", correct)
			reflexRule = "a + phụ âm (a university) | an + nguyên âm phát âm (an hour) | the + danh từ đã xác định."
			exEn = "She bought an umbrella and waited for the bus."
			exVi = "Cô ấy mua một chiếc ô và đợi chuyến xe buýt."
		} else {
			whyWrong = fmt.Sprintf("The article \"%s\" mismatches the noun's initial sound or definiteness.", chosen)
			whyCorrect = fmt.Sprintf("\"%s\" properly matches the phonetic or contextual requirement.", correct)
			reflexRule = "a + consonant sound | an + vowel sound (an honest person) | the + specific noun."
			exEn = "She bought an umbrella and waited for the bus."
			exVi = exEn
		}
	case cLower == "has lived" || cLower == "have lived" || strings.HasPrefix(cLower, "has ") || strings.HasPrefix(cLower, "have "):
		if isVi {
			whyWrong = fmt.Sprintf("\"%s\" chỉ diễn tả một thời điểm tách rời, chưa thể hiện sự kéo dài tới hiện tại.", chosen)
			whyCorrect = fmt.Sprintf("Thì hiện tại hoàn thành \"%s\" nối liền quá khứ với hiện tại (dấu hiệu since/for).", correct)
			reflexRule = "S + have/has + V3/ed khi có since, for, already, yet, ever."
			exEn = "He has lived in Da Nang since 2019."
			exVi = "Anh ấy đã sống ở Đà Nẵng từ năm 2019 đến nay."
		} else {
			whyWrong = fmt.Sprintf("\"%s\" fails to connect the past action to the present.", chosen)
			whyCorrect = fmt.Sprintf("Present Perfect \"%s\" links a past start to the present (since/for).", correct)
			reflexRule = "Use have/has + past participle with 'since', 'for', 'already', 'yet'."
			exEn = "He has lived in Da Nang since 2019."
			exVi = exEn
		}
	case cLower == "were" || (strings.Contains(qLower, "if ") && strings.Contains(cLower, "would")):
		if isVi {
			whyWrong = fmt.Sprintf("Trong câu giả định trái với thực tế ở hiện tại, không chia động từ theo kiểu thông thường như \"%s\".", chosen)
			whyCorrect = fmt.Sprintf("Câu điều kiện loại 2 dùng quá khứ giả định (to be luôn dùng \"were\", mệnh đề chính dùng \"would + V\").")
			reflexRule = "If + S + V2/were, S + would + V-nguyên mẫu."
			exEn = "If I were you, I would start practicing earlier."
			exVi = "Nếu tôi là bạn, tôi sẽ bắt đầu luyện tập sớm hơn."
		} else {
			whyWrong = fmt.Sprintf("\"%s\" does not express the unreal conditional mood.", chosen)
			whyCorrect = fmt.Sprintf("Second conditional uses \"%s\" for hypothetical situations.", correct)
			reflexRule = "If + S + past simple (were), S + would + base verb."
			exEn = "If I were you, I would start practicing earlier."
			exVi = exEn
		}
	case cLower == "in" || cLower == "on" || cLower == "at":
		if isVi {
			whyWrong = fmt.Sprintf("Giới từ \"%s\" không đi với đơn vị thời gian/không gian trong câu này.", chosen)
			whyCorrect = fmt.Sprintf("Giới từ \"%s\" là lựa chọn chuẩn xác cho cụm từ chỉ thời gian/vị trí này.", correct)
			reflexRule = "at + giờ/điểm cụ thể | on + thứ/ngày/bề mặt | in + tháng/năm/không gian kín."
			exEn = "The workshop starts at 9 a.m. on Monday in Room 204."
			exVi = "Buổi hội thảo bắt đầu lúc 9 giờ sáng thứ Hai tại phòng 204."
		} else {
			whyWrong = fmt.Sprintf("Preposition \"%s\" does not collocate with this time or place noun.", chosen)
			whyCorrect = fmt.Sprintf("\"%s\" is the accurate preposition for this expression.", correct)
			reflexRule = "at + exact time/point | on + day/date/surface | in + month/year/enclosed space."
			exEn = "The workshop starts at 9 a.m. on Monday in Room 204."
			exVi = exEn
		}
	case strings.Contains(cLower, "will be ") || strings.Contains(cLower, "was ") || strings.Contains(cLower, "is being"):
		if isVi {
			whyWrong = fmt.Sprintf("Dạng chủ động \"%s\" không hợp nghĩa vì chủ ngữ là đối tượng chịu tác động.", chosen)
			whyCorrect = fmt.Sprintf("Dùng thể bị động \"%s\" (be + V3/ed) để nhấn mạnh hành động tác động lên chủ ngữ.", correct)
			reflexRule = "Thể bị động: S + be (chia theo thì) + V3/ed (+ by O)."
			exEn = "The final report will be submitted tomorrow."
			exVi = "Bản báo cáo cuối cùng sẽ được nộp vào ngày mai."
		} else {
			whyWrong = fmt.Sprintf("Active form \"%s\" makes the object perform the action incorrectly.", chosen)
			whyCorrect = fmt.Sprintf("Passive structure \"%s\" correctly places focus on the receiver.", correct)
			reflexRule = "Passive voice: Subject + be (tense) + Past Participle (V3/ed)."
			exEn = "The final report will be submitted tomorrow."
			exVi = exEn
		}
	default:
		filledCorrect := strings.ReplaceAll(question, "___", correct)
		if filledCorrect == question {
			filledCorrect = fmt.Sprintf("Using \"%s\" completes the sentence naturally.", correct)
		}
		if isVi {
			whyWrong = fmt.Sprintf("\"%s\" không phù hợp với cấu trúc câu hoặc ngữ nghĩa tại vị trí trống.", chosen)
			whyCorrect = fmt.Sprintf("\"%s\" đáp ứng đúng loại từ, thì hoặc cụm từ cố định của câu.", correct)
			if contextRule != "" {
				reflexRule = contextRule
			} else {
				reflexRule = "Kiểm tra từ loại cần điền (danh/động/tính/trạng từ) và các từ đi kèm xung quanh chỗ trống."
			}
			exEn = filledCorrect
			exVi = fmt.Sprintf("Câu hoàn chỉnh chuẩn ngữ pháp với \"%s\".", correct)
		} else {
			whyWrong = fmt.Sprintf("\"%s\" creates a grammatical or contextual mismatch in this slot.", chosen)
			whyCorrect = fmt.Sprintf("\"%s\" fits the required part of speech, tense, or collocation.", correct)
			if contextRule != "" {
				reflexRule = contextRule
			} else {
				reflexRule = "Check surrounding cue words and the required part of speech."
			}
			exEn = filledCorrect
			exVi = filledCorrect
		}
	}

	if contextRule != "" && reflexRule != contextRule {
		reflexRule = contextRule
	}

	summary := fmt.Sprintf("Bạn chọn \"%s\", đáp án đúng là \"%s\".", chosen, correct)
	if !isVi {
		summary = fmt.Sprintf("You picked \"%s\"; the accurate answer is \"%s\".", chosen, correct)
	}

	return map[string]any{
		"errorSummary": summary,
		"whyWrong":     whyWrong,
		"whyCorrect":   whyCorrect,
		"reflexRule":   reflexRule,
		"similarExample": map[string]string{
			"sentence":    exEn,
			"translation": exVi,
		},
	}
}

type speakingMistake struct {
	Original   string `json:"original"`
	Correction string `json:"correction"`
	Reason     string `json:"reason"`
}

var speakingPatterns = []struct {
	re       *regexp.Regexp
	orig     string
	corr     string
	reasonVi string
	reasonEn string
}{
	{
		re:       regexp.MustCompile(`(?i)\bi am agree\b`),
		orig:     "I am agree",
		corr:     "I agree",
		reasonVi: "'Agree' là động từ thường, không đi kèm 'am/is/are' ở thể chủ động.",
		reasonEn: "'Agree' is an active verb; do not pair it with 'am/is/are'.",
	},
	{
		re:       regexp.MustCompile(`(?i)\bdidn't (went|saw|had|did|ate|bought|came|took|made)\b`),
		orig:     "didn't + V2",
		corr:     "didn't + V (nguyên mẫu)",
		reasonVi: "Sau trợ động từ 'didn't', động từ chính luôn trả về dạng nguyên mẫu không 'to'.",
		reasonEn: "Always use the base verb form after 'didn't'.",
	},
	{
		re:       regexp.MustCompile(`(?i)\b(he|she|it) (go|don't|have|do|work|like|live)\b`),
		orig:     "He/She + V nguyên mẫu",
		corr:     "He/She + V-s/es (hoặc doesn't / has)",
		reasonVi: "Chủ ngữ ngôi thứ 3 số ít ở hiện tại đơn cần thêm -s/-es hoặc dùng 'doesn't / has'.",
		reasonEn: "Third-person singular subjects require -s/-es, 'doesn't', or 'has'.",
	},
	{
		re:       regexp.MustCompile(`(?i)\b(informations|advices|homeworks|equipments|knowledges)\b`),
		orig:     "danh từ không đếm được thêm -s",
		corr:     "information / advice / homework (không có -s)",
		reasonVi: "'Information, advice, homework, equipment' là danh từ không đếm được, không thêm -s.",
		reasonEn: "Uncountable nouns like 'information' or 'advice' never take a plural '-s'.",
	},
	{
		re:       regexp.MustCompile(`(?i)\bdepend of\b`),
		orig:     "depend of",
		corr:     "depend on",
		reasonVi: "Động từ 'depend' luôn đi với giới từ 'on' (hoặc 'upon').",
		reasonEn: "The verb 'depend' always collocates with 'on'.",
	},
	{
		re:       regexp.MustCompile(`(?i)\bdiscuss about\b`),
		orig:     "discuss about",
		corr:     "discuss + danh từ (bỏ 'about')",
		reasonVi: "'Discuss' là ngoại động từ, đi thẳng với tân ngữ (discuss the problem), không cần 'about'.",
		reasonEn: "'Discuss' is transitive and takes a direct object without 'about'.",
	},
	{
		re:       regexp.MustCompile(`(?i)\blisten music\b`),
		orig:     "listen music",
		corr:     "listen to music",
		reasonVi: "Động từ 'listen' cần giới từ 'to' trước danh từ chỉ âm thanh/người nghe.",
		reasonEn: "Always include 'to' after 'listen' before an object.",
	},
	{
		re:       regexp.MustCompile(`(?i)\bgo to home\b`),
		orig:     "go to home",
		corr:     "go home",
		reasonVi: "'Home' ở đây là trạng từ chỉ hướng, không dùng giới từ 'to' đứng trước.",
		reasonEn: "'Home' acts as an adverb of direction here; omit 'to'.",
	},
	{
		re:       regexp.MustCompile(`(?i)\bin (monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b`),
		orig:     "in + thứ trong tuần",
		corr:     "on Monday / Tuesday...",
		reasonVi: "Trước các thứ trong tuần luôn dùng giới từ 'on', không dùng 'in'.",
		reasonEn: "Use 'on' rather than 'in' before days of the week.",
	},
	{
		re:       regexp.MustCompile(`(?i)\bi very (happy|tired|busy|excited|interested|good)\b`),
		orig:     "I very + tính từ",
		corr:     "I am very + tính từ",
		reasonVi: "Trước tính từ phải có động từ nối 'to be' (I am / I feel), tiếng Anh không bỏ 'am'.",
		reasonEn: "Include the linking verb 'am' (or 'feel') before an adjective.",
	},
	{
		re:       regexp.MustCompile(`(?i)\b(enjoy|like|love|practice|suggest|avoid|finish) to [a-z]+\b`),
		orig:     "enjoy/avoid/suggest + to V",
		corr:     "enjoy/avoid/suggest + V-ing",
		reasonVi: "Các động từ như 'enjoy, avoid, finish, suggest' luôn đi với danh động từ V-ing.",
		reasonEn: "Verbs like 'enjoy, avoid, finish, suggest' take a gerund (-ing), not 'to + verb'.",
	},
	{
		re:       regexp.MustCompile(`(?i)\byesterday i (go|eat|see|meet|buy|have|make|do|come|take)\b`),
		orig:     "yesterday + V hiện tại",
		corr:     "yesterday + V2/ed (quá khứ đơn)",
		reasonVi: "Khi có mốc quá khứ 'yesterday', động từ phải chia ở thì quá khứ đơn (went, saw, had...).",
		reasonEn: "Use the past simple form (went, saw, had) with past time markers like 'yesterday'.",
	},
	{
		re:       regexp.MustCompile(`(?i)\bmore (better|faster|easier|cheaper|harder|bigger|smaller)\b`),
		orig:     "more + tính từ ngắn -er",
		corr:     "much better / faster / easier (bỏ 'more')",
		reasonVi: "Tính từ so sánh hơn dạng '-er' hoặc bất quy tắc như 'better' không đi kèm 'more'.",
		reasonEn: "Do not combine 'more' with irregular or '-er' comparatives; use 'much' instead.",
	},
	{
		re:       regexp.MustCompile(`(?i)\bthere (have|has) [a-z]+\b`),
		orig:     "there have/has",
		corr:     "there is / there are",
		reasonVi: "Diễn đạt 'có...' trong tiếng Anh dùng 'There is / There are', không dịch word-by-word thành 'There have'.",
		reasonEn: "Express existence with 'There is / There are', never 'There have/has'.",
	},
	{
		re:       regexp.MustCompile(`(?i)\bvery much (happy|good|nice|tired|busy|easy|hard)\b`),
		orig:     "very much + tính từ",
		corr:     "very / really + tính từ",
		reasonVi: "Trước tính từ chỉ dùng 'very' hoặc 'really', không dùng 'very much' đứng trước tính từ.",
		reasonEn: "Use 'very' or 'really' before adjectives rather than 'very much'.",
	},
	{
		re:       regexp.MustCompile(`(?i)\bi have \d+ years\b`),
		orig:     "I have ... years",
		corr:     "I am ... years old",
		reasonVi: "Nói tuổi trong tiếng Anh dùng động từ 'to be' (I am ... years old), không dùng 'have'.",
		reasonEn: "Use 'to be' for age ('I am ... years old'), not 'have'.",
	},
}

type speakingTurnBranch struct {
	ReplyEn     string
	ReplyVi     string
	NextQ       string
	Suggestions []string
}

// evaluateSpeakingTranscript evaluates spoken/written text with adaptive CEFR detection, spelling & grammar audit, and level-up expansion
func evaluateSpeakingTranscript(
	transcript, topicTitle string,
	targetWords []string,
	history []SpeakingTurn,
	turnIndex int,
	opts SpeakingCoachOptions,
	isVi bool,
) map[string]any {
	words := strings.Fields(transcript)
	wordCount := len(words)
	lower := strings.ToLower(transcript)
	transcriptUncertain := opts.InputMode == "voice" && opts.TranscriptConfidence > 0 && opts.TranscriptConfidence < 0.55

	// 1. Run dedicated Spelling & Mechanics check first
	spellingErrors, spellingScore, correctedSentence := checkEnglishSpellingAndMechanics(transcript, isVi)

	// 2. Run ESL grammar & collocation diagnostics (categorized)
	mistakes := []CategorizedMistake{}
	for _, se := range spellingErrors {
		cat := "spelling"
		if se.Type == "article" || se.Type == "contraction" || se.Type == "capitalization" {
			cat = se.Type
		}
		mistakes = append(mistakes, CategorizedMistake{
			Original:   se.Wrong,
			Correction: se.Correct,
			Category:   cat,
			Reason:     se.Tip,
		})
	}
	for _, p := range speakingPatterns {
		if p.re.MatchString(transcript) {
			reason := p.reasonVi
			if !isVi {
				reason = p.reasonEn
			}
			cat := "grammar"
			if strings.Contains(p.orig, "depend") || strings.Contains(p.orig, "listen") || strings.Contains(p.orig, "in +") || strings.Contains(p.orig, "go to home") {
				cat = "preposition"
			} else if strings.Contains(p.orig, "yesterday") || strings.Contains(p.orig, "didn't") {
				cat = "tense"
			}
			mistakes = append(mistakes, CategorizedMistake{
				Original:   p.orig,
				Correction: p.corr,
				Category:   cat,
				Reason:     reason,
			})
		}
	}
	if transcriptUncertain {
		// A rough browser transcript is not trustworthy evidence for a grammar
		// correction. Preserve the turn, but ask for a clearer repeat instead.
		spellingErrors = nil
		spellingScore = 100
		mistakes = nil
	}

	correctedSentence = applyGrammarFixesToSentence(correctedSentence)
	if transcriptUncertain {
		correctedSentence = strings.TrimSpace(transcript)
	}
	grammarCount := len(mistakes) - len(spellingErrors)
	if grammarCount < 0 {
		grammarCount = 0
	}

	// 3. Dynamically assess learner's true CEFR level & determine adaptive target
	detectedCefr, adaptedTarget, levelStatus, adaptationNote, fluency, vocab, grammar := assessRealCefrLevel(
		transcript,
		history,
		grammarCount,
		len(spellingErrors),
		opts,
		isVi,
	)

	// Check Target Vocabulary Usage
	targetMatched := []string{}
	for _, tw := range targetWords {
		cleanTw := strings.TrimSpace(strings.ToLower(tw))
		if cleanTw != "" && strings.Contains(lower, cleanTw) {
			targetMatched = append(targetMatched, tw)
		}
	}
	targetVocabScore := 100
	if len(targetWords) > 0 {
		targetVocabScore = int(math.Round(float64(len(targetMatched)) / float64(len(targetWords)) * 100.0))
	}

	vocab += len(targetMatched) * 4
	if vocab > 97 {
		vocab = 97
	}
	overall := int(math.Round(float64(fluency+grammar+vocab+spellingScore) / 4.0))

	// 4. Construct natural comfortable phrasing + +1 CEFR level-up rewrite & expanded phrases
	nativeUp := correctedSentence
	if wordCount == 0 {
		nativeUp = "In my free time, I usually unwind by reading or catching up with friends."
		correctedSentence = nativeUp
	} else {
		nativeUp = strings.NewReplacer(
			"very good", "really rewarding",
			"Very good", "Really rewarding",
			"very happy", "really excited",
			"i like", "I really enjoy",
			"I like", "I really enjoy",
		).Replace(correctedSentence)
	}
	levelUp, expandedPhrases := buildLevelUpExpansion(correctedSentence, detectedCefr, adaptedTarget, topicTitle, isVi)

	topicLower := strings.ToLower(topicTitle)
	var branches []speakingTurnBranch

	switch {
	case strings.Contains(topicLower, "leisure") || strings.Contains(topicLower, "hobbies") || strings.Contains(lower, "friend") || strings.Contains(lower, "music") || strings.Contains(lower, "coffee"):
		branches = []speakingTurnBranch{
			{
				ReplyEn: "That sounds like a genuinely relaxing routine! Having something you look forward to after work makes a huge difference. How long have you been into that?",
				ReplyVi: "Nghe thật thư giãn! Có một thói quen để mong chờ sau giờ làm tạo khác biệt rất lớn. Bạn duy trì sở thích đó bao lâu rồi?",
				NextQ:   "How long have you been into that, and who got you started?",
				Suggestions: []string{
					"I picked it up about two years ago when a close friend introduced me to it.",
					"Actually, I started doing it regularly to unwind and recharge my energy.",
					"Since college, it has been my favorite way to disconnect from busy schedules.",
				},
			},
			{
				ReplyEn: "I love how consistent you are with it. Do you usually spend time doing that alone to recharge, or do you prefer sharing it with close friends?",
				ReplyVi: "Thật hay khi bạn giữ được thói quen đó đều đặn! Bạn thường làm một mình để nạp năng lượng hay rủ bạn thân tham gia cùng?",
				NextQ:   "Do you prefer enjoying free time alone or hanging out in small groups?",
				Suggestions: []string{
					"On weekdays I enjoy quiet time alone, while weekends are for close friends.",
					"Honestly, meeting one or two friends in a cozy cafe helps me recharge faster.",
					"It depends on my mood, though quiet evenings at home feel great after work.",
				},
			},
			{
				ReplyEn: "That's a healthy balance between work and rest. If you suddenly had an extra free weekend with no deadlines, how would you spend it?",
				ReplyVi: "Sự cân bằng giữa công việc và nghỉ ngơi rất hợp lý. Nếu đột nhiên có thêm một cuối tuần hoàn toàn rảnh rỗi, bạn sẽ làm gì?",
				NextQ:   "How would you spend an unexpected free weekend?",
				Suggestions: []string{
					"I would probably take a short getaway to somewhere quiet near nature.",
					"I'd catch up on reading, cook a nice meal, and recharge my energy.",
					"I'd plan a relaxing day out with family in a cozy atmosphere.",
				},
			},
		}
	case strings.Contains(topicLower, "hometown") || strings.Contains(topicLower, "living"):
		branches = []speakingTurnBranch{
			{
				ReplyEn: "That gives such a vivid picture of your place! What kind of atmosphere does your neighborhood have during weekends or evenings?",
				ReplyVi: "Bạn miêu tả sinh động quá! Khu vực bạn sống vào buổi tối hoặc cuối tuần có bầu không khí như thế nào?",
				NextQ:   "What is the atmosphere like in your neighborhood in the evening?",
				Suggestions: []string{
					"It's quite peaceful in the evening, with families strolling around local parks.",
					"There's a cozy street-food scene where people gather after work.",
					"Despite being a bustling city, my neighborhood keeps a peaceful pace of life.",
				},
			},
			{
				ReplyEn: "Every hometown has its own charm. Has the area changed much over the last five years, or does it still feel traditional?",
				ReplyVi: "Mỗi nơi đều có nét riêng. Trong 5 năm gần đây khu đó có thay đổi nhiều không, hay vẫn giữ nét truyền thống?",
				NextQ:   "How has your hometown changed over the past few years?",
				Suggestions: []string{
					"Better roads and parks were built, yet local residents kept their warm hospitality.",
					"It has become a more bustling metropolitan area with new cafes and shops.",
					"Even with new buildings, the community spirit I cherish remains the same.",
				},
			},
		}
	case strings.Contains(topicLower, "career") || strings.Contains(lower, "work") || strings.Contains(lower, "job") || strings.Contains(lower, "english"):
		branches = []speakingTurnBranch{
			{
				ReplyEn: "That's a really practical goal, and staying clear on your direction makes consistent practice much easier. Which English skill are you focusing on most this month?",
				ReplyVi: "Mục tiêu rất thực tế và rõ ràng! Tháng này bạn đang ưu tiên cải thiện kỹ năng tiếng Anh nào nhất?",
				NextQ:   "Which English skill—speaking, listening, or vocabulary—are you focusing on most right now?",
				Suggestions: []string{
					"Right now I focus on speaking clearly so I can collaborate seamlessly at work.",
					"I'm building academic vocabulary to support my long-term career aspirations.",
					"Listening fluency matters most for me to keep up with industry advancements.",
				},
			},
			{
				ReplyEn: "Makes complete sense! Have you had a chance to use English in real meetings, interviews, or daily work tasks yet?",
				ReplyVi: "Hoàn toàn hợp lý! Gần đây bạn đã có dịp dùng tiếng Anh trong cuộc họp, phỏng vấn hay công việc thực tế chưa?",
				NextQ:   "What kind of real situations do you want to feel more confident in?",
				Suggestions: []string{
					"I want to explain technical ideas calmly during weekly team meetings.",
					"Continuous self-improvement helps me prepare for international interviews.",
					"Small daily conversations with overseas teammates are my main priority.",
				},
			},
		}
	case strings.Contains(topicLower, "dining") || strings.Contains(topicLower, "cafe") || strings.Contains(lower, "order a coffee") || strings.Contains(lower, "waiter"):
		branches = []speakingTurnBranch{
			{
				ReplyEn: "Of course! We have that fresh right now. Would you prefer it iced or hot, and less sweet or regular?",
				ReplyVi: "Dạ có ngay ạ! Bạn muốn dùng đá hay nóng, và giảm ngọt hay bình thường ạ?",
				NextQ:   "Would you like it iced or hot, and would you care for anything else with that?",
				Suggestions: []string{
					"I'd like it iced with less sugar, please.",
					"Hot and regular sweetness is fine—could I also see the pastry menu?",
					"Just an iced milk coffee, please. How long will it take?",
				},
			},
			{
				ReplyEn: "Got it, I'll prepare that for you right away. Would you like to dine in at a quiet table or take it to go?",
				ReplyVi: "Mình ghi chú ngay nhé! Bạn muốn ngồi dùng tại quán hay mang đi ạ?",
				NextQ:   "For here or to go—and do you want to pay by card or cash?",
				Suggestions: []string{
					"For here, please. I'll pay by card if that's okay.",
					"To go, please! Could I also get a napkin and the receipt?",
					"I'll stay here for a bit—where can I sit with a power outlet?",
				},
			},
			{
				ReplyEn: "Here is your order and the receipt! Everything looks good on my end—how does it taste so far?",
				ReplyVi: "Món của bạn và hóa đơn đây ạ! Bạn dùng thử xem hương vị có hợp khẩu vị không nhé?",
				NextQ:   "How is everything tasting, or is there anything I can adjust for you?",
				Suggestions: []string{
					"It's delicious—rich aroma and just the right sweetness. Thank you!",
					"Actually, could I ask for a bit more ice or water, please?",
					"Everything is great! Could I have the bill whenever you're ready?",
				},
			},
		}
	case strings.Contains(topicLower, "travel") || strings.Contains(topicLower, "hotel") || strings.Contains(lower, "check into") || strings.Contains(lower, "receptionist"):
		branches = []speakingTurnBranch{
			{
				ReplyEn: "Welcome! Let me check your reservation right away. May I see your passport or booking confirmation code?",
				ReplyVi: "Chào mừng bạn! Để mình kiểm tra đặt phòng ngay nhé. Cho mình xem hộ chiếu hoặc mã đặt phòng được không?",
				NextQ:   "Do you have a booking under your name, and do you prefer a quiet room on a higher floor?",
				Suggestions: []string{
					"Yes, I booked a double room for two nights under my full name.",
					"Could I request a quiet room away from the elevator, please?",
					"Here is my booking code—does the room include breakfast?",
				},
			},
			{
				ReplyEn: "All checked in—your room is ready on the fifth floor! Breakfast runs from 6:30 to 9:30 a.m. Anything else I can help arrange?",
				ReplyVi: "Thủ tục hoàn tất rồi—phòng của bạn ở tầng 5 ạ! Bữa sáng phục vụ từ 6:30 đến 9:30 sáng. Bạn cần hỗ trợ thêm gì không?",
				NextQ:   "Would you like recommendations for local attractions or transport nearby?",
				Suggestions: []string{
					"Yes, could you recommend a good local restaurant within walking distance?",
					"What is the Wi-Fi password, and what time is check-out?",
					"Could you help me book a taxi to the airport tomorrow morning?",
				},
			},
		}
	default:
		branches = []speakingTurnBranch{
			{
				ReplyEn: "That's a thoughtful perspective—it's practical and easy to picture in daily life. Could you share a quick real-life example from your own experience?",
				ReplyVi: "Góc nhìn rất thực tế và dễ hình dung! Bạn có thể chia sẻ nhanh một ví dụ cụ thể từ trải nghiệm của bản thân không?",
				NextQ:   "Could you share a real-life example that illustrates your point?",
				Suggestions: []string{
					"For instance, smart tools streamline repetitive tasks at my workplace every morning.",
					"Using digital flashcards gave me more tailored learning during busy weeks.",
					"In my daily routine, simple automation helps boost productivity noticeably.",
				},
			},
			{
				ReplyEn: "Great example! Looking ahead a couple of years, what positive change or risk do you see most clearly?",
				ReplyVi: "Ví dụ rất sát thực tế! Nhìn về vài năm tới, bạn thấy thay đổi tích cực hay thách thức nào rõ nhất?",
				NextQ:   "What is the biggest benefit or challenge you expect in the next few years?",
				Suggestions: []string{
					"Cutting-edge tools save time, though we still need human critical thinking.",
					"Tailored learning lets busy adults practice speaking without rigid schedules.",
					"Finding balance between screen time and real conversation is key.",
				},
			},
		}
	}

	// Pick branch that avoids duplicating a question already present in history
	picked := branches[turnIndex%len(branches)]
	for _, b := range branches {
		alreadyAsked := false
		for _, h := range history {
			if h.Sender == "assistant" && strings.Contains(strings.ToLower(h.Text), strings.ToLower(b.NextQ[:minInt(18, len(b.NextQ))])) {
				alreadyAsked = true
				break
			}
		}
		if !alreadyAsked {
			picked = b
			break
		}
	}

	replyEn := picked.ReplyEn
	replyVi := picked.ReplyVi

	// Detect concrete keywords or user questions so Emma responds naturally to what was actually said
	entityMap := []struct {
		key   string
		ackEn string
		ackVi string
	}{
		{"football", "Football is such an energizing way to stay active! ", "Bóng đá đúng là môn giúp vận động rất khỏe khoắn! "},
		{"soccer", "Soccer is always great for teamwork and cardio! ", "Đá bóng vừa vui vừa rèn sức bền rất tốt! "},
		{"guitar", "Playing the guitar is such a relaxing creative outlet! ", "Chơi guitar là cách thư giãn rất nghệ sĩ đấy! "},
		{"gym", "Hitting the gym regularly builds amazing discipline. ", "Tập gym đều đặn giúp rèn kỷ luật rất tốt. "},
		{"jog", "Jogging outdoors really clears the mind. ", "Chạy bộ ngoài trời giúp đầu óc sảng khoái hẳn. "},
		{"run", "Running is one of the best ways to recharge. ", "Chạy bộ là cách nạp lại năng lượng tuyệt vời. "},
		{"book", "Reading books is a wonderful habit that expands perspective. ", "Đọc sách là thói quen cực kỳ tốt để mở rộng góc nhìn. "},
		{"movie", "Movies are a fun way to pick up natural English phrasing too! ", "Xem phim cũng là cách học ngữ điệu tiếng Anh rất tự nhiên! "},
		{"pho", "Pho is a classic—rich broth and fresh herbs are hard to beat! ", "Phở thì quá chuẩn rồi—nước dùng thanh ngọt và rau thơm rất cuốn! "},
		{"bun cha", "Bun cha is one of my all-time favorite Vietnamese dishes! ", "Bún chả là một trong những món Việt ngon khó cưỡng nhất! "},
		{"coding", "Software coding takes sharp focus—great to balance it with rest! ", "Lập trình đòi hỏi tập trung cao—cân bằng nghỉ ngơi rất quan trọng! "},
		{"software", "Working in software keeps things fast-paced and exciting. ", "Làm phần mềm luôn nhiều thử thách thú vị lắm. "},
		{"developer", "Being a developer opens plenty of global remote opportunities with English! ", "Làm lập trình viên giỏi tiếng Anh sẽ có rất nhiều cơ hội toàn cầu! "},
		{"tired", "It sounds like you've had a busy stretch—taking breaks matters! ", "Nghe có vẻ dạo này bạn hơi mệt vì bận rộn—nhớ nghỉ ngơi chút nhé! "},
		{"busy", "Managing a busy schedule isn't easy, so small consistent steps help. ", "Lịch trình bận rộn không hề dễ—chỉ cần duy trì từng bước nhỏ mỗi ngày là tốt rồi. "},
	}

	userAskedQuestion := strings.Contains(transcript, "?") ||
		strings.HasPrefix(lower, "what ") ||
		strings.HasPrefix(lower, "how ") ||
		strings.HasPrefix(lower, "do you") ||
		strings.HasPrefix(lower, "can you") ||
		strings.HasPrefix(lower, "could you")

	if userAskedQuestion && !strings.Contains(topicLower, "dining") && !strings.Contains(topicLower, "cafe") && !strings.Contains(topicLower, "hotel") {
		replyEn = "Good question! Personally, I like keeping weekends simple with coffee, good music, and a walk. " + replyEn
		replyVi = "Câu hỏi hay đấy! Cá nhân mình cuối tuần hay thư giãn nhẹ với cà phê, nhạc và đi dạo. " + replyVi
	} else {
		for _, ent := range entityMap {
			if strings.Contains(lower, ent.key) && !strings.Contains(strings.ToLower(replyEn), ent.key) {
				replyEn = ent.ackEn + replyEn
				replyVi = ent.ackVi + replyVi
				break
			}
		}
	}

	// Honor CorrectionStrictness (gentle keeps up to 2 highest-impact fixes incl. spelling; detailed shows all)
	if opts.CorrectionStrictness == "gentle" && len(mistakes) > 2 {
		mistakes = mistakes[:2]
	}

	// Dynamically adapt Emma's phrasing & suggestions to the learner's detected CEFR level
	effectiveTarget := adaptedTarget
	if opts.LevelMode == "manual" && opts.UserLevel != "" && opts.UserLevel != "auto" {
		effectiveTarget = opts.UserLevel
	}
	targetRank := cefrToRank(effectiveTarget)

	tieredSuggestions := []TieredSuggestion{}
	if len(picked.Suggestions) >= 1 {
		s0 := picked.Suggestions[0]
		if targetRank <= 2 {
			s0 = "Yes, I really like it because it makes me feel happy."
		}
		tieredSuggestions = append(tieredSuggestions, TieredSuggestion{
			Tier: "comfort",
			Cefr: detectedCefr,
			Text: s0,
		})
	}
	if len(picked.Suggestions) >= 2 {
		tieredSuggestions = append(tieredSuggestions, TieredSuggestion{
			Tier: "target",
			Cefr: adaptedTarget,
			Text: picked.Suggestions[1],
		})
	}
	if len(picked.Suggestions) >= 3 {
		stretchSug := picked.Suggestions[2]
		if targetRank >= 4 {
			stretchSug = "What makes it particularly rewarding for me is how consistently it helps me grow."
		}
		tieredSuggestions = append(tieredSuggestions, TieredSuggestion{
			Tier: "stretch",
			Cefr: nextStretchCefr(adaptedTarget),
			Text: stretchSug,
		})
	}

	// Simplify reply cadence naturally for A1/A2 learners; enrich for B2/C1
	if targetRank <= 2 {
		replyEn = "Nice! " + picked.NextQ
		if len(mistakes) > 0 {
			replyEn = "Good try! I understood you. Look at the quick spelling/grammar note, then tell me: " + picked.NextQ
		}
		if opts.LevelMode != "manual" {
			replyVi = "Tốt lắm! Mình hiểu ý bạn rồi. " + picked.ReplyVi
		}
	} else if targetRank >= 5 && opts.Persona == "friendly" {
		replyEn = strings.TrimSpace(replyEn) + " By the way, feel free to unpack your reasoning in a bit more detail!"
		replyVi = strings.TrimSpace(replyVi) + " Nhân tiện, bạn có thể giải thích sâu thêm một chút lý do nhé!"
	}

	switch opts.Persona {
	case "examiner":
		bandHint := "Band 6.0"
		if overall >= 85 {
			bandHint = "Band 7.5"
		} else if overall >= 76 {
			bandHint = "Band 6.5"
		}
		replyEn = fmt.Sprintf("[IELTS %s · %s] %s", bandHint, detectedCefr, replyEn)
		replyVi = fmt.Sprintf("[Giám khảo IELTS · %s] %s", bandHint, replyVi)
	case "business":
		replyEn = fmt.Sprintf("[Business Coach · %s] That's well articulated for a workplace setting. %s", detectedCefr, picked.NextQ)
		replyVi = fmt.Sprintf("[Huấn luyện viên Công sở · %s] Ý này khá mạch lạc trong môi trường làm việc. %s", detectedCefr, picked.ReplyVi)
	}

	if len(mistakes) > 0 && targetRank > 2 {
		if opts.CorrectionStrictness == "gentle" {
			replyEn = "Good effort—your point came across clearly! Glance at one quick fix below. " + replyEn
			replyVi = "Diễn đạt rất cố gắng! Bạn xem nhanh góp ý chính tả/ngữ pháp bên dưới nhé. " + replyVi
		} else {
			replyEn = "Clear message! I flagged your spelling & grammar fixes plus a higher-band upgrade below. " + replyEn
			replyVi = "Mình hiểu rõ ý bạn rồi! Hãy xem phần sửa chính tả, ngữ pháp & câu nâng trình độ bên dưới nhé. " + replyVi
		}
	}

	if opts.ReplyLength == "detailed" {
		if len(targetWords) > 0 && len(targetMatched) == 0 {
			replyEn += fmt.Sprintf(" Coach tip: next turn, try naturally weaving in a phrase like \"%s\" to lift your lexical score.", targetWords[0])
			replyVi += fmt.Sprintf(" Gợi ý thêm: lượt tới bạn thử lồng ghép cụm \"%s\" để tăng điểm từ vựng nhé.", targetWords[0])
		} else {
			replyEn += fmt.Sprintf(" Coach tip: try using \"%s\" on your next turn to stretch cleanly toward %s.", levelUp.KeyPattern, adaptedTarget)
			replyVi += fmt.Sprintf(" Gợi ý thêm: lượt tới bạn thử áp dụng mẫu \"%s\" để nâng câu nói lên mức %s nhé.", levelUp.KeyPattern, adaptedTarget)
		}
	}

	res := map[string]any{
		"overallScore":       overall,
		"cefrLevel":          detectedCefr,
		"detectedCefr":       detectedCefr,
		"adaptedTargetCefr":  adaptedTarget,
		"levelStatus":        levelStatus,
		"adaptationNote":     adaptationNote,
		"spellingScore":      spellingScore,
		"spellingErrors":     spellingErrors,
		"correctedSentence":  correctedSentence,
		"fluencyScore":       fluency,
		"grammarScore":       grammar,
		"vocabularyScore":    vocab,
		"targetVocabScore":   targetVocabScore,
		"targetWordsMatched": targetMatched,
		"diagnosedMistakes":  mistakes,
		"nativeUpgrade":      nativeUp,
		"levelUpVersion":     levelUp,
		"expandedPhrases":    expandedPhrases,
		"aiReplyText":        replyEn,
		"aiReplyTextVi":      replyVi,
		"nextQuestion":       picked.NextQ,
		"suggestedResponses": picked.Suggestions,
		"tieredSuggestions":  tieredSuggestions,
		"engineMode":         "smart-rules",
		"provider":           "smart-rules",
		"evaluationStatus":   "fallback",
		"confidence":         0.55,
	}
	attachDeepCoachMetrics(res, transcript, topicTitle, targetWords, history, mistakes, opts, isVi)
	improveTutorResponse(res, transcript, topicTitle, targetWords, history, mistakes, opts, isVi, true)
	return res
}

func minInt(a, b int) int {
	if a < b {
		return a
	}
	return b
}

// buildTranslateAssist helps learners translate a Vietnamese thought into 2 ready-to-speak English options
func buildTranslateAssist(db *sql.DB, viText, topicTitle, userLevel string) map[string]any {
	clean := strings.TrimSpace(viText)
	lower := strings.ToLower(clean)

	// Practical conversational patterns for real 1:1 scenarios
	patterns := []struct {
		keywords []string
		simple   string
		natural  string
		key      string
		tip      string
	}{
		{
			keywords: []string{"cà phê", "cafe", "trà", "uống", "gọi món", "đường", "đá", "menu"},
			simple:   "Can I order an iced milk coffee with less sugar, please?",
			natural:  "Could I get an iced coffee with milk and less sugar, please?",
			key:      "less sugar / lightly sweetened = ít đường",
			tip:      "Dùng 'Could I get...' khi gọi đồ ở quán sẽ lịch sự và tự nhiên hơn 'I want...'.",
		},
		{
			keywords: []string{"tính tiền", "hóa đơn", "thanh toán", "thẻ", "tiền mặt"},
			simple:   "Excuse me, can I pay the bill by card?",
			natural:  "Excuse me, could I have the check, please? Do you take cards?",
			key:      "have the check / bill = tính tiền",
			tip:      "'Do you take cards?' là cách bản xứ hỏi xem quán có nhận thanh toán thẻ không.",
		},
		{
			keywords: []string{"check-in", "nhận phòng", "đặt phòng", "khách sạn", "phòng"},
			simple:   "Hello, I have a room booking. I want to check in.",
			natural:  "Hi there, I have a reservation under my name and would like to check in.",
			key:      "reservation under my name = đặt phòng dưới tên tôi",
			tip:      "Nhấn trọng âm vào âm tiết thứ ba trong từ /ˌrez.əˈveɪ.ʃən/ (reservation).",
		},
		{
			keywords: []string{"đường", "đi đâu", "taxi", "sân bay", "trạm", "gần đây"},
			simple:   "Excuse me, how can I go to the airport from here?",
			natural:  "Excuse me, could you tell me the easiest way to get to the airport?",
			key:      "the easiest way to get to = cách dễ nhất để tới",
			tip:      "Luôn mở đầu bằng 'Excuse me' trước khi nhờ người lạ chỉ đường.",
		},
		{
			keywords: []string{"tăng ca", "bận", "công việc", "deadline", "lập trình", "kinh nghiệm", "làm việc", "công ty"},
			simple:   "Lately I have been very busy working overtime at my company.",
			natural:  "Lately I've been swamped with overtime, though I'm managing my workload step by step.",
			key:      "swamped with work / overtime = ngập đầu với việc / tăng ca",
			tip:      "Chú ý nối âm 'I've been' (/aɪv bɪn/) cho câu trôi chảy hơn.",
		},
		{
			keywords: []string{"cuối tuần", "rảnh", "sở thích", "thư giãn", "bạn bè", "gia đình", "nghỉ ngơi"},
			simple:   "On weekends, I like relaxing with my friends at a quiet cafe.",
			natural:  "On weekends, I usually unwind by catching up with friends over coffee.",
			key:      "unwind / catch up with friends = thư giãn / hàn huyên cùng bạn",
			tip:      "'Catch up with friends' hay hơn nhiều so với dịch từng chữ 'meet friends to talk'.",
		},
	}

	for _, p := range patterns {
		for _, kw := range p.keywords {
			if strings.Contains(lower, kw) {
				if userLevel == "A2" {
					return map[string]any{
						"simpleOption":  p.simple,
						"naturalOption": p.simple,
						"keyPhrase":     p.key,
						"tip":           p.tip,
						"provider":      "built-in-assist",
					}
				}
				return map[string]any{
					"simpleOption":  p.simple,
					"naturalOption": p.natural,
					"keyPhrase":     p.key,
					"tip":           p.tip,
					"provider":      "built-in-assist",
				}
			}
		}
	}

	// Fallback: search PostgreSQL ~9,922 Oxford/IELTS words matching a Vietnamese token
	tokens := strings.Fields(lower)
	var foundWord, foundMean, foundIpa string
	if db != nil {
		for _, tok := range tokens {
			if len([]rune(tok)) < 3 {
				continue
			}
			var wRaw, mRaw, pRaw string
			err := db.QueryRow(`
				SELECT r->>0, r->>1, COALESCE(r->>4, '')
				FROM vocabulary_topics vt,
				     jsonb_array_elements(vt.cards_data->'rows') AS r
				WHERE LOWER(r->>1) LIKE '%' || $1 || '%'
				LIMIT 1
			`, tok).Scan(&wRaw, &mRaw, &pRaw)
			if err == nil && wRaw != "" {
				foundWord = wRaw
				foundMean = mRaw
				foundIpa = pRaw
				break
			}
		}
	}

	if foundWord != "" {
		return map[string]any{
			"simpleOption":  fmt.Sprintf("In my opinion, %s is very helpful in this situation.", foundWord),
			"naturalOption": fmt.Sprintf("From my perspective, \"%s\" really captures what I'd like to talk about.", foundWord),
			"keyPhrase":     fmt.Sprintf("%s (/%s/) — %s", foundWord, strings.Trim(foundIpa, "/"), foundMean),
			"tip":           "Bạn có thể ghép từ khóa vừa tìm thấy từ từ điển vào câu trên để nói ngay.",
			"provider":      "db-dictionary",
		}
	}

	return map[string]any{
		"simpleOption":  "Personally, I think this is a great idea and I really enjoy it.",
		"naturalOption": "To be honest, I'd love to share my own experience about this topic.",
		"keyPhrase":     "To be honest = Thành thật mà nói",
		"tip":           "Hãy nhập cụ thể hơn (vd: 'gọi 1 ly cà phê', 'tôi hay tăng ca', 'cuối tuần đi dạo') để mình gợi ý sát ý nhất!",
		"provider":      "built-in-assist",
	}
}
