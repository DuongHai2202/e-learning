'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useLearning } from '../../context/LearningContext';
import { ChatMessage } from '../../types';
import {
  speakEnglish,
  stopSpeaking,
  createSpeechRecognizer,
  isSpeechRecognitionSupported,
  startVoiceAudioCapture,
  CapturedVoiceAudio,
  AccentType
} from '../../utils/speech';
import {
  evaluateSpeakingWithAI,
  ensureSpeakingLearningAction,
  SpeakingEvaluationResult,
  requestTranslateAssist,
  TranslateAssistResult,
  quickLocalLanguageCheck
} from '../../lib/aiService';
import { SpeakingCoachPanel } from './SpeakingCoachPanel';
import {
  fetchAiStatus,
  recordMistake,
  createQuickSrsCard,
  saveSpeakingSession,
  saveSpeakingTurn,
  fetchSpeakingHistory,
  createCoachMissionV2,
  createCoachSessionV2,
  submitCoachTurnV2,
  submitCoachRepairV2,
  completeCoachSessionV2,
  fetchCoachOverviewV2,
  CoachOverviewV2,
  CoachMissionV2,
  CoachOutcomeV2
} from '../../lib/api';
import {
  Mic,
  MicOff,
  Send,
  Volume2,
  User,
  RotateCcw,
  Headphones,
  MessageSquare,
  CheckCircle2,
  AlertCircle,
  PhoneCall,
  PhoneOff,
  Gauge,
  Award,
  PlusCircle,
  Check,
  SlidersHorizontal,
  Download,
  ArrowLeft,
  ArrowRight,
  Languages,
  HelpCircle,
  Clock,
  BookmarkPlus,
  Lightbulb,
  TrendingUp,
  SpellCheck
} from 'lucide-react';

interface SpeakingTopic {
  id: string;
  titleEn: string;
  titleVi: string;
  categoryEn: string;
  categoryVi: string;
  roleEn: string;
  roleVi: string;
  starterQuestion: string;
  starterQuestionVi: string;
  missionsVi: string[];
  missionsEn: string[];
  sampleResponses: string[];
  targetWords: string[];
}

type CompletedSpeakingAggregate = {
  turns: number;
  overall: number;
  fluency: number;
  grammar: number;
  vocabulary: number;
  pronunciation: number;
};

const FREE_TALK_TOPIC: SpeakingTopic = {
  id: 'free-talk',
  titleEn: 'ECU · 1:1 Speaking Practice',
  titleVi: 'ECU · Phòng luyện nói 1:1',
  categoryEn: '1-on-1 Speaking Practice',
  categoryVi: 'Luyện nói 1:1',
  roleEn: 'Structured browser speaking practice with turn-by-turn feedback',
  roleVi: 'Luyện nói trên trình duyệt với phản hồi theo từng lượt',
  starterQuestion: 'Hi there. Let’s talk about your day. What has been going on?',
  starterQuestionVi: 'Chào bạn. Mình bắt đầu nhẹ nhàng nhé: hôm nay của bạn thế nào?',
  missionsVi: [],
  missionsEn: [],
  sampleResponses: [
    'I’ve had a busy day, so I’m trying to slow down this evening.',
    'I usually relax by listening to music after work.',
    'I’m working on my English because I want to speak more confidently.'
  ],
  targetWords: []
};

const SPEAKING_TOPICS: SpeakingTopic[] = [
  {
    id: 'ordering-dining',
    titleEn: 'Cafe Order & Dining',
    titleVi: 'Gọi món ở Quán Cà phê & Nhà hàng',
    categoryEn: 'Real-Life Roleplay',
    categoryVi: 'Nhập vai thực tế',
    roleEn: 'You: Customer · Tutor: Barista / Waiter',
    roleVi: 'Bạn: Khách hàng · Trợ giảng: Nhân viên quán',
    starterQuestion: 'Hi there! Welcome in. What can I get started for you today?',
    starterQuestionVi: 'Chào bạn! Mời bạn vào quán. Hôm nay bạn muốn gọi món gì ạ?',
    missionsVi: [
      'Gọi 1 món đồ uống hoặc đồ ăn cụ thể',
      'Nêu yêu cầu riêng (ít đường, đá, mang đi...)',
      'Hỏi thanh toán hoặc cảm ơn lịch sự'
    ],
    missionsEn: [
      'Order a specific drink or dish',
      'Add a preference (less sugar, iced, to go)',
      'Ask for the bill or thank politely'
    ],
    sampleResponses: [
      'Hi! Could I get an iced milk coffee with less sugar, please?',
      "I'd like a hot green tea and a croissant, please.",
      'What is your signature drink today?'
    ],
    targetWords: ['less sugar', 'to go', 'signature', 'bill']
  },
  {
    id: 'hobbies-leisure',
    titleEn: 'Small Talk & Free Time',
    titleVi: 'Làm quen & Nói chuyện hàng ngày',
    categoryEn: 'Daily Conversation',
    categoryVi: 'Giao tiếp hàng ngày',
    roleEn: 'You: Yourself · Tutor: Conversation partner',
    roleVi: 'Bạn: Chính bạn · Trợ giảng: Người bạn hội thoại',
    starterQuestion: 'Hey! Good to catch up. How do you usually unwind after a long week?',
    starterQuestionVi: 'Chào bạn! Rất vui được trò chuyện. Sau một tuần bận rộn bạn thường thư giãn thế nào?',
    missionsVi: [
      'Kể ít nhất 1 sở thích hoặc thói quen cuối tuần',
      'Giải thích ngắn gọn lý do bạn thích hoạt động đó',
      'Hỏi lại người đối thoại hoặc chia sẻ ví dụ cụ thể'
    ],
    missionsEn: [
      'Share a hobby or weekend routine',
      'Give one reason why you enjoy it',
      'Ask a follow-up or give an example'
    ],
    sampleResponses: [
      'To unwind, I usually listen to acoustic music and go for a walk.',
      'I prefer spending quality time with close friends at a quiet cafe.',
      'Playing football on weekends helps me recharge my energy.'
    ],
    targetWords: ['unwind', 'quality time', 'recharge my energy', 'cozy']
  },
  {
    id: 'career-goals',
    titleEn: 'Job Interview & Career',
    titleVi: 'Phỏng vấn Xin việc & Công sở',
    categoryEn: 'Career & Work',
    categoryVi: 'Công việc & Phỏng vấn',
    roleEn: 'You: Candidate · Tutor: Hiring Manager',
    roleVi: 'Bạn: Ứng viên · Trợ giảng: Người phỏng vấn',
    starterQuestion:
      'Thanks for joining today! To start, why are you interested in improving your English for your career?',
    starterQuestionVi:
      'Cảm ơn bạn đã tham gia hôm nay! Để bắt đầu, điều gì thúc đẩy bạn trau dồi tiếng Anh cho công việc?',
    missionsVi: [
      'Giới thiệu mục tiêu công việc hiện tại của bạn',
      'Nêu 1 kỹ năng hoặc kinh nghiệm bạn tự tin',
      'Trả lời câu hỏi tình huống công sở'
    ],
    missionsEn: [
      'State your current work or study focus',
      'Highlight one skill or strength',
      'Respond clearly to a follow-up question'
    ],
    sampleResponses: [
      'English enables me to collaborate seamlessly with international teammates.',
      'My goal is continuous self-improvement to take on global projects.',
      'I focus on speaking clearly during weekly team meetings.'
    ],
    targetWords: ['collaborate seamlessly', 'career aspirations', 'self-improvement', 'team']
  },
  {
    id: 'travel-hotel',
    titleEn: 'Hotel Check-in & Travel',
    titleVi: 'Nhận phòng Khách sạn & Du lịch',
    categoryEn: 'Travel Roleplay',
    categoryVi: 'Du lịch nước ngoài',
    roleEn: 'You: Traveler · Tutor: Hotel Receptionist',
    roleVi: 'Bạn: Du khách · Trợ giảng: Lễ tân khách sạn',
    starterQuestion: 'Good afternoon and welcome to Sunrise Hotel! How may I assist you today?',
    starterQuestionVi: 'Chào buổi chiều, chào mừng bạn đến Khách sạn Sunrise! Mình có thể hỗ trợ gì cho bạn?',
    missionsVi: [
      'Báo tên đặt phòng hoặc muốn check-in',
      'Hỏi thông tin phòng (tầng yên tĩnh, Wi-Fi, ăn sáng)',
      'Nhờ gợi ý quán ăn hoặc đặt xe'
    ],
    missionsEn: [
      'Confirm your room booking / check-in',
      'Ask about Wi-Fi, breakfast, or quiet room',
      'Ask for local food or taxi tips'
    ],
    sampleResponses: [
      'Hello, I have a reservation under my name and would like to check in.',
      'Hi! Could I request a quiet room away from the elevator, please?',
      'Does my booking include breakfast and what is the Wi-Fi password?'
    ],
    targetWords: ['reservation', 'check in', 'breakfast', 'quiet room']
  },
  {
    id: 'hometown-living',
    titleEn: 'Hometown & Lifestyle (IELTS)',
    titleVi: 'Quê hương & Đời sống (IELTS Part 1–2)',
    categoryEn: 'IELTS Practice',
    categoryVi: 'Luyện phản xạ IELTS',
    roleEn: 'You: Speaker · Tutor: IELTS Partner',
    roleVi: 'Bạn: Thí sinh · Trợ giảng: Giám khảo / Bạn luyện',
    starterQuestion:
      'Let us talk about where you live. What do you like most about your hometown or city?',
    starterQuestionVi:
      'Hãy nói về nơi bạn sống nhé. Bạn thích điều gì nhất ở quê hương hoặc thành phố của mình?',
    missionsVi: [
      'Miêu tả nét đặc trưng nơi bạn sống',
      'Nêu 1 thay đổi gần đây hoặc kỷ niệm đáng nhớ',
      'Vận dụng 1–2 cụm từ ăn điểm'
    ],
    missionsEn: [
      'Describe your hometown atmosphere',
      'Mention recent changes or local culture',
      'Use 1–2 target collocations'
    ],
    sampleResponses: [
      'What I cherish most is the warm hospitality of local people and great street food.',
      'It is a bustling city, yet my neighborhood keeps a peaceful pace of life.',
      'Even after recent development, the community spirit remains friendly.'
    ],
    targetWords: ['warm hospitality', 'bustling city', 'peaceful pace of life', 'cherish']
  }
];

export type InterfaceMode = 'voice_call' | 'interactive_chat';

type CoachTaskState = 'pre_task' | 'active' | 'support' | 'repair' | 'summary' | 'complete';

type PendingSpeakingTurn = {
  userText: string;
  conversationHistory: ChatMessage[];
  isFromCall: boolean;
  capturedAudio?: CapturedVoiceAudio | null;
  transcriptConfidence?: number;
};

function computeShadowingMatch(target: string, spoken: string) {
  const normalize = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9'\s]/g, ' ')
      .split(/\s+/)
      .filter(Boolean);
  const targetTokens = target.trim().split(/\s+/).filter(Boolean);
  const spokenSet = new Set(normalize(spoken));
  let matched = 0;
  const wordStates = targetTokens.map((raw) => {
    const clean = raw.toLowerCase().replace(/[^a-z0-9']/g, '');
    const hit = clean !== '' && spokenSet.has(clean);
    if (hit) matched++;
    return { word: raw, matched: hit };
  });
  const percent = targetTokens.length > 0 ? Math.round((matched / targetTokens.length) * 100) : 0;
  return { percent, wordStates };
}

function evaluateMissionDone(
  topicId: string,
  missionIdx: number,
  userMsgTexts: string[],
  targetWords: string[]
): boolean {
  if (userMsgTexts.length === 0) return false;
  const lowerList = userMsgTexts.map((t) => t.toLowerCase());
  const allText = lowerList.join(' ');

  if (topicId === 'ordering-dining') {
    if (missionIdx === 0) {
      return /\b(coffee|tea|latte|espresso|matcha|croissant|sandwich|juice|water|cake|drink|order|get|like|have)\b/.test(allText);
    }
    if (missionIdx === 1) {
      return /\b(less sugar|no sugar|less ice|iced|hot|warm|size|medium|large|small|to go|take away|takeaway|oat|milk|please)\b/.test(allText);
    }
    if (missionIdx === 2) {
      return /\b(bill|check|pay|card|cash|how much|thank|thanks|appreciate)\b/.test(allText);
    }
  }

  if (topicId === 'hobbies-leisure') {
    if (missionIdx === 0) {
      return /\b(music|walk|read|book|game|movie|film|cook|swim|run|sport|football|soccer|coffee|friend|gym|yoga|travel|listen|watch|play|enjoy|hobby|weekend|unwind)\b/.test(allText);
    }
    if (missionIdx === 1) {
      return /\b(because|since|helps me|relax|unwind|recharge|happy|stress|enjoy|love it|feel)\b/.test(allText);
    }
    if (missionIdx === 2) {
      return /\b(how about you|what about you|and you|do you|for example|last weekend|usually|sometimes)\b|\?/.test(allText);
    }
  }

  if (topicId === 'career-goals') {
    if (missionIdx === 0) {
      return /\b(work|job|role|developer|engineer|designer|manager|student|major|company|project|career|improve|english|goal)\b/.test(allText);
    }
    if (missionIdx === 1) {
      return /\b(skill|experience|confident|good at|collaborate|communicate|manage|lead|present|write|speak|problem)\b/.test(allText);
    }
    if (missionIdx === 2) {
      return lowerList.length >= 3 && lowerList[lowerList.length - 1].split(/\s+/).filter(Boolean).length >= 5;
    }
  }

  if (topicId === 'travel-hotel') {
    if (missionIdx === 0) {
      return /\b(check in|check-in|book|booking|reservation|room|name|under)\b/.test(allText);
    }
    if (missionIdx === 1) {
      return /\b(wifi|wi-fi|password|breakfast|quiet|floor|elevator|view|towel|air)\b/.test(allText);
    }
    if (missionIdx === 2) {
      return /\b(restaurant|food|eat|recommend|suggest|taxi|cab|bus|airport|nearby|around)\b/.test(allText);
    }
  }

  if (topicId === 'hometown-living') {
    if (missionIdx === 0) {
      return /\b(city|town|hometown|province|village|people|food|weather|street|quiet|busy|bustling|peaceful|friendly|hospitality|live in)\b/.test(allText);
    }
    if (missionIdx === 1) {
      return /\b(change|recent|new|develop|memory|remember|childhood|used to|grow up|festival|celebrate)\b/.test(allText);
    }
    if (missionIdx === 2) {
      return (
        targetWords.some((w) => allText.includes(w.toLowerCase())) ||
        lowerList.some((t) => t.split(/\s+/).filter(Boolean).length >= 8)
      );
    }
  }

  if (missionIdx === 0) return lowerList[0].split(/\s+/).filter(Boolean).length >= 3;
  if (missionIdx === 1) return allText.includes('?') || lowerList.length >= 2;
  return lowerList.length >= 3;
}

function evaluateCoachCriterion(
  criterion: string,
  userMessages: string[],
  evaluations: SpeakingEvaluationResult[],
  targetWords: string[],
  repairPassed: boolean
): boolean {
  const normalizedCriterion = criterion.toLowerCase();
  const allText = userMessages.join(' ').toLowerCase();
  const hasEnoughWords = userMessages.some((text) => text.trim().split(/\s+/).filter(Boolean).length >= 6);

  if (/(repair|sửa|highlighted)/.test(normalizedCriterion)) {
    return repairPassed;
  }
  if (/(target word|từ mục tiêu|target vocabulary)/.test(normalizedCriterion) && targetWords.length > 0) {
    return targetWords.some((word) => allText.includes(word.toLowerCase()));
  }
  if (/(example|detail|chi tiết|ví dụ|supporting)/.test(normalizedCriterion)) {
    return /\b(for example|for instance|because|since|such as|last year|recently|cụ thể|ví dụ)\b/.test(allText) || hasEnoughWords;
  }
  if (/(follow-up|thoughtful question|natural question|hỏi lại|câu hỏi)/.test(normalizedCriterion)) {
    return /\?|\b(what do you|how do you|have you|do you|would you)\b/.test(allText);
  }
  if (/(complete sentence|câu hoàn chỉnh|natural|tự nhiên)/.test(normalizedCriterion)) {
    return hasEnoughWords;
  }
  if (/(corrected pattern|đúng mẫu|use the corrected|áp dụng)/.test(normalizedCriterion)) {
    return evaluations.some((evaluation) =>
      (evaluation.diagnosedMistakes || []).some((mistake) => {
        const correction = mistake.correction.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').trim();
        return correction.length > 3 && allText.includes(correction);
      })
    );
  }
  return userMessages.length >= 1 && hasEnoughWords;
}

export const SpeakingChatbot: React.FC = () => {
  const {
    userProfile,
    addXp,
    language: globalLang,
    isAuthenticated,
    guestSpeakingTurns,
    recordGuestSpeakingTurn,
    refreshDeficitCount,
    targetLevel,
    preferredAccent,
    preferredSpeechRate,
    preferredNeuralVoice,
    setPreferredNeuralVoice,
    preferredSilencePauseMs,
    openDictionary,
    openErrorVault,
    openAuthModal,
    openMicroWorkout,
    setActiveTab,
    jumpToGrammarLesson,
    showToast
  } = useLearning();

  const [inSession, setInSession] = useState<boolean>(true);
  const [taskState, setTaskState] = useState<CoachTaskState>('pre_task');
  const [supportLevel, setSupportLevel] = useState<number>(0);
  const [showTaskSupport, setShowTaskSupport] = useState<boolean>(false);
  const [repairDraft, setRepairDraft] = useState<string>('');
  const [repairScore, setRepairScore] = useState<number | null>(null);
  const [isSubmittingRepair, setIsSubmittingRepair] = useState<boolean>(false);
  const [clientSessionId, setClientSessionId] = useState<string>(() => `speaking-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
  const [coachMissionV2, setCoachMissionV2] = useState<CoachMissionV2 | null>(null);
  const [coachOverviewV2, setCoachOverviewV2] = useState<CoachOverviewV2 | null>(null);
  const [coachOutcome, setCoachOutcome] = useState<CoachOutcomeV2 | null>(null);
  const [coachSessionV2Id, setCoachSessionV2Id] = useState<number | null>(null);
  const [isCoachV2Booting, setIsCoachV2Booting] = useState<boolean>(false);
  // Start with the calm text-first workspace. Voice is an explicit mode so a
  // learner is never greeted by a simulated call or microphone prompt.
  const [interfaceMode, setInterfaceMode] = useState<InterfaceMode>('interactive_chat');
  const [mobilePanel, setMobilePanel] = useState<'chat' | 'coach'>('chat');

  const [accent, setAccent] = useState<AccentType>(preferredAccent);
  const [speechRate, setSpeechRate] = useState<number>(preferredSpeechRate);
  const [activeTopicId, setActiveTopicId] = useState<string>(FREE_TALK_TOPIC.id);

  // Coach Customization & Adaptive Level Tracking
  const [showCoachOptions, setShowCoachOptions] = useState<boolean>(false);
  const [showSessionHistoryDrawer, setShowSessionHistoryDrawer] = useState<boolean>(false);
  const [levelMode, setLevelMode] = useState<'auto' | 'manual'>('auto');
  const [tutorLevel, setTutorLevel] = useState<'A2' | 'B1-B2' | 'C1'>(targetLevel);
  const [detectedCefr, setDetectedCefr] = useState<string>('');
  const [adaptedTargetCefr, setAdaptedTargetCefr] = useState<string>('');
  const [persona, setPersona] = useState<'friendly' | 'examiner' | 'business'>('friendly');
  const [teachingMode, setTeachingMode] = useState<'free_tutor' | 'placement_check' | 'ielts_coach' | 'pronunciation_drill'>('free_tutor');
  const [latestUserAudioUrl, setLatestUserAudioUrl] = useState<string>('');
  const [correctionStrictness, setCorrectionStrictness] = useState<'gentle' | 'detailed'>('detailed');
  const [replyLength, setReplyLength] = useState<'short' | 'detailed'>('short');
  const [autoTts, setAutoTts] = useState<boolean>(true);
  const [autoTranslate, setAutoTranslate] = useState<boolean>(false);

  // Custom Scenario Form in Lobby
  const [showCustomForm, setShowCustomForm] = useState<boolean>(false);
  const [customScenarioTitle, setCustomScenarioTitle] = useState<string>('');
  const [customStarterPrompt, setCustomStarterPrompt] = useState<string>('');
  const [customTopic, setCustomTopic] = useState<SpeakingTopic | null>(null);

  const activeTopic =
    activeTopicId === FREE_TALK_TOPIC.id
      ? FREE_TALK_TOPIC
      : activeTopicId === 'custom' && customTopic
        ? customTopic
        : SPEAKING_TOPICS.find((t) => t.id === activeTopicId) || FREE_TALK_TOPIC;

  const [aiStatus, setAiStatus] = useState<{ configured: boolean; provider: string; model: string; runtimeStatus?: string; runtimeNote?: string }>({
    configured: false,
    provider: 'smart-rules',
    model: 'builtin-esl-engine'
  });

  const [sessionHistoryList, setSessionHistoryList] = useState<
    Array<{
      topicId: string;
      topicTitle: string;
      turnsCount: number;
      avgScore: number;
      cefrLevel: string;
      createdAt: string;
    }>
  >([]);

  // Conversation & Input States (starts directly in 1:1 Tutor chat!)
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'initial-tutor-welcome',
      sender: 'assistant',
      text: FREE_TALK_TOPIC.starterQuestion,
      textVi: FREE_TALK_TOPIC.starterQuestionVi,
      suggestedResponses: FREE_TALK_TOPIC.sampleResponses,
      timestamp: ''
    }
  ]);
  const [inputVal, setInputVal] = useState<string>('');
  const [interimTranscript, setInterimTranscript] = useState<string>('');
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [voiceStatus, setVoiceStatus] = useState<'idle' | 'listening' | 'thinking' | 'speaking'>('idle');
  const [revealedTranslations, setRevealedTranslations] = useState<Record<string, boolean>>({});
  const [savedMistakeIds, setSavedMistakeIds] = useState<Record<string, boolean>>({});
  const [savingSrsKey, setSavingSrsKey] = useState<string | null>(null);

  // Vietnamese-to-English Assist
  const [showTranslateAssist, setShowTranslateAssist] = useState<boolean>(false);
  const [viDraft, setViDraft] = useState<string>('');
  const [assistResult, setAssistResult] = useState<TranslateAssistResult | null>(null);
  const [isLoadingAssist, setIsLoadingAssist] = useState<boolean>(false);

  // GPT Voice Call states & Audio Reactivity
  const [callActive, setCallActive] = useState<boolean>(false);
  const [callDuration, setCallDuration] = useState<number>(0);
  const [showCallHints, setShowCallHints] = useState<boolean>(false);
  const [showCallCaptions, setShowCallCaptions] = useState<boolean>(true);
  const [showVoiceCoachDrawer, setShowVoiceCoachDrawer] = useState<boolean>(false);
  const [showVoiceHistory, setShowVoiceHistory] = useState<boolean>(false);
  const [showVoiceQuickType, setShowVoiceQuickType] = useState<boolean>(false);
  const [autoCallLoop, setAutoCallLoop] = useState<boolean>(true);
  const [autoSendVoice, setAutoSendVoice] = useState<boolean>(true);
  const [micLevel, setMicLevel] = useState<number>(0);

  // Evaluation & Report
  const [latestEvaluation, setLatestEvaluation] = useState<SpeakingEvaluationResult | null>(null);
  const [turnEvaluations, setTurnEvaluations] = useState<SpeakingEvaluationResult[]>([]);
  const [latestCoachTurnId, setLatestCoachTurnId] = useState<number | null>(null);
  const [lastRepairXp, setLastRepairXp] = useState<number>(0);
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);
  const [turnError, setTurnError] = useState<string | null>(null);
  const [showSummaryModal, setShowSummaryModal] = useState<boolean>(false);
  const [isFinishingSession, setIsFinishingSession] = useState<boolean>(false);
  const [completedAggregateEvaluation, setCompletedAggregateEvaluation] = useState<CompletedSpeakingAggregate | null>(null);

  // Shadowing on corrected/upgraded sentence
  const [isShadowing, setIsShadowing] = useState<boolean>(false);
  const [shadowTranscript, setShadowTranscript] = useState<string>('');
  const [shadowTargetText, setShadowTargetText] = useState<string>('');
  const [shadowResult, setShadowResult] = useState<{
    percent: number;
    wordStates: Array<{ word: string; matched: boolean }>;
  } | null>(null);

  const recognitionRef = useRef<any>(null);
  const shadowRecRef = useRef<any>(null);
  const audioCaptureRef = useRef<{ stop: () => Promise<CapturedVoiceAudio | null> } | null>(null);
  const chatBottomRef = useRef<HTMLDivElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const callActiveRef = useRef<boolean>(false);
  const autoCallLoopRef = useRef<boolean>(true);
  const autoSendVoiceRef = useRef<boolean>(true);
  const messagesRef = useRef<ChatMessage[]>([]);
  const transcriptConfidenceRef = useRef<number>(0);
  const neuralVoiceRef = useRef(preferredNeuralVoice);
  const silenceMsRef = useRef<number>(preferredSilencePauseMs);
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryTurnRef = useRef<PendingSpeakingTurn | null>(null);
  const startListeningInCallRef = useRef<() => void>(() => { });
  const audioStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    callActiveRef.current = callActive;
  }, [callActive]);

  useEffect(() => {
    autoCallLoopRef.current = autoCallLoop;
  }, [autoCallLoop]);

  useEffect(() => {
    autoSendVoiceRef.current = autoSendVoice;
  }, [autoSendVoice]);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    neuralVoiceRef.current = preferredNeuralVoice;
  }, [preferredNeuralVoice]);

  useEffect(() => {
    silenceMsRef.current = preferredSilencePauseMs;
  }, [preferredSilencePauseMs]);

  const openCoachV2Session = async (forceNew: boolean, topic: SpeakingTopic = activeTopic, modeOverride?: typeof teachingMode) => {
    if (!isAuthenticated || !userProfile?.id) return null;
    setIsCoachV2Booting(true);
    try {
      const selectedMode = modeOverride || teachingMode;
      const mission = await createCoachMissionV2({
        forceNew,
        mode: selectedMode,
        userLevel: levelMode === 'auto' ? 'auto' : tutorLevel,
        topicTitle: globalLang === 'vi' ? topic.titleVi : topic.titleEn,
        scenario: globalLang === 'vi' ? topic.starterQuestionVi : topic.starterQuestion,
        targetWords: topic.targetWords
      });
      if (!mission) return null;
      const session = await createCoachSessionV2({ missionId: mission.id, mode: selectedMode });
      if (!session) return null;
      setCoachMissionV2(mission);
      setCoachSessionV2Id(session.id);
      setCoachOverviewV2(await fetchCoachOverviewV2());
      return session.id;
    } finally {
      setIsCoachV2Booting(false);
    }
  };

  useEffect(() => {
    fetchAiStatus().then(setAiStatus);
    fetchSpeakingHistory(userProfile?.id).then(setSessionHistoryList);
  }, [userProfile?.id]);

  useEffect(() => {
    if (!isAuthenticated || !userProfile?.id) {
      setCoachMissionV2(null);
      setCoachOverviewV2(null);
      setCoachSessionV2Id(null);
      return;
    }
    void openCoachV2Session(false, activeTopic);
  }, [isAuthenticated, userProfile?.id]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = localStorage.getItem('ecu_speaking_prefs');
      if (raw) {
        const p = JSON.parse(raw);
        if (p.levelMode === 'auto' || p.levelMode === 'manual') setLevelMode(p.levelMode);
        if (p.persona === 'friendly' || p.persona === 'examiner' || p.persona === 'business') setPersona(p.persona);
        if (p.correctionStrictness === 'gentle' || p.correctionStrictness === 'detailed') {
          setCorrectionStrictness(p.correctionStrictness);
        }
        if (p.replyLength === 'short' || p.replyLength === 'detailed') setReplyLength(p.replyLength);
        if (typeof p.autoTts === 'boolean') setAutoTts(p.autoTts);
        if (typeof p.autoTranslate === 'boolean') setAutoTranslate(p.autoTranslate);
        if (typeof p.autoCallLoop === 'boolean') setAutoCallLoop(p.autoCallLoop);
        if (typeof p.autoSendVoice === 'boolean') setAutoSendVoice(p.autoSendVoice);
      }
    } catch { }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    localStorage.setItem(
      'ecu_speaking_prefs',
      JSON.stringify({
        levelMode,
        persona,
        correctionStrictness,
        replyLength,
        autoTts,
        autoTranslate,
        autoCallLoop,
        autoSendVoice
      })
    );
  }, [levelMode, persona, correctionStrictness, replyLength, autoTts, autoTranslate, autoCallLoop, autoSendVoice]);

  useEffect(() => {
    setAccent(preferredAccent);
    setSpeechRate(preferredSpeechRate);
    setTutorLevel(targetLevel);
  }, [preferredAccent, preferredSpeechRate, targetLevel]);

  // Voice Call Timer
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (callActive) {
      timer = setInterval(() => setCallDuration((p) => p + 1), 1000);
    } else {
      setCallDuration(0);
    }
    return () => clearInterval(timer);
  }, [callActive]);

  useEffect(() => {
    if (inSession && interfaceMode === 'interactive_chat' && chatBottomRef.current) {
      chatBottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, interfaceMode, inSession]);

  useEffect(() => {
    if (!showSummaryModal) return;
    const frame = window.requestAnimationFrame(() => {
      summaryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [showSummaryModal]);

  // Web Audio Mic Volume Metering for Voice Orb
  const stopAudioMeter = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioStreamRef.current) {
      audioStreamRef.current.getTracks().forEach((t) => t.stop());
      audioStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      try {
        audioCtxRef.current.close();
      } catch { }
      audioCtxRef.current = null;
    }
    setMicLevel(0);
  };

  const startAudioMeter = async () => {
    stopAudioMeter();
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = stream;
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      const tick = () => {
        if (!audioStreamRef.current) return;
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        const avg = sum / data.length;
        const normalized = Math.min(1, avg / 65);
        setMicLevel((prev) => prev * 0.55 + normalized * 0.45);
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      // Safe fallback to CSS breathing animation if stream busy/denied
    }
  };

  useEffect(() => {
    return () => {
      stopAudioMeter();
      stopSpeaking();
    };
  }, []);

  const formatTimer = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${rem.toString().padStart(2, '0')}`;
  };

  const clearSilenceTimer = () => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  };

  const speakTutor = (text: string, onPlaybackStart?: () => void) => {
    return speakEnglish(text, accent, speechRate, {
      neuralVoice: neuralVoiceRef.current,
      onStart: onPlaybackStart
    });
  };

  const enterScenario = (
    topic: SpeakingTopic,
    mode: InterfaceMode,
    options?: { skipPreviousCompletion?: boolean }
  ) => {
    stopSpeaking();
    stopAudioMeter();
    setActiveTopicId(topic.id);
    setClientSessionId(`speaking-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
    setInterfaceMode(mode);
    setTaskState(mode === 'voice_call' ? 'active' : 'pre_task');
    setSupportLevel(0);
    setShowTaskSupport(false);
    setRepairDraft('');
    setRepairScore(null);
    setMobilePanel('chat');
    setMessages([
      {
        id: 'initial-' + Date.now(),
        sender: 'assistant',
        text: topic.starterQuestion,
        textVi: topic.starterQuestionVi,
        suggestedResponses: topic.sampleResponses,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
    setLatestEvaluation(null);
    setTurnEvaluations([]);
    setLatestCoachTurnId(null);
    setLastRepairXp(0);
    setTurnError(null);
    retryTurnRef.current = null;
    setDetectedCefr('');
    setAdaptedTargetCefr('');
    setShowSummaryModal(false);
    setCompletedAggregateEvaluation(null);
    setCoachOutcome(null);
    setShowVoiceCoachDrawer(false);
    setShowVoiceHistory(false);
    setShowVoiceQuickType(false);
    setShowCallHints(false);
    setShadowResult(null);
    setShadowTranscript('');
    setShowTranslateAssist(false);
    setAssistResult(null);
    setViDraft('');
    setInSession(true);

    if (isAuthenticated && !options?.skipPreviousCompletion) {
      const previousSessionId = coachSessionV2Id;
      void (async () => {
        if (previousSessionId) await completeCoachSessionV2(previousSessionId);
        await openCoachV2Session(true, topic);
      })();
    }

    if (mode === 'voice_call') {
      setTimeout(() => {
        setCallActive(true);
        callActiveRef.current = true;
        setVoiceStatus(neuralVoiceRef.current === 'browser' ? 'speaking' : 'thinking');
        speakTutor(topic.starterQuestion, () => {
          if (callActiveRef.current) setVoiceStatus('speaking');
        }).then(() => {
          if (!callActiveRef.current) return;
          setVoiceStatus('idle');
          if (autoCallLoopRef.current) {
            setTimeout(() => {
              if (callActiveRef.current) startListeningInCallRef.current();
            }, 350);
          }
        });
      }, 150);
    }
  };

  const handleFinishSession = async (startNewSession: boolean = false) => {
    if (isFinishingSession) return;
    setIsFinishingSession(true);
    try {
      endVoiceCall();
      if (coachSessionV2Id) {
        const completed = await completeCoachSessionV2(coachSessionV2Id);
        if (!startNewSession && completed?.aggregateEvaluation) {
          setCompletedAggregateEvaluation(completed.aggregateEvaluation);
        }
        if (!startNewSession && completed?.aggregateEvaluation?.outcome) {
          setCoachOutcome(completed.aggregateEvaluation.outcome);
        }
        if (!completed) {
          showToast(
            globalLang === 'vi'
              ? 'Buổi học vẫn hiển thị, nhưng chưa đồng bộ được lên tài khoản.'
              : 'The session is shown locally, but could not be synced to your account.',
            'warning'
          );
        }
        setCoachSessionV2Id(null);
      }
      if (scoredTurnEvaluations.length > 0) {
        const avg = Math.round(
          scoredTurnEvaluations.reduce((s, e) => s + e.overallScore, 0) / scoredTurnEvaluations.length
        );
        const lastCefr = scoredTurnEvaluations[scoredTurnEvaluations.length - 1]?.cefrLevel || 'B1';
        const savedSession = await saveSpeakingSession({
          userId: userProfile?.id,
          topicId: activeTopic.id,
          topicTitle: globalLang === 'vi' ? activeTopic.titleVi : activeTopic.titleEn,
          turnsCount: turnEvaluations.length,
          avgScore: avg,
          cefrLevel: lastCefr
        });
        if (!savedSession && isAuthenticated) {
          showToast(
            globalLang === 'vi'
              ? 'Chưa lưu được bản ghi buổi học. Bạn vẫn có thể tải ghi chú.'
              : 'The session record was not saved. You can still export your notes.',
            'warning'
          );
        }
        fetchSpeakingHistory(userProfile?.id).then(setSessionHistoryList);
      }
      const refreshedOverview = await fetchCoachOverviewV2();
      if (refreshedOverview) setCoachOverviewV2(refreshedOverview);
      if (startNewSession) {
        enterScenario(activeTopic, interfaceMode, { skipPreviousCompletion: true });
      } else {
        setTaskState('summary');
        setShowSummaryModal(true);
      }
    } finally {
      setIsFinishingSession(false);
    }
  };

  const handleApplyCustomTopic = (e: React.FormEvent, mode: InterfaceMode = 'voice_call') => {
    e.preventDefault();
    if (!customScenarioTitle.trim()) return;
    const prompt =
      customStarterPrompt.trim() ||
      `Hey! Let's jump right into "${customScenarioTitle.trim()}". Go ahead whenever you're ready!`;
    const created: SpeakingTopic = {
      id: 'custom',
      titleEn: customScenarioTitle.trim(),
      titleVi: customScenarioTitle.trim(),
      categoryEn: 'Custom Roleplay',
      categoryVi: 'Tình huống tự chọn',
      roleEn: 'You & Tutor · Custom Scenario',
      roleVi: 'Bạn & Trợ giảng · Nhập vai tự do',
      starterQuestion: prompt,
      starterQuestionVi: `Hãy bắt đầu nói chuyện về "${customScenarioTitle.trim()}".`,
      missionsVi: [
        'Mở đầu tự nhiên đúng bối cảnh đã chọn',
        'Trả lời hoặc đặt câu hỏi qua lại với người đối thoại',
        'Hoàn thành ít nhất 3 lượt đối thoại'
      ],
      missionsEn: [
        'Open naturally in your chosen scenario',
        'Exchange at least 3 conversational turns',
        'Apply feedback to refine one sentence'
      ],
      sampleResponses: [
        "Hi! Thanks for talking with me today—I'd like to start with my main point.",
        'To begin with, how should we get started?',
        'Sure! Let me share a quick real example.'
      ],
      targetWords: []
    };
    setCustomTopic(created);
    setShowCustomForm(false);
    enterScenario(created, mode);
  };

  const startVoiceCall = () => {
    setTaskState('active');
    setShowTaskSupport(false);
    setCallActive(true);
    callActiveRef.current = true;
    setVoiceStatus(neuralVoiceRef.current === 'browser' ? 'speaking' : 'thinking');
    const latestList = messagesRef.current;
    const starterText = latestList[latestList.length - 1]?.text || activeTopic.starterQuestion;
    speakTutor(starterText, () => {
      if (callActiveRef.current) setVoiceStatus('speaking');
    }).then(() => {
      if (!callActiveRef.current) return;
      setVoiceStatus('idle');
      if (autoCallLoopRef.current) {
        setTimeout(() => {
          if (callActiveRef.current) startListeningInCallRef.current();
        }, 350);
      }
    });
  };

  const endVoiceCall = () => {
    callActiveRef.current = false;
    clearSilenceTimer();
    stopSpeaking();
    stopAudioMeter();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch { }
    }
    setCallActive(false);
    setVoiceStatus('idle');
    setIsRecording(false);
    setInterimTranscript('');
  };

  const switchInterfaceMode = (mode: InterfaceMode, startVoiceImmediately = false) => {
    if (mode === 'interactive_chat') {
      // Leaving the live room must release the microphone and stop playback.
      // This keeps the two practice routes independent and prevents a hidden
      // voice call from continuing while the learner is reviewing text.
      endVoiceCall();
      setInterfaceMode('interactive_chat');
      setMobilePanel('chat');
      return;
    }

    setInterfaceMode('voice_call');
    setMobilePanel('chat');
    if (startVoiceImmediately && !callActiveRef.current) {
      window.setTimeout(() => startVoiceCall(), 0);
    }
  };

  const startListeningInCall = () => {
    if (!isSpeechRecognitionSupported()) {
      showToast(
        globalLang === 'vi'
          ? 'Trình duyệt chưa hỗ trợ thu âm trực tiếp. Bạn hãy mở trên Google Chrome hoặc Microsoft Edge.'
          : 'Browser speech recognition is not supported. Please use Chrome or Edge.',
        'warning'
      );
      return;
    }

    // Immediate barge-in: stop the current response if active
    clearSilenceTimer();
    stopSpeaking();
    setVoiceStatus('listening');
    setIsRecording(true);
    setInterimTranscript('');
    transcriptConfidenceRef.current = 0;
    startAudioMeter();
    audioCaptureRef.current = startVoiceAudioCapture(audioStreamRef.current);

    let buffer = '';
    let liveInterim = '';

    const scheduleSilenceSend = () => {
      clearSilenceTimer();
      if (!autoCallLoopRef.current) return;
      silenceTimerRef.current = setTimeout(() => {
        if ((buffer + ' ' + liveInterim).trim() && recognitionRef.current) {
          try {
            recognitionRef.current.stop();
          } catch { }
        }
      }, silenceMsRef.current);
    };

    const recognizer = createSpeechRecognizer(
      (finalChunk) => {
        buffer = `${buffer} ${finalChunk}`.trim();
        liveInterim = '';
        setInterimTranscript(buffer);
        scheduleSilenceSend();
      },
      async () => {
        clearSilenceTimer();
        stopAudioMeter();
        if (audioCaptureRef.current) {
          await audioCaptureRef.current.stop().catch(() => null);
          audioCaptureRef.current = null;
        }
        setVoiceStatus('idle');
        setIsRecording(false);
      },
      async () => {
        clearSilenceTimer();
        const capturedAudio = audioCaptureRef.current
          ? await audioCaptureRef.current.stop().catch(() => null)
          : null;
        audioCaptureRef.current = null;
        stopAudioMeter();
        setIsRecording(false);
        const fullSpoken = `${buffer} ${liveInterim}`.trim();
        if (fullSpoken || (capturedAudio && capturedAudio.audioBase64)) {
          handleUserSpokenInput(fullSpoken, capturedAudio, transcriptConfidenceRef.current);
        } else {
          setVoiceStatus('idle');
        }
      },
      accent,
      {
        continuous: true,
        onInterim: (interim) => {
          liveInterim = interim;
          const combined = `${buffer} ${interim}`.trim();
          setInterimTranscript(combined);
          if (combined) {
            scheduleSilenceSend();
          }
        },
        onConfidence: (confidence) => {
          transcriptConfidenceRef.current = confidence;
        }
      }
    );

    if (recognizer) {
      recognitionRef.current = recognizer;
      try {
        recognizer.start();
      } catch { }
    }
  };

  startListeningInCallRef.current = startListeningInCall;

  const stopListeningInCall = () => {
    clearSilenceTimer();
    stopAudioMeter();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch { }
    }
  };

  // Interactive 1-Tap Orb Action
  const handleOrbTap = () => {
    if (!callActive) {
      startVoiceCall();
      return;
    }
    if (voiceStatus === 'speaking') {
      // Barge-in! Interrupt the current response and listen
      startListeningInCall();
      return;
    }
    if (isRecording || voiceStatus === 'listening') {
      stopListeningInCall();
      return;
    }
    if (voiceStatus === 'idle') {
      startListeningInCall();
    }
  };

  const handleUserSpokenInput = async (
    text: string,
    capturedAudio?: CapturedVoiceAudio | null,
    transcriptConfidence: number = 0
  ) => {
    if (isEvaluating || isFinishingSession) return;
    setTaskState('active');
    setShowTaskSupport(false);
    setIsRecording(false);
    setInterimTranscript('');
    setVoiceStatus('thinking');

    if (!recordGuestSpeakingTurn()) {
      setVoiceStatus('idle');
      return;
    }

    if (capturedAudio?.audioUrl) {
      setLatestUserAudioUrl(capturedAudio.audioUrl);
    }

    const spokenText = text.trim() || (globalLang === 'vi' ? '(Đoạn ghi âm giọng nói)' : '(Voice recording)');
    const userMsg: ChatMessage = {
      id: 'user-' + Date.now(),
      sender: 'user',
      text: spokenText,
      audioUrl: capturedAudio?.audioUrl,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    const nextHistory = [...messagesRef.current, userMsg];
    messagesRef.current = nextHistory;
    setMessages(nextHistory);

    await processAiTutorResponse(text.trim(), nextHistory, true, capturedAudio, transcriptConfidence);
  };

  const handleSendText = async (textToSend?: string) => {
    const text = (textToSend || inputVal).trim();
    if (!text || isEvaluating || isFinishingSession) return;

    setTaskState('active');
    setShowTaskSupport(false);

    if (!recordGuestSpeakingTurn()) return;

    const userMsg: ChatMessage = {
      id: 'user-' + Date.now(),
      sender: 'user',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    const nextHistory = [...messagesRef.current, userMsg];
    messagesRef.current = nextHistory;
    setMessages(nextHistory);
    setInputVal('');

    await processAiTutorResponse(text, nextHistory, interfaceMode === 'voice_call');
  };

  const processAiTutorResponse = async (
    userText: string,
    conversationHistory: ChatMessage[],
    isFromCall: boolean = false,
    capturedAudio?: CapturedVoiceAudio | null,
    transcriptConfidence: number = 0
  ) => {
    setIsEvaluating(true);
    setTurnError(null);
    setShadowResult(null);
    setShadowTranscript('');
    retryTurnRef.current = { userText, conversationHistory, isFromCall, capturedAudio, transcriptConfidence };
    let evaluation: SpeakingEvaluationResult | null = null;
    let coachV2Result: any = null;

    const userTurnCount = conversationHistory.filter((m) => m.sender === 'user').length;

    try {
      if (isAuthenticated && coachSessionV2Id) {
        coachV2Result = await submitCoachTurnV2(coachSessionV2Id, {
          requestId: `coach-${clientSessionId}-${Math.max(0, userTurnCount - 1)}`,
          turnIndex: Math.max(0, userTurnCount - 1),
          transcript: userText,
          inputMode: capturedAudio ? 'voice' : 'text',
          lang: globalLang,
          userLevel: levelMode === 'auto' ? 'auto' : tutorLevel,
          levelMode,
          previousDetectedCefr: detectedCefr,
          teachingMode,
          taskType: coachMissionV2?.taskType || 'guided_scenario',
          scenario: coachMissionV2?.scenario || activeTopic.starterQuestion,
          communicationGoals: coachMissionV2?.communicationGoals?.length
            ? coachMissionV2.communicationGoals
            : activeTopic.missionsEn,
          successCriteria: coachMissionV2?.successCriteria?.length
            ? coachMissionV2.successCriteria
            : activeTopic.missionsEn,
          supportPolicy: coachMissionV2?.supportPolicy || [
            'repeat the question',
            'give one keyword',
            'show a sentence frame',
            'show a model answer'
          ],
          transcriptConfidence,
          persona,
          supportLevel,
          taskState,
          correctionStrictness,
          replyLength,
          audioBase64: capturedAudio?.audioBase64,
          audioMimeType: capturedAudio?.audioMimeType,
          durationSeconds: capturedAudio?.durationSeconds
        });
        if (coachV2Result?.evaluation) {
          evaluation = coachV2Result.evaluation as SpeakingEvaluationResult;
          setLatestCoachTurnId(coachV2Result.turnId || null);
        }
      }
      if (!evaluation) {
        evaluation = await evaluateSpeakingWithAI({
          userId: userProfile?.id,
          transcript: userText,
          topicTitle: activeTopic.titleEn,
          starterQuestion: activeTopic.starterQuestion,
          targetWords: activeTopic.targetWords,
          history: conversationHistory.map((m) => ({ sender: m.sender, text: m.text })),
          turnIndex: Math.max(0, userTurnCount - 1),
          lang: globalLang,
          userLevel: levelMode === 'auto' ? 'auto' : tutorLevel,
          levelMode,
          previousDetectedCefr: detectedCefr,
          teachingMode,
          taskType: coachMissionV2?.taskType || 'guided_scenario',
          scenario: coachMissionV2?.scenario || activeTopic.starterQuestion,
          communicationGoals: coachMissionV2?.communicationGoals?.length
            ? coachMissionV2.communicationGoals
            : activeTopic.missionsEn,
          successCriteria: coachMissionV2?.successCriteria?.length
            ? coachMissionV2.successCriteria
            : activeTopic.missionsEn,
          supportPolicy: coachMissionV2?.supportPolicy || [
            'repeat the question',
            'give one keyword',
            'show a sentence frame',
            'show a model answer'
          ],
          inputMode: capturedAudio ? 'voice' : 'text',
          transcriptConfidence,
          persona,
          correctionStrictness,
          replyLength,
          audioBase64: capturedAudio?.audioBase64,
          audioMimeType: capturedAudio?.audioMimeType,
          durationSeconds: capturedAudio?.durationSeconds
        });
      }
      if (!evaluation) {
        throw new Error('Speaking evaluation returned no result');
      }
      evaluation = ensureSpeakingLearningAction(evaluation, {
        transcript: userText,
        targetWords: activeTopic.targetWords,
        transcriptConfidence
      });
      setLatestEvaluation(evaluation);
      setTurnEvaluations((prev) => [...prev, evaluation!]);
      setRepairDraft(evaluation.correctedSentence || evaluation.diagnosedMistakes?.[0]?.correction || '');
      setRepairScore(null);
      setTaskState(evaluation.evaluationStatus === 'uncertain' ? 'support' : evaluation.diagnosedMistakes?.length ? 'repair' : 'active');

      // Update user message with real Gemini audio transcript & WPM if recorded
      if (evaluation.heardTranscript || evaluation.speechTelemetry?.wpm) {
        const lastUserIdx = conversationHistory.findLastIndex((m) => m.sender === 'user');
        if (lastUserIdx >= 0) {
          setMessages((prev) =>
            prev.map((m, i) =>
              i === lastUserIdx
                ? {
                  ...m,
                  text: evaluation?.heardTranscript && !userText ? evaluation.heardTranscript : m.text,
                  wpm: evaluation?.speechTelemetry?.wpm || m.wpm
                }
                : m
            )
          );
        }
      }

      const nextDetected = evaluation.detectedCefr || evaluation.cefrLevel;
      if (nextDetected) {
        if (evaluation.levelStatus === 'level_up' && detectedCefr && nextDetected !== detectedCefr) {
          showToast(
            globalLang === 'vi'
              ? `Nâng trình độ! Hệ thống ghi nhận bạn vừa tiến lên ${nextDetected} và đang điều chỉnh nhịp nói phù hợp.`
              : `Level up! Your latest result reached ${nextDetected}; the next prompts will adapt to your progress.`,
            'success'
          );
        }
        setDetectedCefr(nextDetected);
      }
      if (evaluation.adaptedTargetCefr) {
        setAdaptedTargetCefr(evaluation.adaptedTargetCefr);
      }
      if (coachV2Result?.xpAwarded > 0) {
        addXp(coachV2Result.xpAwarded, globalLang === 'vi' ? 'Hoàn thành lượt luyện nói' : 'Completed speaking turn');
      } else if (!coachV2Result && evaluation.appliedMastery && evaluation.appliedMastery.bonusXp > 0) {
        addXp(evaluation.appliedMastery.bonusXp, evaluation.appliedMastery.praise);
      }

      if (!isAuthenticated) {
        addXp(
          capturedAudio ? 25 : 20,
          capturedAudio
            ? (globalLang === 'vi' ? 'Hoàn thành lượt luyện nói bằng micro' : 'Completed a speaking turn by microphone')
            : (globalLang === 'vi' ? 'Hoàn thành lượt luyện nói bằng chữ' : 'Completed a typed speaking turn')
        );
      }

      if (evaluation && Array.isArray(evaluation.diagnosedMistakes) && evaluation.diagnosedMistakes.length > 0) {
        if (!coachV2Result) {
          for (const m of evaluation.diagnosedMistakes) {
            await recordMistake({
              userId: userProfile?.id,
              category: m.category === 'spelling' ? 'vocabulary' : 'grammar',
              topicId: activeTopic.id,
              topicTitle: globalLang === 'vi' ? activeTopic.titleVi : activeTopic.titleEn,
              questionText: userText,
              wrongAnswer: m.original,
              correctAnswer: m.correction,
              quickRule: m.reason,
              similarExample: evaluation.levelUpVersion?.sentence || evaluation.nativeUpgrade,
              source: 'speaking',
              skill: m.category === 'word_choice' || m.category === 'preposition' ? 'vocabulary' : 'grammar',
              severity: 'medium',
              confidence: evaluation.confidence
            });
          }
        }
        refreshDeficitCount();
      }
      retryTurnRef.current = null;
    } catch (err) {
      console.error('Failed to evaluate speaking:', err);
      setTurnError(
        globalLang === 'vi'
          ? 'Chưa thể hoàn tất phân tích lượt này. Nội dung của bạn vẫn được giữ lại — hãy thử lại.'
          : 'This turn could not be analysed. Your message is still here — try again.'
      );
      setVoiceStatus('idle');
      return;
    } finally {
      setIsEvaluating(false);
    }

    const responseText =
      coachV2Result?.assistantText || evaluation?.aiReplyText || "Oh really? Tell me a bit more about that—I'm curious!";
    const responseVi =
      evaluation?.aiReplyTextVi || 'Ồ thật sao? Kể mình nghe thêm chút đi!';

    // Persist the evidence for this turn independently from the summary. The
    // summary is useful for a dashboard; the turn record is what lets the
    // learner replay feedback and lets analytics distinguish AI from fallback.
    if (!coachV2Result) {
      void saveSpeakingTurn({
        userId: userProfile?.id,
        clientSessionId,
        turnIndex: Math.max(0, userTurnCount - 1),
        transcript: userText,
        assistantText: responseText,
        correctedSentence: evaluation?.correctedSentence,
        evaluation,
        engineMode: evaluation?.engineMode || 'unavailable',
        provider: evaluation?.provider || 'unavailable'
      });
    }

    const newId = 'tutor-' + Date.now();
    const tutorMsg: ChatMessage = {
      id: newId,
      sender: 'assistant',
      text: responseText,
      textVi: responseVi,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      detectedCefr: evaluation?.detectedCefr || evaluation?.cefrLevel,
      adaptedTargetCefr: evaluation?.adaptedTargetCefr,
      correctedSentence: evaluation?.correctedSentence,
      corrections:
        evaluation && evaluation.diagnosedMistakes.length > 0
          ? evaluation.diagnosedMistakes.map((m) => ({
            original: m.original,
            improved: m.correction,
            category: m.category,
            explanationVi: m.reason
          }))
          : undefined,
      levelUpVersion: evaluation?.levelUpVersion,
      expandedPhrases: evaluation?.expandedPhrases,
      tieredSuggestions: evaluation?.tieredSuggestions,
      nextLearningAction: evaluation?.nextLearningAction,
      suggestedResponses:
        evaluation?.suggestedResponses && evaluation.suggestedResponses.length > 0
          ? evaluation.suggestedResponses
          : activeTopic.sampleResponses
    };

    setMessages((prev) => {
      const updated = [...prev, tutorMsg];
      messagesRef.current = updated;
      return updated;
    });

    // Text-first chat should stay quiet by default. Automatic speech is
    // reserved for the explicit voice-call mode or an intentional voice turn.
    if (isFromCall || (autoTts && interfaceMode === 'voice_call')) {
      if (isFromCall) {
        setVoiceStatus(neuralVoiceRef.current === 'browser' ? 'speaking' : 'thinking');
      }
      speakTutor(responseText, () => {
        setVoiceStatus('speaking');
      }).then(() => {
        setVoiceStatus('idle');
        if (isFromCall && callActiveRef.current && autoCallLoopRef.current) {
          setTimeout(() => {
            if (callActiveRef.current) startListeningInCallRef.current();
          }, 350);
        }
      });
    } else {
      setVoiceStatus('idle');
    }
  };

  const handleRetryTurn = () => {
    const pending = retryTurnRef.current;
    if (!pending || isEvaluating) return;
    void processAiTutorResponse(
      pending.userText,
      pending.conversationHistory,
      pending.isFromCall,
      pending.capturedAudio,
      pending.transcriptConfidence
    );
  };

  // Chat Mode: Hold/Toggle Mic
  const handleToggleVoiceChat = () => {
    if (!isSpeechRecognitionSupported()) {
      showToast(
        globalLang === 'vi'
          ? 'Trình duyệt chưa hỗ trợ thu âm trực tiếp. Bạn vẫn có thể gõ tiếng Anh hoặc dùng Chrome/Edge.'
          : 'Speech recognition not supported here. Type or use Chrome/Edge.',
        'warning'
      );
      return;
    }

    if (isRecording) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch { }
      }
      setIsRecording(false);
      return;
    }

    stopSpeaking();
    let captured = '';
    setInterimTranscript('');
    transcriptConfidenceRef.current = 0;
    audioCaptureRef.current = startVoiceAudioCapture(null);
    const recognizer = createSpeechRecognizer(
      (chunk) => {
        captured = `${captured} ${chunk}`.trim();
        setInterimTranscript(captured);
      },
      async () => {
        if (audioCaptureRef.current) {
          await audioCaptureRef.current.stop().catch(() => null);
          audioCaptureRef.current = null;
        }
        setIsRecording(false);
      },
      async () => {
        setIsRecording(false);
        const capturedAudio = audioCaptureRef.current
          ? await audioCaptureRef.current.stop().catch(() => null)
          : null;
        audioCaptureRef.current = null;
        const finalSpoken = captured.trim();
        setInterimTranscript('');
        if (finalSpoken || (capturedAudio && capturedAudio.audioBase64)) {
          if (autoSendVoiceRef.current || !finalSpoken) {
            if (capturedAudio?.audioUrl) setLatestUserAudioUrl(capturedAudio.audioUrl);
            const displayTxt = finalSpoken || (globalLang === 'vi' ? '(Đoạn ghi âm giọng nói)' : '(Voice recording)');
            if (recordGuestSpeakingTurn()) {
              const userMsg: ChatMessage = {
                id: 'user-' + Date.now(),
                sender: 'user',
                text: displayTxt,
                audioUrl: capturedAudio?.audioUrl,
                timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              };
              const nextHist = [...messagesRef.current, userMsg];
              messagesRef.current = nextHist;
              setMessages(nextHist);
              processAiTutorResponse(finalSpoken, nextHist, false, capturedAudio, transcriptConfidenceRef.current);
            }
          } else {
            if (capturedAudio?.audioUrl) setLatestUserAudioUrl(capturedAudio.audioUrl);
            setInputVal((prev) => (prev ? `${prev} ${finalSpoken}` : finalSpoken));
          }
        }
      },
      accent,
      {
        continuous: true,
        onInterim: (interim) => setInterimTranscript(`${captured} ${interim}`.trim()),
        onConfidence: (confidence) => {
          transcriptConfidenceRef.current = confidence;
        }
      }
    );

    if (recognizer) {
      recognitionRef.current = recognizer;
      try {
        recognizer.start();
        setIsRecording(true);
      } catch { }
    }
  };

  const handleFetchTranslateAssist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!viDraft.trim() || isLoadingAssist) return;
    setIsLoadingAssist(true);
    try {
      const res = await requestTranslateAssist({
        vietnameseText: viDraft.trim(),
        topicTitle: activeTopic.titleEn,
        userLevel: tutorLevel
      });
      setAssistResult(res);
    } finally {
      setIsLoadingAssist(false);
    }
  };

  const handleStartShadowing = (customTarget?: string) => {
    const targetPhrase =
      customTarget ||
      latestEvaluation?.levelUpVersion?.sentence ||
      latestEvaluation?.nativeUpgrade;
    if (!targetPhrase) return;
    if (!isSpeechRecognitionSupported()) {
      showToast(
        globalLang === 'vi'
          ? 'Trình duyệt này chưa hỗ trợ đọc kiểm âm trực tiếp. Bạn hãy mở bằng Chrome hoặc Edge.'
          : 'Speech recognition requires Chrome or Edge.',
        'warning'
      );
      return;
    }

    if (isShadowing && shadowRecRef.current) {
      try {
        shadowRecRef.current.stop();
      } catch { }
      setIsShadowing(false);
      return;
    }

    let captured = '';
    setShadowTargetText(targetPhrase);
    setShadowTranscript('');
    setShadowResult(null);

    const rec = createSpeechRecognizer(
      (chunk) => {
        captured = `${captured} ${chunk}`.trim();
        setShadowTranscript(captured);
      },
      () => setIsShadowing(false),
      () => {
        setIsShadowing(false);
        if (captured.trim() && targetPhrase) {
          const match = computeShadowingMatch(targetPhrase, captured);
          setShadowResult(match);
          if (match.percent >= 70) {
            if (!isAuthenticated) {
              addXp(30, globalLang === 'vi' ? 'Hoàn thành bài nói lại' : 'Completed speaking repair');
            } else if (coachSessionV2Id && latestCoachTurnId) {
              void submitCoachRepairV2(coachSessionV2Id, {
                turnId: latestCoachTurnId,
                targetSentence: targetPhrase,
                submittedText: captured
              }).then((repair) => {
                if (!repair) return;
                setRepairScore(repair.score);
                setLastRepairXp(repair.xpAwarded || 0);
                if (repair.passed) {
                  setTaskState('active');
                  setShowTaskSupport(false);
                  const buildTransferAction = (pattern: string) => ({
                    type: 'transfer',
                    title: 'Use the pattern in a new situation',
                    titleVi: 'Dùng mẫu trong tình huống mới',
                    instruction: `Now use "${pattern}" in one new sentence about a different real situation.`,
                    instructionVi: `Bây giờ hãy dùng "${pattern}" trong một câu mới về một tình huống thật khác.`,
                    sentenceFrame: `Keep "${pattern}", but change the situation.`,
                    targetPattern: pattern,
                    successCriteria: ['new situation', 'same target pattern', 'one complete sentence'],
                    successCriteriaVi: ['tình huống mới', 'giữ đúng mẫu mục tiêu', 'một câu hoàn chỉnh'],
                    supportHint: 'Change the person, place, time, or result—not the target pattern.',
                    supportHintVi: 'Đổi người, nơi, thời gian hoặc kết quả — không đổi mẫu mục tiêu.',
                    reason: 'You repaired the pattern; transfer is the evidence that it is becoming usable.',
                    reasonVi: 'Bạn đã sửa đúng mẫu; chuyển sang ngữ cảnh mới là bằng chứng mẫu đó bắt đầu dùng được.'
                  });
                  setLatestEvaluation((previous) => {
                    if (!previous) return previous;
                    const pattern = previous.nextLearningAction?.targetPattern || 'the corrected pattern';
                    return {
                      ...previous,
                      nextLearningAction: buildTransferAction(pattern)
                    };
                  });
                  setMessages((previous) => previous.map((message, index) => {
                    if (index !== previous.length - 1 || message.sender !== 'assistant' || !message.nextLearningAction) {
                      return message;
                    }
                    const pattern = message.nextLearningAction.targetPattern || 'the corrected pattern';
                    return { ...message, nextLearningAction: buildTransferAction(pattern) };
                  }));
                }
                if (repair.xpAwarded > 0) {
                  addXp(repair.xpAwarded, globalLang === 'vi' ? 'Hoàn thành bài sửa' : 'Completed repair');
                }
                showToast(
                  repair.passed
                    ? (globalLang === 'vi' ? `Đã sửa đạt ${repair.score}% · +${repair.xpAwarded} XP` : `Repair passed at ${repair.score}% · +${repair.xpAwarded} XP`)
                    : (globalLang === 'vi' ? `Bài sửa đạt ${repair.score}%, hãy thử lại một lần nữa.` : `Repair scored ${repair.score}%; try it once more.`),
                  repair.passed ? 'success' : 'info'
                );
              });
            }
          }
        }
      },
      accent,
      {
        continuous: false,
        onInterim: (interim) => setShadowTranscript(`${captured} ${interim}`.trim())
      }
    );

    if (rec) {
      shadowRecRef.current = rec;
      try {
        rec.start();
        setIsShadowing(true);
      } catch { }
    }
  };

  const toggleTranslation = (id: string) => {
    setRevealedTranslations((prev) => ({
      ...prev,
      [id]: !(prev[id] ?? autoTranslate)
    }));
  };

  const handleSaveMistakeToSrs = async (word: string, rule: string, example: string) => {
    if (!isAuthenticated || !userProfile?.id) {
      showToast(
        globalLang === 'vi' ? 'Đăng nhập để lưu lỗi này vào bộ ôn tập.' : 'Sign in to save this item to your review deck.',
        'info'
      );
      openAuthModal('login');
      return;
    }
    if (savingSrsKey === word) return;

    setSavingSrsKey(word);
    try {
      const result = await createQuickSrsCard({
        userId: userProfile.id,
        word,
        topic: globalLang === 'vi' ? activeTopic.titleVi : activeTopic.titleEn,
        quickRule: rule,
        example,
        source: 'speaking_coach'
      });
      if (!result) {
        showToast(
          globalLang === 'vi' ? 'Chưa thể lưu thẻ ôn tập. Hãy thử lại.' : 'The review card could not be saved. Try again.',
          'warning'
        );
        return;
      }
      setSavedMistakeIds((prev) => ({ ...prev, [word]: true }));
      if (Number(result.xpEarned) > 0) {
        addXp(Number(result.xpEarned), globalLang === 'vi' ? 'Tạo thẻ từ phòng luyện nói' : 'Speaking review card');
      }
      showToast(
        Number(result.xpEarned) > 0
          ? (globalLang === 'vi' ? 'Đã lưu vào ôn tập và cộng 5 XP.' : 'Saved to review and awarded 5 XP.')
          : (globalLang === 'vi' ? 'Thẻ này đã có trong bộ ôn tập.' : 'This card is already in your review deck.'),
        'success'
      );
    } catch {
      showToast(
        globalLang === 'vi' ? 'Có lỗi khi lưu thẻ ôn tập.' : 'There was a problem saving the review card.',
        'warning'
      );
    } finally {
      setSavingSrsKey(null);
    }
  };

  const handleRedoLastTurn = () => {
    const lastUserIdx = messages.findLastIndex((m) => m.sender === 'user');
    if (lastUserIdx === -1) return;
    const removedText = messages[lastUserIdx].text;
    const nextMessages = messages.slice(0, lastUserIdx);
    messagesRef.current = nextMessages;
    setMessages(nextMessages);
    setTurnError(null);
    retryTurnRef.current = null;
    setTurnEvaluations((prev) => {
      const next = prev.slice(0, -1);
      setLatestEvaluation(next.length > 0 ? next[next.length - 1] : null);
      return next;
    });
    setInputVal(removedText);
    setShadowResult(null);
    setShadowTranscript('');
  };

  const renderInteractiveText = (text: string) => {
    if (!text) return null;
    return text.split(/(\s+)/).map((part, idx) => {
      if (!part || /^\s+$/.test(part)) return part;
      const clean = part.replace(/^[^a-zA-Z]+|[^a-zA-Z]+$/g, '');
      if (clean.length < 2) return <React.Fragment key={idx}>{part}</React.Fragment>;
      return (
        <button
          key={idx}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            openDictionary(clean.toLowerCase());
          }}
          title={globalLang === 'vi' ? `Tra từ "${clean}"` : `Look up "${clean}"`}
          className="inline text-left hover:underline hover:text-accent-600 dark:hover:text-accent-400 decoration-accent-500/50 underline-offset-2 cursor-pointer transition-colors"
        >
          {part}
        </button>
      );
    });
  };

  const latestTutorMessage = messages.findLast((m) => m.sender === 'assistant');
  const lastUserMsgId = messages.findLast((m) => m.sender === 'user')?.id;
  const userMsgTexts = messages.filter((m) => m.sender === 'user').map((m) => m.text);
  const userTurns = userMsgTexts.length;
  const missionsList = globalLang === 'vi' ? activeTopic.missionsVi : activeTopic.missionsEn;
  const missionDoneStates = missionsList.map((_, idx) =>
    evaluateMissionDone(activeTopic.id, idx, userMsgTexts, activeTopic.targetWords)
  );
  const completedMissionsCount = missionDoneStates.filter(Boolean).length;
  const coachCriteria = coachMissionV2?.successCriteria || [];
  const coachCriteriaStates = coachCriteria.map((criterion) =>
    evaluateCoachCriterion(
      criterion,
      userMsgTexts,
      turnEvaluations,
      coachMissionV2?.targetWords || [],
      lastRepairXp > 0 || (shadowResult?.percent || 0) >= 70
    )
  );
  const completedCoachCriteria = coachCriteriaStates.filter(Boolean).length;
  const scoredTurnEvaluations = turnEvaluations.filter((evaluation) => evaluation.scoringAvailable !== false);

  const avgScores =
    scoredTurnEvaluations.length > 0
      ? {
        overall: Math.round(scoredTurnEvaluations.reduce((s, e) => s + e.overallScore, 0) / scoredTurnEvaluations.length),
        fluency: Math.round(scoredTurnEvaluations.reduce((s, e) => s + e.fluencyScore, 0) / scoredTurnEvaluations.length),
        grammar: Math.round(scoredTurnEvaluations.reduce((s, e) => s + e.grammarScore, 0) / scoredTurnEvaluations.length),
        vocab: Math.round(scoredTurnEvaluations.reduce((s, e) => s + e.vocabularyScore, 0) / scoredTurnEvaluations.length),
        cefr: scoredTurnEvaluations[scoredTurnEvaluations.length - 1]?.cefrLevel || 'B1'
      }
      : null;

  const localPronunciationScores = scoredTurnEvaluations
    .map((evaluation) => evaluation.audioPronunciationAnalysis?.pronunciationScore)
    .filter((score): score is number => typeof score === 'number');

  const summaryScores = avgScores || (completedAggregateEvaluation && completedAggregateEvaluation.turns > 0)
    ? {
      overall: avgScores?.overall ?? completedAggregateEvaluation?.overall ?? 0,
      fluency: avgScores?.fluency ?? completedAggregateEvaluation?.fluency ?? 0,
      grammar: avgScores?.grammar ?? completedAggregateEvaluation?.grammar ?? 0,
      vocab: avgScores?.vocab ?? completedAggregateEvaluation?.vocabulary ?? 0,
      pronunciation: completedAggregateEvaluation?.pronunciation ?? (
        localPronunciationScores.length > 0
          ? Math.round(
            localPronunciationScores.reduce((sum, score) => sum + score, 0) / localPronunciationScores.length
          )
          : '—'
      ),
      cefr: avgScores?.cefr || detectedCefr || tutorLevel || 'B1'
    }
    : null;

  const micSupported = isSpeechRecognitionSupported();
  const liveSpellPreview = quickLocalLanguageCheck(inputVal);
  const livePreviewIsSpellingOnly = liveSpellPreview.issues.every((issue) => issue.category === 'spelling');
  const hasCoachFeedback =
    Boolean(latestEvaluation?.levelUpVersion?.sentence) ||
    Boolean(latestEvaluation?.correctedSentence) ||
    Boolean(latestEvaluation?.nativeUpgrade) ||
    Boolean(latestEvaluation?.diagnosedMistakes && latestEvaluation.diagnosedMistakes.length > 0);

  const renderSummaryModalBody = () => {
    if (!summaryScores) {
      return (
        <div className="rounded-2xl border border-editorial-sand dark:border-editorial-sandDark bg-editorial-creamSoft dark:bg-editorial-darkSoft px-4 py-3 space-y-1.5">
          <div className="text-sm font-bold text-editorial-ink dark:text-white">
            {globalLang === 'vi' ? 'Chưa đủ dữ liệu để chấm điểm' : 'Not enough data to score this session'}
          </div>
          <p className="text-xs leading-relaxed text-editorial-inkMuted dark:text-slate-300">
            {globalLang === 'vi'
              ? 'Phiên đã được kết thúc. Hãy hoàn thành ít nhất một lượt nói để nhận điểm tổng, CEFR và phân tích 4 tiêu chí.'
              : 'The session is closed. Complete at least one speaking turn to receive an overall score, CEFR level and a four-pillar report.'}
          </p>
        </div>
      );
    }

    const firstCefr = scoredTurnEvaluations[0]?.detectedCefr || scoredTurnEvaluations[0]?.cefrLevel || summaryScores.cefr;
    const finalCefr =
      scoredTurnEvaluations[scoredTurnEvaluations.length - 1]?.detectedCefr ||
      scoredTurnEvaluations[scoredTurnEvaluations.length - 1]?.cefrLevel ||
      summaryScores.cefr;
    const latestIelts = scoredTurnEvaluations[scoredTurnEvaluations.length - 1]?.estimatedIeltsBand || '6.0';
    const totalFixes = turnEvaluations.reduce((s, e) => s + (e.diagnosedMistakes?.length || 0), 0);
    const topUpgrade =
      scoredTurnEvaluations[scoredTurnEvaluations.length - 1]?.levelUpVersion?.sentence ||
      scoredTurnEvaluations[scoredTurnEvaluations.length - 1]?.nativeUpgrade;
    const focusAdvice = scoredTurnEvaluations[scoredTurnEvaluations.length - 1]?.coachingFocus;
    const takeawayLessonId = latestEvaluation?.grammarTakeaway?.roadmapLessonId;

    return (
      <div className="space-y-4">
        {coachOutcome && coachOutcome.total > 0 && (
          <div className={`rounded-2xl border px-3.5 py-3 space-y-2 ${coachOutcome.status === 'met'
            ? 'border-growth-500/35 bg-growth-50/70 dark:bg-growth-500/10'
            : 'border-accent-500/25 bg-accent-50/70 dark:bg-accent-500/10'
            }`}>
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <div className="text-[10px] uppercase tracking-[0.14em] font-bold text-editorial-inkMuted">
                  {globalLang === 'vi' ? 'Đầu ra đã ghi nhận' : 'Recorded session outcome'}
                </div>
                <div className="mt-1 text-sm font-bold text-editorial-ink dark:text-white">
                  {coachOutcome.status === 'met'
                    ? (globalLang === 'vi' ? 'Bạn đã hoàn thành mục tiêu buổi này.' : 'You met the goal for this session.')
                    : (globalLang === 'vi' ? 'Buổi học đã lưu; còn một điểm để luyện tiếp.' : 'The session is saved; one point is ready for another try.')}
                </div>
              </div>
              <span className="rounded-xl bg-white/80 dark:bg-editorial-dark px-2.5 py-1.5 text-xs font-bold text-accent-700 dark:text-accent-300">
                {coachOutcome.metCount}/{coachOutcome.total} {globalLang === 'vi' ? 'tiêu chí' : 'criteria'}
              </span>
            </div>
            <div className="space-y-1.5">
              {coachOutcome.criteria.map((criterion, index) => (
                <div key={`${criterion.criterion}-${index}`} className="flex items-start justify-between gap-3 text-[11px]">
                  <span className={criterion.met ? 'text-growth-700 dark:text-growth-300 font-semibold' : 'text-editorial-inkMuted dark:text-slate-300'}>
                    {criterion.criterion}
                  </span>
                  <span className={`shrink-0 font-bold ${criterion.met ? 'text-growth-700 dark:text-growth-300' : 'text-accent-700 dark:text-accent-300'}`}>
                    {criterion.met ? (globalLang === 'vi' ? 'Đạt' : 'Met') : (globalLang === 'vi' ? 'Luyện tiếp' : 'Next')}
                  </span>
                </div>
              ))}
            </div>
            {coachOutcome.nextAction && coachOutcome.status !== 'met' && (
              <div className="border-t border-editorial-sand/70 dark:border-editorial-sandDark pt-2 text-[11px] text-editorial-inkMuted dark:text-slate-300">
                <span className="font-bold text-editorial-ink dark:text-white">{globalLang === 'vi' ? 'Bước kế:' : 'Next step:'}</span>{' '}
                {globalLang === 'vi' ? (coachOutcome.nextActionVi || coachOutcome.nextAction) : coachOutcome.nextAction}
              </div>
            )}
          </div>
        )}
        <div className="rounded-2xl border border-growth-500/30 bg-growth-50/70 dark:bg-growth-500/10 px-4 py-3 flex items-center justify-between gap-4">
          <div>
            <div className="text-[10px] uppercase tracking-[0.14em] font-bold text-growth-700 dark:text-growth-300">
              {globalLang === 'vi' ? 'Kết quả phiên luyện' : 'Session result'}
            </div>
            <div className="mt-1 text-xs text-editorial-inkMuted dark:text-slate-300">
              {globalLang === 'vi' ? 'Điểm trung bình từ các lượt đã được chấm.' : 'Average across the turns that were scored.'}
            </div>
          </div>
          <div className="shrink-0 text-right">
            <div className="font-heading text-3xl font-extrabold text-growth-700 dark:text-growth-300">{summaryScores.overall}</div>
            <div className="text-[10px] font-bold text-growth-700/80 dark:text-growth-300/80">/100</div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-7 gap-2.5 text-center">
          <div className="p-3 rounded-xl bg-editorial-cream dark:bg-editorial-dark">
            <div className="text-[11px] text-editorial-inkMuted">{globalLang === 'vi' ? 'Lượt nói' : 'Turns'}</div>
            <div className="font-heading text-lg font-bold">{turnEvaluations.length || completedAggregateEvaluation?.turns || 0}</div>
          </div>
          <div className="p-3 rounded-xl bg-editorial-cream dark:bg-editorial-dark">
            <div className="text-[11px] text-editorial-inkMuted">{globalLang === 'vi' ? 'Hành trình' : 'Journey'}</div>
            <div className="font-heading text-lg font-bold text-growth-600">
              {firstCefr === finalCefr ? finalCefr : `${firstCefr}→${finalCefr}`}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-editorial-cream dark:bg-editorial-dark">
            <div className="text-[11px] text-editorial-inkMuted">IELTS Band</div>
            <div className="font-heading text-lg font-bold text-accent-600">~{latestIelts}</div>
          </div>
          <div className="p-3 rounded-xl bg-editorial-cream dark:bg-editorial-dark">
            <div className="text-[11px] text-editorial-inkMuted">{globalLang === 'vi' ? 'Trôi chảy' : 'Fluency'}</div>
            <div className="font-heading text-lg font-bold">{summaryScores.fluency}</div>
          </div>
          <div className="p-3 rounded-xl bg-editorial-cream dark:bg-editorial-dark">
            <div className="text-[11px] text-editorial-inkMuted">{globalLang === 'vi' ? 'Ngữ pháp' : 'Grammar'}</div>
            <div className="font-heading text-lg font-bold">{summaryScores.grammar}</div>
          </div>
          <div className="p-3 rounded-xl bg-editorial-cream dark:bg-editorial-dark">
            <div className="text-[11px] text-editorial-inkMuted">{globalLang === 'vi' ? 'Từ vựng' : 'Vocabulary'}</div>
            <div className="font-heading text-lg font-bold">{summaryScores.vocab}</div>
          </div>
          <div className="p-3 rounded-xl bg-editorial-cream dark:bg-editorial-dark">
            <div className="text-[11px] text-editorial-inkMuted">{globalLang === 'vi' ? 'Phát âm' : 'Pronunciation'}</div>
            <div className="font-heading text-lg font-bold">{summaryScores.pronunciation}</div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-accent-50/70 dark:bg-accent-500/10 border border-accent-500/25 space-y-1">
            <div className="font-bold text-accent-700 dark:text-accent-300">
              {globalLang === 'vi'
                ? `Điểm ưu tiên buổi tới (${totalFixes} lỗi đã ghi nhận)`
                : `Next Session Focus (${totalFixes} fixes logged)`}
            </div>
            <p className="text-editorial-inkMuted dark:text-slate-300">
              {focusAdvice ||
                (globalLang === 'vi'
                  ? 'Tiếp tục mở rộng câu bằng mệnh đề quan hệ và kiểm tra lỗi lặp trong Error Vault.'
                  : 'Keep extending answers with relative clauses and review recurring slips in Error Vault.')}
            </p>
          </div>
          {topUpgrade && (
            <div className="p-3 rounded-xl bg-growth-50/70 dark:bg-growth-500/10 border border-growth-500/25 space-y-1">
              <div className="font-bold text-growth-700 dark:text-growth-300">
                {globalLang === 'vi' ? 'Cách diễn đạt tự nhiên hơn' : 'More natural phrasing'}
              </div>
              <p className="italic text-editorial-ink dark:text-white">"{topUpgrade}"</p>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-editorial-creamSoft dark:bg-editorial-darkSoft p-3.5 space-y-2.5">
          <div>
            <div className="font-bold text-editorial-ink dark:text-white">
              {globalLang === 'vi' ? 'Bước tiếp theo đã sẵn sàng' : 'Your next step is ready'}
            </div>
            <p className="text-[11px] text-editorial-inkMuted dark:text-slate-300 mt-0.5">
              {globalLang === 'vi'
                ? 'Chọn một hành động để biến phản hồi của buổi nói thành tiến bộ có thể theo dõi.'
                : 'Turn this session feedback into a concrete, trackable learning action.'}
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {totalFixes > 0 && (
              <button
                type="button"
                onClick={() => {
                  setShowSummaryModal(false);
                  openErrorVault();
                }}
                className="text-left rounded-lg border border-pitfall-500/30 bg-pitfall-50/70 dark:bg-pitfall-500/10 px-3 py-2 hover:border-pitfall-500 transition-colors"
              >
                <span className="block text-[11px] font-bold text-pitfall-700 dark:text-pitfall-300">
                  {globalLang === 'vi' ? 'Mở kho lỗi sai' : 'Open Error Vault'}
                </span>
                <span className="block text-[10px] text-editorial-inkMuted mt-0.5">
                  {globalLang === 'vi' ? `${totalFixes} lỗi cần xử lý` : `${totalFixes} fixes to review`}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setShowSummaryModal(false);
                openMicroWorkout('speaking-summary');
              }}
              className="text-left rounded-lg border border-growth-500/30 bg-growth-50/70 dark:bg-growth-500/10 px-3 py-2 hover:border-growth-500 transition-colors"
            >
              <span className="block text-[11px] font-bold text-growth-700 dark:text-growth-300">
                {globalLang === 'vi' ? 'Luyện 5 phút ngay' : 'Start a 5-minute drill'}
              </span>
              <span className="block text-[10px] text-editorial-inkMuted mt-0.5">
                {globalLang === 'vi' ? 'Ôn đúng điểm yếu vừa phát hiện' : 'Practice the weakness just detected'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setShowSummaryModal(false);
                setActiveTab('flashcards');
              }}
              className="text-left rounded-lg border border-accent-500/30 bg-accent-50/70 dark:bg-accent-500/10 px-3 py-2 hover:border-accent-500 transition-colors"
            >
              <span className="block text-[11px] font-bold text-accent-700 dark:text-accent-300">
                {globalLang === 'vi' ? 'Ôn bộ thẻ nhớ' : 'Review flashcards'}
              </span>
              <span className="block text-[10px] text-editorial-inkMuted mt-0.5">
                {globalLang === 'vi' ? 'Củng cố từ và lỗi đã lưu' : 'Reinforce saved words and fixes'}
              </span>
            </button>
            {takeawayLessonId && (
              <button
                type="button"
                onClick={() => {
                  setShowSummaryModal(false);
                  jumpToGrammarLesson(takeawayLessonId);
                }}
                className="text-left rounded-lg border border-editorial-sand dark:border-editorial-sandDark bg-white dark:bg-editorial-dark px-3 py-2 hover:border-accent-500 transition-colors"
              >
                <span className="block text-[11px] font-bold text-editorial-ink dark:text-white">
                  {globalLang === 'vi' ? 'Ôn lại cấu trúc ngữ pháp' : 'Revisit the grammar structure'}
                </span>
                <span className="block text-[10px] text-editorial-inkMuted mt-0.5">
                  {latestEvaluation?.grammarTakeaway?.roadmapTopicHint || (globalLang === 'vi' ? 'Mở bài học liên quan' : 'Open the linked lesson')}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderTutorOptionsDrawer = () => {
    if (!showCoachOptions) return null;
    return (
      <div className="rounded-2xl bg-editorial-creamSoft dark:bg-editorial-darkSoft border border-editorial-sand/80 dark:border-editorial-sandDark p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs shadow-editorial">
        <div className="space-y-2">
          <label className="font-bold text-editorial-ink dark:text-white block">
            {globalLang === 'vi' ? 'Cách đặt trình độ' : 'Level setting'}
          </label>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              onClick={() => setLevelMode('auto')}
              className={`py-2 px-2 rounded-xl border font-semibold transition-colors ${levelMode === 'auto'
                ? 'bg-accent-500 text-white border-transparent'
                : 'bg-editorial-cream dark:bg-editorial-dark border-editorial-sand dark:border-editorial-sandDark text-editorial-inkMuted'
                }`}
            >
              {globalLang === 'vi' ? 'Tự đo & Thích ứng' : 'Auto-Adapt'}
            </button>
            <div className="grid grid-cols-3 gap-1">
              {(['A2', 'B1-B2', 'C1'] as const).map((lv) => (
                <button
                  key={lv}
                  onClick={() => {
                    setLevelMode('manual');
                    setTutorLevel(lv);
                  }}
                  className={`py-2 rounded-xl border font-semibold text-[11px] transition-colors ${levelMode === 'manual' && tutorLevel === lv
                    ? 'bg-editorial-ink text-white dark:bg-white dark:text-editorial-ink border-transparent'
                    : 'bg-editorial-cream dark:bg-editorial-dark border-editorial-sand dark:border-editorial-sandDark text-editorial-inkMuted'
                    }`}
                >
                  {lv}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <label className="font-bold text-editorial-ink dark:text-white block">
            {globalLang === 'vi' ? 'Phong cách trợ giảng' : 'Tutor style'}
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { id: 'friendly' as const, vi: '1:1 Thân thiện', en: 'Warm Tutor' },
              { id: 'examiner' as const, vi: 'IELTS', en: 'IELTS' },
              { id: 'business' as const, vi: 'Công sở', en: 'Work' }
            ].map((p) => (
              <button
                key={p.id}
                onClick={() => setPersona(p.id)}
                className={`py-2 px-1.5 rounded-xl border font-semibold transition-colors ${persona === p.id
                  ? 'bg-editorial-ink text-white dark:bg-white dark:text-editorial-ink border-transparent'
                  : 'bg-editorial-cream dark:bg-editorial-dark border-editorial-sand dark:border-editorial-sandDark text-editorial-inkMuted'
                  }`}
              >
                {globalLang === 'vi' ? p.vi : p.en}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <label className="font-bold text-editorial-ink dark:text-white block">
            {globalLang === 'vi' ? 'Giọng & Tốc độ' : 'Voice & Speed'}
          </label>
          <div className="flex gap-1.5">
            <button
              onClick={() => setAccent(accent === 'en-US' ? 'en-GB' : 'en-US')}
              className="flex-1 py-2 px-2 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-editorial-cream dark:bg-editorial-dark font-semibold"
            >
              {accent === 'en-US' ? (globalLang === 'vi' ? 'Mỹ (US)' : 'US English') : (globalLang === 'vi' ? 'Anh (UK)' : 'UK English')}
            </button>
            <button
              onClick={() => setSpeechRate((r) => (r < 0.85 ? 0.95 : r < 1.0 ? 1.1 : 0.75))}
              className="flex-1 py-2 px-2 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-editorial-cream dark:bg-editorial-dark font-semibold"
            >
              {speechRate < 0.85 ? '0.75x' : speechRate > 1.0 ? '1.1x' : '0.95x'}
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <label className="font-bold text-editorial-ink dark:text-white block">
            {globalLang === 'vi' ? 'Chấm lỗi & Dịch' : 'Grading & Subtitles'}
          </label>
          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={() => setCorrectionStrictness((c) => (c === 'gentle' ? 'detailed' : 'gentle'))}
              className="px-3 py-2 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-editorial-cream dark:bg-editorial-dark font-semibold"
            >
              {correctionStrictness === 'detailed' ? (globalLang === 'vi' ? 'Chấm kỹ lỗi' : 'Detailed Fixes') : (globalLang === 'vi' ? 'Nhẹ nhàng' : 'Gentle')}
            </button>
            <button
              onClick={() => setAutoTranslate((v) => !v)}
              className={`px-3 py-2 rounded-xl border font-semibold ${autoTranslate
                ? 'bg-growth-50 text-growth-600 border-growth-500/30'
                : 'bg-editorial-cream border-editorial-sand text-editorial-inkMuted'
                }`}
            >
              {autoTranslate ? (globalLang === 'vi' ? 'Kèm dịch' : 'Subtitles') : (globalLang === 'vi' ? 'Chỉ EN' : 'EN Only')}
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderSessionHistoryDrawer = () => {
    if (!showSessionHistoryDrawer || sessionHistoryList.length === 0) return null;
    return (
      <div className="rounded-2xl bg-editorial-creamSoft dark:bg-editorial-darkSoft border border-editorial-sand/80 dark:border-editorial-sandDark p-4 space-y-2.5 text-xs shadow-editorial">
        <div className="flex items-center justify-between font-bold text-editorial-ink dark:text-white">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-accent-500" />
            <span>{globalLang === 'vi' ? 'Các buổi học gần đây' : 'Recent Sessions'}</span>
          </span>
          <button type="button" onClick={() => setShowSessionHistoryDrawer(false)} className="text-editorial-inkMuted hover:text-editorial-ink">Đóng</button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {sessionHistoryList.slice(0, 4).map((s, idx) => (
            <div key={idx} className="p-2.5 rounded-2xl bg-editorial-cream/70 dark:bg-editorial-dark border border-editorial-sand/70 dark:border-editorial-sandDark space-y-0.5">
              <div className="font-bold text-editorial-ink dark:text-white truncate">{s.topicTitle}</div>
              <div className="flex items-center justify-between text-editorial-inkMuted">
                <span>{s.turnsCount} {globalLang === 'vi' ? 'lượt' : 'turns'} · CEFR {s.cefrLevel}</span>
                <span className="font-bold text-growth-600">{s.avgScore}/100</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const knownTopic = SPEAKING_TOPICS.find((topic) => topic.id === s.topicId);
                  const topic: SpeakingTopic = knownTopic || {
                    ...FREE_TALK_TOPIC,
                    id: s.topicId || 'history-replay',
                    titleEn: s.topicTitle,
                    titleVi: s.topicTitle,
                    categoryEn: 'Previous practice',
                    categoryVi: 'Buổi luyện trước',
                    starterQuestion: `Let's revisit ${s.topicTitle}. What would you say differently this time?`,
                    starterQuestionVi: `Mình cùng luyện lại chủ đề ${s.topicTitle} nhé. Lần này bạn sẽ diễn đạt khác đi như thế nào?`
                  };
                  setShowSessionHistoryDrawer(false);
                  enterScenario(topic, interfaceMode === 'voice_call' ? 'interactive_chat' : interfaceMode);
                }}
                className="mt-1 text-[10px] font-bold text-accent-600 hover:underline"
              >
                {globalLang === 'vi' ? 'Luyện lại chủ đề này' : 'Practice this topic again'}
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const switchTeachingMode = (mode: 'free_tutor' | 'placement_check' | 'ielts_coach' | 'pronunciation_drill') => {
    setTeachingMode(mode);
    if (mode === 'ielts_coach') {
      setPersona('examiner');
    } else if (persona === 'examiner' && mode === 'free_tutor') {
      setPersona('friendly');
    }
    const modeStarters: Record<typeof mode, { en: string; vi: string }> = {
      free_tutor: {
        en: FREE_TALK_TOPIC.starterQuestion,
        vi: FREE_TALK_TOPIC.starterQuestionVi
      },
      placement_check: {
        en: "Great! Let's run a relaxed 4-turn CEFR & IELTS level check. First: tell me a bit about your daily routine or what you usually do on weekends.",
        vi: 'Tuyệt! Mình sẽ kiểm tra nhanh trình độ CEFR & IELTS của bạn qua 4 lượt nói tự nhiên. Lượt 1: Hãy kể qua về một ngày bình thường hoặc cuối tuần của bạn nhé!'
      },
      ielts_coach: {
        en: "Welcome to your IELTS Speaking coaching session. Let's start with Part 1: Where are you living right now, and what do you enjoy most about your neighborhood?",
        vi: 'Chào mừng bạn đến buổi luyện IELTS Speaking! Mình bắt đầu Part 1 nhé: Hiện tại bạn đang sống ở đâu và điều gì ở khu đó khiến bạn thích nhất?'
      },
      pronunciation_drill: {
        en: "Awesome—let's sharpen your pronunciation, word stress, and natural rhythm! Say two or three sentences about something you really enjoy, and I'll analyze your actual audio.",
        vi: 'Rất tốt — buổi này mình tập trung soi phát âm IPA, trọng âm và âm cuối! Hãy nói 2–3 câu về một sở thích của bạn để mình nghe và phân tích trực tiếp audio nhé.'
      }
    };
    const chosen = modeStarters[mode];
    stopSpeaking();
    setTaskState(callActive ? 'active' : 'pre_task');
    setSupportLevel(0);
    setShowTaskSupport(false);
    setRepairDraft('');
    setRepairScore(null);
    setLatestEvaluation(null);
    setTurnEvaluations([]);
    setDetectedCefr('');
    setAdaptedTargetCefr('');
    setLatestUserAudioUrl('');
    setLastRepairXp(0);
    setTurnError(null);
    retryTurnRef.current = null;
    const resetMsg: ChatMessage = {
      id: 'initial-' + Date.now(),
      sender: 'assistant',
      text: chosen.en,
      textVi: chosen.vi,
      suggestedResponses: FREE_TALK_TOPIC.sampleResponses,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    messagesRef.current = [resetMsg];
    setMessages([resetMsg]);
    if (callActive) {
      speakTutor(chosen.en, () => setVoiceStatus('speaking')).then(() => {
        setVoiceStatus('idle');
        if (callActiveRef.current && autoCallLoopRef.current) startListeningInCallRef.current();
      });
    }
    if (isAuthenticated) {
      const previousSessionId = coachSessionV2Id;
      void (async () => {
        if (previousSessionId) await completeCoachSessionV2(previousSessionId);
        await openCoachV2Session(true, activeTopic, mode);
      })();
    }
  };

  const handleExportStudySheet = () => {
    const sections: string[] = [
      `# ECU — English Club of UTT Speaking Study Sheet (${teachingMode})`,
      summaryScores
        ? `- Turns: ${turnEvaluations.length || completedAggregateEvaluation?.turns || 0} | CEFR: ${summaryScores.cefr} | Avg: ${summaryScores.overall}/100 (Fluency ${summaryScores.fluency}, Grammar ${summaryScores.grammar}, Lexical ${summaryScores.vocab})`
        : '',
      '',
      '## 1. Conversation Transcript',
      ...messages.map((m) => `**[${m.timestamp || '--:--'}] ${m.sender === 'assistant' ? 'ECU' : 'You'}:** ${m.text}`),
      '',
      '## 2. Corrections & Natural Phrasing'
    ];
    turnEvaluations.forEach((ev, idx) => {
      sections.push(`### Turn ${idx + 1} (${ev.detectedCefr || ev.cefrLevel})`);
      if (ev.correctedSentence) sections.push(`- **Corrected:** ${ev.correctedSentence}`);
      if (ev.levelUpVersion?.sentence) sections.push(`- **Level Up (${ev.levelUpVersion.targetBand}):** ${ev.levelUpVersion.sentence}`);
      if (ev.diagnosedMistakes?.length) {
        ev.diagnosedMistakes.forEach((m) => sections.push(`  - Fix: \`${m.original}\` -> \`${m.correction}\` (${m.reason})`));
      }
      if (ev.expandedPhrases?.length) {
        ev.expandedPhrases.forEach((p) => sections.push(`  - Vocab [${p.cefr}]: **${p.phrase}** — ${p.meaning}`));
      }
    });
    const blob = new Blob([sections.filter((s) => s !== undefined).join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ecu-speaking-notes-${teachingMode}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const renderTeachingModeBar = () => {
    const modes = [
      {
        id: 'free_tutor' as const,
        vi: 'Hội thoại tự do',
        en: 'Open Practice',
        detailVi: 'Nói tự nhiên, nhận một điểm sửa sau mỗi lượt.',
        detailEn: 'Speak naturally and receive one focused repair after each turn.'
      },
      {
        id: 'placement_check' as const,
        vi: 'Kiểm tra trình độ · 4 lượt',
        en: 'Level Check · 4 turns',
        detailVi: 'Đo khả năng hiện tại qua bốn lượt có chủ đích.',
        detailEn: 'Estimate your current ability through four purposeful turns.'
      },
      {
        id: 'ielts_coach' as const,
        vi: 'Luyện IELTS',
        en: 'IELTS Practice',
        detailVi: 'Luyện trả lời theo tiêu chí Fluency, Grammar và Vocabulary.',
        detailEn: 'Practise against Fluency, Grammar, and Vocabulary criteria.'
      },
      {
        id: 'pronunciation_drill' as const,
        vi: 'Phát âm & IPA',
        en: 'Pronunciation & IPA',
        detailVi: 'Tập trung vào âm, trọng âm và nhịp câu.',
        detailEn: 'Focus on sounds, stress, and sentence rhythm.'
      }
    ] as const;
    const activeMode = modes.find((mode) => mode.id === teachingMode) || modes[0];

    return (
      <section className="border-b border-editorial-sand/80 dark:border-editorial-sandDark">
        <div className="flex flex-col gap-2 pb-3 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
          <div className="min-w-0">
            <div className="ecu-kicker">{globalLang === 'vi' ? 'MỤC TIÊU LUYỆN' : 'PRACTICE FOCUS'}</div>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-editorial-inkMuted dark:text-slate-300">
              {globalLang === 'vi' ? activeMode.detailVi : activeMode.detailEn}
            </p>
          </div>
          <span className="shrink-0 text-[11px] font-semibold text-editorial-inkMuted">
            {turnEvaluations.length} {globalLang === 'vi' ? 'lượt đã phân tích' : 'turns reviewed'}
          </span>
        </div>
        <div role="tablist" aria-label={globalLang === 'vi' ? 'Cách luyện nói' : 'Speaking practice routes'} className="flex max-w-full gap-1 overflow-x-auto">
          {modes.map((mode) => (
            <button
              key={mode.id}
              type="button"
              role="tab"
              aria-selected={teachingMode === mode.id}
              onClick={() => switchTeachingMode(mode.id)}
              className={`shrink-0 border-b-2 px-3 py-2 text-xs font-bold transition-all ${
                teachingMode === mode.id
                  ? 'border-accent-600 text-accent-700 dark:border-accent-300 dark:text-accent-300'
                  : 'border-transparent text-editorial-inkMuted hover:border-editorial-sand hover:text-editorial-ink dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {globalLang === 'vi' ? mode.vi : mode.en}
            </button>
          ))}
        </div>
      </section>
    );
  };

  const renderInterfaceModeChooser = () => {
    const routes: Array<{
      id: InterfaceMode;
      titleVi: string;
      titleEn: string;
      detailVi: string;
      detailEn: string;
      metaVi: string;
      metaEn: string;
    }> = [
      {
        id: 'voice_call',
        titleVi: 'Phản xạ bằng giọng',
        titleEn: 'Live voice reflex',
        detailVi: 'Nghe câu hỏi và trả lời liên tục bằng mic. Tập tốc độ, phát âm và sự tự tin.',
        detailEn: 'Listen and respond continuously with your mic. Build speed, pronunciation, and confidence.',
        metaVi: 'Mic · nghe và đáp liên tục',
        metaEn: 'Mic · listen and respond'
      },
      {
        id: 'interactive_chat',
        titleVi: 'Hội thoại & sửa câu',
        titleEn: 'Conversation & sentence repair',
        detailVi: 'Gõ hoặc ghi âm từng lượt. Xem lỗi, câu tự nhiên và bài sửa ngay sau câu trả lời.',
        detailEn: 'Type or record one turn at a time. Review errors, natural phrasing, and a repair step.',
        metaVi: 'Transcript · sửa câu · nói lại',
        metaEn: 'Transcript · repair · retry'
      }
    ];

    return (
      <section className="border border-editorial-sand/90 bg-white shadow-editorial dark:border-editorial-sandDark dark:bg-editorial-darkSoft">
        <div className="flex flex-col gap-3 border-b border-editorial-sand/80 px-4 py-4 dark:border-editorial-sandDark sm:flex-row sm:items-end sm:justify-between sm:px-5">
          <div className="min-w-0">
            <div className="ecu-kicker">{globalLang === 'vi' ? 'CHỌN CÁCH LUYỆN' : 'CHOOSE A PRACTICE ROOM'}</div>
            <h2 className="mt-1 font-heading text-base font-bold text-editorial-ink dark:text-white sm:text-lg">
              {globalLang === 'vi' ? 'Hai phòng luyện nói, hai mục tiêu rõ ràng' : 'Two speaking rooms, two clear goals'}
            </h2>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-editorial-inkMuted dark:text-slate-300">
              {globalLang === 'vi'
                ? 'Chọn cách luyện phù hợp với buổi học này. Bạn có thể đổi phòng bất cứ lúc nào mà không mất lịch sử.'
                : 'Choose the room that matches today’s goal. You can switch rooms without losing your session history.'}
            </p>
          </div>
          <span className="shrink-0 text-[11px] font-semibold text-editorial-inkMuted">
            {globalLang === 'vi'
              ? `Đang ở: ${interfaceMode === 'voice_call' ? 'Phản xạ bằng giọng' : 'Hội thoại & sửa câu'}`
              : `Current: ${interfaceMode === 'voice_call' ? 'Live voice reflex' : 'Conversation & repair'}`}
          </span>
        </div>

        <div className="grid gap-3 p-3 sm:grid-cols-2 sm:p-4">
          {routes.map((route) => {
            const isActive = interfaceMode === route.id;
            const isVoiceRoute = route.id === 'voice_call';
            const actionLabel = isActive
              ? isVoiceRoute && callActive
                ? globalLang === 'vi' ? 'Đang luyện' : 'In progress'
                : globalLang === 'vi' ? 'Đang mở' : 'Open'
              : globalLang === 'vi' ? 'Mở phòng' : 'Open room';

            return (
              <button
                key={route.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => switchInterfaceMode(route.id, isVoiceRoute)}
                className={`group flex min-h-[132px] flex-col justify-between rounded-xl border p-4 text-left transition-all ${isActive
                  ? 'border-accent-500 bg-accent-50/60 ring-1 ring-accent-500/20 dark:bg-accent-500/10'
                  : 'border-editorial-sand bg-editorial-cream/45 hover:border-accent-500/60 hover:bg-accent-50/30 dark:border-editorial-sandDark dark:bg-editorial-dark'
                  }`}
              >
                <div className="flex items-start gap-3">
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${isActive
                    ? 'bg-editorial-ink text-white dark:bg-white dark:text-editorial-ink'
                    : 'bg-editorial-cream text-accent-600 dark:bg-editorial-darkSoft dark:text-accent-300'
                    }`}>
                    {isVoiceRoute ? <Headphones className="h-4 w-4" /> : <MessageSquare className="h-4 w-4" />}
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-2 font-heading text-sm font-bold text-editorial-ink dark:text-white">
                      {globalLang === 'vi' ? route.titleVi : route.titleEn}
                      {isActive && <CheckCircle2 className="h-4 w-4 shrink-0 text-growth-600 dark:text-growth-400" />}
                    </span>
                    <span className="mt-1 block text-xs leading-relaxed text-editorial-inkMuted dark:text-slate-300">
                      {globalLang === 'vi' ? route.detailVi : route.detailEn}
                    </span>
                  </span>
                </div>
                <span className="mt-3 flex items-center justify-between gap-2 border-t border-editorial-sand/70 pt-2.5 text-[11px] font-semibold dark:border-editorial-sandDark">
                  <span className="text-editorial-inkMuted">{globalLang === 'vi' ? route.metaVi : route.metaEn}</span>
                  <span className={isActive ? 'text-accent-700 dark:text-accent-300' : 'text-editorial-inkMuted group-hover:text-accent-600'}>
                    {actionLabel}
                    {!isActive && <ArrowRight className="ml-1 inline h-3.5 w-3.5" />}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </section>
    );
  };

  const renderCoachMissionCard = () => {
    if (!isAuthenticated) return null;
    const coachStage = completedCoachCriteria > 0 && completedCoachCriteria === coachCriteria.length
      ? 4
      : lastRepairXp > 0
        ? 4
        : latestEvaluation
          ? 3
          : coachSessionV2Id
            ? 2
            : 1;
    const stageLabels = globalLang === 'vi'
      ? ['Mục tiêu', 'Luyện nói', 'Phân tích', 'Sửa & ghi nhớ']
      : ['Goal', 'Speak', 'Review', 'Repair & retain'];
    return (
      <div className="ecu-mission-card px-4 py-4 text-left">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[10px] uppercase tracking-[0.16em] font-bold text-accent-700 dark:text-accent-300">
              <span>{globalLang === 'vi' ? 'Mục tiêu buổi học' : 'Session objective'}</span>
              {isCoachV2Booting && <span className="normal-case tracking-normal font-medium text-editorial-inkMuted">· {globalLang === 'vi' ? 'đang tải' : 'loading'}</span>}
            </div>
            <h3 className="mt-1.5 font-heading text-base font-bold text-editorial-ink dark:text-white truncate">
              {coachMissionV2?.title || (globalLang === 'vi' ? 'Đang chuẩn bị mục tiêu…' : 'Preparing the session objective…')}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-editorial-inkMuted dark:text-slate-300 line-clamp-2 max-w-2xl">
              {coachMissionV2?.scenario || (globalLang === 'vi' ? 'Buổi học tập trung vào một kỹ năng và một bước tiến rõ ràng.' : 'This session focuses on one skill and one measurable next step.')}
            </p>
          </div>
          <span className="shrink-0 rounded-xl bg-white/80 dark:bg-editorial-dark px-2.5 py-1.5 text-[10px] font-bold text-accent-700 dark:text-accent-300 border border-accent-500/15 text-right">
            <span className="block text-[9px] uppercase tracking-wide text-editorial-inkMuted">{globalLang === 'vi' ? 'Bước' : 'Step'}</span>
            <span className="text-sm">{String(coachStage).padStart(2, '0')} / 04</span>
          </span>
        </div>
        {coachMissionV2 && (
          <>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="rounded-xl bg-white/75 dark:bg-editorial-dark/70 border border-white/80 dark:border-editorial-sandDark px-3 py-2">
                <div className="text-[9px] uppercase tracking-wide font-bold text-editorial-inkMuted">{globalLang === 'vi' ? 'Trọng tâm' : 'Focus'}</div>
                <div className="mt-0.5 text-xs font-bold text-editorial-ink dark:text-white truncate">{coachMissionV2.targetSkill}</div>
              </div>
              <div className="rounded-xl bg-white/75 dark:bg-editorial-dark/70 border border-white/80 dark:border-editorial-sandDark px-3 py-2">
                <div className="text-[9px] uppercase tracking-wide font-bold text-editorial-inkMuted">{globalLang === 'vi' ? 'Lỗi đang mở' : 'Open fixes'}</div>
                <div className="mt-0.5 text-xs font-bold text-pitfall-600 dark:text-pitfall-300">{coachOverviewV2?.unresolvedMistakes ?? 0}</div>
              </div>
              <div className="rounded-xl bg-white/75 dark:bg-editorial-dark/70 border border-white/80 dark:border-editorial-sandDark px-3 py-2">
                <div className="text-[9px] uppercase tracking-wide font-bold text-editorial-inkMuted">{globalLang === 'vi' ? 'Thẻ đến hạn' : 'Due cards'}</div>
                <div className="mt-0.5 text-xs font-bold text-streak-700 dark:text-streak-300">{coachOverviewV2?.dueCards ?? 0}</div>
              </div>
            </div>
            <div className="mt-3 rounded-xl bg-white/60 dark:bg-editorial-dark/55 border border-white/70 dark:border-editorial-sandDark px-3 py-2.5">
              <div className="flex items-center justify-between gap-3 text-[10px] font-bold text-editorial-inkMuted">
                <span>{globalLang === 'vi' ? 'Lộ trình lượt này' : 'This-turn flow'}</span>
                <span className="text-accent-700 dark:text-accent-300">{coachSessionV2Id ? (globalLang === 'vi' ? 'Đang luyện' : 'In progress') : (globalLang === 'vi' ? 'Sẵn sàng' : 'Ready')}</span>
              </div>
              <div className="mt-2 grid grid-cols-4 gap-1.5">
                {stageLabels.map((stage, index) => (
                  <div key={stage} className={`rounded-lg px-2 py-1.5 text-center border ${index + 1 <= coachStage ? 'bg-accent-500 text-white border-accent-500' : 'bg-white/70 dark:bg-editorial-dark border-editorial-sand/70 dark:border-editorial-sandDark text-editorial-inkMuted'}`}>
                    <div className="text-[9px] font-bold">{String(index + 1).padStart(2, '0')}</div>
                    <div className="mt-0.5 text-[9px] leading-tight font-semibold">{stage}</div>
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px]">
              <span className="text-editorial-inkMuted font-semibold">{globalLang === 'vi' ? 'Từ mục tiêu:' : 'Target language:'}</span>
              <span className="rounded-full bg-editorial-ink/5 dark:bg-white/10 px-2 py-1 font-semibold text-editorial-inkMuted dark:text-slate-300">
                {coachMissionV2.targetSkill}
              </span>
            {coachMissionV2.targetWords.slice(0, 3).map((word) => (
              <span key={word} className="rounded-full bg-growth-50 dark:bg-growth-500/15 px-2 py-1 font-semibold text-growth-700 dark:text-growth-300">
                {word}
              </span>
            ))}
            </div>
            {coachCriteria.length > 0 && (
              <div className="mt-3 rounded-xl bg-white/70 dark:bg-editorial-dark/60 border border-white/80 dark:border-editorial-sandDark px-3 py-2.5">
                <div className="flex items-center justify-between gap-2 text-[10px] font-bold text-editorial-inkMuted">
                  <span>{globalLang === 'vi' ? 'Tiêu chí đầu ra của buổi này' : 'Session outcome checklist'}</span>
                  <span className="text-accent-700 dark:text-accent-300">{completedCoachCriteria}/{coachCriteria.length}</span>
                </div>
                <div className="mt-2 space-y-1.5">
                  {coachCriteria.map((criterion, index) => (
                    <div key={`${criterion}-${index}`} className="flex items-start justify-between gap-2 text-[11px]">
                      <span className={coachCriteriaStates[index] ? 'text-growth-700 dark:text-growth-300 font-semibold' : 'text-editorial-inkMuted dark:text-slate-300'}>
                        {criterion}
                      </span>
                      <span className={`shrink-0 text-[10px] font-bold ${coachCriteriaStates[index] ? 'text-growth-700 dark:text-growth-300' : 'text-editorial-inkMuted'}`}>
                        {coachCriteriaStates[index]
                          ? (globalLang === 'vi' ? 'Đạt' : 'Met')
                          : (globalLang === 'vi' ? 'Cần thêm' : 'Next')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/70 dark:border-editorial-sandDark pt-3">
              <button
                type="button"
                onClick={openErrorVault}
                className="px-3 py-1.5 rounded-lg border border-editorial-sand dark:border-editorial-sandDark bg-white/80 dark:bg-editorial-dark text-[10px] font-bold text-editorial-ink dark:text-white hover:border-accent-500 transition-colors"
              >
                {globalLang === 'vi' ? 'Mở kho lỗi sai' : 'Open error vault'}
              </button>
              <button
                type="button"
                onClick={() => setShowCoachOptions((current) => !current)}
                className="px-3 py-1.5 rounded-lg bg-editorial-ink text-white dark:bg-white dark:text-editorial-ink text-[10px] font-bold transition-colors"
              >
                {globalLang === 'vi' ? 'Điều chỉnh mục tiêu' : 'Tune the goal'}
              </button>
            </div>
          </>
        )}
      </div>
    );
  };

  const renderSessionMetricStrip = () => {
    const sessionStage = lastRepairXp > 0 ? 4 : latestEvaluation ? 3 : coachSessionV2Id ? 2 : 1;
    const sessionStatus = callActive
      ? (globalLang === 'vi' ? 'Đang diễn ra' : 'Live session')
      : (globalLang === 'vi' ? 'Sẵn sàng bắt đầu' : 'Ready to begin');
    const latestScore = latestEvaluation && latestEvaluation.scoringAvailable !== false ? `${latestEvaluation.overallScore}/100` : '--';
    const focus = latestEvaluation?.coachingFocus || coachMissionV2?.targetSkill || 'speaking';

    return (
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-2.5" role="group" aria-label={globalLang === 'vi' ? 'Tóm tắt phiên luyện nói' : 'Speaking session summary'}>
        <div className="min-w-0 rounded-none border border-l-2 border-editorial-sand/80 bg-white/75 px-2.5 py-2.5 dark:border-editorial-sandDark dark:bg-editorial-darkSoft/80 sm:px-3.5 sm:py-3">
          <div className="text-[11px] sm:text-xs leading-snug uppercase tracking-[0.1em] sm:tracking-[0.12em] font-bold text-editorial-inkMuted">{globalLang === 'vi' ? 'Trạng thái' : 'Status'}</div>
          <div className="mt-1 text-sm sm:text-base leading-snug font-bold text-editorial-ink dark:text-white line-clamp-2">{sessionStatus}</div>
          <div className="mt-0.5 text-xs leading-snug text-editorial-inkMuted">{callActive ? formatTimer(callDuration) : `${String(sessionStage).padStart(2, '0')} / 04`}</div>
        </div>
        <div className="min-w-0 rounded-none border border-l-2 border-editorial-sand/80 bg-white/75 px-2.5 py-2.5 dark:border-editorial-sandDark dark:bg-editorial-darkSoft/80 sm:px-3.5 sm:py-3">
          <div className="text-[11px] sm:text-xs leading-snug uppercase tracking-[0.1em] sm:tracking-[0.12em] font-bold text-editorial-inkMuted">{globalLang === 'vi' ? 'Kết quả gần nhất' : 'Latest result'}</div>
          <div className="mt-1 text-sm sm:text-base leading-snug font-bold text-editorial-ink dark:text-white">{latestScore}</div>
          <div className="mt-0.5 text-xs leading-snug text-editorial-inkMuted">{turnEvaluations.length} {globalLang === 'vi' ? 'lượt phân tích' : 'turns reviewed'}</div>
        </div>
        <div className="min-w-0 rounded-none border border-l-2 border-editorial-sand/80 bg-white/75 px-2.5 py-2.5 dark:border-editorial-sandDark dark:bg-editorial-darkSoft/80 sm:px-3.5 sm:py-3">
          <div className="text-[11px] sm:text-xs leading-snug uppercase tracking-[0.1em] sm:tracking-[0.12em] font-bold text-editorial-inkMuted">{globalLang === 'vi' ? 'Điểm tập trung' : 'Current focus'}</div>
          <div className="mt-1 text-sm sm:text-base leading-snug font-bold text-editorial-ink dark:text-white line-clamp-2 break-words">{focus}</div>
          <div className="mt-0.5 text-xs leading-snug text-editorial-inkMuted">{globalLang === 'vi' ? 'Theo dõi trong buổi này' : 'Tracked this session'}</div>
        </div>
      </div>
    );
  };

  const handleTaskSupport = (level: number) => {
    const nextLevel = Math.max(0, Math.min(4, level));
    setSupportLevel(nextLevel);
    setTaskState('support');
    setShowTaskSupport(true);
  };

  const handleSubmitRepair = async () => {
    const targetSentence = latestEvaluation?.correctedSentence || latestEvaluation?.diagnosedMistakes?.[0]?.correction || '';
    const submittedText = repairDraft.trim();
    if (!targetSentence || !submittedText || isSubmittingRepair) return;

    setIsSubmittingRepair(true);
    try {
      let passed = false;
      let score = 0;
      let xpAwarded = 0;
      if (isAuthenticated && coachSessionV2Id && latestCoachTurnId) {
        const repair = await submitCoachRepairV2(coachSessionV2Id, {
          turnId: latestCoachTurnId,
          targetSentence,
          submittedText,
          attemptNumber: 1
        });
        if (!repair) {
          showToast(globalLang === 'vi' ? 'Chưa lưu được bài tự sửa. Hãy thử lại.' : 'The repair could not be saved. Try again.', 'warning');
          return;
        }
        passed = repair.passed;
        score = repair.score;
        xpAwarded = repair.xpAwarded || 0;
      } else {
        const localMatch = computeShadowingMatch(targetSentence, submittedText);
        score = localMatch.percent;
        passed = score >= 85;
      }

      setRepairScore(score);
      if (passed) {
        setTaskState('active');
        setShowTaskSupport(false);
        setLastRepairXp(xpAwarded);
        const pattern = latestEvaluation?.nextLearningAction?.targetPattern || 'the corrected pattern';
        const transferAction = {
          type: 'transfer',
          title: 'Use the pattern in a new situation',
          titleVi: 'Dùng mẫu trong tình huống mới',
          instruction: `Now use "${pattern}" in one new sentence about a different real situation.`,
          instructionVi: `Bây giờ hãy dùng "${pattern}" trong một câu mới về một tình huống thật khác.`,
          sentenceFrame: `Keep "${pattern}", but change the situation.`,
          targetPattern: pattern,
          successCriteria: ['new situation', 'same target pattern', 'one complete sentence'],
          successCriteriaVi: ['tình huống mới', 'giữ đúng mẫu mục tiêu', 'một câu hoàn chỉnh'],
          supportHint: 'Change the person, place, time, or result—not the target pattern.',
          supportHintVi: 'Đổi người, nơi, thời gian hoặc kết quả — không đổi mẫu mục tiêu.',
          reason: 'You repaired the pattern; transfer is the evidence that it is becoming usable.',
          reasonVi: 'Bạn đã sửa đúng mẫu; chuyển sang ngữ cảnh mới là bằng chứng mẫu đó bắt đầu dùng được.'
        };
        setLatestEvaluation((previous) => previous ? { ...previous, nextLearningAction: transferAction } : previous);
        setMessages((previous) => previous.map((message, index) => {
          if (index !== previous.length - 1 || message.sender !== 'assistant' || !message.nextLearningAction) {
            return message;
          }
          return { ...message, nextLearningAction: transferAction };
        }));
        if (xpAwarded > 0) {
          addXp(xpAwarded, globalLang === 'vi' ? 'Hoàn thành bài tự sửa' : 'Completed repair');
        }
        showToast(
          globalLang === 'vi' ? `Đã tự sửa đạt ${score}%. Mẫu câu này đã được ghi nhận.` : `Repair passed at ${score}%. The pattern has been recorded.`,
          'success'
        );
      } else {
        setTaskState('repair');
        showToast(
          globalLang === 'vi' ? `Bài tự sửa đạt ${score}%. Hãy nhìn lại câu mẫu rồi thử thêm lần nữa.` : `The repair scored ${score}%. Review the model and try once more.`,
          'info'
        );
      }
    } finally {
      setIsSubmittingRepair(false);
    }
  };

  const renderTaskFlowCard = () => {
    const title = coachMissionV2?.title || (globalLang === 'vi' ? activeTopic.titleVi : activeTopic.titleEn);
    const scenario = coachMissionV2?.scenario || (globalLang === 'vi' ? activeTopic.starterQuestionVi : activeTopic.starterQuestion);
    const fallbackGoals = globalLang === 'vi'
      ? [
        'Trả lời bằng một ý hoàn chỉnh, không chỉ bằng từ đơn.',
        'Dùng ít nhất một từ hoặc cấu trúc đang luyện.',
        'Sau phản hồi, nói lại một câu đã được sửa.'
      ]
      : [
        'Answer with one complete idea, not isolated words.',
        'Use at least one target word or structure.',
        'After feedback, say one repaired sentence again.'
      ];
    const goals = coachMissionV2?.successCriteria?.length
      ? coachMissionV2.successCriteria.slice(0, 3)
      : ((globalLang === 'vi' ? activeTopic.missionsVi : activeTopic.missionsEn).length > 0
        ? (globalLang === 'vi' ? activeTopic.missionsVi : activeTopic.missionsEn).slice(0, 3)
        : fallbackGoals);
    const targetWords = coachMissionV2?.targetWords?.length ? coachMissionV2.targetWords : activeTopic.targetWords;
    const assessmentCriteria = globalLang === 'vi'
      ? [
        ['FL', 'Độ trôi chảy', 'Ý liền mạch, ít ngập ngừng'],
        ['AC', 'Độ chính xác', 'Ngữ pháp và câu rõ nghĩa'],
        ['VR', 'Từ vựng', 'Dùng từ đúng ngữ cảnh'],
        ['PR', 'Phát âm', 'Âm, trọng âm và nhịp câu']
      ]
      : [
        ['FL', 'Fluency', 'Ideas flow with fewer pauses'],
        ['AC', 'Accuracy', 'Grammar keeps the meaning clear'],
        ['VR', 'Vocabulary', 'Words fit the situation'],
        ['PR', 'Pronunciation', 'Sounds, stress, and rhythm']
      ];
    const stateLabel: Record<CoachTaskState, string> = globalLang === 'vi'
      ? {
        pre_task: 'Sẵn sàng',
        active: 'Đang luyện',
        support: 'Đang nhận gợi ý',
        repair: 'Cần tự sửa',
        summary: 'Đã tổng kết',
        complete: 'Hoàn thành'
      }
      : {
        pre_task: 'Ready',
        active: 'In practice',
        support: 'Support open',
        repair: 'Repair needed',
        summary: 'Summary ready',
        complete: 'Complete'
      };
    const correction = latestEvaluation?.correctedSentence || latestEvaluation?.diagnosedMistakes?.[0]?.correction || '';
    const flowStage = taskState === 'pre_task'
      ? 1
      : taskState === 'active' || taskState === 'support'
        ? 2
        : taskState === 'repair'
          ? 3
          : 4;
    const flowStages = globalLang === 'vi'
      ? ['Mục tiêu', 'Luyện nói', 'Sửa điểm', 'Dùng lại']
      : ['Goal', 'Speak', 'Repair', 'Transfer'];

    return (
      <section className="ecu-task-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent-700 dark:text-accent-300">
              {globalLang === 'vi' ? 'Nhiệm vụ luyện nói' : 'Speaking task'}
            </div>
            <h2 className="mt-1 font-heading text-xl sm:text-2xl font-bold text-editorial-ink dark:text-white">
              {title}
            </h2>
            <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-editorial-inkMuted dark:text-slate-300">
              {scenario}
            </p>
          </div>
          <span className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-bold ${taskState === 'repair'
            ? 'border-pitfall-500/30 bg-pitfall-50 text-pitfall-700 dark:bg-pitfall-500/15 dark:text-pitfall-300'
            : taskState === 'summary'
              ? 'border-growth-500/30 bg-growth-50 text-growth-700 dark:bg-growth-500/15 dark:text-growth-300'
              : 'border-accent-500/30 bg-accent-50 text-accent-700 dark:bg-accent-500/15 dark:text-accent-300'
            }`}>
            {stateLabel[taskState]}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-1.5 border-y border-editorial-sand/70 py-3 dark:border-editorial-sandDark sm:grid-cols-4">
          {flowStages.map((stage, index) => (
            <div
              key={stage}
              className={`border-l-2 px-2.5 py-1.5 ${index + 1 <= flowStage
                ? 'border-accent-500 text-editorial-ink dark:text-white'
                : 'border-editorial-sand/70 text-editorial-inkMuted dark:border-editorial-sandDark'
              }`}
            >
              <div className="font-mono text-[10px] font-bold">{String(index + 1).padStart(2, '0')}</div>
              <div className="mt-0.5 text-[11px] font-semibold">{stage}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-sm">
          <div className="rounded-2xl border border-editorial-sand/70 dark:border-editorial-sandDark bg-editorial-creamSoft/70 dark:bg-editorial-dark px-3.5 py-3">
            <div className="text-xs font-semibold text-editorial-inkMuted">{globalLang === 'vi' ? 'Thời lượng' : 'Time'}</div>
            <div className="mt-1 font-bold text-editorial-ink dark:text-white">{coachMissionV2?.estimatedMinutes || 6} {globalLang === 'vi' ? 'phút' : 'minutes'}</div>
          </div>
          <div className="rounded-2xl border border-editorial-sand/70 dark:border-editorial-sandDark bg-editorial-creamSoft/70 dark:bg-editorial-dark px-3.5 py-3">
            <div className="text-xs font-semibold text-editorial-inkMuted">{globalLang === 'vi' ? 'Trọng tâm' : 'Focus'}</div>
            <div className="mt-1 font-bold text-editorial-ink dark:text-white truncate">{coachMissionV2?.targetSkill || 'speaking'}</div>
          </div>
          <div className="rounded-2xl border border-editorial-sand/70 dark:border-editorial-sandDark bg-editorial-creamSoft/70 dark:bg-editorial-dark px-3.5 py-3">
            <div className="text-xs font-semibold text-editorial-inkMuted">{globalLang === 'vi' ? 'Lượt nói' : 'Your turns'}</div>
            <div className="mt-1 font-bold text-editorial-ink dark:text-white">{userTurns} {globalLang === 'vi' ? 'lượt' : 'turns'}</div>
          </div>
        </div>

        <div className="border-t border-editorial-sand/70 pt-3 dark:border-editorial-sandDark">
          <div className="mb-2 text-xs font-bold text-editorial-ink dark:text-white">
            {globalLang === 'vi' ? 'Bốn điểm tiến bộ được theo dõi' : 'Four progress points are tracked'}
          </div>
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
            {assessmentCriteria.map(([code, label, detail]) => (
              <div key={code} className="border-l-2 border-editorial-sand px-2.5 py-2 dark:border-editorial-sandDark">
                <div className="font-mono text-[10px] font-bold text-accent-700 dark:text-accent-300">{code}</div>
                <div className="mt-0.5 text-xs font-bold text-editorial-ink dark:text-white">{label}</div>
                <div className="mt-0.5 text-[11px] leading-snug text-editorial-inkMuted">{detail}</div>
              </div>
            ))}
          </div>
        </div>

        {taskState === 'pre_task' ? (
          <div className="rounded-2xl border border-accent-500/25 bg-accent-50/60 dark:bg-accent-500/10 p-4 space-y-3">
            <div>
              <div className="text-sm font-bold text-editorial-ink dark:text-white">
                {globalLang === 'vi' ? 'Mục tiêu đầu ra của bài này' : 'What you will practise'}
              </div>
              <div className="mt-2 space-y-2">
                {goals.map((goal, index) => (
                  <div key={`${goal}-${index}`} className="flex items-start gap-2 text-sm text-editorial-ink dark:text-slate-200">
                    <span className="mt-0.5 text-accent-600 font-bold">{index + 1}.</span>
                    <span>{goal}</span>
                  </div>
                ))}
              </div>
            </div>
            {targetWords.length > 0 && (
              <div className="border-t border-accent-500/15 pt-3">
                <div className="text-xs font-semibold text-editorial-inkMuted">{globalLang === 'vi' ? 'Từ có thể dùng' : 'Useful language'}</div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {targetWords.slice(0, 4).map((word) => (
                    <span key={word} className="rounded-full border border-growth-500/25 bg-growth-50 px-2.5 py-1 text-xs font-semibold text-growth-700 dark:bg-growth-500/15 dark:text-growth-300">{word}</span>
                  ))}
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                setTaskState('active');
                setShowTaskSupport(false);
                if (isAuthenticated && !coachSessionV2Id) void openCoachV2Session(false, activeTopic);
              }}
              className="w-full sm:w-auto px-5 py-3 rounded-xl bg-editorial-ink text-white dark:bg-white dark:text-editorial-ink text-sm font-bold hover:opacity-90 transition-opacity"
            >
              {globalLang === 'vi' ? 'Bắt đầu nhiệm vụ' : 'Start task'}
            </button>
          </div>
        ) : (
          <>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-editorial-sand/70 dark:border-editorial-sandDark bg-editorial-creamSoft/70 dark:bg-editorial-dark px-3.5 py-3">
              <div>
                <div className="text-sm font-bold text-editorial-ink dark:text-white">
                  {latestTutorMessage ? (globalLang === 'vi' ? 'Đến lượt bạn' : 'Your turn') : (globalLang === 'vi' ? 'Chuẩn bị câu trả lời' : 'Prepare your answer')}
                </div>
                <div className="mt-0.5 text-xs text-editorial-inkMuted">
                  {globalLang === 'vi' ? 'Tập trung vào ý nghĩa trước, sửa một điểm sau.' : 'Prioritise meaning first; repair one point afterwards.'}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => handleTaskSupport(1)} className="rounded-xl border border-accent-500/30 bg-white dark:bg-editorial-darkSoft px-3 py-2 text-xs font-bold text-accent-700 dark:text-accent-300 hover:border-accent-500">
                  {globalLang === 'vi' ? 'Cần gợi ý' : 'Need support'}
                </button>
                <button type="button" onClick={() => handleFinishSession(false)} disabled={isFinishingSession} className="rounded-xl border border-editorial-sand dark:border-editorial-sandDark px-3 py-2 text-xs font-bold text-editorial-inkMuted hover:text-editorial-ink disabled:opacity-50">
                  {globalLang === 'vi' ? 'Kết thúc bài' : 'Finish task'}
                </button>
              </div>
            </div>

            {showTaskSupport && (
              <div className="rounded-2xl border border-accent-500/25 bg-accent-50/60 dark:bg-accent-500/10 p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-editorial-ink dark:text-white">{globalLang === 'vi' ? 'Chọn mức hỗ trợ' : 'Choose your support'}</div>
                    <div className="mt-0.5 text-xs text-editorial-inkMuted">{globalLang === 'vi' ? 'Hỗ trợ sẽ được ghi nhận để theo dõi khả năng tự nói.' : 'Support use is tracked as part of your learning evidence.'}</div>
                  </div>
                  <button type="button" onClick={() => { setShowTaskSupport(false); setTaskState('active'); }} className="text-xs font-bold text-editorial-inkMuted hover:text-editorial-ink">{globalLang === 'vi' ? 'Đóng' : 'Close'}</button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { level: 1, vi: 'Nhắc lại câu hỏi', en: 'Repeat prompt' },
                    { level: 2, vi: 'Từ khóa', en: 'Keywords' },
                    { level: 3, vi: 'Khung câu', en: 'Sentence frame' },
                    { level: 4, vi: 'Mẫu tham khảo', en: 'Model answer' }
                  ].map((item) => (
                    <button key={item.level} type="button" onClick={() => setSupportLevel(item.level)} className={`rounded-xl border px-2.5 py-2.5 text-xs font-bold text-left ${supportLevel === item.level ? 'border-accent-500 bg-white dark:bg-editorial-darkSoft text-accent-700 dark:text-accent-300' : 'border-editorial-sand bg-white/70 dark:bg-editorial-dark text-editorial-inkMuted'}`}>
                      {globalLang === 'vi' ? item.vi : item.en}
                    </button>
                  ))}
                </div>
                <div className="rounded-xl border border-white/80 dark:border-editorial-sandDark bg-white/80 dark:bg-editorial-darkSoft px-3 py-2.5 text-sm leading-relaxed text-editorial-ink dark:text-slate-200">
                  {supportLevel === 1 && (latestTutorMessage?.text || scenario)}
                  {supportLevel === 2 && (targetWords.length > 0 ? targetWords.join(' · ') : (globalLang === 'vi' ? 'Hãy dùng một từ cụ thể về chủ đề này.' : 'Use one specific word about the topic.'))}
                  {supportLevel === 3 && (targetWords[0] ? `I would like to talk about ${targetWords[0]} because ...` : 'I think ... because ... For example, ...')}
                  {supportLevel >= 4 && (latestTutorMessage?.suggestedResponses?.[0] || activeTopic.sampleResponses[0])}
                </div>
              </div>
            )}

            {taskState === 'repair' && correction && (
              <div className="rounded-2xl border border-pitfall-500/30 bg-pitfall-50/70 dark:bg-pitfall-500/10 p-4 space-y-3">
                <div>
                  <div className="text-sm font-bold text-pitfall-700 dark:text-pitfall-300">{globalLang === 'vi' ? 'Một điểm cần tự sửa' : 'One point to repair'}</div>
                  <div className="mt-1 text-xs leading-relaxed text-editorial-inkMuted">{latestEvaluation?.diagnosedMistakes?.[0]?.reason || (globalLang === 'vi' ? 'Nói lại ý vừa rồi bằng mẫu câu đúng.' : 'Say the same idea again using the corrected pattern.')}</div>
                </div>
                <div className="rounded-xl border border-pitfall-500/20 bg-white/80 dark:bg-editorial-darkSoft px-3 py-2.5 text-sm font-semibold text-editorial-ink dark:text-white">{correction}</div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input value={repairDraft} onChange={(event) => setRepairDraft(event.target.value)} placeholder={globalLang === 'vi' ? 'Tự viết hoặc nói lại câu đúng...' : 'Say or type the corrected sentence...'} className="min-w-0 flex-1 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-white dark:bg-editorial-dark px-3 py-2.5 text-sm focus:outline-none focus:border-accent-500" />
                  <button type="button" onClick={handleSubmitRepair} disabled={!repairDraft.trim() || isSubmittingRepair} className="rounded-xl bg-pitfall-600 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">{isSubmittingRepair ? '...' : (globalLang === 'vi' ? 'Kiểm tra câu sửa' : 'Check repair')}</button>
                  {micSupported && <button type="button" onClick={() => handleStartShadowing(correction)} className="rounded-xl border border-pitfall-500/30 px-4 py-2.5 text-sm font-bold text-pitfall-700 dark:text-pitfall-300">{isShadowing ? (globalLang === 'vi' ? 'Đang nghe' : 'Listening') : (globalLang === 'vi' ? 'Nói lại' : 'Speak it')}</button>}
                </div>
                {repairScore !== null && <div className="text-xs font-semibold text-pitfall-700 dark:text-pitfall-300">{globalLang === 'vi' ? `Kết quả lần gần nhất: ${repairScore}%` : `Last repair result: ${repairScore}%`}</div>}
                <button type="button" onClick={() => { setTaskState('active'); setShowTaskSupport(false); }} className="text-xs font-bold text-editorial-inkMuted hover:text-editorial-ink">{globalLang === 'vi' ? 'Tiếp tục hội thoại' : 'Continue conversation'}</button>
              </div>
            )}
          </>
        )}
      </section>
    );
  };

  // ============================================================================
  // DIRECT 1:1 SPEAKING PRACTICE STUDIO (Voice Mode OR Interactive Chat)
  // ============================================================================
  if (interfaceMode === 'voice_call') {

    return (
      <div className="ecu-shell ecu-speaking-studio space-y-5">
        {renderInterfaceModeChooser()}
        {/* Clean Minimal Top Bar */}
        <div className="ecu-speaking-header flex flex-wrap items-center justify-between gap-2 rounded-none border border-l-4 border-editorial-sand/90 border-l-accent-500 bg-white px-2.5 py-2.5 shadow-editorial dark:border-editorial-sandDark dark:bg-editorial-darkSoft sm:px-3">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => handleFinishSession(true)}
              disabled={isFinishingSession}
              className="inline-flex items-center gap-1.5 rounded-lg border border-editorial-sand bg-white px-3 py-1.5 text-xs font-semibold text-editorial-ink transition-colors hover:border-accent-500 disabled:opacity-50 dark:border-editorial-sandDark dark:bg-editorial-darkSoft dark:text-slate-200"
              title={globalLang === 'vi' ? 'Bắt đầu buổi học mới' : 'New session'}
            >
              <RotateCcw className="w-3.5 h-3.5 text-accent-500" />
              <span>{globalLang === 'vi' ? 'Buổi mới' : 'New'}</span>
            </button>
            <button
              onClick={() => setShowCoachOptions((s) => !s)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                showCoachOptions
                  ? 'bg-editorial-ink text-white dark:bg-white dark:text-editorial-ink border-transparent'
                  : 'border-editorial-sand dark:border-editorial-sandDark bg-white dark:bg-editorial-darkSoft text-editorial-inkMuted hover:text-editorial-ink'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-accent-500" />
              <span>{globalLang === 'vi' ? 'Tùy chỉnh' : 'Options'}</span>
            </button>
            <div className="text-xs">
              <div className="font-bold text-editorial-ink dark:text-white flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${callActive ? 'bg-growth-500 animate-pulse' : 'bg-editorial-sand'}`} />
                <span className="truncate max-w-[180px] sm:max-w-xs">
                  {globalLang === 'vi' ? activeTopic.titleVi : activeTopic.titleEn}
                </span>
              </div>
              <div className="text-[11px] text-editorial-inkMuted flex items-center gap-1.5 flex-wrap">
                <span>
                  {callActive ? `${formatTimer(callDuration)} · ` : ''}
                   {latestEvaluation?.evaluationStatus === 'ai'
                     ? (globalLang === 'vi' ? 'Đã có phản hồi' : 'Feedback ready')
                     : latestEvaluation
                       ? (globalLang === 'vi' ? 'Đã có phản hồi tham khảo' : 'Reference feedback')
                       : aiStatus.configured
                         ? (globalLang === 'vi' ? 'Đã sẵn sàng chấm điểm' : 'Assessment ready')
                         : (globalLang === 'vi' ? 'Chấm theo tiêu chí luyện tập' : 'Practice criteria ready')}
                </span>
                {latestEvaluation && (
                  <span className={`px-1.5 py-0.5 rounded font-semibold ${latestEvaluation.evaluationStatus === 'ai'
                    ? 'bg-growth-50 text-growth-700 dark:bg-growth-500/15 dark:text-growth-300'
                    : 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'
                    }`}>
                     {latestEvaluation.evaluationStatus === 'ai'
                       ? (globalLang === 'vi' ? 'Điểm theo tiêu chí' : 'Rubric score')
                       : (globalLang === 'vi' ? 'Điểm tham khảo' : 'Reference score')}
                  </span>
                )}
                {latestEvaluation?.evaluationStatus === 'fallback' && (
                  <span className="text-amber-700 dark:text-amber-300">
                    {latestEvaluation.fallbackReason === 'external_provider_unavailable'
                       ? (globalLang === 'vi' ? 'Dịch vụ đánh giá chưa phản hồi · dùng tiêu chí tham khảo' : 'Assessment service unavailable · using reference rubric')
                      : (globalLang === 'vi' ? 'Đang dùng bộ quy tắc tham khảo' : 'Using built-in reference rules')}
                  </span>
                )}
                <span className="px-1.5 py-0.5 rounded bg-accent-50 dark:bg-accent-500/15 text-accent-600 dark:text-accent-300 font-bold">
                  {levelMode === 'auto'
                    ? detectedCefr
                      ? globalLang === 'vi'
                        ? `Đo: ${detectedCefr} → ${adaptedTargetCefr || detectedCefr}`
                        : `CEFR: ${detectedCefr} → ${adaptedTargetCefr || detectedCefr}`
                      : globalLang === 'vi'
                         ? 'Mục tiêu CEFR'
                         : 'CEFR target'
                    : tutorLevel}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <select
              value={preferredNeuralVoice}
              onChange={(e) => setPreferredNeuralVoice(e.target.value as any)}
              className="px-2.5 py-1.5 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-white dark:bg-editorial-darkSoft text-xs font-semibold text-editorial-ink dark:text-slate-200 focus:outline-none focus:border-accent-500"
               title={globalLang === 'vi' ? 'Chọn giọng đọc' : 'Choose voice'}
            >
              <option value="Aoede">{globalLang === 'vi' ? 'Giọng: Aoede' : 'Voice: Aoede'}</option>
              <option value="Kore">{globalLang === 'vi' ? 'Giọng: Kore' : 'Voice: Kore'}</option>
              <option value="Puck">{globalLang === 'vi' ? 'Giọng: Puck' : 'Voice: Puck'}</option>
              <option value="browser">{globalLang === 'vi' ? 'Giọng: Máy (Nhanh)' : 'Voice: Local'}</option>
            </select>

            <button
              onClick={() => setSpeechRate((r) => (r < 0.85 ? 0.95 : r < 1.0 ? 1.1 : 0.75))}
              className="px-2.5 py-1.5 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-white dark:bg-editorial-darkSoft text-xs font-semibold inline-flex items-center gap-1"
              title={globalLang === 'vi' ? 'Tốc độ giọng đọc' : 'Voice speed'}
            >
              <Gauge className="w-3.5 h-3.5 text-accent-500" />
              <span>{speechRate < 0.85 ? '0.75x' : speechRate > 1.0 ? '1.1x' : '0.95x'}</span>
            </button>

            <button
              onClick={() => setShowVoiceHistory((h) => !h)}
              className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-colors ${showVoiceHistory
                ? 'bg-accent-500 text-white border-transparent'
                : 'bg-white dark:bg-editorial-darkSoft border-editorial-sand text-editorial-inkMuted hover:text-accent-600'
                }`}
            >
              {globalLang === 'vi' ? `Lịch sử (${messages.length})` : `Log (${messages.length})`}
            </button>

            <button
              onClick={() => setShowCallCaptions((c) => !c)}
              className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-colors ${showCallCaptions
                ? 'bg-editorial-ink text-white dark:bg-white dark:text-editorial-ink border-transparent'
                : 'bg-white dark:bg-editorial-darkSoft border-editorial-sand text-editorial-inkMuted'
                }`}
            >
              {globalLang === 'vi' ? 'Phụ đề' : 'Captions'}
            </button>

            <button
              onClick={() => switchInterfaceMode('interactive_chat')}
              className="px-3 py-1.5 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-white dark:bg-editorial-darkSoft text-xs font-semibold inline-flex items-center gap-1.5 hover:border-accent-500"
            >
              <MessageSquare className="w-3.5 h-3.5 text-accent-500" />
              <span>{globalLang === 'vi' ? 'Hội thoại & sửa câu' : 'Conversation & repair'}</span>
            </button>

            <button
              onClick={() => handleFinishSession(false)}
              disabled={isFinishingSession}
              className="px-3 py-1.5 rounded-xl bg-growth-50 dark:bg-growth-500/15 border border-growth-500/30 text-growth-600 dark:text-growth-400 text-xs font-semibold disabled:opacity-50 inline-flex items-center gap-1"
            >
              <Award className="w-3.5 h-3.5" />
              <span>{globalLang === 'vi' ? 'Tổng kết' : 'Summary'}</span>
            </button>
          </div>
        </div>

        {renderTeachingModeBar()}
        {renderTaskFlowCard()}
        {renderSessionMetricStrip()}
        {renderTutorOptionsDrawer()}

        {/* Summary Report Overlay when requested */}
        {showSummaryModal && (
          <div
            ref={summaryRef}
            id="speaking-session-summary"
            role="region"
            aria-live="polite"
            className="ecu-summary-card card-editorial scroll-mt-6 p-5 border-growth-500/40 space-y-4"
          >
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="font-heading text-base font-bold text-editorial-ink dark:text-white flex items-center gap-2">
                <Award className="w-5 h-5 text-growth-500" />
                <span>{globalLang === 'vi' ? 'Tổng kết cuộc trò chuyện' : 'Conversation Summary'}</span>
              </h3>
              <div className="flex items-center gap-2">
                {messages.length > 1 && (
                  <button
                    onClick={handleExportStudySheet}
                    className="px-3 py-1.5 rounded-xl border border-editorial-sand text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{globalLang === 'vi' ? 'Tải Study Sheet (.md)' : 'Study Sheet (.md)'}</span>
                  </button>
                )}
                <button
                  onClick={() => setShowSummaryModal(false)}
                  className="px-3 py-1.5 rounded-xl bg-editorial-ink text-white text-xs font-semibold"
                >
                  {globalLang === 'vi' ? 'Đóng' : 'Close'}
                </button>
              </div>
            </div>

            {renderSummaryModalBody()}
          </div>
        )}

        {/* SPEAKING PRACTICE STAGE: calm, study-first and state-led */}
        <div className="ecu-voice-stage relative flex min-h-[360px] max-h-[calc(100vh-180px)] flex-col items-center justify-start gap-4 overflow-x-hidden overflow-y-auto p-4 sm:min-h-[460px] lg:min-h-[500px] sm:p-6">
          {/* Subtle Top Helpers Toggle Strip */}
          <div className="w-full flex items-center justify-between gap-2 text-xs z-10">
            <button
              type="button"
              onClick={() => setAutoCallLoop((v) => !v)}
               className={`rounded-lg border px-3 py-1.5 font-semibold transition-colors ${autoCallLoop
                ? 'border-growth-500/40 bg-growth-50 text-growth-600 dark:bg-growth-500/15 dark:text-growth-400'
                : 'border-editorial-sand bg-white text-editorial-inkMuted dark:border-editorial-sandDark dark:bg-editorial-dark'
                }`}
            >
              {autoCallLoop
                ? (globalLang === 'vi' ? 'Rảnh tay: Bật' : 'Hands-free: On')
                : (globalLang === 'vi' ? 'Rảnh tay: Tắt' : 'Hands-free: Off')}
            </button>

            <div className="flex items-center gap-2">
              {hasCoachFeedback && (
                <button
                  type="button"
                  onClick={() => setShowVoiceCoachDrawer((d) => !d)}
                   className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-semibold transition-colors ${showVoiceCoachDrawer
                     ? 'border-accent-600 bg-accent-600 text-white'
                     : 'border-accent-500/40 bg-accent-50 text-accent-600 dark:bg-accent-500/15 dark:text-accent-300'
                    }`}
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                  <span>
                    {latestEvaluation?.diagnosedMistakes?.length
                      ? globalLang === 'vi'
                         ? `Sửa (${latestEvaluation.diagnosedMistakes.length})`
                        : `Fixes (${latestEvaluation.diagnosedMistakes.length}) & Upgrade`
                      : globalLang === 'vi'
                         ? 'Xem phản hồi'
                         : 'Review notes'}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowVoiceQuickType((q) => !q)}
                 className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 font-semibold ${showVoiceQuickType
                  ? 'bg-editorial-ink text-white border-transparent'
                   : 'bg-white text-editorial-inkMuted hover:text-accent-600 dark:border-editorial-sandDark dark:bg-editorial-dark'
                  }`}
              >
                <Send className="w-3 h-3" />
                <span>{globalLang === 'vi' ? 'Gõ nhanh' : 'Type'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowTranslateAssist((s) => !s)}
                 className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 font-semibold ${showTranslateAssist
                  ? 'bg-editorial-ink text-white border-transparent'
                   : 'bg-white text-editorial-inkMuted hover:text-accent-600 dark:border-editorial-sandDark dark:bg-editorial-dark'
                  }`}
              >
                <Languages className="w-3.5 h-3.5" />
                <span>{globalLang === 'vi' ? 'Bí từ?' : 'Stuck?'}</span>
              </button>
            </div>
          </div>

          {/* CENTER: LIVING BREATHING ORB */}
          <div className="ecu-voice-control py-2 sm:py-4 flex flex-col items-center text-center space-y-4 sm:space-y-5 w-full max-w-lg z-10">
            <button
              type="button"
              onClick={handleOrbTap}
              aria-label={globalLang === 'vi' ? 'Nhấn để nói hoặc ngắt lời' : 'Press to speak or interrupt'}
              data-recording={voiceStatus === 'listening'}
              data-speaking={voiceStatus === 'speaking'}
              className="group relative flex h-24 w-24 cursor-pointer items-center justify-center focus:outline-none sm:h-32 sm:w-32"
            >
              {/* Outer audio-reactive halo */}
              <span
                  className={`absolute inset-0 rounded-full transition-colors duration-150 ${voiceStatus === 'listening'
                   ? 'bg-pitfall-100 dark:bg-pitfall-500/15'
                   : voiceStatus === 'speaking'
                     ? 'bg-growth-100 dark:bg-growth-500/20'
                     : voiceStatus === 'thinking'
                       ? 'bg-accent-100 dark:bg-accent-500/20'
                       : 'bg-accent-50 group-hover:bg-accent-100 dark:bg-accent-500/10'
                  }`}
              />

              {/* Mid translucent aura */}
              <span
                  className={`absolute inset-4 rounded-full transition-colors duration-150 ${voiceStatus === 'listening'
                   ? 'bg-pitfall-500/15'
                   : voiceStatus === 'speaking'
                     ? 'bg-growth-500/15'
                     : 'bg-accent-500/15'
                  }`}
              />

              {/* Thinking orbital spinner ring */}
              {voiceStatus === 'thinking' && (
                <span className="absolute inset-3 rounded-full border border-accent-500/50" />
              )}

              {/* Core fluid sphere */}
              <div
                 className={`relative flex h-20 w-20 flex-col items-center justify-center rounded-full text-white shadow-lg transition-all duration-200 sm:h-24 sm:w-24 ${voiceStatus === 'listening'
                   ? 'bg-pitfall-600'
                   : voiceStatus === 'speaking'
                     ? 'bg-growth-600'
                     : voiceStatus === 'thinking'
                       ? 'bg-accent-700'
                       : 'bg-[#07142E] group-hover:bg-accent-700'
                  }`}
              >
                {voiceStatus === 'listening' ? (
                  <>
                    <Mic className="w-6 h-6 mb-1" />
                    <div className="flex items-end gap-1 h-4">
                      {[0.4, 0.8, 1.0, 0.7, 0.5].map((w, i) => (
                        <span
                          key={i}
                          className="w-1 rounded-full bg-white/90 transition-all duration-75"
                          style={{
                            height: `${Math.max(4, Math.round(4 + micLevel * 14 * w))}px`
                          }}
                        />
                      ))}
                    </div>
                  </>
                ) : voiceStatus === 'speaking' ? (
                  <>
                    <Volume2 className="w-6 h-6 mb-1 animate-pulse" />
                    <span className="text-[11px] font-bold tracking-wide opacity-90">
                      {globalLang === 'vi' ? 'Chạm để ngắt lời' : 'Tap to interrupt'}
                    </span>
                  </>
                ) : voiceStatus === 'thinking' ? (
                  <span className="text-xs font-bold tracking-wide">{globalLang === 'vi' ? 'Đang xem lại' : 'Reviewing'}</span>
                ) : (
                  <>
                    <Mic className="w-6 h-6 mb-1" />
                    <span className="text-[11px] font-bold tracking-wide opacity-90">
                      {callActive
                        ? (globalLang === 'vi' ? 'Chạm để nói' : 'Tap to speak')
                        : (globalLang === 'vi' ? 'Bắt đầu' : 'Start')}
                    </span>
                  </>
                )}
              </div>
            </button>

            {/* Natural Status Caption */}
            <div className="space-y-1">
              <p className="font-heading text-sm sm:text-base font-bold text-editorial-ink dark:text-white leading-snug">
                {!callActive
                  ? (globalLang === 'vi' ? 'Bắt đầu phiên luyện bằng nút nói' : 'Start the practice with the speak button')
                  : voiceStatus === 'speaking'
                    ? (globalLang === 'vi' ? 'Đang phát câu trả lời...' : 'Playing the reply...')
                    : voiceStatus === 'listening'
                      ? (globalLang === 'vi' ? 'Mình đang nghe đây, cứ nói tự nhiên nhé...' : 'Listening to you...')
                      : voiceStatus === 'thinking'
                        ? (globalLang === 'vi' ? 'Đang xem lại câu trả lời...' : 'Reviewing your response...')
                        : (globalLang === 'vi' ? 'Đến lượt bạn — nhấn nút để nói' : 'Your turn — press the button to speak')}
              </p>
            </div>

            {/* Live Transcript while User Speaks */}
            {(isRecording || interimTranscript) && (
              <div className="w-full px-4 py-3 rounded-2xl bg-pitfall-50 dark:bg-pitfall-500/15 border border-pitfall-500/30 text-sm text-editorial-ink dark:text-white text-center shadow-sm">
                <span className="text-[11px] font-bold text-pitfall-600 block mb-0.5">
                  {globalLang === 'vi' ? 'Bạn đang nói:' : 'You:'}
                </span>
                {interimTranscript || '...'}
              </div>
            )}

            {/* Gentle live captions (clickable words) */}
            {showCallCaptions && latestTutorMessage && !isRecording && (
              <div className="w-full p-4 rounded-3xl bg-white/90 dark:bg-editorial-dark/90 border border-editorial-sand/80 dark:border-editorial-sandDark text-left space-y-2 shadow-sm">
                <div className="flex items-center justify-between text-[11px] font-bold text-accent-600">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-growth-500" />
                   <span>{globalLang === 'vi' ? 'Phản hồi lượt nói' : 'Turn feedback'}</span>
                  </span>
                  <span className="text-[10px] font-normal text-editorial-inkMuted">
                    {globalLang === 'vi' ? 'Chạm từ bất kỳ để tra nghĩa' : 'Tap any word for meaning'}
                  </span>
                </div>
                <p className="text-sm sm:text-base font-medium text-editorial-ink dark:text-white leading-relaxed">
                  {renderInteractiveText(latestTutorMessage.text)}
                </p>
                {latestTutorMessage.textVi && (revealedTranslations[latestTutorMessage.id] ?? autoTranslate) && (
                  <p className="text-xs text-editorial-inkMuted pt-1.5 border-t border-editorial-sand dark:border-editorial-sandDark">
                    {latestTutorMessage.textVi}
                  </p>
                )}
                {latestTutorMessage.textVi && (
                  <button
                    type="button"
                    onClick={() => toggleTranslation(latestTutorMessage.id)}
                    className="text-[11px] font-semibold text-accent-600 hover:underline"
                  >
                    {(revealedTranslations[latestTutorMessage.id] ?? autoTranslate)
                      ? (globalLang === 'vi' ? 'Ẩn dịch tiếng Việt' : 'Hide translation')
                      : (globalLang === 'vi' ? 'Xem nghĩa tiếng Việt' : 'Translate')}
                  </button>
                )}
              </div>
            )}

            {/* LIVE VOICE CORRECTION & LEVEL-UP STRIP (Always visible when mistakes or upgrade exist!) */}
            {latestEvaluation && !isRecording && (
              <div className="w-full p-3.5 rounded-3xl bg-white/95 dark:bg-editorial-dark/95 border border-accent-500/25 text-left space-y-2 shadow-sm">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 flex-wrap text-xs">
                    {latestEvaluation.diagnosedMistakes && latestEvaluation.diagnosedMistakes.length > 0 ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-pitfall-50 dark:bg-pitfall-500/15 text-pitfall-600 font-bold text-[11px] inline-flex items-center gap-1">
                        <SpellCheck className="w-3 h-3" />
                        <span>
                          {globalLang === 'vi'
                            ? `Cần sửa ${latestEvaluation.diagnosedMistakes.length} điểm`
                            : `${latestEvaluation.diagnosedMistakes.length} fix(es)`}
                        </span>
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full bg-growth-50 dark:bg-growth-500/15 text-growth-600 font-bold text-[11px] inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>{globalLang === 'vi' ? 'Câu vừa rồi rõ ràng' : 'Clear sentence'}</span>
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded-full bg-accent-50 dark:bg-accent-500/15 text-accent-700 dark:text-accent-300 font-bold text-[11px]">
                      CEFR {latestEvaluation.detectedCefr || latestEvaluation.cefrLevel} → {latestEvaluation.adaptedTargetCefr || 'B1'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowVoiceCoachDrawer((d) => !d)}
                    className="text-[11px] font-bold text-accent-600 hover:underline"
                  >
                    {showVoiceCoachDrawer
                      ? globalLang === 'vi'
                        ? 'Thu gọn ▲'
                        : 'Hide ▲'
                      : globalLang === 'vi'
                        ? 'Xem phát âm & tiêu chí ↗'
                        : 'View pronunciation & criteria ↗'}
                  </button>
                </div>

                {/* Inline Word-Diff Preview when user had slips */}
                {latestEvaluation.wordDiff && latestEvaluation.wordDiff.some((d) => d.kind !== 'equal') && (
                  <div className="text-xs leading-relaxed flex flex-wrap gap-x-1 gap-y-1 bg-editorial-cream/60 dark:bg-editorial-darkSoft px-3 py-2 rounded-2xl">
                    {latestEvaluation.wordDiff.map((seg, idx) =>
                      seg.kind === 'delete' ? (
                        <span key={idx} className="line-through text-pitfall-600 bg-pitfall-50 dark:bg-pitfall-500/20 px-1 rounded">
                          {seg.text}
                        </span>
                      ) : seg.kind === 'insert' ? (
                        <span key={idx} className="font-bold text-growth-700 dark:text-growth-300 bg-growth-50 dark:bg-growth-500/20 px-1 rounded">
                          {seg.text}
                        </span>
                      ) : (
                        <span key={idx} className="text-editorial-ink dark:text-slate-200">
                          {seg.text}
                        </span>
                      )
                    )}
                  </div>
                )}

                {/* One-line Natural Level-Up Preview + Quick Listen + Repair Drill + Self Audio */}
                {(latestEvaluation.levelUpVersion?.sentence || latestEvaluation.correctedSentence) && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs pt-0.5">
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase text-accent-600 mr-1.5">
                          {globalLang === 'vi' ? 'Câu tự nhiên hơn:' : 'More natural:'}
                      </span>
                      <span className="italic text-editorial-ink dark:text-slate-100">
                        "{latestEvaluation.levelUpVersion?.sentence || latestEvaluation.correctedSentence}"
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {latestUserAudioUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            const a = new Audio(latestUserAudioUrl);
                            a.play().catch(() => {});
                          }}
                          className="px-2.5 py-1 rounded-full bg-editorial-cream dark:bg-editorial-darkSoft border border-editorial-sand text-[11px] font-semibold text-editorial-ink dark:text-slate-200 inline-flex items-center gap-1"
                          title={globalLang === 'vi' ? 'Nghe lại giọng bạn vừa nói' : 'Play your recording'}
                        >
                          <Volume2 className="w-3 h-3" />
                          <span>{globalLang === 'vi' ? 'Giọng bạn' : 'You'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => speakEnglish(latestEvaluation.levelUpVersion?.sentence || latestEvaluation.correctedSentence || '', accent, speechRate)}
                        className="px-2.5 py-1 rounded-full bg-accent-50 dark:bg-accent-500/15 text-accent-600 hover:bg-accent-500 hover:text-white transition-colors text-[11px] font-semibold inline-flex items-center gap-1"
                        title={globalLang === 'vi' ? 'Nghe câu nâng cấp' : 'Listen upgraded version'}
                      >
                        <Volume2 className="w-3 h-3" />
                        <span>{globalLang === 'vi' ? 'Mẫu' : 'Model'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStartShadowing(latestEvaluation.drillSentence || latestEvaluation.correctedSentence || latestEvaluation.levelUpVersion?.sentence)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1 ${
                          isShadowing ? 'bg-pitfall-500 text-white' : 'bg-growth-600 text-white'
                        }`}
                      >
                        <Mic className="w-3 h-3" />
                        <span>{isShadowing ? '...' : globalLang === 'vi' ? 'Nói lại chuẩn' : 'Drill'}</span>
                      </button>
                    </div>
                  </div>
                )}
                {shadowResult && (
                  <div className="px-3 py-1.5 rounded-xl bg-growth-50 dark:bg-growth-500/15 border border-growth-500/30 text-[11px] font-bold text-growth-700 dark:text-growth-300 flex items-center justify-between">
                    <span>
                      {globalLang === 'vi'
                        ? `Độ khớp nói lại: ${shadowResult.percent}%`
                        : `Drill match: ${shadowResult.percent}%`}
                    </span>
                    {shadowResult.percent >= 70 && <span>Thưởng {isAuthenticated ? lastRepairXp || 15 : 30} XP</span>}
                  </div>
                )}
              </div>
            )}

            {/* Optional Hint Pill */}
            {callActive && latestTutorMessage?.suggestedResponses && latestTutorMessage.suggestedResponses.length > 0 && (
              <div className="w-full">
                <button
                  type="button"
                  onClick={() => setShowCallHints((h) => !h)}
                  className="text-xs font-semibold text-editorial-inkMuted hover:text-accent-600 inline-flex items-center gap-1"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>{showCallHints ? (globalLang === 'vi' ? 'Ẩn gợi ý câu nói' : 'Hide suggestions') : (globalLang === 'vi' ? 'Chưa biết đáp sao? Xem gợi ý' : 'Need a reply idea?')}</span>
                </button>
                {showCallHints && (
                  <div className="mt-2 space-y-1.5 text-left">
                    {latestTutorMessage.suggestedResponses.slice(0, 2).map((sug, i) => (
                      <div key={i} className="p-2.5 rounded-xl bg-white dark:bg-editorial-dark border border-editorial-sand text-xs flex items-center justify-between gap-2">
                        <span className="text-editorial-ink dark:text-slate-200">"{sug}"</span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => speakEnglish(sug, accent, speechRate)}
                            className="p-1.5 rounded-lg text-accent-500 hover:bg-accent-50"
                            title={globalLang === 'vi' ? 'Nghe thử' : 'Listen'}
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSendText(sug)}
                            className="px-2 py-1 rounded-lg bg-accent-500 text-white text-[11px] font-semibold"
                          >
                            {globalLang === 'vi' ? 'Nói câu này' : 'Use'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Collapsible Conversation History inside Voice Mode */}
          {showVoiceHistory && (
            <div className="w-full max-w-lg mb-3 p-3.5 rounded-2xl bg-white dark:bg-editorial-dark border border-editorial-sand text-xs space-y-2 max-h-56 overflow-y-auto z-10 shadow-sm text-left">
              <div className="flex items-center justify-between font-bold text-editorial-inkMuted pb-1 border-b border-editorial-sand dark:border-editorial-sandDark">
                <span>{globalLang === 'vi' ? 'Diễn biến cuộc trò chuyện' : 'Conversation History'}</span>
                <button type="button" onClick={() => setShowVoiceHistory(false)}>Đóng</button>
              </div>
              {messages.map((m) => (
                <div key={m.id} className="space-y-0.5">
                  <div className="flex items-center justify-between">
                    <span className={`font-bold ${m.sender === 'assistant' ? 'text-accent-600' : 'text-editorial-ink dark:text-white'}`}>
                      {m.sender === 'assistant' ? 'ECU' : (globalLang === 'vi' ? 'Bạn' : 'You')}
                    </span>
                    {m.sender === 'assistant' && (
                      <button type="button" onClick={() => speakTutor(m.text)} className="text-accent-500 hover:text-accent-600">
                        <Volume2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                  <p className="text-editorial-ink dark:text-slate-200 leading-relaxed">
                    {m.sender === 'assistant' ? renderInteractiveText(m.text) : m.text}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Quick Inline Type Input inside Voice Mode + Live Spellcheck */}
          {showVoiceQuickType && (
            <div className="w-full max-w-lg mb-3 space-y-1.5 z-10">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!inputVal.trim() || isEvaluating) return;
                  handleSendText();
                  setShowVoiceQuickType(false);
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={inputVal}
                  onChange={(e) => setInputVal(e.target.value)}
                  placeholder={globalLang === 'vi' ? 'Gõ câu tiếng Anh để nghe phản hồi bằng giọng nói...' : 'Type an English reply...'}
                  className="flex-1 px-3.5 py-2.5 rounded-2xl bg-white dark:bg-editorial-dark border border-editorial-sand text-xs focus:outline-none focus:border-accent-500 shadow-sm"
                />
                <button
                  type="submit"
                  disabled={!inputVal.trim() || isEvaluating}
                  className="px-4 py-2.5 rounded-2xl bg-accent-500 text-white text-xs font-semibold disabled:opacity-40"
                >
                  {globalLang === 'vi' ? 'Gửi' : 'Send'}
                </button>
              </form>
              {liveSpellPreview.issues.length > 0 && (
                <div className="px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-500/30 text-[11px] flex items-center justify-between gap-2">
                  <span className="text-amber-800 dark:text-amber-300 truncate">
                    {livePreviewIsSpellingOnly
                      ? (globalLang === 'vi' ? 'Chính tả:' : 'Spellcheck:')
                      : (globalLang === 'vi' ? 'Gợi ý sửa câu:' : 'Sentence fix:')}{' '}
                    {liveSpellPreview.issues.map((it) => `${it.wrong}→${it.correct}`).join(', ')}
                  </span>
                  <button
                    type="button"
                    onClick={() => setInputVal(liveSpellPreview.fixedText)}
                    className="px-2 py-0.5 rounded bg-amber-500 text-white font-bold shrink-0"
                  >
                    {globalLang === 'vi' ? 'Sửa nhanh' : 'Fix'}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Slide-down Vietnamese Assist or Coach Tip Card inside Voice Mode */}
          {showTranslateAssist && (
            <div className="w-full max-w-lg mb-3 p-3.5 rounded-2xl bg-white dark:bg-editorial-dark border border-editorial-sand text-xs space-y-2 z-10 shadow-sm">
              <form onSubmit={handleFetchTranslateAssist} className="flex gap-2">
                <input
                  type="text"
                  value={viDraft}
                  onChange={(e) => setViDraft(e.target.value)}
                  placeholder={globalLang === 'vi' ? 'Gõ ý tiếng Việt bạn muốn nói...' : 'Type your Vietnamese idea...'}
                  className="flex-1 px-3 py-2 rounded-xl bg-editorial-cream dark:bg-editorial-darkSoft border border-editorial-sand focus:outline-none focus:border-accent-500"
                />
                <button
                  type="submit"
                  disabled={!viDraft.trim() || isLoadingAssist}
                  className="px-3 py-2 rounded-xl bg-accent-500 text-white font-semibold disabled:opacity-40"
                >
                  {isLoadingAssist ? '...' : (globalLang === 'vi' ? 'Gợi ý' : 'Suggest')}
                </button>
              </form>
              {assistResult && (
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-editorial-cream dark:bg-editorial-darkSoft">
                    <span className="font-semibold text-editorial-ink dark:text-white">{assistResult.naturalOption}</span>
                    <div className="flex items-center gap-1 shrink-0">
                      <button type="button" onClick={() => speakEnglish(assistResult.naturalOption, accent, speechRate)} className="p-1 text-accent-500">
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          handleSendText(assistResult.naturalOption);
                          setShowTranslateAssist(false);
                        }}
                        className="px-2 py-1 rounded-lg bg-accent-500 text-white font-semibold"
                      >
                        {globalLang === 'vi' ? 'Dùng' : 'Send'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {showVoiceCoachDrawer && latestEvaluation && (
            <div className="w-full max-w-lg mb-3 p-4 rounded-2xl bg-white dark:bg-editorial-dark border border-accent-500/30 text-xs space-y-2.5 z-10 shadow-sm text-left max-h-96 overflow-y-auto">
              <div className="flex items-center justify-between">
                <span className="font-bold text-accent-600 flex items-center gap-1.5">
                  <Lightbulb className="w-3.5 h-3.5" />
                  <span>{globalLang === 'vi' ? 'Đo trình độ, Sửa lỗi & Nâng cấp' : 'Level Check, Fixes & Upgrade'}</span>
                </span>
                <button onClick={() => setShowVoiceCoachDrawer(false)} className="text-editorial-inkMuted hover:text-editorial-ink">
                  Đóng
                </button>
              </div>
              <SpeakingCoachPanel
                evaluation={latestEvaluation}
                turnEvaluations={turnEvaluations}
                globalLang={globalLang}
                levelMode={levelMode}
                tutorLevel={tutorLevel}
                accent={accent}
                speechRate={speechRate}
                savedMistakeIds={savedMistakeIds}
                savingSrsKey={savingSrsKey}
                isShadowing={isShadowing}
                shadowTranscript={shadowTranscript}
                shadowResult={shadowResult}
                compact
                userAudioUrl={latestUserAudioUrl}
                onSaveToSrs={handleSaveMistakeToSrs}
                onStartShadowing={handleStartShadowing}
                onOpenDictionary={openDictionary}
                onJumpToGrammarLesson={(lessonId) => {
                  endVoiceCall();
                  jumpToGrammarLesson(lessonId);
                }}
                renderInteractiveText={renderInteractiveText}
              />
            </div>
          )}

          {/* BOTTOM VOICE DOCK */}
          <div className="ecu-action-dock sticky bottom-0 w-full flex flex-wrap items-center justify-center gap-2 pt-3 pb-1 -mx-4 sm:-mx-6 px-4 sm:px-6 border-t border-editorial-sand/90 dark:border-editorial-sandDark bg-white/90 dark:bg-editorial-dark/90 backdrop-blur-sm z-20">
            {!callActive ? (
              <button
                onClick={startVoiceCall}
                className="px-5 py-3 rounded-xl bg-accent-500 hover:bg-accent-600 text-white font-semibold text-sm flex items-center gap-2 shadow-sm transition-all"
              >
                <PhoneCall className="w-4 h-4" />
                <span>{globalLang === 'vi' ? 'Bắt đầu nói chuyện' : 'Start Conversation'}</span>
              </button>
            ) : (
              <>
                {latestTutorMessage && (
                  <button
                    type="button"
                    onClick={() => speakTutor(latestTutorMessage.text)}
                    className="min-h-11 px-3 py-3 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-white dark:bg-editorial-dark flex items-center justify-center gap-1.5 text-xs font-semibold text-editorial-inkMuted hover:text-accent-500 transition-colors whitespace-nowrap"
                    title={globalLang === 'vi' ? 'Nghe lại câu trả lời' : 'Replay'}
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>{globalLang === 'vi' ? 'Nghe lại' : 'Replay'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleOrbTap}
                  className={`px-5 py-3 rounded-xl font-semibold text-sm flex items-center gap-2 shadow-sm transition-colors ${isRecording
                    ? 'bg-pitfall-500 hover:bg-pitfall-600 text-white'
                    : voiceStatus === 'speaking'
                      ? 'bg-editorial-ink hover:opacity-90 text-white dark:bg-white dark:text-editorial-ink'
                      : 'bg-accent-500 hover:bg-accent-600 text-white'
                    }`}
                >
                  {isRecording ? <Check className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  <span>
                    {isRecording
                      ? (globalLang === 'vi' ? 'Nói xong' : 'Done')
                      : voiceStatus === 'speaking'
                        ? (globalLang === 'vi' ? 'Ngắt lời để nói' : 'Interrupt')
                        : (globalLang === 'vi' ? 'Bắt đầu nói' : 'Speak')}
                  </span>
                </button>

              <button
                type="button"
                onClick={() => handleFinishSession(false)}
                disabled={isFinishingSession}
                className="min-h-11 px-3 py-3 rounded-xl bg-pitfall-50 dark:bg-pitfall-500/15 border border-pitfall-500/30 text-pitfall-600 text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-pitfall-500 hover:text-white transition-colors whitespace-nowrap disabled:cursor-wait disabled:opacity-60"
                title={globalLang === 'vi' ? 'Kết thúc buổi và xem đánh giá' : 'Finish session and view evaluation'}
                >
                  <PhoneOff className="w-4 h-4" />
                <span>{isFinishingSession ? (globalLang === 'vi' ? 'Đang tổng hợp…' : 'Reviewing…') : (globalLang === 'vi' ? 'Kết thúc & đánh giá' : 'Finish & review')}</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // SCREEN 2B: INTERACTIVE CHAT & MIC STUDIO (Text + Review Mode)
  // ============================================================================
  return (
    <div className="ecu-shell ecu-speaking-studio space-y-4">
      {renderInterfaceModeChooser()}
      {/* TOP BAR: Direct 1:1 Speaking Practice Studio */}
      <div className="ecu-speaking-header flex flex-wrap items-center justify-between gap-3 rounded-none border border-l-4 border-editorial-sand/90 border-l-accent-500 bg-white px-4 py-3 shadow-editorial dark:border-editorial-sandDark dark:bg-editorial-darkSoft">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-editorial-ink text-white flex items-center justify-center shrink-0 font-heading font-extrabold text-xs shadow-sm">
            ECU
          </div>

          <div className="min-w-0">
            <div className="font-heading font-bold text-sm sm:text-base text-editorial-ink dark:text-white truncate flex items-center gap-2">
              <span>{globalLang === 'vi' ? 'ECU · Phòng luyện nói 1:1' : 'ECU · 1:1 Speaking Practice'}</span>
              {!isAuthenticated && (
                <span className="px-2 py-0.5 rounded-full bg-streak-50 text-streak-700 text-[10px] font-bold">
                  {guestSpeakingTurns}/3
                </span>
              )}
            </div>
            <div className="text-[11px] text-editorial-inkMuted flex items-center gap-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-growth-500 animate-pulse" />
                {latestEvaluation?.evaluationStatus === 'ai'
                     ? (globalLang === 'vi' ? 'Đã có phản hồi' : 'Feedback ready')
                  : latestEvaluation
                    ? (globalLang === 'vi' ? 'Đã có phản hồi tham khảo' : 'Reference feedback')
                    : aiStatus.configured
                       ? (globalLang === 'vi' ? 'Đã sẵn sàng chấm điểm' : 'Assessment ready')
                       : (globalLang === 'vi' ? 'Chấm theo tiêu chí luyện tập' : 'Practice criteria ready')}
              </span>
              <span>·</span>
              <span className="text-accent-600 font-semibold">
                {levelMode === 'auto'
                  ? detectedCefr
                    ? globalLang === 'vi'
                      ? `Mức: ${detectedCefr} → Mục tiêu ${adaptedTargetCefr || detectedCefr}`
                      : `Detected: ${detectedCefr} → Goal ${adaptedTargetCefr || detectedCefr}`
                    : globalLang === 'vi'
                      ? 'Mục tiêu CEFR'
                      : 'CEFR target'
                  : tutorLevel}
              </span>
              {latestEvaluation?.evaluationStatus === 'fallback' && (
                <span className="text-amber-700 dark:text-amber-300">
                  {latestEvaluation.fallbackReason === 'external_provider_unavailable'
                    ? (globalLang === 'vi' ? 'Dịch vụ đánh giá chưa phản hồi · điểm tham khảo' : 'Assessment service unavailable · reference score')
                    : (globalLang === 'vi' ? 'Điểm tham khảo từ bộ quy tắc' : 'Reference score from built-in rules')}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setShowCoachOptions((s) => !s)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              showCoachOptions
                ? 'bg-editorial-ink text-white dark:bg-white dark:text-editorial-ink border-transparent'
                : 'border-editorial-sand dark:border-editorial-sandDark text-editorial-inkMuted hover:text-editorial-ink'
            }`}
            title={globalLang === 'vi' ? 'Tùy chỉnh buổi học' : 'Session options'}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-accent-500" />
            <span>{globalLang === 'vi' ? 'Tùy chỉnh' : 'Options'}</span>
          </button>

          {sessionHistoryList.length > 0 && (
            <button
              onClick={() => setShowSessionHistoryDrawer((h) => !h)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                showSessionHistoryDrawer
                  ? 'bg-accent-500 text-white border-transparent'
                  : 'border-editorial-sand dark:border-editorial-sandDark text-editorial-inkMuted hover:text-editorial-ink'
              }`}
              title={globalLang === 'vi' ? 'Lịch sử các buổi trước' : 'Past sessions'}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>{globalLang === 'vi' ? 'Lịch sử' : 'History'}</span>
            </button>
          )}

          <button
            onClick={() => handleFinishSession(true)}
            disabled={isFinishingSession}
            className="inline-flex items-center gap-1 rounded-lg border border-editorial-sand px-2.5 py-1.5 text-xs font-semibold text-editorial-inkMuted hover:text-accent-600 disabled:opacity-50 dark:border-editorial-sandDark"
            title={globalLang === 'vi' ? 'Làm mới cuộc hội thoại' : 'Start new session'}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{globalLang === 'vi' ? 'Buổi mới' : 'New'}</span>
          </button>

          <button
            onClick={() => handleFinishSession(false)}
            disabled={isFinishingSession}
            className="inline-flex items-center gap-1.5 rounded-lg border border-growth-500/30 bg-growth-50 px-3 py-1.5 text-xs font-semibold text-growth-600 disabled:opacity-50 dark:bg-growth-500/15 dark:text-growth-400"
          >
            <Award className="w-3.5 h-3.5" />
            <span>{globalLang === 'vi' ? 'Tổng kết' : 'Summary'}</span>
          </button>
        </div>
      </div>

      {renderTeachingModeBar()}
      {renderTaskFlowCard()}
      {renderSessionMetricStrip()}
      {renderTutorOptionsDrawer()}
      {renderSessionHistoryDrawer()}

      {/* Summary Report Card */}
      {showSummaryModal && (
        <div
          ref={summaryRef}
          id="speaking-session-summary"
          role="region"
          aria-live="polite"
          className="ecu-summary-card card-editorial scroll-mt-6 p-5 sm:p-6 border-growth-500/40 space-y-4"
        >
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h3 className="font-heading text-lg font-bold text-editorial-ink dark:text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-growth-500" />
              <span>{globalLang === 'vi' ? 'Tổng kết buổi trò chuyện' : 'Session Report'}</span>
            </h3>
            <div className="flex items-center gap-2">
              {messages.length > 1 && (
                <button
                  onClick={handleExportStudySheet}
                  className="px-3 py-1.5 rounded-xl border border-editorial-sand text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{globalLang === 'vi' ? 'Tải Study Sheet (.md)' : 'Study Sheet (.md)'}</span>
                </button>
              )}
              <button
                onClick={() => setShowSummaryModal(false)}
                className="px-3 py-1.5 rounded-xl bg-editorial-ink text-white text-xs font-semibold"
              >
                {globalLang === 'vi' ? 'Tiếp tục nói' : 'Resume'}
              </button>
            </div>
          </div>
          {renderSummaryModalBody()}
        </div>
      )}

      {/* Mobile Tab Switcher */}
      <div className={`grid grid-cols-2 gap-2 border-b border-editorial-sand dark:border-editorial-sandDark lg:hidden ${taskState === 'pre_task' ? 'hidden' : ''}`}>
        <button
          onClick={() => setMobilePanel('chat')}
          className={`border-b-2 py-2.5 text-xs font-bold ${mobilePanel === 'chat'
            ? 'border-accent-600 text-accent-700 dark:border-accent-300 dark:text-accent-300'
            : 'border-transparent text-editorial-inkMuted'
            }`}
        >
          {globalLang === 'vi' ? '1. Hội thoại' : '1. Conversation'}
        </button>
        <button
          onClick={() => setMobilePanel('coach')}
          className={`border-b-2 py-2.5 text-xs font-bold ${mobilePanel === 'coach'
            ? 'border-accent-600 text-accent-700 dark:border-accent-300 dark:text-accent-300'
            : 'border-transparent text-editorial-inkMuted'
            }`}
        >
          {globalLang === 'vi' ? '2. Sửa lỗi & Đọc theo' : '2. Feedback'}
        </button>
      </div>

      {/* 2-COLUMN WORKSPACE */}
      <div className={`grid grid-cols-1 lg:grid-cols-12 gap-5 items-start ${taskState === 'pre_task' ? 'hidden' : ''}`}>
        <div className={`lg:col-span-7 ${mobilePanel === 'chat' ? 'block' : 'hidden lg:block'}`}>
          <div className="ecu-conversation-panel rounded-none border border-t-2 border-accent-500/60 bg-editorial-creamSoft p-4 shadow-editorial dark:border-editorial-sandDark dark:bg-editorial-darkSoft sm:p-5 flex flex-col min-h-[420px] h-[min(580px,calc(100vh-320px))]">
            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {messages.map((msg, msgIdx) => {
                const isUser = msg.sender === 'user';
                const isLastAssistant = !isUser && msgIdx === messages.length - 1;
                const showTrans = revealedTranslations[msg.id] ?? autoTranslate;

                return (
                  <div key={msg.id} className={`flex gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}>
                    {!isUser && (
                      <div className="w-8 h-8 rounded-xl bg-editorial-ink text-white flex items-center justify-center shrink-0 mt-0.5 font-heading font-bold text-[10px] shadow-xs">
                        ECU
                      </div>
                    )}

                    <div className={`max-w-[88%] space-y-1.5 ${isUser ? 'items-end' : 'items-start'}`}>
                      <div
                        className={`rounded-lg border-l-2 px-4 py-3 text-sm leading-relaxed break-words ${isUser
                          ? 'border-l-0 border-r-2 border-editorial-ink bg-editorial-ink text-white dark:border-white dark:bg-white dark:text-editorial-ink shadow-xs'
                          : 'border-accent-500/70 bg-editorial-cream/80 dark:bg-editorial-dark text-editorial-ink dark:text-slate-100 border-y border-r border-editorial-sand/80 dark:border-editorial-sandDark'
                          }`}
                      >
                        <div>{isUser ? msg.text : renderInteractiveText(msg.text)}</div>
                        {!isUser && msg.textVi && showTrans && (
                          <div className="text-xs text-editorial-inkMuted dark:text-slate-400 border-t border-editorial-sand dark:border-editorial-sandDark pt-2 mt-2">
                            {msg.textVi}
                          </div>
                        )}
                      </div>

                      {isUser && (msg.audioUrl || msg.wpm || (msg.id === lastUserMsgId && !isEvaluating)) && (
                        <div className="flex items-center justify-end gap-2.5 px-1 flex-wrap">
                          {msg.audioUrl && (
                            <button
                              type="button"
                              onClick={() => {
                                const a = new Audio(msg.audioUrl!);
                                a.play().catch(() => {});
                              }}
                              className="text-[11px] font-semibold text-accent-600 hover:underline inline-flex items-center gap-1"
                            >
                              <Volume2 className="w-3 h-3" />
                              <span>{globalLang === 'vi' ? 'Nghe giọng bạn' : 'Play voice'}{msg.wpm ? ` · ${msg.wpm} WPM` : ''}</span>
                            </button>
                          )}
                          {msg.id === lastUserMsgId && !isEvaluating && (
                            <button
                              type="button"
                              onClick={handleRedoLastTurn}
                              className="text-[11px] font-semibold text-editorial-inkMuted hover:text-accent-600 inline-flex items-center gap-1"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>{globalLang === 'vi' ? 'Nói / sửa lại lượt này' : 'Redo turn'}</span>
                            </button>
                          )}
                        </div>
                      )}

                      {!isUser && (
                        <div className="flex items-center gap-3 px-1 text-xs text-editorial-inkMuted font-semibold">
                          <button
                            onClick={() => speakEnglish(msg.text, accent, speechRate)}
                            className="hover:text-accent-600 flex items-center gap-1"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                            <span>{globalLang === 'vi' ? 'Nghe' : 'Listen'}</span>
                          </button>
                          {msg.textVi && (
                            <button
                              onClick={() => toggleTranslation(msg.id)}
                              className="hover:text-accent-600"
                            >
                              {showTrans ? (globalLang === 'vi' ? 'Ẩn dịch' : 'Hide VI') : (globalLang === 'vi' ? 'Dịch tiếng Việt' : 'Translate')}
                            </button>
                          )}
                        </div>
                      )}

                      {!isUser && (msg.corrections?.length || msg.levelUpVersion) && (
                        <button
                          type="button"
                          onClick={() => setMobilePanel('coach')}
                          className="px-2.5 py-1.5 rounded-lg border border-accent-500/25 bg-accent-50/70 dark:bg-accent-500/10 text-[11px] font-bold text-accent-700 dark:text-accent-300 hover:border-accent-500 transition-colors"
                        >
                          {msg.corrections?.length
                            ? (globalLang === 'vi' ? `Xem ${msg.corrections.length} điểm cần sửa` : `Review ${msg.corrections.length} fix${msg.corrections.length > 1 ? 'es' : ''}`)
                            : (globalLang === 'vi' ? 'Xem câu nâng cấp' : 'Review the level-up sentence')}
                        </button>
                      )}

                      {isLastAssistant && !isUser && msg.nextLearningAction && (
                        <div className="p-3 rounded-2xl bg-accent-50/70 dark:bg-accent-500/10 border border-accent-500/25 space-y-2 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <div className="font-bold text-accent-700 dark:text-accent-300 inline-flex items-center gap-1.5">
                              <Lightbulb className="w-3.5 h-3.5" />
                              <span>
                                {globalLang === 'vi'
                                  ? `Lượt nâng trình: ${msg.nextLearningAction.titleVi || msg.nextLearningAction.title}`
                                  : `Next upgrade: ${msg.nextLearningAction.title}`}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setMobilePanel('coach')}
                              className="text-[10px] font-bold text-accent-700 dark:text-accent-300 hover:underline"
                            >
                              {globalLang === 'vi' ? 'Mở chi tiết' : 'Details'}
                            </button>
                          </div>
                          <p className="text-editorial-ink dark:text-slate-200 leading-relaxed">
                            {globalLang === 'vi'
                              ? msg.nextLearningAction.instructionVi || msg.nextLearningAction.instruction
                              : msg.nextLearningAction.instruction}
                          </p>
                          {msg.nextLearningAction.targetPattern && (
                            <div className="px-2.5 py-1.5 rounded-xl bg-white/80 dark:bg-editorial-dark border border-accent-500/20 font-mono text-[11px] font-semibold text-accent-700 dark:text-accent-300 break-words">
                              {msg.nextLearningAction.targetPattern}
                            </div>
                          )}
                          {msg.nextLearningAction.targetSentence && (
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <button
                                type="button"
                                onClick={() => speakEnglish(msg.nextLearningAction!.targetSentence!, accent, speechRate)}
                                className="px-2.5 py-1 rounded-lg border border-accent-500/25 bg-white/80 dark:bg-editorial-dark text-accent-700 dark:text-accent-300 font-semibold inline-flex items-center gap-1"
                              >
                                <Volume2 className="w-3 h-3" />
                                <span>{globalLang === 'vi' ? 'Nghe mẫu' : 'Listen'}</span>
                              </button>
                              {msg.nextLearningAction.type !== 'confirm_transcript' && (
                                <button
                                  type="button"
                                  onClick={() => handleStartShadowing(msg.nextLearningAction!.targetSentence)}
                                  className="px-2.5 py-1 rounded-lg bg-growth-600 text-white font-semibold inline-flex items-center gap-1"
                                >
                                  <Mic className="w-3 h-3" />
                                  <span>{globalLang === 'vi' ? 'Nói theo mẫu' : 'Drill'}</span>
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {isLastAssistant && ((msg.tieredSuggestions && msg.tieredSuggestions.length > 0) || (msg.suggestedResponses && msg.suggestedResponses.length > 0)) && (
                        <div className="space-y-1.5 pt-1.5">
                          <div className="text-[11px] font-semibold text-editorial-inkMuted">
                            {globalLang === 'vi' ? 'Gợi ý đáp theo trình độ:' : 'Level-tiered replies:'}
                          </div>
                          <div className="flex flex-col gap-1.5">
                            {(msg.tieredSuggestions && msg.tieredSuggestions.length > 0
                              ? msg.tieredSuggestions
                              : msg.suggestedResponses!.map((text, idx) => ({
                                tier: idx === 0 ? 'comfort' : idx === 1 ? 'target' : 'stretch',
                                cefr: idx === 0 ? 'A2' : idx === 1 ? 'B1' : 'B2',
                                text
                              }))
                            ).map((sug, sIdx) => (
                              <div key={sIdx} className="flex items-center gap-1.5">
                                <button
                                  onClick={() => handleSendText(sug.text)}
                                  className="flex-1 text-xs px-3 py-2 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-white dark:bg-editorial-darkSoft text-editorial-ink dark:text-slate-200 hover:border-accent-500 hover:text-accent-600 transition-colors text-left flex items-center gap-2"
                                >
                                  <span
                                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 ${sug.tier === 'stretch'
                                      ? 'bg-accent-50 text-accent-600 dark:bg-accent-500/15'
                                      : sug.tier === 'target'
                                        ? 'bg-growth-50 text-growth-600 dark:bg-growth-500/15'
                                        : 'bg-editorial-cream text-editorial-inkMuted'
                                      }`}
                                  >
                                    {sug.cefr}
                                  </span>
                                  <span className="min-w-0 break-words leading-snug">{sug.text}</span>
                                </button>
                                <button
                                  onClick={() => speakEnglish(sug.text, accent, speechRate)}
                                  className="p-2 rounded-xl border border-editorial-sand dark:border-editorial-sandDark text-editorial-inkMuted hover:text-accent-500 shrink-0"
                                >
                                  <Volume2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {isUser && (
                      <div className="w-8 h-8 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-editorial-cream dark:bg-editorial-dark text-editorial-inkMuted flex items-center justify-center shrink-0 mt-0.5">
                        <User className="w-4 h-4" />
                      </div>
                    )}
                  </div>
                );
              })}

              {isEvaluating && (
                <div className="flex items-center gap-2 text-xs text-editorial-inkMuted px-2">
                  <div className="w-3.5 h-3.5 border-2 border-accent-500 border-t-transparent rounded-full animate-spin" />
                  <span>{globalLang === 'vi' ? 'Đang chuẩn bị phản hồi...' : 'Preparing the reply...'}</span>
                </div>
              )}

              {turnError && !isEvaluating && (
                <div role="alert" className="rounded-2xl border border-pitfall-500/30 bg-pitfall-50 dark:bg-pitfall-500/10 px-3.5 py-3 text-xs space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="font-bold text-pitfall-700 dark:text-pitfall-300">
                        {globalLang === 'vi' ? 'Lượt này chưa được phân tích' : 'This turn needs another try'}
                      </div>
                      <p className="text-pitfall-700/80 dark:text-pitfall-200/80 leading-relaxed">{turnError}</p>
                    </div>
                    <button
                      type="button"
                      onClick={handleRetryTurn}
                      disabled={!retryTurnRef.current}
                      className="shrink-0 rounded-xl bg-pitfall-600 px-3 py-2 font-bold text-white disabled:opacity-40"
                    >
                      {globalLang === 'vi' ? 'Thử lại' : 'Try again'}
                    </button>
                  </div>
                  <div className="text-[11px] text-pitfall-700/70 dark:text-pitfall-200/70">
                    {globalLang === 'vi' ? 'Chưa cộng điểm cho lượt lỗi này.' : 'No points were awarded for the failed turn.'}
                  </div>
                </div>
              )}

              <div ref={chatBottomRef} />
            </div>

            <div className="pt-3 border-t border-editorial-sand dark:border-editorial-sandDark space-y-2">
              <div className="flex items-center justify-between text-xs gap-2">
                <button
                  type="button"
                  onClick={() => setShowTranslateAssist((s) => !s)}
                  className={`inline-flex items-center gap-1.5 font-semibold transition-colors ${showTranslateAssist ? 'text-accent-600' : 'text-editorial-inkMuted hover:text-accent-600'
                    }`}
                >
                  <Languages className="w-3.5 h-3.5" />
                  <span>{globalLang === 'vi' ? 'Bí từ? Nhập tiếng Việt để gợi ý' : 'Translate Vietnamese idea'}</span>
                </button>

                {micSupported && (
                  <button
                    type="button"
                    onClick={() => setAutoSendVoice((v) => !v)}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors ${autoSendVoice
                      ? 'bg-accent-50 dark:bg-accent-500/15 border-accent-500/30 text-accent-600'
                      : 'bg-editorial-cream dark:bg-editorial-dark border-editorial-sand text-editorial-inkMuted'
                      }`}
                  >
                    {autoSendVoice
                      ? (globalLang === 'vi' ? 'Mic: Tự gửi ngay' : 'Mic: Auto-send')
                      : (globalLang === 'vi' ? 'Mic: Sửa trước khi gửi' : 'Mic: Review first')}
                  </button>
                )}
              </div>

              {showTranslateAssist && (
                <div className="p-3 rounded-2xl bg-editorial-cream dark:bg-editorial-dark border border-editorial-sand dark:border-editorial-sandDark space-y-2.5 text-xs">
                  <form onSubmit={handleFetchTranslateAssist} className="flex gap-2">
                    <input
                      type="text"
                      value={viDraft}
                      onChange={(e) => setViDraft(e.target.value)}
                      placeholder={globalLang === 'vi' ? 'Ví dụ: Hôm nay trời mưa nên mình ở nhà...' : 'Vietnamese phrase...'}
                      className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-editorial-darkSoft border border-editorial-sand focus:outline-none focus:border-accent-500"
                    />
                    <button
                      type="submit"
                      disabled={!viDraft.trim() || isLoadingAssist}
                      className="px-3.5 py-2 rounded-xl bg-accent-500 text-white font-semibold disabled:opacity-40 shrink-0"
                    >
                      {isLoadingAssist ? '...' : (globalLang === 'vi' ? 'Gợi ý' : 'Suggest')}
                    </button>
                  </form>
                  {assistResult && (
                    <div className="space-y-2 pt-1">
                      <div className="p-2.5 rounded-xl bg-white dark:bg-editorial-darkSoft border border-accent-500/30 flex items-center justify-between gap-2">
                        <div>
                          <div className="text-[10px] font-bold text-accent-600 uppercase">{globalLang === 'vi' ? 'Tự nhiên' : 'Natural'}</div>
                          <div className="font-semibold text-editorial-ink dark:text-white">{assistResult.naturalOption}</div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button type="button" onClick={() => speakEnglish(assistResult.naturalOption, accent, speechRate)} className="p-1.5 rounded-lg border border-editorial-sand text-accent-500">
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              handleSendText(assistResult.naturalOption);
                              setShowTranslateAssist(false);
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-accent-500 text-white font-semibold"
                          >
                            {globalLang === 'vi' ? 'Gửi' : 'Use'}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {isRecording && (
                <div className="px-3.5 py-2.5 rounded-xl bg-pitfall-50 dark:bg-pitfall-500/15 border border-pitfall-500/30 text-xs flex items-center justify-between gap-2">
                  <span className="text-pitfall-600 dark:text-pitfall-400 font-semibold">
                    {globalLang === 'vi' ? 'Đang nghe:' : 'Listening:'}{' '}
                    <strong className="text-editorial-ink dark:text-white">{interimTranscript || '...'}</strong>
                  </span>
                  <button onClick={handleToggleVoiceChat} className="px-3 py-1 rounded-lg bg-pitfall-500 text-white font-bold shrink-0">
                    {globalLang === 'vi' ? 'Xong' : 'Done'}
                  </button>
                </div>
              )}

              {liveSpellPreview.issues.length > 0 && (
                <div className="px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-500/30 text-[11px] flex items-center justify-between gap-2">
                  <span className="text-amber-800 dark:text-amber-300 inline-flex items-center gap-1.5 truncate">
                    <SpellCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {livePreviewIsSpellingOnly
                        ? (globalLang === 'vi' ? 'Check chính tả:' : 'Spelling check:')
                        : (globalLang === 'vi' ? 'Gợi ý sửa câu:' : 'Sentence fix:')}{' '}
                      {liveSpellPreview.issues.map((it) => `${it.wrong} → ${it.correct}`).join(', ')}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setInputVal(liveSpellPreview.fixedText)}
                    className="px-2 py-0.5 rounded bg-amber-500 text-white font-bold shrink-0"
                  >
                    {globalLang === 'vi' ? 'Sửa nhanh' : 'Fix now'}
                  </button>
                </div>
              )}

              <div className="flex items-center gap-2">
                <button
                  onClick={handleToggleVoiceChat}
                  className={`px-3.5 py-2.5 rounded-lg border font-semibold text-xs inline-flex items-center gap-1.5 shrink-0 transition-colors ${isRecording
                    ? 'bg-pitfall-500 text-white border-pitfall-500'
                    : 'bg-editorial-cream dark:bg-editorial-dark border-editorial-sand text-editorial-ink dark:text-slate-200 hover:border-accent-400'
                    }`}
                >
                  {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-accent-500" />}
                  <span>
                    {isRecording ? (globalLang === 'vi' ? 'Dừng' : 'Stop') : (globalLang === 'vi' ? 'Nói' : 'Speak')}
                  </span>
                </button>

                <input
                  type="text"
                  value={inputVal}
                  onChange={(e) => setInputVal(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendText()}
                  placeholder={globalLang === 'vi' ? 'Gõ câu tiếng Anh hoặc bấm Nói...' : 'Type English or tap Speak...'}
                  className="flex-1 px-4 py-2.5 rounded-lg border border-editorial-sand dark:border-editorial-sandDark bg-editorial-cream/70 dark:bg-editorial-dark text-sm focus:outline-none focus:border-accent-500"
                />

                <button
                  onClick={() => handleSendText()}
                  disabled={!inputVal.trim() || isEvaluating}
                  className="px-4 py-2.5 rounded-lg bg-accent-500 hover:bg-accent-600 disabled:opacity-40 text-white font-semibold text-sm inline-flex items-center gap-1.5 shrink-0 shadow-xs"
                >
                  <Send className="w-4 h-4" />
                  <span>{globalLang === 'vi' ? 'Gửi' : 'Send'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT LECTURER WHITEBOARD COLUMN */}
        <div className={`lg:col-span-5 space-y-4 ${taskState === 'pre_task'
          ? 'hidden'
          : taskState === 'summary' || taskState === 'repair' || mobilePanel === 'coach'
            ? 'block'
            : 'hidden lg:block'
        }`}>
          <div className="ecu-feedback-panel rounded-none border border-t-2 border-growth-500/50 bg-editorial-creamSoft p-5 shadow-editorial dark:border-editorial-sandDark dark:bg-editorial-darkSoft space-y-4">
            <div className="flex items-center justify-between border-b border-editorial-sand/70 dark:border-editorial-sandDark pb-3">
              <span className="text-sm font-bold text-editorial-ink dark:text-white flex items-center gap-1.5">
                <span>{globalLang === 'vi' ? 'Chi tiết sau lượt' : 'Turn details'}</span>
              </span>
              {latestEvaluation && latestEvaluation.scoringAvailable !== false && scoredTurnEvaluations.length >= 3 ? (
                <span className="px-2.5 py-0.5 rounded-full bg-growth-50 text-growth-700 text-xs font-bold">
                  CEFR {latestEvaluation.detectedCefr || latestEvaluation.cefrLevel} · {latestEvaluation.overallScore}/100
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full bg-accent-50 text-accent-600 text-[11px] font-semibold">
                  {globalLang === 'vi' ? 'Cần thêm bằng chứng' : 'More evidence needed'}
                </span>
              )}
            </div>

            {!latestEvaluation ? (
              <div className="space-y-3 py-2 text-xs">
                <p className="text-editorial-inkMuted leading-relaxed">
                  {globalLang === 'vi'
                    ? 'Ngay sau câu trả lời đầu tiên của bạn (bằng giọng nói hoặc chữ), phần phản hồi sẽ hiển thị trực tiếp tại đây:'
                    : 'After your first spoken or typed turn, your feedback will appear here:'}
                </p>
                <div className="space-y-2">
                  {[
                    {
                      title: globalLang === 'vi' ? 'Đánh giá trình độ CEFR & IELTS Band' : 'CEFR & IELTS Assessment',
                      desc: globalLang === 'vi' ? 'Tự điều chỉnh độ khó câu hỏi & từ vựng vừa sức bạn' : 'Adapts phrasing & questions to your real ability'
                    },
                    {
                      title: globalLang === 'vi' ? 'Soát lỗi, đối chiếu câu & phát âm' : 'Spelling, Word Diff & IPA Alerts',
                      desc: globalLang === 'vi' ? 'Nhìn rõ chỗ sai, lỗi lặp và mẹo phát âm cho người Việt' : 'Highlights edits inline plus pronunciation stress cues'
                    },
                    {
                      title: globalLang === 'vi' ? 'Nâng cấp 3 tầng & Lưu thẻ ôn' : '3-Tier Ladder & SRS Boosters',
                      desc: globalLang === 'vi' ? 'Từ chuẩn đúng → Bản xứ tự nhiên → Chuyên sâu C1' : 'Accurate → Natural Native → Executive C1'
                    }
                  ].map((item, i) => (
                    <div key={i} className="p-3 rounded-2xl bg-editorial-cream/70 dark:bg-editorial-dark border border-editorial-sand/60 dark:border-editorial-sandDark flex items-start gap-2.5">
                      <span className="w-6 h-6 rounded-lg bg-editorial-ink text-white text-[10px] font-bold flex items-center justify-center shrink-0">{String(i + 1).padStart(2, '0')}</span>
                      <div>
                        <div className="font-bold text-editorial-ink dark:text-white">{item.title}</div>
                        <div className="text-[11px] text-editorial-inkMuted">{item.desc}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <SpeakingCoachPanel
                evaluation={latestEvaluation}
                turnEvaluations={turnEvaluations}
                globalLang={globalLang}
                levelMode={levelMode}
                tutorLevel={tutorLevel}
                accent={accent}
                speechRate={speechRate}
                savedMistakeIds={savedMistakeIds}
                savingSrsKey={savingSrsKey}
                isShadowing={isShadowing}
                shadowTranscript={shadowTranscript}
                shadowResult={shadowResult}
                userAudioUrl={latestUserAudioUrl}
                onSaveToSrs={handleSaveMistakeToSrs}
                onStartShadowing={handleStartShadowing}
                onOpenDictionary={openDictionary}
                onJumpToGrammarLesson={(lessonId) => {
                  endVoiceCall();
                  jumpToGrammarLesson(lessonId);
                }}
                renderInteractiveText={renderInteractiveText}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
