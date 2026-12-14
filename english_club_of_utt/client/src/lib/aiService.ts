/**
 * AI Assistance Engine for ECU — English Club of UTT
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

export interface SpellingErrorItem {
  wrong: string;
  correct: string;
  type: string;
  tip: string;
}

export interface QuickLanguageIssue {
  wrong: string;
  correct: string;
  category: 'spelling' | 'grammar' | 'preposition' | 'tense' | 'word_choice' | 'article' | string;
}

export interface PillarAssessment {
  score: number;
  cefr: string;
  diagnosis: string;
}

export interface DiffSegment {
  kind: 'equal' | 'delete' | 'insert' | string;
  text: string;
}

export interface PronunciationAlertItem {
  word: string;
  ipa: string;
  pitfall: string;
}

export interface RecurringErrorItem {
  pattern: string;
  count: number;
  advice: string;
}

export interface SpeakingLearningAction {
  type: 'confirm_transcript' | 'repair_and_reuse' | 'extend' | 'transfer' | 'synthesis' | string;
  title: string;
  titleVi?: string;
  instruction: string;
  instructionVi?: string;
  targetSentence?: string;
  sentenceFrame?: string;
  targetPattern?: string;
  successCriteria?: string[];
  successCriteriaVi?: string[];
  supportHint?: string;
  supportHintVi?: string;
  reason?: string;
  reasonVi?: string;
}

export interface SpeakingEvaluationResult {
  overallScore: number;
  scoringAvailable?: boolean;
  scoreSource?: string;
  cefrLevel: string;
  detectedCefr?: string;
  adaptedTargetCefr?: string;
  estimatedIeltsBand?: string;
  levelStatus?: 'calibrating' | 'calibrated' | 'level_up' | 'manual' | string;
  adaptationNote?: string;
  weakestPillar?: 'fluency' | 'grammar' | 'lexical' | 'mechanics' | string;
  coachingFocus?: string;
  skillBreakdown?: {
    fluency: PillarAssessment;
    grammar: PillarAssessment;
    lexical: PillarAssessment;
    mechanics: PillarAssessment;
  };
  spellingScore?: number;
  spellingErrors?: SpellingErrorItem[];
  correctedSentence?: string;
  wordDiff?: DiffSegment[];
  pronunciationAlerts?: PronunciationAlertItem[];
  recurringErrors?: RecurringErrorItem[];
  fluencyScore: number;
  grammarScore: number;
  vocabularyScore: number;
  targetVocabScore?: number;
  targetWordsMatched?: string[];
  diagnosedMistakes: Array<{
    original: string;
    correction: string;
    category?: string;
    reason: string;
  }>;
  nativeUpgrade: string;
  levelUpVersion?: {
    targetBand: string;
    sentence: string;
    keyPattern: string;
    whyBetter: string;
  };
  elevationLadder?: {
    corrected: string;
    naturalNative: string;
    advancedExecutive: string;
  };
  grammarTakeaway?: {
    formula: string;
    explanation: string;
    examples: string[];
    roadmapTopicHint: string;
    roadmapLessonId?: string;
  };
  audioAnalyzed?: boolean;
  heardTranscript?: string;
  audioPronunciationAnalysis?: {
    heardTranscript: string;
    pronunciationScore: number;
    intonationNote: string;
    mispronouncedWords: Array<{
      word: string;
      heardAs: string;
      ipa: string;
      fixTip: string;
    }>;
  };
  speechTelemetry?: {
    wpm: number;
    paceLabel: string;
    fillerCount: number;
    fillerWords: string[];
    durationSec: number;
  };
  memoryContext?: {
    weakSpots: string[];
    targetWords: string[];
  };
  placementVerdict?: {
    cefrBand: string;
    ieltsBand: string;
    strength: string;
    gap: string;
    studyPlan: string;
  };
  drillSentence?: string;
  appliedMastery?: {
    matchedPhrases: string[];
    bonusXp: number;
    praise: string;
  };
  expandedPhrases?: Array<{
    phrase: string;
    cefr: string;
    meaning: string;
    example: string;
  }>;
  aiReplyText: string;
  aiReplyTextVi: string;
  nextQuestion: string;
  suggestedResponses?: string[];
  tieredSuggestions?: Array<{
    tier: 'comfort' | 'target' | 'stretch' | string;
    cefr: string;
    text: string;
  }>;
  dialogueMove?: 'answer_and_extend' | 'establish_context' | 'extend' | 'repair_and_extend' | string;
  turnStage?: 'establish' | 'deepen' | 'transfer' | 'synthesise' | string;
  nextFocus?: 'reason' | 'concrete_example' | 'contrast' | 'next_step' | 'question_control' | 'synthesis' | 'confirm_transcript' | string;
  responseEvidence?: string;
  responseAnchor?: string;
  directAnswer?: string;
  followUpType?: string;
  microCorrection?: string;
  microCorrectionVi?: string;
  nextLearningAction?: SpeakingLearningAction;
  engineMode?: string;
  provider?: string;
  evaluationStatus?: 'ai' | 'fallback' | 'offline' | string;
  fallbackReason?: 'external_provider_unavailable' | 'no_external_provider' | string;
  confidence?: number;
}

const LOCAL_TYPO_MAP: Record<string, string> = {
  becouse: 'because',
  becuase: 'because',
  beacuse: 'because',
  definately: 'definitely',
  definitly: 'definitely',
  seperate: 'separate',
  recieve: 'receive',
  belive: 'believe',
  tommorow: 'tomorrow',
  tomorow: 'tomorrow',
  enviroment: 'environment',
  goverment: 'government',
  freind: 'friend',
  diffrent: 'different',
  intersting: 'interesting',
  intresting: 'interesting',
  importent: 'important',
  beutiful: 'beautiful',
  langauge: 'language',
  speek: 'speak',
  studing: 'studying',
  comming: 'coming',
  writting: 'writing',
  stoped: 'stopped',
  happend: 'happened',
  alway: 'always',
  evry: 'every',
  wich: 'which',
  thier: 'their',
  teh: 'the',
  realy: 'really',
  untill: 'until',
  grammer: 'grammar',
  vocabualry: 'vocabulary',
  pronounciation: 'pronunciation',
  oportunity: 'opportunity',
  experiance: 'experience',
  exprience: 'experience',
  collegue: 'colleague',
  buisness: 'business',
  bussiness: 'business',
  sucess: 'success',
  necesary: 'necessary',
  resturant: 'restaurant',
  cofee: 'coffee',
  coffe: 'coffee',
  healty: 'healthy',
  familly: 'family',
  knowlege: 'knowledge',
  intrested: 'interested',
  alot: 'a lot',
  im: "I'm",
  dont: "don't",
  doesnt: "doesn't",
  didnt: "didn't",
  cant: "can't",
  wont: "won't",
  ive: "I've",
  u: 'you',
  ur: 'your',
  coz: 'because'
};

export function quickLocalSpellCheck(text: string): {
  issues: Array<{ wrong: string; correct: string }>;
  fixedText: string;
} {
  const trimmed = text.trim();
  if (!trimmed) return { issues: [], fixedText: '' };

  const issues: Array<{ wrong: string; correct: string }> = [];
  const tokens = trimmed.split(/\s+/);
  const fixedTokens = tokens.map((tok) => {
    const m = tok.match(/^([^a-zA-Z']*)([a-zA-Z']+)([^a-zA-Z']*)$/);
    if (!m) return tok;
    const [, pre, core, suf] = m;
    const lower = core.toLowerCase();
    if (core === 'i') {
      if (!issues.some((x) => x.wrong === 'i')) {
        issues.push({ wrong: 'i', correct: 'I' });
      }
      return `${pre}I${suf}`;
    }
    if (LOCAL_TYPO_MAP[lower]) {
      const target = LOCAL_TYPO_MAP[lower];
      if (!issues.some((x) => x.wrong.toLowerCase() === lower)) {
        issues.push({ wrong: core, correct: target });
      }
      return `${pre}${target}${suf}`;
    }
    return tok;
  });

  let fixedText = fixedTokens.join(' ');
  fixedText = fixedText.replace(/\bi am agree\b/gi, (match) => {
    return 'I agree';
  });
  fixedText = fixedText.replace(/\blisten music\b/gi, (match) => {
    return 'listen to music';
  });
  fixedText = fixedText.replace(/\bdepend of\b/gi, (match) => {
    return 'depend on';
  });
  if (fixedText.length > 0) {
    fixedText = fixedText.charAt(0).toUpperCase() + fixedText.slice(1);
  }
  return { issues, fixedText };
}

/**
 * A non-blocking pre-send language check. It deliberately separates spelling
 * from safe, high-confidence grammar/collocation repairs so the UI does not
 * label a preposition mistake as a typo or create duplicate diagnostics.
 */
export function quickLocalLanguageCheck(text: string): {
  issues: QuickLanguageIssue[];
  fixedText: string;
} {
  const spell = quickLocalSpellCheck(text);
  const issues: QuickLanguageIssue[] = spell.issues.map((issue) => ({
    ...issue,
    category: 'spelling'
  }));
  const addIssue = (wrong: string, correct: string, category: QuickLanguageIssue['category']) => {
    if (!issues.some((issue) => issue.wrong.toLowerCase() === wrong.toLowerCase())) {
      issues.push({ wrong, correct, category });
    }
  };

  if (/\bi am agree\b/i.test(text)) addIssue('I am agree', 'I agree', 'grammar');
  if (/\blisten music\b/i.test(text)) addIssue('listen music', 'listen to music', 'preposition');
  if (/\bdepend of\b/i.test(text)) addIssue('depend of', 'depend on', 'preposition');

  return { issues, fixedText: spell.fixedText };
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8081/api';
const AI_REQUEST_TIMEOUT_MS = 28_000;

async function fetchAIWithTimeout(
  input: RequestInfo | URL,
  init: RequestInit,
  timeoutMs: number = AI_REQUEST_TIMEOUT_MS
): Promise<Response> {
  if (typeof AbortController === 'undefined') return fetch(input, init);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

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
    const res = await fetchAIWithTimeout(`${API_BASE}/ai/diagnose`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, chosenAnswer, correctAnswer, contextRule, lang })
    });
    if (res.ok) {
      const result = await res.json();
      return {
        ...result,
        evaluationStatus: result.evaluationStatus || (result.engineMode === 'llm' ? 'ai' : 'fallback'),
        fallbackReason: result.fallbackReason,
        scoreSource: result.engineMode === 'llm' ? 'ai-model' : 'server-rules'
      };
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

function buildLocalLearningAction(params: {
  transcript: string;
  anchor: string;
  nextFocus: string;
  diagnosedMistakes: SpeakingEvaluationResult['diagnosedMistakes'];
  targetWords: string[];
  transcriptConfidence: number;
  correctedSentence: string;
}): SpeakingLearningAction {
  const { transcript, anchor: rawAnchor, nextFocus, diagnosedMistakes, targetWords, transcriptConfidence, correctedSentence } = params;
  const anchor = rawAnchor.trim() || 'this topic';
  if (transcriptConfidence > 0 && transcriptConfidence < 0.55) {
    return {
      type: 'confirm_transcript',
      title: 'Confirm the key idea',
      titleVi: 'Xác nhận lại ý chính',
      instruction: 'Repeat the key idea a little more slowly, then add one short detail.',
      instructionVi: 'Nói lại ý chính chậm hơn một chút, rồi thêm một chi tiết ngắn.',
      sentenceFrame: 'My main point is ...',
      targetPattern: 'clear key idea + one detail',
      successCriteria: ['clear transcript', 'one complete sentence', 'one concrete detail'],
      successCriteriaVi: ['bản ghi rõ', 'một câu hoàn chỉnh', 'một chi tiết cụ thể'],
      supportHint: 'Speak in two short chunks instead of one long sentence.',
      supportHintVi: 'Chia thành hai cụm ngắn thay vì nói một câu quá dài.',
      reason: 'The transcript is not reliable enough for a fair language correction yet.',
      reasonVi: 'Bản ghi chưa đủ rõ để sửa ngôn ngữ một cách công bằng.'
    };
  }

  const priority: Record<string, number> = { tense: 100, grammar: 95, preposition: 90, word_choice: 80, article: 70, spelling: 25 };
  const repair = diagnosedMistakes
    .filter((mistake) => mistake.original.trim() && mistake.correction.trim())
    .sort((a, b) => (priority[b.category || ''] || 0) - (priority[a.category || ''] || 0))[0];
  if (repair) {
    return {
      type: 'repair_and_reuse',
      title: 'Repair one pattern, then reuse it',
      titleVi: 'Sửa một mẫu, rồi dùng lại',
      instruction: `Say the corrected idea once, then change one detail about ${anchor}.`,
      instructionVi: `Nói lại ý đã sửa một lần, rồi thay đổi một chi tiết về ${anchor}.`,
      targetSentence: correctedSentence || repair.correction,
      sentenceFrame: `Keep "${repair.correction}", then add one new detail.`,
      targetPattern: repair.correction,
      successCriteria: [`use "${repair.correction}" correctly`, 'keep the original meaning', 'add one new detail'],
      successCriteriaVi: [`dùng đúng "${repair.correction}"`, 'giữ nguyên ý chính', 'thêm một chi tiết mới'],
      supportHint: `Start with: "${repair.correction}".`,
      supportHintVi: `Bắt đầu bằng mẫu: "${repair.correction}".`,
      reason: repair.reason,
      reasonVi: repair.reason
    };
  }

  const unusedTarget = targetWords.find((word) => word.trim() && !transcript.toLowerCase().includes(word.toLowerCase().trim()))?.trim();
  const actions: Record<string, SpeakingLearningAction> = {
    reason: {
      type: 'extend', title: 'Add the reason', titleVi: 'Thêm lý do',
      instruction: `Answer in one sentence about ${anchor} using because or since.`,
      instructionVi: `Trả lời bằng một câu về ${anchor} và dùng because hoặc since.`,
      targetSentence: `I chose ${anchor} because it helps me stay focused.`,
      sentenceFrame: `I chose ${anchor} because ...`, targetPattern: 'because/since + specific reason',
      successCriteria: ['one complete sentence', 'because or since', 'a personal reason'],
      successCriteriaVi: ['một câu hoàn chỉnh', 'because hoặc since', 'một lý do cá nhân'],
      supportHint: 'Give a reason, not another general opinion.', supportHintVi: 'Nêu một lý do cụ thể, đừng lặp lại nhận xét chung.',
      reason: 'A reason makes the learner’s point easier to follow and remember.', reasonVi: 'Một lý do cụ thể giúp ý của bạn dễ theo dõi và ghi nhớ hơn.'
    },
    concrete_example: {
      type: 'transfer', title: 'Move from idea to example', titleVi: 'Chuyển từ ý kiến sang ví dụ',
      instruction: `Give one real example connected to ${anchor}: situation, action, and result.`,
      instructionVi: `Đưa một ví dụ thật gắn với ${anchor}: tình huống, hành động và kết quả.`,
      targetSentence: `For example, ${anchor} helped me finish a real task on time.`,
      sentenceFrame: 'For example, when ..., I ..., so ...', targetPattern: 'for example + situation + result',
      successCriteria: ['one real situation', 'one action', 'one result'],
      successCriteriaVi: ['một tình huống thật', 'một hành động', 'một kết quả'],
      supportHint: 'Use a recent task, place, person, or time marker.', supportHintVi: 'Chọn một nhiệm vụ, địa điểm, người hoặc mốc thời gian gần đây.',
      reason: 'Concrete evidence is the fastest way to make a speaking answer sound developed.', reasonVi: 'Bằng chứng cụ thể là cách nhanh nhất để câu trả lời có chiều sâu hơn.'
    },
    contrast: {
      type: 'transfer', title: 'Add a balanced contrast', titleVi: 'Thêm ý đối chiếu cân bằng',
      instruction: `Compare ${anchor} with one alternative using although, however, or while.`,
      instructionVi: `So sánh ${anchor} với một lựa chọn khác bằng although, however hoặc while.`,
      targetSentence: `Although ${anchor} has limits, I still find it useful in daily life.`,
      sentenceFrame: `Although ${anchor} ..., I still ...`, targetPattern: 'although/however + contrast + position',
      successCriteria: ['one advantage', 'one limitation', 'a clear position'],
      successCriteriaVi: ['một ưu điểm', 'một hạn chế', 'quan điểm rõ'],
      supportHint: 'Do not change your opinion; add the other side first.', supportHintVi: 'Không cần đổi quan điểm; chỉ cần thêm mặt còn lại trước.',
      reason: 'Contrast trains the learner to move from a simple opinion to a balanced answer.', reasonVi: 'Đối chiếu giúp bạn chuyển từ ý kiến đơn sang câu trả lời cân bằng hơn.'
    },
    next_step: {
      type: 'extend', title: 'Turn the idea into an action', titleVi: 'Biến ý tưởng thành hành động',
      instruction: `State one realistic next step for ${anchor} with a time marker.`,
      instructionVi: `Nêu một bước tiếp theo thực tế cho ${anchor} và thêm mốc thời gian.`,
      targetSentence: `This week, I will practise ${anchor} in one real situation.`,
      sentenceFrame: 'This week, I will ... so that ...', targetPattern: 'time marker + will/plan to + action',
      successCriteria: ['a time marker', 'one realistic action', 'a clear purpose'],
      successCriteriaVi: ['một mốc thời gian', 'một hành động thực tế', 'một mục đích rõ'],
      supportHint: 'Make the step small enough to do this week.', supportHintVi: 'Chọn bước đủ nhỏ để làm được trong tuần này.',
      reason: 'A time-bound next step turns speaking practice into a repeatable habit.', reasonVi: 'Một bước có mốc thời gian biến luyện nói thành thói quen lặp lại được.'
    },
    question_control: {
      type: 'extend', title: 'Keep the conversation moving', titleVi: 'Giữ cuộc hội thoại tiếp tục',
      instruction: `Ask one natural follow-up question about ${anchor}.`,
      instructionVi: `Đặt một câu hỏi tiếp tự nhiên về ${anchor}.`,
      targetSentence: 'What would you recommend if I faced the same situation?',
      sentenceFrame: 'What would you recommend if ...?', targetPattern: 'open follow-up question',
      successCriteria: ['one open question', 'use the current topic', 'invite a useful answer'],
      successCriteriaVi: ['một câu hỏi mở', 'bám đúng chủ đề', 'mời người kia trả lời'],
      supportHint: 'Ask about an action, reason, result, or alternative.', supportHintVi: 'Hỏi về hành động, lý do, kết quả hoặc lựa chọn khác.',
      reason: 'Conversation control is part of real speaking, not just grammar accuracy.', reasonVi: 'Điều khiển lượt hội thoại là năng lực nói thật, không chỉ là độ đúng ngữ pháp.'
    },
    synthesis: {
      type: 'synthesis', title: 'Synthesize the point', titleVi: 'Chốt lại ý chính',
      instruction: `Summarise your view of ${anchor} in one clear sentence with a reason or result.`,
      instructionVi: `Tóm tắt quan điểm về ${anchor} bằng một câu rõ, có lý do hoặc kết quả.`,
      targetSentence: `Overall, ${anchor} matters because it improves my daily routine.`,
      sentenceFrame: 'Overall, ... because ...', targetPattern: 'summary + reason/result',
      successCriteria: ['one concise summary', 'one reason or result', 'stay on topic'],
      successCriteriaVi: ['một câu tóm tắt ngắn', 'một lý do hoặc kết quả', 'bám đúng chủ đề'],
      supportHint: 'Choose the one idea you want the listener to remember.', supportHintVi: 'Chọn một ý duy nhất bạn muốn người nghe nhớ.',
      reason: 'Synthesis shows whether the learner can control and close an answer.', reasonVi: 'Tóm tắt cho thấy bạn có kiểm soát và kết thúc câu trả lời được hay không.'
    }
  };
  const action = actions[nextFocus] || actions.concrete_example;
  if (unusedTarget) {
    action.targetPattern = `${unusedTarget} + your own meaning`;
    action.instruction = `${action.instruction} If it fits, include "${unusedTarget}".`;
    action.instructionVi = `${action.instructionVi} Nếu phù hợp, hãy lồng ghép "${unusedTarget}".`;
    action.successCriteria = [...(action.successCriteria || []), `use target phrase: ${unusedTarget}`];
    action.successCriteriaVi = [...(action.successCriteriaVi || []), `dùng cụm mục tiêu: ${unusedTarget}`];
  }
  return action;
}

export function ensureSpeakingLearningAction(
  evaluation: SpeakingEvaluationResult,
  params: { transcript: string; targetWords?: string[]; transcriptConfidence?: number }
): SpeakingEvaluationResult {
  if (evaluation.nextLearningAction) return evaluation;
  return {
    ...evaluation,
    nextLearningAction: buildLocalLearningAction({
      transcript: params.transcript,
      anchor: evaluation.responseAnchor || params.transcript.split(/\s+/).slice(0, 4).join(' '),
      nextFocus: evaluation.nextFocus || 'concrete_example',
      diagnosedMistakes: evaluation.diagnosedMistakes || [],
      targetWords: params.targetWords || [],
      transcriptConfidence: params.transcriptConfidence || 0,
      correctedSentence: evaluation.correctedSentence || evaluation.nativeUpgrade || params.transcript
    })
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
    const res = await fetchAIWithTimeout(`${API_BASE}/ai/hint`, {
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

type LocalTutorResponsePlan = {
  aiReplyText: string;
  aiReplyTextVi: string;
  nextQuestion: string;
  responseEvidence: string;
  responseAnchor: string;
  directAnswer: string;
  dialogueMove: string;
  turnStage: string;
  nextFocus: string;
  followUpType: string;
  microCorrection: string;
  microCorrectionVi: string;
  suggestedResponses: string[];
};

const LOCAL_TUTOR_STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'because', 'but', 'can', 'could', 'do', 'for', 'from', 'had',
  'has', 'have', 'how', 'i', 'if', 'in', 'is', 'it', 'just', 'like', 'love', 'enjoy', 'prefer', 'think',
  'believe', 'want', 'need', 'feel', 'make', 'makes', 'help', 'helps', 'use', 'using', 'started', 'start',
  'choose', 'chose', 'about', 'me', 'my', 'of', 'on', 'depend', 'improve', 'also', 'gives', 'more', 'over',
  'usually', 'often', 'sometimes', 'always', 'really', 'very', 'the', 'that', 'to', 'we', 'were', 'what',
  'when', 'where', 'which', 'who', 'why', 'will', 'with', 'you', 'your'
]);

const LOCAL_TUTOR_BARE_VERBS = new Set([
  'collaborate', 'communicate', 'negotiate', 'improve', 'manage', 'explain', 'discuss', 'practise', 'practice',
  'organise', 'organize'
]);

function localTutorTokens(text: string): string[] {
  return text.toLowerCase().match(/[a-z0-9']+/g) || [];
}

function localTutorIntent(text: string): string {
  const lower = text.trim().toLowerCase();
  if (/(correct my|fix my|is this correct|how do i say)/.test(lower)) return 'correction_request';
  if (/[?]$/.test(lower) || /^(what|when|where|why|how|do|does|did|can|could|would|have|is|are)\b/.test(lower)) return 'question';
  if (/(yesterday|last |ago|when i |recently|used to)/.test(lower)) return 'story';
  if (/(i think|i believe|in my opinion|important|should |because|prefer)/.test(lower)) return 'opinion';
  if (/(i will|going to|plan to|want to|want |hope to|next year|next month)/.test(lower)) return 'plan';
  if (/(i like|i love|i enjoy|i prefer|my favorite)/.test(lower)) return 'preference';
  if (localTutorTokens(lower).length <= 5) return 'short';
  return 'statement';
}

function localTutorAnchor(transcript: string, topicTitle: string, targetWords: string[]): string {
  const lower = transcript.toLowerCase();
  if (lower.includes('communication') && lower.includes('my manager')) return 'communication with my manager';
  if (lower.includes('communication') && lower.includes('manager')) return 'communication with the manager';
  if (lower.includes('communication') && lower.includes('my team')) return 'communication with my team';
  if (lower.includes('communication') && lower.includes('team')) return 'communication with the team';
  if (lower.includes('my manager')) return 'my manager';
  if (lower.includes('manager')) return 'the manager';
  for (const target of targetWords) {
    const clean = target.trim();
    if (!clean || (!clean.includes(' ') && LOCAL_TUTOR_BARE_VERBS.has(clean.toLowerCase()))) continue;
    if (lower.includes(clean.toLowerCase())) return clean.toLowerCase();
  }
  const naturalPhrase = /(work from home|remote work|busy day at work|after work|with my team|team online)/i.exec(transcript)?.[1];
  if (naturalPhrase) return naturalPhrase.toLowerCase();
  const content = localTutorTokens(transcript).filter((word) => !LOCAL_TUTOR_STOP_WORDS.has(word) && !LOCAL_TUTOR_BARE_VERBS.has(word) && word.length > 2);
  if (content.length > 0) return content.slice(0, 4).join(' ');
  const topic = localTutorTokens(topicTitle).filter((word) => !LOCAL_TUTOR_STOP_WORDS.has(word));
  return topic.slice(0, 3).join(' ') || 'this topic';
}

function localTutorReasonClause(text: string): string {
  const raw = text.trim();
  const lower = raw.toLowerCase();
  const markers = ['because ', 'since ', 'so that ', 'therefore ', 'as a result ', ' so '];
  let bestIndex = -1;
  let bestMarker = '';
  markers.forEach((marker) => {
    const index = lower.indexOf(marker);
    if (index >= 0 && (bestIndex < 0 || index < bestIndex)) {
      bestIndex = index;
      bestMarker = marker;
    }
  });
  if (lower.startsWith('so ')) {
    bestIndex = 0;
    bestMarker = 'so ';
  }
  if (bestIndex < 0) return '';
  let clause = raw.slice(bestIndex + bestMarker.length).trim().replace(/^[.,!?;:]+|[.,!?;:]+$/g, '');
  const boundary = clause.search(/[,;.!?]/);
  if (boundary >= 0) clause = clause.slice(0, boundary).trim();
  const words = localTutorTokens(clause);
  return words.length > 12 ? `${words.slice(0, 12).join(' ')}…` : clause;
}

function localTutorCorrectionReason(category: string | undefined, original: string, correction: string, isVi: boolean): string {
  if (isVi) {
    switch ((category || '').toLowerCase()) {
      case 'preposition': return `Cụm đúng ở đây là “${correction}”, không phải “${original}”.`;
      case 'tense': return "Sau trợ động từ quá khứ, động từ cần về nguyên mẫu.";
      case 'grammar': return 'Mẫu này giúp chủ ngữ, động từ và cấu trúc câu khớp nhau.';
      case 'word_choice': return 'Đây là cách dùng tự nhiên hơn trong ngữ cảnh này.';
      default: return 'Cách sửa này giúp câu tự nhiên và chính xác hơn.';
    }
  }
  switch ((category || '').toLowerCase()) {
    case 'preposition': return `In English, we say “${correction}”, not “${original}”.`;
    case 'tense': return 'After the past auxiliary, use the base verb.';
    case 'grammar': return 'This keeps the subject, verb, and sentence pattern aligned.';
    case 'word_choice': return 'This is the more natural word choice in this context.';
    default: return 'This keeps the sentence natural and precise.';
  }
}

function localTutorNaturalCorrection(
  repair: SpeakingEvaluationResult['diagnosedMistakes'][number] | undefined
): { en: string; vi: string } {
  if (!repair?.original.trim() || !repair.correction.trim()) return { en: '', vi: '' };
  const original = repair.original.trim();
  const correction = repair.correction.trim();
  switch ((repair.category || '').toLowerCase()) {
    case 'preposition':
      return {
        en: `Small fix: say “${correction}”, not “${original}”.`,
        vi: `Một chỗ nhỏ cần sửa: dùng “${correction}”, không phải “${original}”.`
      };
    case 'tense':
      return {
        en: `For this sentence, use “${correction}” instead of “${original}”.`,
        vi: `Với câu này, dùng “${correction}” thay cho “${original}”.`
      };
    case 'spelling':
    case 'capitalization':
    case 'contraction':
      return {
        en: `Tiny form fix: “${original}” → “${correction}”.`,
        vi: `Một chỉnh sửa nhỏ về dạng từ: “${original}” → “${correction}”.`
      };
    default:
      return {
        en: `A quick fix: “${original}” → “${correction}”.`,
        vi: `Một chỉnh sửa nhanh: “${original}” → “${correction}”.`
      };
  }
}

function localTutorNaturalLead(intent: string, turnStage: string, hasReason: boolean): { en: string; vi: string } {
  if (hasReason) {
    if (intent === 'opinion' || intent === 'preference') return { en: 'I see what you mean.', vi: 'Mình hiểu ý bạn.' };
    if (intent === 'plan') return { en: 'That sounds like a workable plan.', vi: 'Nghe như một kế hoạch khá thực tế.' };
    if (intent === 'story') return { en: 'That sounds like a memorable moment.', vi: 'Nghe như một khoảnh khắc đáng nhớ.' };
    return { en: 'I get the main idea.', vi: 'Mình nắm được ý chính rồi.' };
  }

  if (intent === 'story') return { en: 'That sounds like a useful moment to explore.', vi: 'Đó là một khoảnh khắc đáng để đào sâu thêm.' };
  if (intent === 'opinion') return { en: 'I see your point.', vi: 'Mình hiểu quan điểm của bạn.' };
  if (intent === 'plan') return { en: 'That gives us a clear direction.', vi: 'Ý đó cho mình một hướng khá rõ.' };
  if (intent === 'preference') return { en: 'That sounds like a good fit for you.', vi: 'Nghe như một lựa chọn khá hợp với bạn.' };
  if (intent === 'short') return { en: 'I get the main idea.', vi: 'Mình nắm được ý chính rồi.' };
  if (turnStage === 'transfer' || turnStage === 'synthesise') return { en: 'I see where you are going with this.', vi: 'Mình hiểu hướng bạn đang triển khai.' };
  return { en: 'I get the idea.', vi: 'Mình hiểu ý bạn.' };
}

function localTutorNaturalReply(params: {
  transcript: string;
  intent: string;
  turnStage: string;
  directAnswer: string;
  directAnswerVi: string;
  question: string;
  questionVi: string;
  repair?: SpeakingEvaluationResult['diagnosedMistakes'][number];
}): { en: string; vi: string } {
  const { transcript, intent, turnStage, directAnswer, directAnswerVi, question, questionVi, repair } = params;
  const partsEn: string[] = [];
  const partsVi: string[] = [];
  if (directAnswer) {
    partsEn.push(directAnswer);
    partsVi.push(directAnswerVi);
  } else {
    const lead = localTutorNaturalLead(intent, turnStage, localTutorReasonClause(transcript).length > 0);
    partsEn.push(lead.en);
    partsVi.push(lead.vi);
  }
  if (intent !== 'correction_request') {
    const correction = localTutorNaturalCorrection(repair);
    if (correction.en) {
      partsEn.push(correction.en);
      partsVi.push(correction.vi);
    }
  }
  if (question) {
    partsEn.push(question);
    partsVi.push(questionVi);
  }
  return { en: partsEn.join(' ').trim(), vi: partsVi.join(' ').trim() };
}

function localTutorCoverage(transcript: string, history: Array<{ sender: string; text: string }>): {
  reason: boolean;
  example: boolean;
  future: boolean;
  contrast: boolean;
  question: boolean;
} {
  const allUserText = [
    ...history.filter((turn) => turn.sender === 'user').map((turn) => turn.text),
    transcript
  ].join(' ').toLowerCase();
  return {
    reason: /(because|since |that's why|so that|therefore|as a result| so |^so )/.test(allUserText),
    example: /(for example|for instance|such as|one time|once )/.test(allUserText),
    future: /(will |going to|plan to|hope to|next )/.test(allUserText),
    contrast: /(but |however|although|while |on the other hand)/.test(allUserText),
    question: allUserText.includes('?')
  };
}

function localTutorQuestionUsed(question: string, history: Array<{ sender: string; text: string }>): boolean {
  const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  const current = normalize(question);
  return history.some((turn) => turn.sender === 'assistant' && normalize(turn.text).includes(current));
}

function localTutorSuggestedResponses(anchor: string, intent: string, transcript: string): string[] {
  const phrase = anchor.trim() || 'this topic';
  const lowerPhrase = phrase.toLowerCase();
  const reason = localTutorReasonClause(transcript);
  if (lowerPhrase.includes('remote work') || lowerPhrase.includes('work from home')) {
    return [
      'I would lean toward remote work for focused tasks, as long as I keep regular check-ins.',
      'In my experience, working remotely is most useful when I need uninterrupted time.',
      'Although remote work gives me more focus, I still make time for clear team communication.'
    ];
  }
  if (lowerPhrase.includes('communication with') && lowerPhrase.includes('manager')) {
    return [
      'I want to improve communication with my manager because it helps me clarify priorities.',
      'I can communicate more clearly by explaining the situation and agreeing on the next step.',
      'Although these conversations can feel difficult, clear communication helps us avoid confusion.'
    ];
  }
  if (intent === 'opinion' && reason) {
    return [
      `I prefer ${phrase} because ${reason}.`,
      `For example, ${phrase} helps me when I need to handle a real task.`,
      `Although ${phrase} has some limits, I still value it because ${reason}.`
    ];
  }
  if (intent === 'opinion') {
    return [
      `I think ${phrase} is useful because it helps me handle a real task.`,
      `In my experience, ${phrase} matters most when I need a practical solution.`,
      `Although ${phrase} has some limits, I still value it because it supports a longer-term goal.`
    ];
  }
  if (intent === 'story') {
    return [
      `I first experienced ${phrase} a few years ago, and it stayed with me.`,
      `After ${phrase} happened, I realised how much it affected my routine.`,
      `Looking back, ${phrase} was memorable because it changed the way I approached the situation.`
    ];
  }
  if (intent === 'plan') {
    return [
      `I will start with one small step related to ${phrase} this week.`,
      `My plan is to practise ${phrase} consistently and review the result each weekend.`,
      'If the first approach does not work, I will adjust it while keeping the same goal.'
    ];
  }
  return [
    `I chose ${phrase} because it is useful in my daily life.`,
    `For me, ${phrase} works best when I need a clear and practical option.`,
    `What makes ${phrase} valuable is the way it supports a longer-term goal.`
  ];
}

function localTutorApplyCorrections(transcript: string, mistakes: SpeakingEvaluationResult['diagnosedMistakes']): string {
  let corrected = transcript.trim();
  mistakes.forEach((mistake) => {
    if (!mistake.original.trim() || !mistake.correction.trim()) return;
    corrected = corrected.split(mistake.original).join(mistake.correction);
    corrected = corrected.split(mistake.original.toLowerCase()).join(mistake.correction);
  });
  return corrected;
}

function localTutorDirectAnswer(
  transcript: string,
  anchor: string,
  mistakes: SpeakingEvaluationResult['diagnosedMistakes']
): { en: string; vi: string } {
  const lower = transcript.trim().toLowerCase();
  if (/(correct my|fix my|is this correct|how do i say)/.test(lower)) {
    const corrected = localTutorApplyCorrections(transcript, mistakes);
    if (corrected && corrected.toLowerCase() !== transcript.trim().toLowerCase()) {
      return {
        en: `A natural version is: “${corrected}”. Reuse the key pattern once in your own example.`,
        vi: `Một cách diễn đạt tự nhiên hơn là: “${corrected}”. Hãy dùng lại mẫu chính xác này một lần trong ví dụ của bạn.`
      };
    }
    return {
      en: 'Your sentence is understandable. Keep the same idea, but make the key pattern more precise before extending it.',
      vi: 'Câu của bạn vẫn hiểu được. Hãy giữ nguyên ý nhưng làm chính xác mẫu câu chính trước khi mở rộng.'
    };
  }
  if (/how can i improve|how do i improve/.test(lower)) {
    return {
      en: 'Use a short loop: answer for 30 seconds, replay it, fix one repeated pattern, then say the same idea again with one new detail.',
      vi: 'Hãy dùng một vòng ngắn: trả lời 30 giây, nghe lại, sửa một mẫu lỗi lặp, rồi nói lại cùng ý với một chi tiết mới.'
    };
  }
  if ((lower.includes('remote work') || lower.includes('work from home')) && /(what do you think|do you prefer|would you choose)/.test(lower)) {
    return {
      en: 'I would lean toward remote work for focused tasks, as long as regular check-ins protect collaboration.',
      vi: 'Mình nghiêng về làm việc từ xa khi cần tập trung, miễn là vẫn có những lần trao đổi đều để giữ sự phối hợp.'
    };
  }
  if (lower.includes('communication') && lower.includes('manager') && (lower.includes('what do you think') || lower.startsWith('why '))) {
    return {
      en: 'Clear communication with a manager matters because it makes expectations, feedback, and next actions visible.',
      vi: 'Giao tiếp rõ ràng với quản lý quan trọng vì nó làm rõ kỳ vọng, phản hồi và bước tiếp theo.'
    };
  }
  if (lower.includes('what do you think') || lower.includes('do you think')) {
    return {
      en: `A balanced view is that ${anchor} can work well when you protect focused time and keep regular contact with your team.`,
      vi: `Một góc nhìn cân bằng là ${anchor} có thể hiệu quả khi bạn giữ thời gian tập trung và vẫn kết nối đều với đội nhóm.`
    };
  }
  if (lower.includes('do you prefer') || lower.includes('would you choose') || lower.includes('do you like')) {
    return {
      en: `I would choose ${anchor} when it makes the routine more focused and practical.`,
      vi: `Mình sẽ chọn ${anchor} khi lựa chọn đó giúp nhịp sinh hoạt tập trung và thực tế hơn.`
    };
  }
  if (lower.startsWith('why ') || lower.includes(' why ')) {
    return {
      en: `The main reason is that ${anchor} can change how people organise their time and communicate.`,
      vi: `Lý do chính là ${anchor} có thể thay đổi cách mọi người sắp xếp thời gian và giao tiếp.`
    };
  }
  if (lower.startsWith('how ') || lower.includes(' how ')) {
    return {
      en: `A practical way to approach ${anchor} is to start with one small, repeatable habit.`,
      vi: `Một cách thực tế để tiếp cận ${anchor} là bắt đầu bằng một thói quen nhỏ có thể lặp lại.`
    };
  }
  return { en: '', vi: '' };
}

function buildLocalTutorResponsePlan(params: {
  transcript: string;
  topicTitle: string;
  targetWords: string[];
  history: Array<{ sender: string; text: string }>;
  turnIndex: number;
  diagnosedMistakes: SpeakingEvaluationResult['diagnosedMistakes'];
  userLevel: string;
  isVi: boolean;
  successCriteria: string[];
  communicationGoals: string[];
}): LocalTutorResponsePlan {
  const { transcript, topicTitle, targetWords, history, turnIndex, diagnosedMistakes, userLevel, isVi, successCriteria, communicationGoals } = params;
  const intent = localTutorIntent(transcript);
  const anchor = localTutorAnchor(transcript, topicTitle, targetWords);
  const coverage = localTutorCoverage(transcript, history);
  const turnStage = turnIndex <= 0 ? 'establish' : turnIndex === 1 ? 'deepen' : turnIndex === 2 ? 'transfer' : 'synthesise';
  const criteriaText = [...successCriteria, ...communicationGoals].join(' ').toLowerCase();
  const prioritisesExample = /(example|detail|situation|ví dụ|chi tiết|tình huống)/.test(criteriaText);
  const prioritisesReason = /(reason|why|explain|lý do|giải thích)/.test(criteriaText);
  let nextFocus = !coverage.reason && (prioritisesReason || turnStage === 'establish')
    ? 'reason'
    : !coverage.example && (prioritisesExample || turnStage !== 'synthesise')
      ? 'concrete_example'
      : turnStage === 'transfer' && !coverage.contrast
        ? 'contrast'
        : !coverage.future
          ? 'next_step'
          : 'synthesis';
  if (intent === 'correction_request') nextFocus = 'correction_request';

  const questionVariants: Record<string, string[]> = {
    reason: [`Why does ${anchor} matter to you personally?`, `What is the main reason you feel that way about ${anchor}?`],
    concrete_example: [`Can you tell me about one specific situation when ${anchor} really mattered?`, `What happened the last time ${anchor} affected your decision?`],
    contrast: [`What is one advantage and one limitation of ${anchor}?`, `How would your view of ${anchor} change in a different situation?`],
    next_step: [`What is the first small step you could take with ${anchor} this week?`, `How will you know that your plan for ${anchor} is working?`],
    synthesis: [`How would you summarise your view of ${anchor} in one clear sentence?`, `What is the one idea you want the listener to remember about ${anchor}?`],
    correction_request: [`Can you say the corrected pattern once in a new sentence about ${anchor}?`, `Can you keep the same meaning and say the sentence again more naturally around ${anchor}?`]
  };
  const questionViVariants: Record<string, string[]> = {
    reason: [`Vì sao ${anchor} quan trọng với riêng bạn?`, `Lý do chính khiến bạn nghĩ như vậy về ${anchor} là gì?`],
    concrete_example: [`Bạn có thể kể một tình huống cụ thể khi ${anchor} thực sự quan trọng không?`, `Lần gần nhất ${anchor} ảnh hưởng đến quyết định của bạn là khi nào?`],
    contrast: [`Một ưu điểm và một hạn chế của ${anchor} là gì?`, `Quan điểm của bạn về ${anchor} sẽ thay đổi thế nào trong hoàn cảnh khác?`],
    next_step: [`Tuần này bước nhỏ đầu tiên bạn có thể làm với ${anchor} là gì?`, `Bạn sẽ biết kế hoạch về ${anchor} hiệu quả bằng cách nào?`],
    synthesis: [`Bạn sẽ tóm tắt quan điểm về ${anchor} bằng một câu rõ ràng thế nào?`, `Ý chính nào về ${anchor} bạn muốn người nghe nhớ nhất?`],
    correction_request: [`Bạn có thể dùng lại mẫu đã sửa một lần trong câu mới về ${anchor} không?`, `Bạn có thể giữ nguyên ý và nói lại câu tự nhiên hơn về ${anchor} không?`]
  };
  const anchorLower = anchor.toLowerCase();
  if (nextFocus === 'concrete_example' && (anchorLower.includes('remote work') || anchorLower.includes('work from home'))) {
    questionVariants.concrete_example = [
      'Can you describe one recent task you handled more effectively because you were working remotely?',
      'When did working remotely help you focus, and what was the result?',
      'What is one drawback you noticed, and how did you deal with it?'
    ];
    questionViVariants.concrete_example = [
      'Bạn có thể kể một nhiệm vụ gần đây bạn xử lý hiệu quả hơn vì được làm việc từ xa không?',
      'Có lần nào làm việc từ xa giúp bạn tập trung hơn không, và kết quả thế nào?',
      'Bạn nhận thấy một hạn chế nào, và bạn đã xử lý nó thế nào?'
    ];
  } else if (nextFocus === 'concrete_example' && anchorLower.includes('communication with') && anchorLower.includes('manager')) {
    questionVariants.concrete_example = [
      'Can you describe one situation where clear communication with your manager helped move a task forward?',
      'What did you need to clarify with your manager, and what changed afterwards?',
      'How did that communication affect the result or your confidence?'
    ];
    questionViVariants.concrete_example = [
      'Bạn có thể kể một tình huống mà giao tiếp rõ ràng với quản lý giúp công việc tiến triển không?',
      'Bạn cần làm rõ điều gì với quản lý, và sau đó điều gì đã thay đổi?',
      'Cuộc trao đổi đó ảnh hưởng thế nào đến kết quả hoặc sự tự tin của bạn?'
    ];
  } else if (nextFocus === 'concrete_example' && anchorLower.includes('manager')) {
    questionVariants.concrete_example = [
      "Can you tell me about one specific situation when your manager's feedback or support made a difference?",
      'What did you need from your manager in that situation, and what happened next?',
      'How did that experience change the way you work with your manager?'
    ];
    questionViVariants.concrete_example = [
      'Bạn có thể kể một tình huống cụ thể khi phản hồi hoặc sự hỗ trợ của quản lý tạo ra khác biệt không?',
      'Trong tình huống đó bạn cần điều gì từ quản lý, và sau đó chuyện gì đã xảy ra?',
      'Trải nghiệm đó đã thay đổi cách bạn làm việc với quản lý như thế nào?'
    ];
  }
  const variants = questionVariants[nextFocus] || questionVariants.concrete_example;
  const variantsVi = questionViVariants[nextFocus] || questionViVariants.concrete_example;
  const selectedIndex = variants.findIndex((question) => !localTutorQuestionUsed(question, history));
  const question = variants[selectedIndex >= 0 ? selectedIndex : 0];
  const questionVi = variantsVi[selectedIndex >= 0 ? selectedIndex : 0];

  const direct = intent === 'question' || intent === 'correction_request'
    ? localTutorDirectAnswer(transcript, anchor, diagnosedMistakes)
    : { en: '', vi: '' };
  const directAnswer = direct.en;
  const directAnswerVi = direct.vi;
  const reason = localTutorReasonClause(transcript);
  const evidence = reason
    ? (/( so |^so )/i.test(transcript)
      ? `You linked ${anchor} to a clear goal: “${reason}”. That makes your point easy to follow.`
      : `You gave a clear reason for ${anchor}: “${reason}”. That makes your point easy to follow.`)
    : intent === 'opinion'
      ? `You made a clear point about ${anchor}. Adding a comparison or consequence would make the opinion more convincing.`
      : intent === 'story'
        ? `The detail about ${anchor} gives your story a clear shape; add the next event and result.`
        : intent === 'plan'
          ? `You stated a concrete intention around ${anchor}. Adding a time marker or success measure would make the plan more actionable.`
          : intent === 'preference'
            ? `You made a clear choice about ${anchor}. A real situation would show why that choice works for you.`
            : `You introduced ${anchor} clearly. The next useful layer is the result it creates in your real life.`;
  const evidenceVi = reason
    ? (/( so |^so )/i.test(transcript)
      ? `Bạn đã nối ${anchor} với một mục tiêu cụ thể: “${reason}”. Vì vậy ý của bạn có hướng khá rõ.`
      : `Bạn đã nêu rõ lý do cho ${anchor}: “${reason}”. Mối liên hệ giữa ý chính và lý do giúp câu dễ theo dõi hơn.`)
    : intent === 'opinion'
      ? `Bạn đã nêu rõ quan điểm về ${anchor}. Thêm một so sánh hoặc hệ quả sẽ làm lập luận thuyết phục hơn.`
      : intent === 'story'
        ? `Chi tiết về ${anchor} giúp câu chuyện rõ hình hơn; hãy thêm sự kiện tiếp theo và kết quả.`
        : intent === 'plan'
          ? `Bạn đã nêu một ý định cụ thể quanh ${anchor}. Thêm mốc thời gian hoặc tiêu chí kết quả sẽ làm kế hoạch thực tế hơn.`
          : intent === 'preference'
            ? `Bạn đã đưa ra lựa chọn rõ ràng về ${anchor}. Một tình huống thật sẽ cho thấy vì sao lựa chọn đó phù hợp với bạn.`
            : `Bạn đã giới thiệu ${anchor} khá rõ. Lớp ý tiếp theo nên là kết quả của điều đó trong đời sống thật.`;

  const priority = { tense: 100, grammar: 95, preposition: 90, word_choice: 80, article: 70, spelling: 25 } as Record<string, number>;
  const repair = diagnosedMistakes
    .filter((mistake) => mistake.original.trim() && mistake.correction.trim())
    .sort((a, b) => (priority[b.category || ''] || 0) - (priority[a.category || ''] || 0))[0];
  const naturalCorrection = localTutorNaturalCorrection(repair);
  const microCorrection = naturalCorrection.en;
  const microCorrectionVi = naturalCorrection.vi;
  const reply = localTutorNaturalReply({
    transcript,
    intent,
    turnStage,
    directAnswer,
    directAnswerVi,
    question,
    questionVi,
    repair
  });
  const replyEn = reply.en;
  const replyVi = reply.vi;
  const phrase = anchor;
  const suggestedResponses = localTutorSuggestedResponses(anchor, intent, transcript);

  return {
    aiReplyText: replyEn,
    aiReplyTextVi: replyVi,
    nextQuestion: question,
    responseEvidence: evidence,
    responseAnchor: anchor,
    directAnswer,
    dialogueMove: diagnosedMistakes.length > 0 ? 'repair_and_extend' : intent === 'question' || intent === 'correction_request' ? 'answer_and_extend' : turnStage === 'transfer' || turnStage === 'synthesise' ? 'challenge_and_transfer' : turnStage === 'establish' ? 'establish_context' : 'extend',
    turnStage,
    nextFocus,
    followUpType: nextFocus,
    microCorrection,
    microCorrectionVi,
    suggestedResponses
  };
}

/**
 * 3. AI Speaking Assessment & Reflex Coach (Luyện nói & Đánh giá phản xạ)
 */
export async function evaluateSpeakingWithAI(params: {
  userId?: string;
  transcript: string;
  topicTitle?: string;
  starterQuestion?: string;
  targetWords?: string[];
  history?: Array<{ sender: string; text: string }>;
  turnIndex?: number;
  lang?: 'vi' | 'en';
  userLevel?: string;
  levelMode?: 'auto' | 'manual';
  previousDetectedCefr?: string;
  teachingMode?: 'free_tutor' | 'placement_check' | 'ielts_coach' | 'pronunciation_drill';
  taskType?: string;
  scenario?: string;
  communicationGoals?: string[];
  successCriteria?: string[];
  supportPolicy?: string[];
  inputMode?: 'text' | 'voice';
  transcriptConfidence?: number;
  persona?: string;
  correctionStrictness?: string;
  replyLength?: string;
  audioBase64?: string;
  audioMimeType?: string;
  durationSeconds?: number;
}): Promise<SpeakingEvaluationResult> {
  const {
    userId = '',
    transcript,
    topicTitle = 'General Speaking',
    starterQuestion = '',
    targetWords = [],
    history = [],
    turnIndex = 0,
    lang = 'vi',
    userLevel = 'auto',
    levelMode = 'auto',
    previousDetectedCefr = '',
    teachingMode = 'free_tutor',
    audioBase64 = '',
    audioMimeType = '',
    durationSeconds = 0,
    taskType = 'free_conversation',
    scenario = '',
    communicationGoals = [],
    successCriteria = [],
    supportPolicy = [],
    inputMode = audioBase64 ? 'voice' : 'text',
    transcriptConfidence = 0,
    persona = 'friendly',
    correctionStrictness = 'detailed',
    replyLength = 'short'
  } = params;

  try {
    const res = await fetchAIWithTimeout(`${API_BASE}/ai/speaking`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId,
        transcript,
        topicTitle,
        starterQuestion,
        targetWords,
        history,
        turnIndex,
        lang,
        userLevel,
        levelMode,
        previousDetectedCefr,
        teachingMode,
        taskType,
        scenario,
        communicationGoals,
        successCriteria,
        supportPolicy,
        inputMode,
        transcriptConfidence,
        persona,
        correctionStrictness,
        replyLength,
        audioBase64,
        audioMimeType,
        durationSeconds
      })
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (e) {
    // Offline fallback
  }

  const isVi = lang === 'vi';
  const spell = quickLocalSpellCheck(transcript);
  const words = transcript.trim().split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  let overallScore = 72;
  let fluencyScore = 72;
  let grammarScore = 78;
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
  } else if (wordCount <= 5) {
    overallScore = 62;
    fluencyScore = 60;
    grammarScore = 68;
    vocabularyScore = 60;
    cefrLevel = 'A2';
  }

  const spellingErrors: SpellingErrorItem[] = spell.issues.map((it) => ({
    wrong: it.wrong,
    correct: it.correct,
    type: 'spelling',
    tip: isVi ? `Sửa lỗi chính tả/viết đúng: "${it.wrong}" → "${it.correct}".` : `Spelling fix: "${it.wrong}" → "${it.correct}".`
  }));

  const diagnosedMistakes: SpeakingEvaluationResult['diagnosedMistakes'] = spellingErrors.map((s) => ({
    original: s.wrong,
    correction: s.correct,
    category: 'spelling',
    reason: s.tip
  }));
  const lower = transcript.toLowerCase();

  if (/\bi am agree\b/i.test(transcript)) {
    diagnosedMistakes.push({
      original: 'I am agree',
      correction: 'I agree',
      category: 'grammar',
      reason: isVi ? "'Agree' là động từ thường, không dùng 'am/is/are' đi kèm." : "'Agree' is a verb; omit 'am/is/are'."
    });
  }
  if (/\bdidn't (went|saw|had|did|ate|bought|came|took|made)\b/i.test(transcript)) {
    diagnosedMistakes.push({
      original: "didn't + V2",
      correction: "didn't + V (nguyên mẫu)",
      category: 'tense',
      reason: isVi ? "Sau 'didn't', động từ luôn để nguyên mẫu không 'to'." : "Use the base verb after 'didn't'."
    });
  }
  if (/\b(he|she|it) (go|don't|have|do|work|like|live)\b/i.test(transcript)) {
    diagnosedMistakes.push({
      original: 'He/She + V nguyên mẫu',
      correction: "He/She + V-s/es (hoặc doesn't / has)",
      category: 'grammar',
      reason: isVi ? "Chủ ngữ ngôi 3 số ít ở hiện tại đơn cần thêm -s/-es hoặc doesn't." : "Third-person singular takes -s/-es or doesn't."
    });
  }
  if (/\bdepend of\b/i.test(transcript)) {
    diagnosedMistakes.push({
      original: 'depend of',
      correction: 'depend on',
      category: 'preposition',
      reason: isVi ? "Động từ 'depend' luôn đi với giới từ 'on'." : "'Depend' always collocates with 'on'."
    });
  }
  if (/\blisten music\b/i.test(transcript)) {
    diagnosedMistakes.push({
      original: 'listen music',
      correction: 'listen to music',
      category: 'preposition',
      reason: isVi ? "Cần có giới từ 'to' sau 'listen'." : "Always include 'to' after 'listen'."
    });
  }

  const transcriptUncertain = inputMode === 'voice' && transcriptConfidence > 0 && transcriptConfidence < 0.55;
  if (transcriptUncertain) {
    // A browser transcript with low confidence is not safe evidence for a
    // grammar/spelling diagnosis. Keep the turn, but request a repeat.
    diagnosedMistakes.length = 0;
    spellingErrors.length = 0;
  }

	const localResponsePlan = buildLocalTutorResponsePlan({
	  transcript,
	  topicTitle,
	  targetWords,
	  history,
	  turnIndex,
	  diagnosedMistakes,
	  userLevel,
    isVi,
    successCriteria,
    communicationGoals
	});
	if (transcriptUncertain) {
	  localResponsePlan.dialogueMove = 'confirm_transcript';
	  localResponsePlan.nextFocus = 'confirm_transcript';
	  localResponsePlan.followUpType = 'confirm_transcript';
	  localResponsePlan.responseEvidence = 'I may have missed part of your recording, so I do not want to correct the wrong words.';
	  localResponsePlan.nextQuestion = 'Could you say the key idea again a little more slowly and add one short detail?';
	  localResponsePlan.aiReplyText = `${localResponsePlan.responseEvidence} ${localResponsePlan.nextQuestion}`;
	  localResponsePlan.aiReplyTextVi = 'Mình có thể đã nghe thiếu một phần bản ghi nên không muốn sửa nhầm câu của bạn. Bạn nói lại ý chính chậm hơn một chút và thêm một chi tiết ngắn được không?';
	  localResponsePlan.microCorrection = '';
	  localResponsePlan.microCorrectionVi = '';
	}

  let correctedSentence = spell.fixedText || transcript.trim();
  if (correctedSentence && !/[.!?]$/.test(correctedSentence)) correctedSentence += '.';

  const nativeUpgrade = correctedSentence || 'In my free time, I usually unwind by reading or catching up with friends.';
  const adaptedTargetCefr = cefrLevel === 'A2' ? 'B1' : cefrLevel === 'B1' ? 'B1+' : 'B2';
  const spellingScore = Math.max(50, 100 - spellingErrors.length * 10);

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
    aiReplyText = "Got it—your main point came across clearly! Check the spelling & grammar note below, then answer: " + aiReplyText;
    aiReplyTextVi = "Mình hiểu rõ ý bạn rồi! Hãy xem phần sửa chính tả/ngữ pháp bên dưới và trả lời tiếp nhé: " + aiReplyTextVi;
  }

	// Keep guest/offline practice aligned with the server Coach V3 strategy.
	// Without this merge, a learner who has not signed in would still receive
	// the old topic branch while authenticated sessions used the smarter planner.
	aiReplyText = localResponsePlan.aiReplyText;
	aiReplyTextVi = localResponsePlan.aiReplyTextVi;

  const targetWordsMatched: string[] = [];
  if (targetWords && targetWords.length > 0) {
    targetWords.forEach((w) => {
      if (lower.includes(w.toLowerCase())) targetWordsMatched.push(w);
    });
  }
  const targetVocabScore = targetWords && targetWords.length > 0
    ? Math.round((targetWordsMatched.length / targetWords.length) * 100)
    : 100;

  const baseSentence = correctedSentence || nativeUpgrade;
  let levelUpSentence = `${baseSentence.replace(/[.!?]+$/, '')}, which makes a noticeable difference in my routine.`;
  let levelUpKeyPattern = '..., which makes a noticeable difference';
  let levelUpWhyBetter = isVi
    ? `Mở rộng ý bằng mệnh đề quan hệ nối tiếp để câu đạt chuẩn ${adaptedTargetCefr}.`
    : `Extends your sentence with a natural relative clause suited for ${adaptedTargetCefr}.`;
  let grammarTakeaway = {
    formula: 'S + V + O, which + V',
    explanation: isVi
      ? 'Mệnh đề quan hệ nối tiếp giúp mở rộng câu đơn thành câu phức trôi chảy tự nhiên.'
      : 'A non-defining relative clause turns a short statement into a cohesive B1+/B2 sentence.',
    examples: [
      'I practice speaking daily, which builds steady confidence.',
      'I keep a short study routine, which makes progress easier to track.'
    ],
    roadmapTopicHint: 'Relative clauses & Complex sentences'
  };
  let nextTurnFocus = isVi
    ? 'Lượt tới: dùng 1 cụm từ nâng cấp và thêm một vế giải thích rõ lý do.'
    : 'Next turn: use one upgraded phrase and add a clear reason clause.';

  if (/\bdepend of\b|\blisten music\b/i.test(lower)) {
    grammarTakeaway = {
      formula: 'verb + preposition + object: depend on / listen to',
      explanation: isVi
        ? "Một số động từ cần đi cùng giới từ cố định; hãy ghi nhớ cả cụm thay vì học từng từ rời."
        : 'Some verbs take a fixed preposition. Learn the whole collocation instead of translating word by word.',
      examples: [
        'My choice depends on the deadline.',
        'I listen to music when I need to recharge.'
      ],
      roadmapTopicHint: 'Prepositions & verb collocations'
    };
    levelUpSentence = `${baseSentence.replace(/[.!?]+$/, '')}, which sounds more natural in everyday conversation.`;
    levelUpKeyPattern = 'depend on / listen to + noun';
    levelUpWhyBetter = isVi
      ? 'Sửa đúng giới từ cố định giúp câu tự nhiên hơn và tránh dịch từng chữ từ tiếng Việt.'
      : 'Fixed prepositions make the sentence sound natural and prevent word-for-word translation.';
    nextTurnFocus = isVi
      ? 'Lượt tới: dùng một cụm động từ đi với giới từ cố định trong câu mới.'
      : 'Next turn: use one fixed verb–preposition collocation in a new sentence.';
  } else if (/\bdidn\'t\s+(went|saw|had|did|ate|bought|came|took|made)\b/i.test(lower)) {
    grammarTakeaway = {
      formula: "didn't + base verb",
      explanation: isVi
        ? "Sau 'didn't', động từ trở về nguyên mẫu vì 'did' đã mang dấu hiệu quá khứ."
        : "After 'didn't', use the base verb because 'did' already carries the past tense.",
      examples: [
        "I didn't go out last night.",
        "She didn't take the early train."
      ],
      roadmapTopicHint: 'Past simple · questions & negatives'
    };
    levelUpSentence = `${baseSentence.replace(/[.!?]+$/, '')}, which makes the timeline clearer.`;
    levelUpKeyPattern = "didn't + V (base form)";
    levelUpWhyBetter = isVi
      ? 'Giữ động từ nguyên mẫu sau did/didn\'t để câu quá khứ chính xác.'
      : "Keep the base form after did/didn't for accurate past-tense control.";
    nextTurnFocus = isVi
      ? "Lượt tới: kể thêm một việc bạn đã không làm, dùng đúng 'didn't + V'."
      : "Next turn: mention one more thing you did not do using 'didn't + base verb'.";
  } else if (/\b(he|she|it)\s+(go|don\'t|have|do|work|like|live)\b/i.test(lower)) {
    grammarTakeaway = {
      formula: 'He / She / It + V-s/es',
      explanation: isVi
        ? 'Ở hiện tại đơn, chủ ngữ ngôi thứ ba số ít cần -s/-es hoặc dùng doesn\'t + động từ nguyên mẫu.'
        : "In the present simple, third-person singular subjects take -s/-es or use doesn't + base verb.",
      examples: [
        'She works from home on Fridays.',
        "He doesn't drink coffee after six."
      ],
      roadmapTopicHint: 'Present simple · subject–verb agreement'
    };
    levelUpSentence = `${baseSentence.replace(/[.!?]+$/, '')}, which gives the sentence cleaner subject–verb control.`;
    levelUpKeyPattern = 'He/She/It + V-s/es';
    levelUpWhyBetter = isVi
      ? 'Sự hòa hợp chủ ngữ–động từ làm câu hiện tại đơn chính xác và chắc chắn hơn.'
      : 'Subject–verb agreement makes the present-simple sentence precise and reliable.';
    nextTurnFocus = isVi
      ? 'Lượt tới: nói thêm một câu về thói quen của he/she/it và kiểm tra đuôi động từ.'
      : 'Next turn: add one habit sentence about he/she/it and check the verb ending.';
  } else if (/\bi am agree\b/i.test(lower)) {
    grammarTakeaway = {
      formula: 'I agree (with + person / that + idea)',
      explanation: isVi
        ? "Agree là động từ thường; không dùng 'am' trước agree."
        : "Agree is a main verb, so do not place 'am' before it.",
      examples: [
        'I agree with your point.',
        'I agree that consistency matters.'
      ],
      roadmapTopicHint: 'Verb patterns · agree with / agree that'
    };
    levelUpSentence = `${baseSentence.replace(/[.!?]+$/, '')}, which makes your position sound more direct.`;
    levelUpKeyPattern = 'agree with + person / agree that + idea';
    levelUpWhyBetter = isVi
      ? 'Dùng đúng mẫu agree giúp ý kiến của bạn gọn và tự nhiên hơn.'
      : 'The correct agree pattern makes your opinion clearer and more natural.';
    nextTurnFocus = isVi
      ? 'Lượt tới: nêu một ý kiến bằng agree with hoặc agree that.'
      : 'Next turn: state one opinion with agree with or agree that.';
  } else if (spellingErrors.length > 0) {
    grammarTakeaway = {
      formula: 'Check the word before extending the sentence',
      explanation: isVi
        ? 'Sửa từ khóa trước, sau đó mới mở rộng câu để lỗi chính tả không lặp lại trong trí nhớ.'
        : 'Secure the key word first, then extend the sentence so the spelling error does not stick.',
      examples: spellingErrors.slice(0, 2).map((error) => `${error.correct} — ${isVi ? error.tip : error.tip}`),
      roadmapTopicHint: 'Spelling & word forms'
    };
    levelUpSentence = `${baseSentence.replace(/[.!?]+$/, '')}, which is now clearer and easier to reuse.`;
    levelUpKeyPattern = 'correct word form + complete sentence';
    levelUpWhyBetter = isVi
      ? 'Câu nâng cấp giữ nguyên ý của bạn nhưng dùng đúng dạng từ để dễ tái sử dụng.'
      : 'The upgrade keeps your meaning while using a reliable word form you can reuse.';
    nextTurnFocus = isVi
      ? 'Lượt tới: dùng lại từ vừa sửa trong một câu mới, không cần nói quá dài.'
      : 'Next turn: reuse the corrected word in one new, manageable sentence.';
  }

  let expandedPhrases = [
    {
      phrase: 'make a noticeable difference',
      cefr: 'B2',
      meaning: isVi ? 'tạo ra khác biệt rõ rệt' : 'have a clear positive impact',
      example: 'Short daily practice makes a noticeable difference.'
    },
    {
      phrase: 'build a steady habit',
      cefr: 'B1',
      meaning: isVi ? 'xây dựng thói quen đều đặn' : 'develop a consistent routine',
      example: 'Small steps help me build a steady habit.'
    }
  ];
  if (lower.includes('work') || lower.includes('career') || lower.includes('job')) {
    expandedPhrases = [
      { phrase: 'take ownership of', cefr: 'B2', meaning: isVi ? 'chủ động chịu trách nhiệm về' : 'accept responsibility for', example: 'I want to take ownership of my next project.' },
      { phrase: 'meet a deadline', cefr: 'B1', meaning: isVi ? 'kịp thời hạn' : 'finish something by the due time', example: 'Clear priorities help me meet a deadline.' }
    ];
  } else if (lower.includes('friend') || lower.includes('family') || lower.includes('coffee')) {
    expandedPhrases = [
      { phrase: 'catch up with', cefr: 'B1', meaning: isVi ? 'trò chuyện để cập nhật tình hình' : 'talk to someone after some time apart', example: 'I catch up with my friends over coffee.' },
      { phrase: 'quality time', cefr: 'B1', meaning: isVi ? 'thời gian chất lượng' : 'valuable, focused time together', example: 'Weekends give me quality time with my family.' }
    ];
  } else if (lower.includes('book') || lower.includes('study') || lower.includes('read')) {
    expandedPhrases = [
      { phrase: 'stay curious', cefr: 'B1', meaning: isVi ? 'giữ sự tò mò ham học' : 'keep wanting to learn', example: 'Good questions help me stay curious.' },
      { phrase: 'build a reading habit', cefr: 'B1', meaning: isVi ? 'xây dựng thói quen đọc' : 'develop a regular reading routine', example: 'I build a reading habit by starting with ten minutes.' }
    ];
  }

  let suggestedResponses = lower.includes('work') || lower.includes('career') || lower.includes('job')
    ? [
        'One skill I want to improve is explaining my ideas clearly.',
        'I am working toward a role where I can take more ownership.',
        'For example, I recently handled a project with a tight deadline.'
      ]
    : lower.includes('friend') || lower.includes('family') || lower.includes('coffee')
      ? [
          'I usually catch up with close friends at a quiet cafe.',
          'Spending quality time with my family helps me recharge.',
          'What I enjoy most is having a relaxed conversation without checking my phone.'
        ]
      : [
          'I usually do it to relax, especially after a busy day.',
          'I started this habit last year because it keeps me energized.',
          'What I enjoy most is how easily it fits into my routine.'
        ];
	 suggestedResponses = localResponsePlan.suggestedResponses;

  return {
    overallScore,
    cefrLevel,
    detectedCefr: cefrLevel,
    adaptedTargetCefr,
    levelStatus: previousDetectedCefr ? 'calibrated' : 'calibrating',
    adaptationNote: isVi
      ? `Nhận diện trình độ hiện tại khoảng ${cefrLevel}. Hệ thống điều chỉnh nhịp độ và gợi ý nâng lên ${adaptedTargetCefr}.`
      : `Detected ${cefrLevel} speaking level; coaching gently toward ${adaptedTargetCefr}.`,
    spellingScore,
    spellingErrors,
    correctedSentence,
    estimatedIeltsBand: overallScore >= 85 ? '7.0' : overallScore >= 75 ? '6.5' : '5.5',
    weakestPillar: diagnosedMistakes.length > 0 ? 'grammar' : 'lexical',
    coachingFocus: nextTurnFocus,
    skillBreakdown: {
      fluency: { score: fluencyScore, cefr: cefrLevel, diagnosis: isVi ? 'Nhịp câu ổn; hãy nối thêm vế giải thích.' : 'Steady flow; extend with a reason clause.' },
      grammar: { score: grammarScore, cefr: cefrLevel, diagnosis: diagnosedMistakes.length > 0 ? (isVi ? 'Có vài lỗi cần siết lại.' : 'A few slips to tighten.') : (isVi ? 'Cấu trúc chắc chắn.' : 'Clean sentence control.') },
      lexical: { score: vocabularyScore, cefr: cefrLevel, diagnosis: isVi ? 'Nên thêm collocation bản xứ.' : 'Add natural collocations to lift band.' },
      mechanics: { score: spellingScore, cefr: spellingScore >= 90 ? 'B2' : 'B1', diagnosis: spellingErrors.length > 0 ? (isVi ? 'Cần soát lại chính tả.' : 'Review flagged spellings.') : (isVi ? 'Chính tả sạch.' : 'Clean spelling.') }
    },
    elevationLadder: {
      corrected: baseSentence,
      naturalNative: levelUpSentence,
      advancedExecutive: `What resonates with me most is that ${baseSentence.charAt(0).toLowerCase() + baseSentence.slice(1).replace(/[.!?]+$/, '')}, bringing lasting value.`
    },
    grammarTakeaway,
    fluencyScore,
    grammarScore,
    vocabularyScore,
    targetVocabScore,
    targetWordsMatched,
    diagnosedMistakes,
    nativeUpgrade,
    levelUpVersion: {
      targetBand: adaptedTargetCefr,
      sentence: levelUpSentence,
      keyPattern: levelUpKeyPattern,
      whyBetter: levelUpWhyBetter
    },
    expandedPhrases,
    aiReplyText,
    aiReplyTextVi,
    nextQuestion: localResponsePlan.nextQuestion,
    suggestedResponses,
    tieredSuggestions: [
      { tier: 'comfort', cefr: cefrLevel, text: suggestedResponses[0] },
      { tier: 'target', cefr: adaptedTargetCefr, text: suggestedResponses[1] },
      { tier: 'stretch', cefr: 'B2', text: suggestedResponses[2] }
    ],
    dialogueMove: localResponsePlan.dialogueMove,
    turnStage: localResponsePlan.turnStage,
    nextFocus: localResponsePlan.nextFocus,
    responseEvidence: localResponsePlan.responseEvidence,
    responseAnchor: localResponsePlan.responseAnchor,
    directAnswer: localResponsePlan.directAnswer,
    followUpType: localResponsePlan.followUpType,
    microCorrection: localResponsePlan.microCorrection,
    microCorrectionVi: localResponsePlan.microCorrectionVi,
    nextLearningAction: buildLocalLearningAction({
      transcript,
      anchor: localResponsePlan.responseAnchor,
      nextFocus: localResponsePlan.nextFocus,
      diagnosedMistakes,
      targetWords,
      transcriptConfidence,
      correctedSentence
    }),
    engineMode: 'offline-rule',
    provider: 'local',
    evaluationStatus: transcriptUncertain ? 'uncertain' : 'fallback',
    fallbackReason: 'external_provider_unavailable',
    confidence: 0.35,
    scoreSource: transcriptUncertain ? 'transcript_uncertain' : 'local-heuristic',
    scoringAvailable: !transcriptUncertain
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
    const res = await fetchAIWithTimeout(`${API_BASE}/ai/translate-assist`, {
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
