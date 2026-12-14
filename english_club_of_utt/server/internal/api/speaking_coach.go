package api

import (
	"fmt"
	"math"
	"regexp"
	"strings"
	"unicode"
)

type SpellingError struct {
	Wrong   string `json:"wrong"`
	Correct string `json:"correct"`
	Type    string `json:"type"` // spelling | capitalization | contraction | article
	Tip     string `json:"tip"`
}

type CategorizedMistake struct {
	Original   string `json:"original"`
	Correction string `json:"correction"`
	Category   string `json:"category"` // spelling | grammar | word_choice | preposition | tense
	Reason     string `json:"reason"`
}

type LevelUpVersion struct {
	TargetBand string `json:"targetBand"`
	Sentence   string `json:"sentence"`
	KeyPattern string `json:"keyPattern"`
	WhyBetter  string `json:"whyBetter"`
}

type ExpandedPhrase struct {
	Phrase  string `json:"phrase"`
	Cefr    string `json:"cefr"`
	Meaning string `json:"meaning"`
	Example string `json:"example"`
}

type TieredSuggestion struct {
	Tier string `json:"tier"` // comfort | target | stretch
	Cefr string `json:"cefr"`
	Text string `json:"text"`
}

type PillarAssessment struct {
	Score     int    `json:"score"`
	Cefr      string `json:"cefr"`
	Diagnosis string `json:"diagnosis"`
}

type SkillBreakdown struct {
	Fluency   PillarAssessment `json:"fluency"`
	Grammar   PillarAssessment `json:"grammar"`
	Lexical   PillarAssessment `json:"lexical"`
	Mechanics PillarAssessment `json:"mechanics"`
}

type DiffSegment struct {
	Kind string `json:"kind"` // equal | delete | insert
	Text string `json:"text"`
}

type PronunciationAlert struct {
	Word    string `json:"word"`
	Ipa     string `json:"ipa"`
	Pitfall string `json:"pitfall"`
}

type RecurringErrorItem struct {
	Pattern string `json:"pattern"`
	Count   int    `json:"count"`
	Advice  string `json:"advice"`
}

type ElevationLadder struct {
	Corrected         string `json:"corrected"`
	NaturalNative     string `json:"naturalNative"`
	AdvancedExecutive string `json:"advancedExecutive"`
}

type GrammarTakeaway struct {
	Formula          string   `json:"formula"`
	Explanation      string   `json:"explanation"`
	Examples         []string `json:"examples"`
	RoadmapTopicHint string   `json:"roadmapTopicHint"`
	RoadmapLessonId  string   `json:"roadmapLessonId"`
}

type SpeechTelemetry struct {
	Wpm         int      `json:"wpm"`
	PaceLabel   string   `json:"paceLabel"`
	FillerCount int      `json:"fillerCount"`
	FillerWords []string `json:"fillerWords"`
	DurationSec float64  `json:"durationSec"`
}

type AppliedMasteryInfo struct {
	MatchedPhrases []string `json:"matchedPhrases"`
	BonusXp        int      `json:"bonusXp"`
	Praise         string   `json:"praise"`
}

type spellingRule struct {
	correct string
	tipVi   string
	tipEn   string
	errType string
}

var commonMisspellings = map[string]spellingRule{
	"becouse":        {"because", "Chính tả đúng là 'because' (e-c-a-u-s-e).", "Correct spelling is 'because'.", "spelling"},
	"becuase":        {"because", "Chú ý thứ tự chữ 'au' trong 'because'.", "Note the 'au' order in 'because'.", "spelling"},
	"beacuse":        {"because", "Đảo nhầm 'ea' — viết đúng là 'because'.", "Spelling fix: 'because'.", "spelling"},
	"definately":     {"definitely", "Dùng '-ite-' chứ không phải '-ate-': 'definitely'.", "Spell with '-ite-': 'definitely'.", "spelling"},
	"definitly":      {"definitely", "Thiếu chữ 'e' ở đuôi: 'definitely'.", "Include the 'e' before '-ly': 'definitely'.", "spelling"},
	"seperate":       {"separate", "Chính tả chuẩn là 'separate' (s-e-p-a-r-a-t-e).", "Correct spelling is 'separate'.", "spelling"},
	"recieve":        {"receive", "Quy tắc 'c' đi với 'ei': 'receive'.", "'i' before 'e' except after 'c': 'receive'.", "spelling"},
	"belive":         {"believe", "Thiếu chữ 'e' sau 'i': 'believe'.", "Correct spelling is 'believe'.", "spelling"},
	"achive":         {"achieve", "Viết đúng là 'achieve' (có 'ie').", "Correct spelling is 'achieve'.", "spelling"},
	"tommorow":       {"tomorrow", "Chỉ có 1 chữ 'm' và 2 chữ 'r': 'tomorrow'.", "One 'm', two 'r's: 'tomorrow'.", "spelling"},
	"tomorow":        {"tomorrow", "Thiếu 1 chữ 'r': 'tomorrow'.", "Double 'r' in 'tomorrow'.", "spelling"},
	"enviroment":     {"environment", "Có chữ 'n' ở giữa: 'enviro-n-ment'.", "Don't drop the silent 'n': 'environment'.", "spelling"},
	"goverment":      {"government", "Có chữ 'n' sau 'r': 'gover-n-ment'.", "Keep the 'n' in 'government'.", "spelling"},
	"freind":         {"friend", "Nguyên âm đứng trước là 'i': 'friend'.", "'i' before 'e' in 'friend'.", "spelling"},
	"diffrent":       {"different", "Thiếu chữ 'e' ở giữa: 'diff-e-rent'.", "Correct spelling is 'different'.", "spelling"},
	"diferent":       {"different", "Gấp đôi chữ 'f': 'different'.", "Double 'f' in 'different'.", "spelling"},
	"intersting":     {"interesting", "Có chữ 'e' sau 't': 'inter-e-sting'.", "Correct spelling is 'interesting'.", "spelling"},
	"intresting":     {"interesting", "Viết đầy đủ là 'interesting'.", "Correct spelling is 'interesting'.", "spelling"},
	"importent":      {"important", "Đuôi tính từ là '-ant': 'important'.", "Ends with '-ant': 'important'.", "spelling"},
	"beutiful":       {"beautiful", "Nhớ cụm 'eau' trong 'beautiful'.", "Spell with 'eau': 'beautiful'.", "spelling"},
	"beautifull":     {"beautiful", "Tính từ đuôi '-ful' chỉ có 1 chữ 'l': 'beautiful'.", "Only one 'l' in '-ful': 'beautiful'.", "spelling"},
	"langauge":       {"language", "Đảo nhầm 'ua': viết đúng là 'language'.", "Correct spelling is 'language'.", "spelling"},
	"speek":          {"speak", "Dùng 'ea' chứ không phải 'ee': 'speak'.", "Use 'ea': 'speak'.", "spelling"},
	"studing":        {"studying", "Động từ 'study' giữ nguyên 'y' khi thêm '-ing': 'studying'.", "Keep 'y' before '-ing': 'studying'.", "spelling"},
	"comming":        {"coming", "Bỏ 'e' thêm '-ing', chỉ có 1 chữ 'm': 'coming'.", "Single 'm' in 'coming'.", "spelling"},
	"writting":       {"writing", "Từ gốc 'write' chỉ có 1 chữ 't': 'writing'.", "Single 't' in 'writing'.", "spelling"},
	"stoped":         {"stopped", "Gấp đôi phụ âm 'p' sau nguyên âm ngắn: 'stopped'.", "Double the 'p': 'stopped'.", "spelling"},
	"prefered":       {"preferred", "Gấp đôi chữ 'r': 'preferred'.", "Double the 'r': 'preferred'.", "spelling"},
	"happend":        {"happened", "Động từ quá khứ '-ed' đầy đủ là 'happened'.", "Keep 'e' in '-ed': 'happened'.", "spelling"},
	"alway":          {"always", "Trạng từ này luôn có '-s' ở cuối: 'always'.", "Always include final 's': 'always'.", "spelling"},
	"evry":           {"every", "Thiếu chữ 'e' ở giữa: 'every'.", "Correct spelling is 'every'.", "spelling"},
	"wich":           {"which", "Có chữ 'h' sau 'w': 'which'.", "Include 'h' after 'w': 'which'.", "spelling"},
	"thier":          {"their", "Viết đúng là 'their' (e trước i).", "'e' before 'i' in 'their'.", "spelling"},
	"teh":            {"the", "Lỗi gõ nhanh đảo phím: 'the'.", "Typo fix: 'the'.", "spelling"},
	"realy":          {"really", "Gấp đôi chữ 'l': 'really'.", "Double 'l' in 'really'.", "spelling"},
	"untill":         {"until", "'Until' chỉ có 1 chữ 'l' ở cuối.", "Only one 'l' in 'until'.", "spelling"},
	"grammer":        {"grammar", "Chú ý đuôi '-ar': 'grammar'.", "Ends in '-ar': 'grammar'.", "spelling"},
	"vocabualry":     {"vocabulary", "Chính tả đúng là 'vocabulary'.", "Correct spelling is 'vocabulary'.", "spelling"},
	"pronounciation": {"pronunciation", "Danh từ bỏ chữ 'o' ở giữa: 'pronunciation' (không phải pro-noun-ciation).", "Drop the second 'o': 'pronunciation'.", "spelling"},
	"oportunity":     {"opportunity", "Gấp đôi chữ 'p': 'opportunity'.", "Double 'p' in 'opportunity'.", "spelling"},
	"experiance":     {"experience", "Dùng '-ence' chứ không phải '-ance': 'experience'.", "Ends with '-ence': 'experience'.", "spelling"},
	"exprience":      {"experience", "Thiếu chữ 'e' sau 'p': 'experience'.", "Correct spelling is 'experience'.", "spelling"},
	"collegue":       {"colleague", "Thiếu chữ 'a': 'colleague'.", "Include 'a' in 'colleague'.", "spelling"},
	"buisness":       {"business", "Chữ 'i' đứng sau 's': 'business'.", "Correct spelling is 'business'.", "spelling"},
	"bussiness":      {"business", "Chỉ có 1 chữ 's' ở giữa: 'business'.", "One 's' after 'u': 'business'.", "spelling"},
	"sucess":         {"success", "Gấp đôi cả 'c' và 's': 'success'.", "Double 'c' and double 's': 'success'.", "spelling"},
	"necesary":       {"necessary", "1 chữ 'c' và 2 chữ 's': 'necessary'.", "One 'c', two 's's: 'necessary'.", "spelling"},
	"neccessary":     {"necessary", "Chỉ có 1 chữ 'c': 'necessary'.", "Only one 'c': 'necessary'.", "spelling"},
	"comfortble":     {"comfortable", "Thiếu chữ 'a': 'comfort-a-ble'.", "Keep 'a' in 'comfortable'.", "spelling"},
	"resturant":      {"restaurant", "Chú ý cụm 'au': 'restaurant'.", "Correct spelling is 'restaurant'.", "spelling"},
	"restaraunt":     {"restaurant", "Đặt 'au' trước 'r': 'restaurant'.", "Correct spelling is 'restaurant'.", "spelling"},
	"cofee":          {"coffee", "Gấp đôi cả 'f' và 'e': 'coffee'.", "Double 'f' and double 'e': 'coffee'.", "spelling"},
	"coffe":          {"coffee", "Gấp đôi chữ 'e' ở cuối: 'coffee'.", "Double 'e' in 'coffee'.", "spelling"},
	"chiken":         {"chicken", "Có 'ck' ở giữa: 'chicken'.", "Use 'ck' in 'chicken'.", "spelling"},
	"fovorite":       {"favorite", "Viết đúng là 'favorite' (hoặc 'favourite').", "Correct spelling is 'favorite'.", "spelling"},
	"exersice":       {"exercise", "Đảo nhầm 'c' và 's': 'exercise'.", "Correct spelling is 'exercise'.", "spelling"},
	"healty":         {"healthy", "Có chữ 'h' ở cuối: 'healthy'.", "Include 'h' at the end: 'healthy'.", "spelling"},
	"happines":       {"happiness", "Đuôi '-ness' luôn có 2 chữ 's': 'happiness'.", "Double 's' in '-ness': 'happiness'.", "spelling"},
	"familly":        {"family", "Chỉ có 1 chữ 'l': 'family'.", "Single 'l' in 'family'.", "spelling"},
	"childrens":      {"children", "'Children' bản thân đã là số nhiều, không thêm 's'.", "'Children' is already plural; drop '-s'.", "grammar"},
	"peoples":        {"people", "'People' là danh từ số nhiều bất quy tắc, không thêm 's' trong ngữ cảnh chung.", "Use 'people' without '-s' for people in general.", "grammar"},
	"knowlege":       {"knowledge", "Thiếu chữ 'd' trước 'ge': 'knowledge'.", "Include silent 'd': 'knowledge'.", "spelling"},
	"chalenging":     {"challenging", "Gấp đôi chữ 'l': 'challenging'.", "Double 'l' in 'challenging'.", "spelling"},
	"travle":         {"travel", "Đảo nhầm 'le' -> 'travel'.", "Correct spelling is 'travel'.", "spelling"},
	"vacaton":        {"vacation", "Thiếu chữ 'i': 'vacation'.", "Include 'i': 'vacation'.", "spelling"},
	"intrested":      {"interested", "Có chữ 'e' sau 't': 'interested'.", "Correct spelling is 'interested'.", "spelling"},
	"excitng":        {"exciting", "Thiếu chữ 'i': 'exciting'.", "Correct spelling is 'exciting'.", "spelling"},
	"alot":           {"a lot", "Luôn tách thành 2 từ riêng biệt: 'a lot'.", "Always two words: 'a lot'.", "spelling"},
	"im":             {"I'm", "Viết hoa chữ 'I' và thêm dấu nháy viết tắt: 'I'm'.", "Capitalize 'I' with apostrophe: 'I'm'.", "contraction"},
	"dont":           {"don't", "Thiếu dấu nháy viết tắt ở 'don't'.", "Add apostrophe in 'don't'.", "contraction"},
	"doesnt":         {"doesn't", "Thiếu dấu nháy viết tắt ở 'doesn't'.", "Add apostrophe in 'doesn't'.", "contraction"},
	"didnt":          {"didn't", "Thiếu dấu nháy viết tắt ở 'didn't'.", "Add apostrophe in 'didn't'.", "contraction"},
	"cant":           {"can't", "Thêm dấu nháy để phân biệt với danh từ hiếm 'cant': 'can't'.", "Use apostrophe for negative modal: 'can't'.", "contraction"},
	"wont":           {"won't", "Thêm dấu nháy viết tắt của 'will not': 'won't'.", "Add apostrophe in 'won't'.", "contraction"},
	"ive":            {"I've", "Viết hoa 'I' và thêm dấu nháy: 'I've'.", "Capitalize and add apostrophe: 'I've'.", "contraction"},
	"practise":       {"practice", "Trong tiếng Anh Mỹ (US), danh từ & động từ dùng thống nhất 'practice'.", "US English uses 'practice' for both noun and verb.", "spelling"},
	"tommorrow":      {"tomorrow", "Chỉ có 1 chữ 'm': 'tomorrow'.", "Only one 'm' in 'tomorrow'.", "spelling"},
	"progam":         {"program", "Có chữ 'r': 'program'.", "Correct spelling is 'program'.", "spelling"},
	"programing":     {"programming", "Trong tiếng Anh Mỹ thường gấp đôi 'm': 'programming'.", "Double 'm' in 'programming'.", "spelling"},
	"develope":       {"develop", "'Develop' không có chữ 'e' ở cuối.", "No trailing 'e' in 'develop'.", "spelling"},
	"developement":   {"development", "'Development' không có 'e' giữa 'p' và 'm'.", "No 'e' between 'p' and 'm' in 'development'.", "spelling"},
	"managment":      {"management", "Giữ chữ 'e' sau 'g': 'management'.", "Keep 'e' before '-ment': 'management'.", "spelling"},
	"responsiblity":  {"responsibility", "Đủ âm tiết là 'responsibility' (có '-i-' giữa 'b' và 'l').", "Keep 'i' before '-lity': 'responsibility'.", "spelling"},
	"suprise":        {"surprise", "Có chữ 'r' đầu tiên: 'sur-prise'.", "Don't drop the first 'r': 'surprise'.", "spelling"},
	"persue":         {"pursue", "Dùng 'ur' chứ không phải 'er': 'pursue'.", "Spell with 'ur': 'pursue'.", "spelling"},
	"greatful":       {"grateful", "Từ gốc là 'grate-' chứ không phải 'great-': 'grateful'.", "Spell with 'grate-': 'grateful'.", "spelling"},
	"thx":            {"thanks", "Trong giao tiếp/viết lịch sự nên viết đầy đủ 'thanks' hoặc 'thank you'.", "Write 'thanks' or 'thank you' in full.", "spelling"},
	"u":              {"you", "Tránh viết tắt 'u' khi luyện chuẩn câu — dùng 'you'.", "Write 'you' instead of text-slang 'u'.", "spelling"},
	"ur":             {"your", "Dùng đầy đủ 'your' hoặc 'you're'.", "Write 'your' instead of 'ur'.", "spelling"},
	"coz":            {"because", "Dùng 'because' để câu lịch sự và rõ ràng hơn 'coz'.", "Use full 'because' instead of slang 'coz'.", "spelling"},
	"wanna":          {"want to", "Khi luyện câu chuẩn nên dùng 'want to' (giữ 'wanna' cho nói thân mật).", "In clean writing/practice, use 'want to'.", "word_choice"},
	"gonna":          {"going to", "Nên luyện cụm chuẩn 'going to' để chia thì chính xác.", "Practice full form 'going to' for clean tense control.", "word_choice"},
}

var (
	reStandaloneLowerI = regexp.MustCompile(`\bi\b`)
	reAWithVowel       = regexp.MustCompile(`(?i)\ba\s+(apple|orange|umbrella|hour|idea|example|office|interesting|amazing|easy|important|english|email|interview|afternoon|evening|apartment)\b`)
	reCleanToken       = regexp.MustCompile(`^([^a-zA-Z']*)([a-zA-Z']+)([^a-zA-Z']*)$`)
)

func collapseTripleLetters(s string) (string, bool) {
	if len(s) < 3 {
		return s, false
	}
	var out strings.Builder
	changed := false
	runes := []rune(s)
	streak := 1
	out.WriteRune(runes[0])
	for i := 1; i < len(runes); i++ {
		if unicode.ToLower(runes[i]) == unicode.ToLower(runes[i-1]) && unicode.IsLetter(runes[i]) {
			streak++
			if streak <= 2 {
				out.WriteRune(runes[i])
			} else {
				changed = true
			}
		} else {
			streak = 1
			out.WriteRune(runes[i])
		}
	}
	return out.String(), changed
}

func checkEnglishSpellingAndMechanics(transcript string, isVi bool) ([]SpellingError, int, string) {
	trimmed := strings.TrimSpace(transcript)
	if trimmed == "" {
		return []SpellingError{}, 100, ""
	}

	rawTokens := strings.Fields(trimmed)
	errors := []SpellingError{}
	seenWrong := map[string]bool{}
	rebuilt := make([]string, len(rawTokens))

	for idx, tok := range rawTokens {
		rebuilt[idx] = tok
		m := reCleanToken.FindStringSubmatch(tok)
		if len(m) != 4 {
			continue
		}
		prefix, core, suffix := m[1], m[2], m[3]
		lower := strings.ToLower(core)

		// 1. Standalone lowercase 'i' -> 'I'
		if core == "i" && !seenWrong["i"] {
			seenWrong["i"] = true
			tip := "Đại từ 'I' (tôi) luôn luôn viết hoa trong mọi vị trí của câu."
			if !isVi {
				tip = "Always capitalize the pronoun 'I'."
			}
			errors = append(errors, SpellingError{
				Wrong:   "i",
				Correct: "I",
				Type:    "capitalization",
				Tip:     tip,
			})
			rebuilt[idx] = prefix + "I" + suffix
			continue
		}

		// 2. Explicit dictionary misspelling / missing apostrophe
		if rule, ok := commonMisspellings[lower]; ok {
			key := lower
			if !seenWrong[key] {
				seenWrong[key] = true
				tip := rule.tipVi
				if !isVi {
					tip = rule.tipEn
				}
				errors = append(errors, SpellingError{
					Wrong:   core,
					Correct: rule.correct,
					Type:    rule.errType,
					Tip:     tip,
				})
			}
			// Preserve leading capitalization if original was capitalized
			fixed := rule.correct
			if unicode.IsUpper(rune(core[0])) && len(fixed) > 0 && unicode.IsLower(rune(fixed[0])) {
				fixed = strings.ToUpper(fixed[:1]) + fixed[1:]
			}
			rebuilt[idx] = prefix + fixed + suffix
			continue
		}

		// 3. Repeated triple letters like "goood" -> "good", "reallly" -> "really"
		if collapsed, changed := collapseTripleLetters(lower); changed && collapsed != lower && !seenWrong[lower] {
			seenWrong[lower] = true
			tip := fmt.Sprintf("Lỗi gõ lặp phím: viết chuẩn là '%s'.", collapsed)
			if !isVi {
				tip = fmt.Sprintf("Repeated-key typo: spell cleanly as '%s'.", collapsed)
			}
			errors = append(errors, SpellingError{
				Wrong:   core,
				Correct: collapsed,
				Type:    "spelling",
				Tip:     tip,
			})
			rebuilt[idx] = prefix + collapsed + suffix
		}
	}

	corrected := strings.Join(rebuilt, " ")

	// 4. 'a' before vowel sound ('a apple' -> 'an apple', 'a hour' -> 'an hour')
	if locs := reAWithVowel.FindAllStringSubmatch(corrected, -1); len(locs) > 0 {
		for _, loc := range locs {
			wrongPhrase := loc[0]
			fixedPhrase := "an " + loc[1]
			if !seenWrong[strings.ToLower(wrongPhrase)] {
				seenWrong[strings.ToLower(wrongPhrase)] = true
				tip := fmt.Sprintf("Trước nguyên âm / âm câm 'h' ('%s'), dùng mạo từ 'an' thay cho 'a'.", loc[1])
				if !isVi {
					tip = fmt.Sprintf("Use 'an' instead of 'a' before vowel sound '%s'.", loc[1])
				}
				errors = append(errors, SpellingError{
					Wrong:   wrongPhrase,
					Correct: fixedPhrase,
					Type:    "article",
					Tip:     tip,
				})
			}
			corrected = strings.Replace(corrected, wrongPhrase, fixedPhrase, 1)
		}
	}

	// Ensure standalone 'i' fixed cleanly even inside phrases
	corrected = reStandaloneLowerI.ReplaceAllString(corrected, "I")
	if len(corrected) > 0 {
		runes := []rune(corrected)
		runes[0] = unicode.ToUpper(runes[0])
		corrected = string(runes)
		last := runes[len(runes)-1]
		if last != '.' && last != '!' && last != '?' {
			corrected += "."
		}
	}

	score := 100 - len(errors)*11
	if score < 45 {
		score = 45
	}
	return errors, score, corrected
}

func applyGrammarFixesToSentence(corrected string) string {
	out := corrected
	replacer := strings.NewReplacer(
		"I am agree", "I agree",
		"i am agree", "I agree",
		"depend of", "depend on",
		"Depend of", "Depend on",
		"discuss about", "discuss",
		"Discuss about", "Discuss",
		"listen music", "listen to music",
		"Listen music", "Listen to music",
		"go to home", "go home",
		"Go to home", "Go home",
		"there have ", "there are ",
		"There have ", "There are ",
		"there has ", "there is ",
		"There has ", "There is ",
		"in Monday", "on Monday",
		"in Tuesday", "on Tuesday",
		"in Wednesday", "on Wednesday",
		"in Thursday", "on Thursday",
		"in Friday", "on Friday",
		"in Saturday", "on Saturday",
		"in Sunday", "on Sunday",
		"more better", "much better",
		"more faster", "much faster",
		"more easier", "much easier",
		"I very happy", "I am very happy",
		"I very tired", "I am very tired",
		"I very busy", "I am very busy",
		"I very interested", "I am very interested",
		"I very good", "I feel really good",
		"didn't went", "didn't go",
		"didn't saw", "didn't see",
		"didn't had", "didn't have",
		"didn't did", "didn't do",
		"didn't ate", "didn't eat",
		"didn't bought", "didn't buy",
		"didn't came", "didn't come",
		"didn't took", "didn't take",
		"didn't made", "didn't make",
		"informations", "information",
		"advices", "advice",
		"homeworks", "homework",
		"equipments", "equipment",
		"knowledges", "knowledge",
	)
	out = replacer.Replace(out)
	return out
}

func cefrToRank(cefr string) int {
	switch strings.ToUpper(strings.TrimSpace(cefr)) {
	case "A1":
		return 1
	case "A2":
		return 2
	case "B1":
		return 3
	case "B1+":
		return 4
	case "B2":
		return 5
	case "C1":
		return 6
	case "C2":
		return 7
	default:
		return 3
	}
}

func rankToCefr(rank int) string {
	switch {
	case rank <= 1:
		return "A1"
	case rank == 2:
		return "A2"
	case rank == 3:
		return "B1"
	case rank == 4:
		return "B1+"
	case rank == 5:
		return "B2"
	case rank == 6:
		return "C1"
	default:
		return "C2"
	}
}

func nextStretchCefr(cefr string) string {
	switch strings.ToUpper(strings.TrimSpace(cefr)) {
	case "A1":
		return "A2"
	case "A2":
		return "B1"
	case "B1":
		return "B1+"
	case "B1+":
		return "B2"
	case "B2":
		return "C1"
	case "C1":
		return "C2"
	default:
		return "C2"
	}
}

// assessRealCefrLevel classifies genuine spoken/written CEFR using syntax, vocabulary, and accuracy signals across turns.
func assessRealCefrLevel(
	transcript string,
	history []SpeakingTurn,
	mistakeCount, spellingCount int,
	opts SpeakingCoachOptions,
	isVi bool,
) (detectedCefr, adaptedTarget, levelStatus, adaptationNote string, fluency, vocab, grammar int) {
	lower := strings.ToLower(transcript)
	words := strings.Fields(lower)
	wordCount := len(words)

	// Measure lexical diversity & average word length
	uniq := map[string]bool{}
	longWords := 0
	for _, w := range words {
		clean := strings.Trim(w, ".,!?;:\"'()")
		if clean == "" {
			continue
		}
		uniq[clean] = true
		if len(clean) >= 7 {
			longWords++
		}
	}
	diversity := 0.0
	if wordCount > 0 {
		diversity = float64(len(uniq)) / float64(wordCount)
	}

	// Linguistic Complexity Markers
	b1Markers := []string{"because", "although", "though", "when", "while", "since", "usually", "especially", "actually", "honestly", "prefer", "enjoy", "experience", "improve", "recently", "instead", "so that", "used to", "would like"}
	b2Markers := []string{"however", "therefore", "moreover", "meanwhile", "whereas", "unless", "despite", "nevertheless", "perspective", "significantly", "productive", "sustainable", "collaborate", "prioritize", "challenging", "balance", "advantage", "drawback", "tend to", "in order to", "even though", "compared to", "on the other hand"}
	c1Markers := []string{"consequently", "furthermore", "nonetheless", "indispensable", "streamline", "comprehensive", "ubiquitous", "mitigate", "paradigm", "nuance", "articulate", "aspiration", "substantially", "nevertheless", "have been", "would have", "not only"}

	complexHits := 0
	advancedHits := 0
	for _, m := range b1Markers {
		if strings.Contains(lower, m) {
			complexHits++
		}
	}
	for _, m := range b2Markers {
		if strings.Contains(lower, m) {
			complexHits += 2
			advancedHits++
		}
	}
	for _, m := range c1Markers {
		if strings.Contains(lower, m) {
			complexHits += 3
			advancedHits += 2
		}
	}

	// Estimate current utterance rank (1=A1 .. 6=C1)
	rawPoints := 0.0
	if wordCount >= 22 {
		rawPoints += 3.2
	} else if wordCount >= 13 {
		rawPoints += 2.3
	} else if wordCount >= 7 {
		rawPoints += 1.4
	} else if wordCount >= 3 {
		rawPoints += 0.6
	}

	rawPoints += math.Min(2.4, float64(complexHits)*0.75)
	rawPoints += math.Min(1.2, float64(longWords)*0.45)
	if diversity >= 0.78 && wordCount >= 8 {
		rawPoints += 0.5
	}
	// Accuracy penalty for grammar & spelling issues
	rawPoints -= float64(mistakeCount) * 0.65
	rawPoints -= float64(spellingCount) * 0.45

	turnRank := 2 // A2 baseline
	switch {
	case rawPoints >= 5.6:
		turnRank = 6 // C1
	case rawPoints >= 4.4:
		turnRank = 5 // B2
	case rawPoints >= 3.3:
		turnRank = 4 // B1+
	case rawPoints >= 2.2:
		turnRank = 3 // B1
	case rawPoints >= 1.0:
		turnRank = 2 // A2
	default:
		turnRank = 1 // A1
	}

	// Stabilize with previous detected CEFR or conversation history average
	prevRank := 0
	if opts.PreviousDetectedCefr != "" {
		prevRank = cefrToRank(opts.PreviousDetectedCefr)
	}
	finalRank := turnRank
	userTurns := 0
	totalHistWords := 0
	for _, h := range history {
		if h.Sender == "user" {
			userTurns++
			totalHistWords += len(strings.Fields(h.Text))
		}
	}
	if prevRank > 0 && userTurns >= 2 {
		// Smooth adaptation so a short "Yes, sounds good!" doesn't drop level abruptly
		blended := math.Round(float64(prevRank)*0.6 + float64(turnRank)*0.4)
		finalRank = int(blended)
		// Allow immediate step up if current turn clearly outperforms
		if turnRank > prevRank && mistakeCount == 0 && spellingCount == 0 && wordCount >= 10 {
			finalRank = prevRank + 1
		}
	}

	if opts.LevelMode == "manual" && opts.UserLevel != "" && opts.UserLevel != "auto" {
		detectedCefr = rankToCefr(finalRank)
		adaptedTarget = opts.UserLevel
		levelStatus = "manual"
	} else {
		detectedCefr = rankToCefr(finalRank)
		adaptedTarget = nextStretchCefr(detectedCefr)
		if userTurns <= 1 && opts.PreviousDetectedCefr == "" {
			levelStatus = "calibrating"
		} else if prevRank > 0 && finalRank > prevRank {
			levelStatus = "level_up"
		} else {
			levelStatus = "calibrated"
		}
	}

	// Honest fluency/vocab/grammar subscores
	fluency = 58 + int(math.Min(34, float64(wordCount)*1.4)) + int(math.Min(6, float64(complexHits)*2))
	if wordCount <= 4 {
		fluency = 56 + wordCount*2
	}
	if totalHistWords > 25 && fluency < 72 {
		fluency = 72
	}
	if fluency > 97 {
		fluency = 97
	}

	vocab = 60 + longWords*4 + advancedHits*6 + int(diversity*14) - spellingCount*4
	if vocab < 50 {
		vocab = 50
	}
	if vocab > 97 {
		vocab = 97
	}

	grammar = 92 - mistakeCount*12 - spellingCount*6
	if grammar < 46 {
		grammar = 46
	}

	// Build clear bilingual adaptation explanation
	if isVi {
		switch levelStatus {
		case "manual":
			adaptationNote = fmt.Sprintf("Đo thực tế câu vừa rồi ở mức %s; bạn đang khóa mục tiêu thủ công %s.", detectedCefr, adaptedTarget)
		case "level_up":
			adaptationNote = fmt.Sprintf("Tăng hạng! Bạn vừa nâng phản xạ lên %s — Emma tự động nâng từ vựng & câu hỏi lên nhịp %s.", detectedCefr, adaptedTarget)
		case "calibrating":
			adaptationNote = fmt.Sprintf("Bước đầu nhận diện bạn đang ở %s. Emma điều chỉnh câu nói vừa sức và gợi ý kéo nhẹ lên %s.", detectedCefr, adaptedTarget)
		default:
			if finalRank <= 2 {
				adaptationNote = fmt.Sprintf("Trình độ hiện tại: %s. Emma rút gọn câu hỏi dễ hiểu và tập trung sửa lỗi căn bản để đưa bạn lên %s.", detectedCefr, adaptedTarget)
			} else if finalRank <= 4 {
				adaptationNote = fmt.Sprintf("Trình độ ổn định ở %s. Emma giữ nhịp tự nhiên và chèn thêm cụm nối ý để nâng bạn lên %s.", detectedCefr, adaptedTarget)
			} else {
				adaptationNote = fmt.Sprintf("Bạn đang diễn đạt tự tin ở %s! Emma tăng độ sâu lập luận & từ vựng bản xứ hướng tới %s.", detectedCefr, adaptedTarget)
			}
		}
	} else {
		switch levelStatus {
		case "manual":
			adaptationNote = fmt.Sprintf("Detected output around %s while keeping your manual target at %s.", detectedCefr, adaptedTarget)
		case "level_up":
			adaptationNote = fmt.Sprintf("Level Up! Your spoken control stepped up to %s — Emma is adapting toward %s.", detectedCefr, adaptedTarget)
		case "calibrating":
			adaptationNote = fmt.Sprintf("Initial check places this turn at %s. Emma is tuning phrasing and gently stretching toward %s.", detectedCefr, adaptedTarget)
		default:
			adaptationNote = fmt.Sprintf("Detected steady %s proficiency; Emma is calibrating reply complexity and coaching toward %s.", detectedCefr, adaptedTarget)
		}
	}

	return
}

// buildLevelUpExpansion creates a +1 CEFR band rewrite + reusable pattern + contextual expanded phrases.
func buildLevelUpExpansion(
	correctedSentence, detectedCefr, adaptedTarget, topicTitle string,
	isVi bool,
) (LevelUpVersion, []ExpandedPhrase) {
	clean := strings.TrimSpace(correctedSentence)
	lower := strings.ToLower(clean)
	targetBand := adaptedTarget
	if targetBand == "" || targetBand == detectedCefr {
		targetBand = nextStretchCefr(detectedCefr)
	}

	upgraded := clean
	keyPattern := "Relative clause + specific detail"
	whyVi := fmt.Sprintf("Nâng câu từ %s lên %s bằng cách thay động từ đơn giản bằng cụm tự nhiên và thêm vế giải thích lý do.", detectedCefr, targetBand)
	whyEn := fmt.Sprintf("Elevates phrasing from %s to %s with natural collocations and smoother clause connection.", detectedCefr, targetBand)

	switch {
	case strings.Contains(lower, "i like ") || strings.Contains(lower, "i love "):
		body := strings.TrimPrefix(lower, "i like ")
		body = strings.TrimPrefix(body, "i love ")
		body = strings.TrimSuffix(body, ".")
		if cefrToRank(targetBand) >= 5 {
			upgraded = fmt.Sprintf("What I'm genuinely drawn to is %s, largely because it helps me stay refreshed.", body)
			keyPattern = "What I'm genuinely drawn to is ..., largely because ..."
			whyVi = "Dùng mệnh đề danh ngữ 'What I'm genuinely drawn to is...' thay cho 'I like...' để tăng điểm ngữ pháp & tính tự nhiên lên mức B2/C1."
			whyEn = "Uses a cleft clause ('What I'm genuinely drawn to is...') and 'largely because' to sound far more articulate than 'I like'."
		} else {
			upgraded = fmt.Sprintf("I really enjoy %s because it helps me unwind after a busy day.", body)
			keyPattern = "I really enjoy ... because it helps me + V"
			whyVi = "Thay 'I like' bằng 'I really enjoy' và nối thêm vế 'because it helps me...' để câu có chiều sâu mức B1."
			whyEn = "Upgrades 'I like' to 'I really enjoy' and attaches a clear reason clause."
		}
	case strings.Contains(lower, "i want ") || strings.Contains(lower, "i would like "):
		body := strings.TrimPrefix(lower, "i want ")
		body = strings.TrimPrefix(body, "i would like ")
		body = strings.TrimSuffix(body, ".")
		if strings.Contains(lower, "coffee") || strings.Contains(lower, "tea") || strings.Contains(lower, "order") {
			upgraded = fmt.Sprintf("Could I possibly get %s, and make it less sweet if that's alright?", body)
			keyPattern = "Could I possibly get ..., if that's alright?"
			whyVi = "Thay 'I want...' bằng 'Could I possibly get...' để giao tiếp ở quán lịch sự, tự nhiên đúng chuẩn bản xứ."
			whyEn = "Replaces direct 'I want' with polite conversational phrasing ('Could I possibly get...')."
		} else {
			upgraded = fmt.Sprintf("I'm aiming to %s so that I can build stronger confidence step by step.", body)
			keyPattern = "be aiming to + V + so that ..."
			whyVi = "Cấu trúc 'I'm aiming to...' kết hợp 'so that...' thể hiện mục tiêu rõ ràng ở trình độ B1+/B2."
			whyEn = "'I'm aiming to...' paired with 'so that...' frames intention naturally at B1+/B2."
		}
	case strings.Contains(lower, "i think ") || strings.Contains(lower, "in my opinion"):
		upgraded = strings.Replace(clean, "I think ", "From my perspective, ", 1)
		if upgraded == clean {
			upgraded = "From my perspective, " + strings.ToLower(clean[:1]) + clean[1:]
		}
		if !strings.Contains(strings.ToLower(upgraded), "because") && !strings.Contains(strings.ToLower(upgraded), "since") {
			upgraded = strings.TrimSuffix(upgraded, ".") + ", especially when we look at how it affects daily routines."
		}
		keyPattern = "From my perspective, ..., especially when ..."
		whyVi = "Thay 'I think' lặp lại nhiều lần bằng 'From my perspective' và mở rộng ví dụ cụ thể."
		whyEn = "Swaps repetitive 'I think' for 'From my perspective' and grounds the point with 'especially when...'."
	case len(strings.Fields(clean)) <= 7:
		base := strings.TrimSuffix(clean, ".")
		upgraded = fmt.Sprintf("%s, which actually makes a noticeable difference in my daily routine.", base)
		keyPattern = "..., which actually makes a noticeable difference"
		whyVi = "Mở rộng câu ngắn bằng mệnh đề quan hệ nối tiếp (', which...') để tăng độ trôi chảy và kéo lên bậc " + targetBand + "."
		whyEn = "Expands a short statement with a non-defining clause (', which...') for B1+/B2 fluency."
	default:
		// Polish common weak adjectives/adverbs in longer sentences
		polished := strings.NewReplacer(
			"very good", "remarkably rewarding",
			"Very good", "Remarkably rewarding",
			"very bad", "pretty frustrating",
			"very hard", "quite challenging",
			"very busy", "completely swamped",
			"very happy", "genuinely thrilled",
			"very tired", "pretty drained",
			"a lot of", "a wide range of",
			"good for", "particularly beneficial for",
		).Replace(clean)
		if polished == clean {
			polished = "To be honest, " + strings.ToLower(clean[:1]) + clean[1:]
		}
		upgraded = polished
		keyPattern = "Natural modifier + precision adjective"
		whyVi = "Thay các cụm 'very + tính từ' đơn giản bằng collocation giàu sắc thái hơn để vươn lên " + targetBand + "."
		whyEn = "Replaces basic 'very + adjective' pairs with higher-band collocations suited for " + targetBand + "."
	}

	whyBetter := whyVi
	if !isVi {
		whyBetter = whyEn
	}

	levelUp := LevelUpVersion{
		TargetBand: targetBand,
		Sentence:   upgraded,
		KeyPattern: keyPattern,
		WhyBetter:  whyBetter,
	}

	// Curated contextual phrase expansions matched to utterance & topic
	topicL := strings.ToLower(topicTitle)
	phrases := []ExpandedPhrase{}
	addPhrase := func(p, cefr, meanVi, meanEn, ex string) {
		m := meanVi
		if !isVi {
			m = meanEn
		}
		phrases = append(phrases, ExpandedPhrase{Phrase: p, Cefr: cefr, Meaning: m, Example: ex})
	}

	switch {
	case strings.Contains(topicL, "dining") || strings.Contains(topicL, "cafe") || strings.Contains(lower, "coffee") || strings.Contains(lower, "food") || strings.Contains(lower, "order"):
		addPhrase("lightly sweetened", "B1", "ít đường / ngọt nhẹ tự nhiên", "with less sugar / mild sweetness", "Could I get an iced latte, lightly sweetened, please?")
		addPhrase("grab it to go", "B1+", "mua mang đi nhanh", "order takeout quickly", "I'm in a rush, so I'll grab it to go.")
		addPhrase("personal favorite", "B2", "món tủ / lựa chọn yêu thích nhất", "a preferred choice you always return to", "Their salted cream coffee is a personal favorite of mine.")
	case strings.Contains(topicL, "career") || strings.Contains(topicL, "job") || strings.Contains(lower, "work") || strings.Contains(lower, "job") || strings.Contains(lower, "meeting") || strings.Contains(lower, "english"):
		addPhrase("collaborate seamlessly", "B2", "phối hợp trơn tru với đồng đội", "work smoothly together as a team", "Clear English helps us collaborate seamlessly across time zones.")
		addPhrase("hands-on experience", "B1+", "kinh nghiệm thực chiến trực tiếp", "practical real-world experience", "I have three years of hands-on experience in backend systems.")
		addPhrase("articulate my ideas clearly", "C1", "diễn đạt ý tưởng mạch lạc, rõ ràng", "express complex thoughts precisely", "I'm working on articulating my ideas clearly during meetings.")
	case strings.Contains(topicL, "travel") || strings.Contains(topicL, "hotel") || strings.Contains(lower, "hotel") || strings.Contains(lower, "room") || strings.Contains(lower, "trip"):
		addPhrase("under my name", "B1", "đặt chỗ đứng tên tôi", "booked using my name", "I have a reservation under my name for two nights.")
		addPhrase("within walking distance", "B1+", "trong phạm vi đi bộ tới được", "close enough to reach on foot", "Is there a good local cafe within walking distance?")
		addPhrase("off the beaten path", "B2", "nơi ít khách du lịch, đậm nét bản địa", "less crowded, authentic spot", "I prefer quiet places slightly off the beaten path.")
	default:
		addPhrase("unwind after work", "B1", "thả lỏng, thư giãn sau giờ làm", "relax and decompress after work", "I usually unwind after work with acoustic music.")
		addPhrase("recharge my batteries", "B1+", "nạp lại năng lượng tinh thần", "rest to regain energy", "A quiet weekend walk really helps me recharge my batteries.")
		addPhrase("make a noticeable difference", "B2", "tạo ra khác biệt rõ rệt", "create a clear positive impact", "Practicing ten minutes daily makes a noticeable difference.")
	}

	return levelUp, phrases
}

// computeWordDiff computes clean token-level LCS diff between original and corrected sentence.
func computeWordDiff(orig, fixed string) []DiffSegment {
	a := strings.Fields(strings.TrimSpace(orig))
	b := strings.Fields(strings.TrimSpace(fixed))
	if len(a) == 0 && len(b) == 0 {
		return []DiffSegment{}
	}
	if len(a) > 80 {
		a = a[:80]
	}
	if len(b) > 80 {
		b = b[:80]
	}

	m, n := len(a), len(b)
	dp := make([][]int, m+1)
	for i := range dp {
		dp[i] = make([]int, n+1)
	}
	for i := m - 1; i >= 0; i-- {
		for j := n - 1; j >= 0; j-- {
			if strings.EqualFold(strings.Trim(a[i], ".,!?"), strings.Trim(b[j], ".,!?")) && a[i] == b[j] {
				dp[i][j] = 1 + dp[i+1][j+1]
			} else if dp[i+1][j] >= dp[i][j+1] {
				dp[i][j] = dp[i+1][j]
			} else {
				dp[i][j] = dp[i][j+1]
			}
		}
	}

	raw := []DiffSegment{}
	i, j := 0, 0
	for i < m && j < n {
		if a[i] == b[j] {
			raw = append(raw, DiffSegment{Kind: "equal", Text: b[j]})
			i++
			j++
		} else if dp[i+1][j] >= dp[i][j+1] {
			raw = append(raw, DiffSegment{Kind: "delete", Text: a[i]})
			i++
		} else {
			raw = append(raw, DiffSegment{Kind: "insert", Text: b[j]})
			j++
		}
	}
	for i < m {
		raw = append(raw, DiffSegment{Kind: "delete", Text: a[i]})
		i++
	}
	for j < n {
		raw = append(raw, DiffSegment{Kind: "insert", Text: b[j]})
		j++
	}

	// Merge adjacent segments of identical Kind for crisp UI pills
	merged := []DiffSegment{}
	for _, seg := range raw {
		if len(merged) > 0 && merged[len(merged)-1].Kind == seg.Kind {
			merged[len(merged)-1].Text += " " + seg.Text
		} else {
			merged = append(merged, seg)
		}
	}
	return merged
}

var vietPronunciationBank = map[string]struct {
	ipa string
	vi  string
	en  string
}{
	"because":       {"/bɪˈkɒz/", "Nhấn âm tiết 2 (-CAUSE), bật âm /z/ nhẹ ở cuối, tránh đọc ngang 'bi-cau'.", "Stress the 2nd syllable with a voiced /z/ ending."},
	"friend":        {"/frend/", "Không đọc âm 'i'; nối phụ âm đầu 'fr-' rõ và chặn nhẹ /d/ cuối.", "Silent 'i'; crisp 'fr-' cluster and final /d/."},
	"listen":        {"/ˈlɪs.ən/", "Chữ 't' hoàn toàn câm — đọc là 'LÍS-sần', không phát âm chữ 't'.", "Silent 't'; stress the first syllable."},
	"comfortable":   {"/ˈkʌmf.tə.bəl/", "Chỉ đọc 3 âm tiết 'KẮM-f-tờ-bồ', nhấn mạnh âm đầu, không đọc 4 âm tiết.", "Reduce to 3 syllables with strong 1st-syllable stress."},
	"interesting":   {"/ˈɪn.trəs.tɪŋ/", "Nén còn 3 âm tiết 'ÍN-trớt-sting', không kéo dài 'in-tơ-ret-tinh'.", "Natural speech compresses this to 3 syllables."},
	"think":         {"/θɪŋk/", "Đặt nhẹ đầu lưỡi giữa hai răng cho âm /θ/, tránh đọc thành /t/ ('thinhk').", "Place tongue lightly between teeth for /θ/, not /t/."},
	"usually":       {"/ˈjuː.ʒu.ə.li/", "Có âm /ʒ/ ở giữa giống 'television'; nhấn trọng âm đầu.", "Voiced /ʒ/ in the middle; initial stress."},
	"environment":   {"/ɪnˈvaɪ.rən.mənt/", "Nhấn âm 2 (-VAI-); giữ đủ âm 'n' đầu và âm cuối /nt/.", "Stress 2nd syllable /vaɪ/; keep clear final cluster."},
	"experience":    {"/ɪkˈspɪə.ri.əns/", "Nhấn âm 2 (-SPÍA-); không nuốt mất âm /ks/ đầu từ.", "Stress 2nd syllable and keep /ks/ cluster."},
	"colleague":     {"/ˈkɒl.iːɡ/", "Chỉ 2 âm tiết 'KO-liig', kết thúc bằng /ɡ/, khác với 'college'.", "2 syllables ending in /ɡ/ — distinct from 'college'."},
	"coffee":        {"/ˈkɒf.i/", "Nhấn rõ âm 1 'KO-fi', tránh đọc thành hai dấu ngang 'co-phi'.", "Strong 1st-syllable stress."},
	"restaurant":    {"/ˈres.trɒnt/", "Thường rút gọn còn 2 âm tiết 'RÉS-tront', bật rõ /r/.", "Typically pronounced as 2 syllables."},
	"schedule":      {"/ˈskedʒ.uːl/", "Tiếng Anh Mỹ đọc đầu âm /sk-/ ('SKÉ-dzuồ'), nhấn âm 1.", "US English opens with /sk-/ and primary 1st stress."},
	"definitely":    {"/ˈdef.ɪ.nət.li/", "Nhấn âm 1 'ĐÉF-i-nịt-li', giữ nguyên âm ngắn rõ ràng.", "Clear 1st-syllable stress; avoid dropping middle vowel."},
	"pronunciation": {"/prəˌnʌn.siˈeɪ.ʃən/", "Âm 2 là /nʌn/ ('năn'), KHÔNG đọc thành 'pro-noun-ci-ay-shun'.", "2nd syllable uses /ʌ/ ('nun'), not /aʊ/ ('noun')."},
	"actually":      {"/ˈæk.tʃu.ə.li/", "Có âm bật /tʃ/ ở giữa ('ÁC-chu-ờ-li'), nối lướt nhanh.", "Affricate /tʃ/ in the middle; avoid over-separating syllables."},
	"especially":    {"/ɪˈspeʃ.əl.i/", "Nhấn âm 2 (-SPÉ-), kết thúc nhẹ nhàng không đọc 'ec-sờ-pe-sồ'.", "Stress 2nd syllable /speʃ/; avoid extra leading vowel."},
	"career":        {"/kəˈrɪər/", "Nhấn âm 2 (-RÍA), âm đầu đọc nhẹ /kə-/ không đọc 'ca-ri-ơ'.", "Weak 1st syllable /kə-/; strong 2nd syllable stress."},
	"hotel":         {"/həʊˈtel/", "Trọng âm rơi vào âm 2 'hầu-TÉL', khác thói quen nhấn âm 1 của người Việt.", "Stress falls on the 2nd syllable (-TEL)."},
	"recommend":     {"/ˌrek.əˈmend/", "Nhấn chính vào âm cuối (-MEND), âm giữa lướt nhẹ /ə/.", "Primary stress on the final syllable (-MEND)."},
	"develop":       {"/dɪˈvel.əp/", "Nhấn âm 2 (-VEL-), âm 3 đọc nhẹ /əp/.", "Stress 2nd syllable (-VEL-)."},
	"favorite":      {"/ˈfeɪ.vər.ɪt/", "Chú ý nguyên âm đôi /eɪ/ ('FÂY-vờ-rịt') và bật âm /t/ nhẹ cuối.", "Hold the /eɪ/ diphthong on syllable 1 and light final /t/."},
	"language":      {"/ˈlæŋ.ɡwɪdʒ/", "Kết thúc bằng âm /dʒ/ ('-guịd-j'), đừng bỏ quên âm đuôi.", "Keep the voiced /dʒ/ ending clearly."},
	"knowledge":     {"/ˈnɒl.ɪdʒ/", "Chữ 'k' đầu câm — đọc là 'NO-lịd-j', nhấn âm 1.", "Silent initial 'k'; voiced /dʒ/ ending."},
}

func extractPronunciationAlerts(orig, corrected string, isVi bool) []PronunciationAlert {
	combined := strings.ToLower(orig + " " + corrected)
	words := strings.Fields(combined)
	seen := map[string]bool{}
	alerts := []PronunciationAlert{}
	for _, raw := range words {
		clean := strings.Trim(raw, ".,!?;:\"'()")
		if clean == "" || seen[clean] {
			continue
		}
		if entry, ok := vietPronunciationBank[clean]; ok {
			seen[clean] = true
			tip := entry.vi
			if !isVi {
				tip = entry.en
			}
			alerts = append(alerts, PronunciationAlert{
				Word:    clean,
				Ipa:     entry.ipa,
				Pitfall: tip,
			})
			if len(alerts) >= 3 {
				break
			}
		}
	}
	return alerts
}

func detectRecurringPatterns(transcript string, history []SpeakingTurn, isVi bool) []RecurringErrorItem {
	// Combine current user utterance with past student utterances
	allStudent := make([]string, 0, len(history)+1)
	for _, h := range history {
		if h.Sender == "user" && strings.TrimSpace(h.Text) != "" {
			allStudent = append(allStudent, h.Text)
		}
	}
	if strings.TrimSpace(transcript) != "" {
		allStudent = append(allStudent, transcript)
	}
	if len(allStudent) < 2 {
		return []RecurringErrorItem{}
	}

	checks := []struct {
		nameVi string
		nameEn string
		advVi  string
		advEn  string
		re     *regexp.Regexp
	}{
		{
			nameVi: "Quên chia động từ / thiếu 'to be' trước tính từ",
			nameEn: "Missing 'to be' or subject-verb agreement",
			advVi:  "Luôn nhớ cụm cố định 'I am + tính từ' và thêm -s/-es với He/She/It.",
			advEn:  "Always anchor adjectives with 'am/is/are' and inflect 3rd-person singular verbs.",
			re:     regexp.MustCompile(`(?i)\b(i very [a-z]+|(he|she|it) (go|don't|have|work|like))\b`),
		},
		{
			nameVi: "Thiếu / sai giới từ đi kèm động từ",
			nameEn: "Preposition slips (listen to, depend on, discuss)",
			advVi:  "Học theo cụm cả giới từ: listen TO music, depend ON, discuss (không 'about'), go home.",
			advEn:  "Memorize verbs together with prepositions: listen TO, depend ON, discuss directly.",
			re:     regexp.MustCompile(`(?i)\b(listen music|depend of|discuss about|go to home|in (monday|tuesday|wednesday|thursday|friday|saturday|sunday))\b`),
		},
		{
			nameVi: "Lỗi chính tả / viết hoa chữ 'I' hoặc dấu nháy",
			nameEn: "Capitalization, contraction, or spelling slips",
			advVi:  "Rà soát lại chữ 'I' viết hoa, dấu nháy (I'm, don't) và các từ hay viết nhầm (because, friend).",
			advEn:  "Double-check capitalized 'I', contractions (I'm/don't), and common spellings.",
			re:     regexp.MustCompile(`(\bi\b|(?i)\b(becouse|becuase|freind|definately|tommorow|dont|im|cant|didnt)\b)`),
		},
	}

	res := []RecurringErrorItem{}
	for _, chk := range checks {
		hits := 0
		for _, utt := range allStudent {
			if chk.re.MatchString(utt) {
				hits++
			}
		}
		if hits >= 2 {
			pat := chk.nameVi
			adv := chk.advVi
			if !isVi {
				pat = chk.nameEn
				adv = chk.advEn
			}
			res = append(res, RecurringErrorItem{
				Pattern: pat,
				Count:   hits,
				Advice:  adv,
			})
		}
	}
	return res
}

func scoreToCefrBand(score int) string {
	switch {
	case score >= 88:
		return "C1"
	case score >= 80:
		return "B2"
	case score >= 73:
		return "B1+"
	case score >= 65:
		return "B1"
	case score >= 55:
		return "A2"
	default:
		return "A1"
	}
}

func scoreToIeltsBand(overall int) string {
	switch {
	case overall >= 90:
		return "8.0"
	case overall >= 84:
		return "7.5"
	case overall >= 78:
		return "7.0"
	case overall >= 72:
		return "6.5"
	case overall >= 65:
		return "6.0"
	case overall >= 58:
		return "5.5"
	default:
		return "5.0"
	}
}

func buildSkillRubric(
	fluency, grammar, vocab, spellingScore int,
	wordCount, mistakeCount, spellingCount int,
	isVi bool,
) (SkillBreakdown, string, string, string) {
	fluDiag := "Câu còn quá ngắn nên chưa thể hiện được độ trôi chảy; hãy kéo dài thành 2 vế câu."
	if wordCount >= 18 {
		fluDiag = "Diễn đạt mạch lạc, ý phát triển đầy đặn và giữ được nhịp tự nhiên."
	} else if wordCount >= 9 {
		fluDiag = "Độ dài câu khá ổn; thêm 1 ví dụ cụ thể hoặc liên từ sẽ trôi chảy hơn nữa."
	}

	gramDiag := "Kiểm soát cấu trúc câu tốt, hầu như không có lỗi ngữ pháp."
	if mistakeCount > 0 {
		gramDiag = fmt.Sprintf("Còn %d lỗi ngữ pháp/giới từ/chia thì cần siết lại để tránh mất điểm Accuracy.", mistakeCount)
	}

	lexDiag := "Từ vựng đáp ứng rõ ý cơ bản; nên thay tính từ quen thuộc bằng collocation tự nhiên hơn."
	if vocab >= 82 {
		lexDiag = "Sử dụng từ vựng có chiều sâu và kết hợp cụm tự nhiên tốt."
	}

	mechDiag := "Chính tả và quy chuẩn viết/đặt câu sạch sẽ."
	if spellingCount > 0 {
		mechDiag = fmt.Sprintf("Phát hiện %d lỗi chính tả/viết hoa/dấu nháy — cần rà kỹ mặt chữ.", spellingCount)
	}

	if !isVi {
		fluDiag = "Solid response flow; add a concrete example to sustain higher fluency."
		if wordCount <= 7 {
			fluDiag = "Utterance is brief; try linking a reason ('because') and an example."
		}
		gramDiag = "Strong grammatical control with minimal slips."
		if mistakeCount > 0 {
			gramDiag = fmt.Sprintf("%d grammar/preposition slip(s) flagged; tightening these lifts accuracy fast.", mistakeCount)
		}
		lexDiag = "Clear core vocabulary; upgrade common adjectives with natural collocations."
		if vocab >= 82 {
			lexDiag = "Expressive word choice and solid idiomatic range."
		}
		mechDiag = "Clean spelling and mechanics."
		if spellingCount > 0 {
			mechDiag = fmt.Sprintf("%d spelling/punctuation slip(s) flagged for review.", spellingCount)
		}
	}

	sb := SkillBreakdown{
		Fluency:   PillarAssessment{Score: fluency, Cefr: scoreToCefrBand(fluency), Diagnosis: fluDiag},
		Grammar:   PillarAssessment{Score: grammar, Cefr: scoreToCefrBand(grammar), Diagnosis: gramDiag},
		Lexical:   PillarAssessment{Score: vocab, Cefr: scoreToCefrBand(vocab), Diagnosis: lexDiag},
		Mechanics: PillarAssessment{Score: spellingScore, Cefr: scoreToCefrBand(spellingScore), Diagnosis: mechDiag},
	}

	// Identify weakest pillar for laser-focused next-turn coaching
	weakest := "lexical"
	minScore := vocab
	if grammar < minScore {
		minScore = grammar
		weakest = "grammar"
	}
	if fluency < minScore {
		minScore = fluency
		weakest = "fluency"
	}
	if spellingScore < minScore {
		weakest = "mechanics"
	}

	focusVi := map[string]string{
		"grammar":   "Trọng tâm lượt tới: Sửa dứt điểm lỗi thì / giới từ ở phần Sửa lỗi trước khi nâng từ khó.",
		"fluency":   "Trọng tâm lượt tới: Nối thêm ít nhất 1 vế giải thích (because / especially when) cho câu đầy đặn.",
		"lexical":   "Trọng tâm lượt tới: Chèn thử 1 cụm từ ở mục 'Mở rộng cụm từ ăn điểm' vào câu nói của bạn.",
		"mechanics": "Trọng tâm lượt tới: Rà nhanh chính tả & viết hoa ('I', dấu nháy viết tắt) trước khi gửi.",
	}
	focusEn := map[string]string{
		"grammar":   "Next turn priority: lock in verb tenses and prepositions cleanly.",
		"fluency":   "Next turn priority: expand your idea with 'because' + one short example.",
		"lexical":   "Next turn priority: weave one phrase from Vocabulary Boosters into your reply.",
		"mechanics": "Next turn priority: double-check spelling, 'I' capitalization, and contractions.",
	}
	focus := focusVi[weakest]
	if !isVi {
		focus = focusEn[weakest]
	}
	overall := int(math.Round(float64(fluency+grammar+vocab+spellingScore) / 4.0))
	return sb, scoreToIeltsBand(overall), weakest, focus
}

func buildDeepElevation(
	corrected, levelUpSentence, keyPattern, topicTitle string,
	mistakes []CategorizedMistake,
	isVi bool,
) (ElevationLadder, GrammarTakeaway) {
	natural := corrected
	if strings.Contains(strings.ToLower(natural), "very good") {
		natural = strings.Replace(natural, "very good", "really rewarding", 1)
	}
	if levelUpSentence != "" && len(levelUpSentence) > 0 {
		// Use levelUpSentence as intermediate natural or advanced base, and craft an even sharper executive tier
		natural = levelUpSentence
	}

	adv := levelUpSentence
	if adv == "" {
		adv = corrected
	}
	baseTrim := strings.TrimSuffix(strings.TrimSpace(adv), ".")
	if !strings.Contains(strings.ToLower(adv), "not only") && !strings.Contains(strings.ToLower(adv), "what i") && len(strings.Fields(adv)) < 20 {
		adv = fmt.Sprintf("What resonates with me most is that %s, which ultimately brings long-term value.", strings.ToLower(baseTrim[:1])+baseTrim[1:])
	}

	ladder := ElevationLadder{
		Corrected:         corrected,
		NaturalNative:     natural,
		AdvancedExecutive: adv,
	}

	// Build concrete transferable GrammarTakeaway
	formula := keyPattern
	if formula == "" {
		formula = "S + V + O, which + V (mệnh đề quan hệ nối tiếp)"
	}
	explVi := "Áp dụng mẫu câu này giúp bạn chuyển từ câu đơn rời rạc sang câu phức trôi chảy tự nhiên mà không cần nhồi nhét từ khó."
	explEn := "Using this structural frame connects ideas smoothly and boosts both Fluency and Grammatical Range."
	roadmapHint := "Complex sentences & Relative clauses"

	if len(mistakes) > 0 {
		first := mistakes[0]
		formula = fmt.Sprintf("%s  →  %s", first.Original, first.Correction)
		explVi = first.Reason
		explEn = first.Reason
		switch first.Category {
		case "preposition":
			roadmapHint = "Prepositions after verbs & adjectives"
		case "tense":
			roadmapHint = "Past Simple vs Present Simple"
		case "grammar":
			roadmapHint = "Subject-Verb Agreement & Sentence Word Order"
		default:
			roadmapHint = "High-frequency Spelling & Articles"
		}
	}

	examples := []string{
		"I unwind with acoustic music, which noticeably lowers my stress.",
		"What I enjoy most about my work is solving practical problems with my team.",
	}
	if strings.Contains(strings.ToLower(topicTitle), "dining") || strings.Contains(strings.ToLower(topicTitle), "cafe") {
		examples = []string{
			"Could I possibly get an iced latte, lightly sweetened, please?",
			"I'm in a bit of a hurry, so I'll grab it to go if that's alright.",
		}
	} else if strings.Contains(strings.ToLower(topicTitle), "career") || strings.Contains(strings.ToLower(topicTitle), "job") {
		examples = []string{
			"I have three years of hands-on experience building scalable backend services.",
			"What differentiates my approach is how clearly I communicate across teams.",
		}
	}

	expl := explVi
	if !isVi {
		expl = explEn
	}
	lessonId := mapGrammarHintToLessonId(roadmapHint, mistakes)
	takeaway := GrammarTakeaway{
		Formula:          formula,
		Explanation:      expl,
		Examples:         examples,
		RoadmapTopicHint: roadmapHint,
		RoadmapLessonId:  lessonId,
	}
	return ladder, takeaway
}

func mapGrammarHintToLessonId(hint string, mistakes []CategorizedMistake) string {
	h := strings.ToLower(hint)
	if len(mistakes) > 0 {
		switch mistakes[0].Category {
		case "preposition":
			return "a1-prepositions"
		case "tense":
			return "a2-past-simple"
		case "article":
			return "a1-articles"
		}
	}
	switch {
	case strings.Contains(h, "preposition"):
		return "a1-prepositions"
	case strings.Contains(h, "past"):
		return "a2-past-simple"
	case strings.Contains(h, "perfect"):
		return "b1-perfect-vs-past"
	case strings.Contains(h, "article"):
		return "a1-articles"
	case strings.Contains(h, "conditional"):
		return "b1-conditionals"
	case strings.Contains(h, "gerund") || strings.Contains(h, "infinitive"):
		return "b1-gerund-infinitive"
	case strings.Contains(h, "agreement") || strings.Contains(h, "present"):
		return "a1-present-simple"
	case strings.Contains(h, "relative") || strings.Contains(h, "complex"):
		return "b1-relative"
	default:
		return "a1-word-order"
	}
}

func computeSpeechTelemetry(transcript string, durationSec float64, isVi bool) SpeechTelemetry {
	words := strings.Fields(strings.TrimSpace(transcript))
	wordCount := len(words)
	lower := " " + strings.ToLower(transcript) + " "
	fillersList := []string{"um", "uh", "er", "ah", "hmm", "you know", "i mean", "kind of", "sort of"}
	foundFillers := []string{}
	fillerCount := 0
	for _, f := range fillersList {
		pat := " " + f + " "
		if strings.Contains(lower, pat) {
			cnt := strings.Count(lower, pat)
			fillerCount += cnt
			foundFillers = append(foundFillers, f)
		}
	}

	wpm := 0
	pace := "Chưa đo (nhập chữ)"
	if !isVi {
		pace = "Typed input"
	}
	if durationSec >= 1.2 && wordCount > 0 {
		wpm = int(math.Round((float64(wordCount) / durationSec) * 60.0))
		if wpm < 85 {
			pace = "Hơi chậm / ngắt quãng"
			if !isVi {
				pace = "Measured / hesitant"
			}
		} else if wpm <= 155 {
			pace = "Nhịp tự nhiên chuẩn"
			if !isVi {
				pace = "Natural conversational pace"
			}
		} else {
			pace = "Nhanh — chú ý âm cuối"
			if !isVi {
				pace = "Fast — watch clear endings"
			}
		}
	}
	return SpeechTelemetry{
		Wpm:         wpm,
		PaceLabel:   pace,
		FillerCount: fillerCount,
		FillerWords: foundFillers,
		DurationSec: math.Round(durationSec*10) / 10,
	}
}

func checkAppliedMastery(transcript string, history []SpeakingTurn, targetWords []string, isVi bool) *AppliedMasteryInfo {
	lower := strings.ToLower(transcript)
	matched := []string{}

	// Check topic target words
	for _, tw := range targetWords {
		clean := strings.TrimSpace(strings.ToLower(tw))
		if clean != "" && strings.Contains(lower, clean) {
			matched = append(matched, tw)
		}
	}

	// Check high-value upgraded connectors / collocations learner actively used
	powerPhrases := []string{
		"unwind", "recharge", "make a difference", "noticeable difference",
		"from my perspective", "what i enjoy", "collaborate seamlessly",
		"hands-on experience", "lightly sweetened", "within walking distance",
		"off the beaten path", "because", "although", "even though", "which",
	}
	// Only credit phrases if conversation is past turn 1 or user used real B1+/B2 connectors
	if len(history) >= 1 {
		for _, pp := range powerPhrases {
			if strings.Contains(lower, pp) {
				already := false
				for _, m := range matched {
					if strings.EqualFold(m, pp) {
						already = true
						break
					}
				}
				if !already {
					matched = append(matched, pp)
				}
			}
		}
	}
	if len(matched) == 0 {
		return nil
	}
	if len(matched) > 3 {
		matched = matched[:3]
	}
	bonus := len(matched) * 15
	praise := fmt.Sprintf("Tuyệt! Bạn vừa áp dụng thực tế cụm nâng cấp: %s (+%d XP).", strings.Join(matched, ", "), bonus)
	if !isVi {
		praise = fmt.Sprintf("Awesome! You actively applied upgraded phrasing: %s (+%d XP).", strings.Join(matched, ", "), bonus)
	}
	return &AppliedMasteryInfo{
		MatchedPhrases: matched,
		BonusXp:        bonus,
		Praise:         praise,
	}
}

func asIntMetric(v any, def int) int {
	switch n := v.(type) {
	case int:
		return n
	case float64:
		return int(math.Round(n))
	case int64:
		return int(n)
	default:
		return def
	}
}

// attachDeepCoachMetrics ensures both LLM and rule-engine responses always include 4-pillar rubric, word diff, IPA alerts, recurring patterns, elevation ladder, grammar takeaway, and applied mastery.
func attachDeepCoachMetrics(
	res map[string]any,
	transcript, topicTitle string,
	targetWords []string,
	history []SpeakingTurn,
	mistakes []CategorizedMistake,
	opts SpeakingCoachOptions,
	isVi bool,
) {
	corrected, _ := res["correctedSentence"].(string)
	if strings.TrimSpace(corrected) == "" {
		corrected = transcript
	}
	levelUpSentence := ""
	keyPattern := ""
	if lu, ok := res["levelUpVersion"].(LevelUpVersion); ok {
		levelUpSentence = lu.Sentence
		keyPattern = lu.KeyPattern
	} else if luMap, ok := res["levelUpVersion"].(map[string]any); ok {
		levelUpSentence, _ = luMap["sentence"].(string)
		keyPattern, _ = luMap["keyPattern"].(string)
	}

	fluency := asIntMetric(res["fluencyScore"], 72)
	grammar := asIntMetric(res["grammarScore"], 74)
	vocab := asIntMetric(res["vocabularyScore"], 72)
	spellScore := asIntMetric(res["spellingScore"], 92)
	wordCount := len(strings.Fields(transcript))

	spellCount := 0
	if se, ok := res["spellingErrors"].([]SpellingError); ok {
		spellCount = len(se)
	} else if seAny, ok := res["spellingErrors"].([]any); ok {
		spellCount = len(seAny)
	}

	sb, ielts, weakest, focus := buildSkillRubric(fluency, grammar, vocab, spellScore, wordCount, len(mistakes), spellCount, isVi)
	if _, ok := res["skillBreakdown"]; !ok {
		res["skillBreakdown"] = sb
	}
	if _, ok := res["estimatedIeltsBand"]; !ok {
		res["estimatedIeltsBand"] = ielts
	}
	if _, ok := res["weakestPillar"]; !ok {
		res["weakestPillar"] = weakest
	}
	if _, ok := res["coachingFocus"]; !ok {
		res["coachingFocus"] = focus
	}

	res["wordDiff"] = computeWordDiff(transcript, corrected)

	if _, ok := res["pronunciationAlerts"]; !ok {
		res["pronunciationAlerts"] = extractPronunciationAlerts(transcript, corrected, isVi)
	}
	res["recurringErrors"] = detectRecurringPatterns(transcript, history, isVi)

	ladder, takeaway := buildDeepElevation(corrected, levelUpSentence, keyPattern, topicTitle, mistakes, isVi)
	if _, ok := res["elevationLadder"]; !ok {
		res["elevationLadder"] = ladder
	}
	if gMap, ok := res["grammarTakeaway"].(map[string]any); ok {
		if _, hasId := gMap["roadmapLessonId"]; !hasId {
			hint, _ := gMap["roadmapTopicHint"].(string)
			gMap["roadmapLessonId"] = mapGrammarHintToLessonId(hint, mistakes)
		}
	} else {
		res["grammarTakeaway"] = takeaway
	}

	res["speechTelemetry"] = computeSpeechTelemetry(transcript, opts.DurationSeconds, isVi)
	if len(opts.KnownWeakSpots) > 0 || len(opts.TargetSrsWords) > 0 {
		res["memoryContext"] = map[string]any{
			"weakSpots":   opts.KnownWeakSpots,
			"targetWords": opts.TargetSrsWords,
		}
	}

	// Provide active repair drill target sentence
	if _, ok := res["drillSentence"]; !ok {
		if len(mistakes) > 0 {
			res["drillSentence"] = corrected
		} else if levelUpSentence != "" {
			res["drillSentence"] = levelUpSentence
		} else {
			res["drillSentence"] = corrected
		}
	}

	if mastery := checkAppliedMastery(transcript, history, targetWords, isVi); mastery != nil {
		res["appliedMastery"] = mastery
	}
}
