/**
 * AI Assistance Engine for VividEnglish & ForumFlash
 * Provides:
 * 1. AI Error Diagnosis & Mistake Analysis (Giải đáp lỗi sai)
 * 2. AI Step-by-Step Question Guidance (Hướng dẫn câu hỏi)
 * 3. AI Speaking Assessment & Coaching (Luyện nói & Đánh giá phản xạ)
 */

export interface ErrorDiagnosisResult {
  errorSummary: string;
  whyWrong: string;
  whyCorrect: string;
  reflexRule: string;
  similarExample: {
    sentence: string;
    translation: string;
  };
}

export interface QuestionGuidanceResult {
  coreFocus: string;
  eliminationClue: string;
  sentenceContext: string;
  helpfulTip: string;
}

export interface SpeakingEvaluationResult {
  overallScore: number;
  cefrLevel: string;
  fluencyScore: number;
  grammarScore: number;
  vocabularyScore: number;
  targetVocabScore?: number;
  targetWordsMatched?: string[];
  diagnosedMistakes: Array<{
    original: string;
    correction: string;
    reason: string;
  }>;
  nativeUpgrade: string;
  aiReplyText: string;
  aiReplyTextVi: string;
  nextQuestion: string;
  suggestedResponses?: string[];
  engineMode?: string;
  provider?: string;
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api';

/**
 * 1. AI Error Diagnosis & Mistake Analysis (Giải đáp lỗi sai)
 */
export async function explainMistakeWithAI(params: {
  question: string;
  options?: string[];
  chosenAnswer: string;
  correctAnswer: string;
  contextRule?: string;
  lang?: 'vi' | 'en';
}): Promise<ErrorDiagnosisResult> {
  const { question, chosenAnswer, correctAnswer, contextRule = '', lang = 'vi' } = params;

  try {
    const res = await fetch(`${API_BASE}/ai/diagnose`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, chosenAnswer, correctAnswer, contextRule, lang })
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (e) {
    // Graceful offline fallback
  }

  // High-fidelity Pedagogical Rule Engine fallback
  const isVi = lang === 'vi';
  const cLower = correctAnswer.toLowerCase().trim();

  let whyWrong = isVi
    ? `"${chosenAnswer}" không phù hợp với cấu trúc câu hoặc nghĩa tại vị trí trống.`
    : `"${chosenAnswer}" creates a grammatical or contextual mismatch in this slot.`;

  let whyCorrect = isVi
    ? `"${correctAnswer}" đáp ứng đúng quy tắc ngữ pháp và ngữ cảnh của câu.`
    : `"${correctAnswer}" satisfies the tense, agreement, and contextual requirement.`;

  let reflexRule = contextRule || (isVi
    ? 'Kiểm tra chủ ngữ, thì của động từ và các từ đi kèm xung quanh chỗ trống.'
    : 'Identify the subject, tense, and surrounding cue words before choosing.');

  const filledCorrect = question.includes('___')
    ? question.replace(/___/g, correctAnswer)
    : `She works carefully so she can apply "${correctAnswer}" accurately.`;

  let exSentence = filledCorrect;
  let exTrans = isVi
    ? `Câu đúng: "${filledCorrect}"`
    : `Correct sentence: "${filledCorrect}"`;

  if (cLower === 'is' || cLower === 'are' || cLower === 'am') {
    whyWrong = isVi
      ? `"${chosenAnswer}" không khớp ngôi hoặc số ít/nhiều với chủ ngữ.`
      : `"${chosenAnswer}" disagrees in person or number with the subject.`;
    whyCorrect = isVi
      ? `Chủ ngữ trong câu yêu cầu dạng động từ to be "${correctAnswer}".`
      : `The subject requires the 'to be' form "${correctAnswer}".`;
    reflexRule = isVi
      ? 'I -> am | He/She/It, danh từ số ít -> is | You/We/They, số nhiều -> are.'
      : 'I -> am | He/She/It, singular -> is | You/We/They, plural -> are.';
    exSentence = 'The students are ready, and the teacher is here.';
    exTrans = isVi ? 'Các học sinh đã sẵn sàng, và giáo viên đang ở đây.' : exSentence;
  } else if (cLower === 'a' || cLower === 'an' || cLower === 'the') {
    reflexRule = isVi
      ? 'a + phụ âm | an + nguyên âm phát âm (an hour) | the + danh từ xác định.'
      : 'a + consonant sound | an + vowel sound | the + specific noun.';
    exSentence = 'She bought an umbrella and waited for the bus.';
    exTrans = isVi ? 'Cô ấy mua một chiếc ô và đợi chuyến xe buýt.' : exSentence;
  } else if (cLower === 'were' || (question.toLowerCase().includes('if ') && cLower.includes('would'))) {
    reflexRule = 'If + S + V2/were, S + would + V-nguyên mẫu.';
    exSentence = 'If I were you, I would practice speaking every day.';
    exTrans = isVi ? 'Nếu tôi là bạn, tôi sẽ luyện nói mỗi ngày.' : exSentence;
  } else if (cLower.endsWith('ed') || cLower === 'was') {
    whyWrong = isVi
      ? `Câu diễn tả hành động đã hoàn tất trong quá khứ, không dùng dạng hiện tại.`
      : `The action occurred in the past, disallowing present forms.`;
    whyCorrect = isVi
      ? `Dạng quá khứ "${correctAnswer}" khớp với mốc thời gian đã qua.`
      : `Past form "${correctAnswer}" matches the completed timeline.`;
    reflexRule = isVi
      ? 'Thấy yesterday, last, ago, in + năm cũ -> dùng quá khứ V2/ed.'
      : 'Spot past signals (yesterday, last, ago) to apply past tense.';
    exSentence = 'We visited Hoi An last summer.';
    exTrans = isVi ? 'Chúng tôi đã thăm Hội An mùa hè năm ngoái.' : exSentence;
  }

  return {
    errorSummary: isVi
      ? `Bạn chọn "${chosenAnswer}", đáp án chuẩn là "${correctAnswer}".`
      : `You chose "${chosenAnswer}", whereas the correct answer is "${correctAnswer}".`,
    whyWrong,
    whyCorrect,
    reflexRule,
    similarExample: {
      sentence: exSentence,
      translation: exTrans
    }
  };
}

/**
 * 2. AI Step-by-Step Question Guidance & Hints (Hướng dẫn câu hỏi)
 */
export async function getQuestionGuidanceWithAI(params: {
  question: string;
  options?: string[];
  formula?: string;
  lang?: 'vi' | 'en';
}): Promise<QuestionGuidanceResult> {
  const { question, options = [], formula = '', lang = 'vi' } = params;

  try {
    const res = await fetch(`${API_BASE}/ai/hint`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, options, formula, lang })
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (e) {
    // Offline fallback
  }

  const isVi = lang === 'vi';

  let coreFocus = isVi
    ? 'Bước 1: Xác định thành phần đứng ngay trước và ngay sau chỗ trống (chủ ngữ, giới từ hoặc động từ chính).'
    : 'Step 1: Identify the constituents immediately preceding and following the blank.';

  let eliminationClue = isVi
    ? 'Bước 2: Loại trừ các phương án sai hình thức từ loại hoặc không khớp số ít / số nhiều với chủ ngữ.'
    : 'Step 2: Eliminate options that conflict in part of speech or numerical agreement.';

  let sentenceContext = isVi
    ? `Phân tích câu: "${question}". Chú ý xem câu đang ở thì nào và có dấu hiệu nhận biết thời gian nào không.`
    : `Context analysis: "${question}". Note the tense indicators and voice (active vs passive).`;

  let helpfulTip = formula
    ? (isVi ? `Gợi ý công thức áp dụng: ${formula}` : `Applicable formula clue: ${formula}`)
    : (isVi ? 'Mẹo: Đọc thầm cả câu khi ghép từng phương án để cảm nhận nhịp điệu ngữ pháp tự nhiên.' : 'Tip: Read the sentence aloud with each option to test natural cadence.');

  return {
    coreFocus,
    eliminationClue,
    sentenceContext,
    helpfulTip
  };
}

/**
 * 3. AI Speaking Assessment & Reflex Coach (Luyện nói & Đánh giá phản xạ)
 */
export async function evaluateSpeakingWithAI(params: {
  transcript: string;
  topicTitle?: string;
  starterQuestion?: string;
  targetWords?: string[];
  history?: Array<{ sender: string; text: string }>;
  turnIndex?: number;
  lang?: 'vi' | 'en';
  userLevel?: string;
  persona?: string;
  correctionStrictness?: string;
  replyLength?: string;
}): Promise<SpeakingEvaluationResult> {
  const {
    transcript,
    topicTitle = 'General Speaking',
    starterQuestion = '',
    targetWords = [],
    history = [],
    turnIndex = 0,
    lang = 'vi',
    userLevel = 'B1-B2',
    persona = 'friendly',
    correctionStrictness = 'detailed',
    replyLength = 'short'
  } = params;

  try {
    const res = await fetch(`${API_BASE}/ai/speaking`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        transcript,
        topicTitle,
        starterQuestion,
        targetWords,
        history,
        turnIndex,
        lang,
        userLevel,
        persona,
        correctionStrictness,
        replyLength
      })
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (e) {
    // Offline fallback
  }

  const isVi = lang === 'vi';
  const words = transcript.trim().split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  // Calculate realistic score metrics based on response richness
  let overallScore = 70;
  let fluencyScore = 72;
  let grammarScore = 74;
  let vocabularyScore = 70;
  let cefrLevel = 'B1';

  if (wordCount >= 20) {
    overallScore = 88;
    fluencyScore = 90;
    grammarScore = 86;
    vocabularyScore = 88;
    cefrLevel = 'B2';
  } else if (wordCount >= 10) {
    overallScore = 80;
    fluencyScore = 82;
    grammarScore = 80;
    vocabularyScore = 78;
    cefrLevel = 'B1+';
  } else if (wordCount <= 4) {
    overallScore = 60;
    fluencyScore = 60;
    grammarScore = 65;
    vocabularyScore = 58;
    cefrLevel = 'A2';
  }

  const diagnosedMistakes: Array<{ original: string; correction: string; reason: string }> = [];
  const lower = transcript.toLowerCase();

  if (/\bi am agree\b/i.test(transcript)) {
    diagnosedMistakes.push({
      original: 'I am agree',
      correction: 'I agree',
      reason: isVi ? "'Agree' là động từ thường, không dùng 'am/is/are' đi kèm." : "'Agree' is a verb; omit 'am/is/are'."
    });
  }
  if (/\bdidn't (went|saw|had|did|ate|bought|came|took|made)\b/i.test(transcript)) {
    diagnosedMistakes.push({
      original: "didn't + V2",
      correction: "didn't + V (nguyên mẫu)",
      reason: isVi ? "Sau 'didn't', động từ luôn để nguyên mẫu không 'to'." : "Use the base verb after 'didn't'."
    });
  }
  if (/\b(he|she|it) (go|don't|have|do|work|like|live)\b/i.test(transcript)) {
    diagnosedMistakes.push({
      original: 'He/She + V nguyên mẫu',
      correction: "He/She + V-s/es (hoặc doesn't / has)",
      reason: isVi ? "Chủ ngữ ngôi 3 số ít ở hiện tại đơn cần thêm -s/-es hoặc doesn't." : "Third-person singular takes -s/-es or doesn't."
    });
  }
  if (/\bdepend of\b/i.test(transcript)) {
    diagnosedMistakes.push({
      original: 'depend of',
      correction: 'depend on',
      reason: isVi ? "Động từ 'depend' luôn đi với giới từ 'on'." : "'Depend' always collocates with 'on'."
    });
  }
  if (/\blisten music\b/i.test(transcript)) {
    diagnosedMistakes.push({
      original: 'listen music',
      correction: 'listen to music',
      reason: isVi ? "Cần có giới từ 'to' sau 'listen'." : "Always include 'to' after 'listen'."
    });
  }

  // Construct natural native upgrade
  let nativeUpgrade = transcript.trim();
  if (wordCount > 0) {
    nativeUpgrade = nativeUpgrade
      .replace(/i am agree/gi, 'I completely agree')
      .replace(/i like/gi, 'I really enjoy')
      .replace(/very interesting/gi, 'genuinely fascinating')
      .replace(/very good/gi, 'really rewarding')
      .replace(/depend of/gi, 'depend on')
      .replace(/listen music/gi, 'listen to music');
    if (!/[.!?]$/.test(nativeUpgrade)) nativeUpgrade += '.';
  } else {
    nativeUpgrade = 'In my free time, I usually unwind by reading or catching up with friends.';
  }

  let aiReplyText = "Nice! That's a clear way to put it. How long have you been into that, and what got you started?";
  let aiReplyTextVi = "Hay lắm, bạn diễn đạt rất rõ ý! Bạn gắn bó với điều đó bao lâu rồi?";

  if (lower.includes('friend') || lower.includes('family') || lower.includes('coffee')) {
    aiReplyText = "That sounds lovely! Spending time with people we care about always helps us reset. What do you usually chat about when you meet up?";
    aiReplyTextVi = "Nghe thật dễ chịu! Dành thời gian bên người thân quen luôn giúp mình nạp lại năng lượng. Khi gặp nhau các bạn hay kể chuyện gì?";
  } else if (lower.includes('work') || lower.includes('career') || lower.includes('job') || lower.includes('goal') || lower.includes('english')) {
    aiReplyText = "That's a really practical goal. Having clear milestones keeps you consistent. What skill are you focusing on most right now?";
    aiReplyTextVi = "Mục tiêu rất thực tế! Có cột mốc rõ ràng sẽ giúp bạn duy trì đều đặn hơn. Hiện tại bạn ưu tiên kỹ năng nào nhất?";
  } else if (lower.includes('book') || lower.includes('study') || lower.includes('read')) {
    aiReplyText = "Building a daily reading habit pays off quickly. What kind of topics keep you curious?";
    aiReplyTextVi = "Duy trì thói quen đọc mỗi ngày hiệu quả lắm. Bạn thích tìm hiểu chủ đề gì nhất?";
  }

  if (diagnosedMistakes.length > 0) {
    aiReplyText = "Got it—your main point came across clearly! Just watch one quick grammar slip noted below. " + aiReplyText;
    aiReplyTextVi = "Mình hiểu rõ ý bạn rồi! Chỉ cần chú ý một lỗi nhỏ bên dưới nhé. " + aiReplyTextVi;
  }

  // Target vocabulary matching in fallback
  const targetWordsMatched: string[] = [];
  if (targetWords && targetWords.length > 0) {
    targetWords.forEach(w => {
      if (lower.includes(w.toLowerCase())) {
        targetWordsMatched.push(w);
      }
    });
  }
  const targetVocabScore = targetWords && targetWords.length > 0
    ? Math.round((targetWordsMatched.length / targetWords.length) * 100)
    : 100;

  return {
    overallScore,
    cefrLevel,
    fluencyScore,
    grammarScore,
    vocabularyScore,
    targetVocabScore,
    targetWordsMatched,
    diagnosedMistakes,
    nativeUpgrade,
    aiReplyText,
    aiReplyTextVi,
    nextQuestion: isVi
      ? 'Bạn có muốn thử diễn đạt lại ý vừa rồi bằng cấu trúc nâng cao hơn không?'
      : 'Would you like to rephrase that sentence with the upgraded native collocations?'
  };
}

export interface TranslateAssistResult {
  simpleOption: string;
  naturalOption: string;
  keyPhrase: string;
  tip: string;
  provider?: string;
}

export async function requestTranslateAssist(params: {
  vietnameseText: string;
  topicTitle?: string;
  userLevel?: string;
}): Promise<TranslateAssistResult> {
  try {
    const res = await fetch(`${API_BASE}/ai/translate-assist`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params)
    });
    if (res.ok) return await res.json();
  } catch {}
  return {
    simpleOption: 'Personally, I think this is very useful in my daily life.',
    naturalOption: 'From my perspective, this really helps me in everyday situations.',
    keyPhrase: 'From my perspective = Theo góc nhìn của tôi',
    tip: 'Hãy thử diễn đạt ngắn gọn từng ý một để dễ nói trôi chảy hơn.'
  };
}
