'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useLearning } from '../../context/LearningContext';
import { ChatMessage } from '../../types';
import {
  speakEnglish,
  stopSpeaking,
  createSpeechRecognizer,
  isSpeechRecognitionSupported,
  AccentType
} from '../../utils/speech';
import {
  evaluateSpeakingWithAI,
  SpeakingEvaluationResult,
  requestTranslateAssist,
  TranslateAssistResult
} from '../../lib/aiService';
import {
  fetchAiStatus,
  recordMistake,
  createQuickSrsCard,
  saveSpeakingSession,
  fetchSpeakingHistory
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
  Bot,
  Sparkles,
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
  Languages,
  HelpCircle,
  Clock,
  BookmarkPlus,
  Lightbulb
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

const FREE_TALK_TOPIC: SpeakingTopic = {
  id: 'free-talk',
  titleEn: 'Free Voice Chat with Emma',
  titleVi: 'Trò chuyện tự do cùng Emma (Voice AI)',
  categoryEn: 'Open Voice Chat',
  categoryVi: 'Tự do · Giống GPT Voice',
  roleEn: 'Open 1-on-1 voice call — talk about anything on your mind',
  roleVi: 'Nói bất cứ chuyện gì bạn muốn: công việc, đời sống, cảm xúc, hỏi đáp tự nhiên',
  starterQuestion:
    "Hey there! It's great to talk with you. How's your day going so far—anything interesting on your mind?",
  starterQuestionVi:
    'Chào bạn! Rất vui được nói chuyện cùng bạn. Hôm nay của bạn thế nào, có chuyện gì vui hay muốn chia sẻ không?',
  missionsVi: [],
  missionsEn: [],
  sampleResponses: [
    'Today was pretty busy, honestly I just want to relax a bit.',
    "I'm doing great! I wanted to practice talking about my work.",
    'Hey Emma! Can we talk about travel and movies today?'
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
    roleEn: 'You: Customer · Emma: Barista / Waiter',
    roleVi: 'Bạn: Khách hàng · Emma: Nhân viên quán',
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
    roleEn: 'You: Yourself · Emma: Friendly Friend',
    roleVi: 'Bạn: Chính bạn · Emma: Người bạn nước ngoài',
    starterQuestion: 'Hey! Good to catch up. How do you usually unwind after a long week?',
    starterQuestionVi: 'Chào bạn! Rất vui được trò chuyện. Sau một tuần bận rộn bạn thường thư giãn thế nào?',
    missionsVi: [
      'Kể ít nhất 1 sở thích hoặc thói quen cuối tuần',
      'Giải thích ngắn gọn lý do bạn thích hoạt động đó',
      'Hỏi lại Emma hoặc chia sẻ ví dụ cụ thể'
    ],
    missionsEn: [
      'Share a hobby or weekend routine',
      'Give one reason why you enjoy it',
      'Ask Emma back or give an example'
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
    roleEn: 'You: Candidate · Emma: Hiring Manager',
    roleVi: 'Bạn: Ứng viên · Emma: Người phỏng vấn',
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
    roleEn: 'You: Traveler · Emma: Hotel Receptionist',
    roleVi: 'Bạn: Du khách · Emma: Lễ tân khách sạn',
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
    roleEn: 'You: Speaker · Emma: IELTS Partner',
    roleVi: 'Bạn: Thí sinh · Emma: Giám khảo / Bạn luyện',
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
    showToast
  } = useLearning();

  const [inSession, setInSession] = useState<boolean>(false);
  const [interfaceMode, setInterfaceMode] = useState<InterfaceMode>('voice_call');
  const [mobilePanel, setMobilePanel] = useState<'chat' | 'coach'>('chat');

  const [accent, setAccent] = useState<AccentType>(preferredAccent);
  const [speechRate, setSpeechRate] = useState<number>(preferredSpeechRate);
  const [activeTopicId, setActiveTopicId] = useState<string>(FREE_TALK_TOPIC.id);

  // Coach Customization
  const [showCoachOptions, setShowCoachOptions] = useState<boolean>(false);
  const [tutorLevel, setTutorLevel] = useState<'A2' | 'B1-B2' | 'C1'>(targetLevel);
  const [persona, setPersona] = useState<'friendly' | 'examiner' | 'business'>('friendly');
  const [correctionStrictness, setCorrectionStrictness] = useState<'gentle' | 'detailed'>('gentle');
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

  const [aiStatus, setAiStatus] = useState<{ configured: boolean; provider: string; model: string }>({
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

  // Conversation & Input States
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputVal, setInputVal] = useState<string>('');
  const [interimTranscript, setInterimTranscript] = useState<string>('');
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [voiceStatus, setVoiceStatus] = useState<'idle' | 'listening' | 'thinking' | 'speaking'>('idle');
  const [revealedTranslations, setRevealedTranslations] = useState<Record<string, boolean>>({});
  const [savedMistakeIds, setSavedMistakeIds] = useState<Record<string, boolean>>({});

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
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);
  const [showSummaryModal, setShowSummaryModal] = useState<boolean>(false);

  // Shadowing on nativeUpgrade
  const [isShadowing, setIsShadowing] = useState<boolean>(false);
  const [shadowTranscript, setShadowTranscript] = useState<string>('');
  const [shadowResult, setShadowResult] = useState<{
    percent: number;
    wordStates: Array<{ word: string; matched: boolean }>;
  } | null>(null);

  const recognitionRef = useRef<any>(null);
  const shadowRecRef = useRef<any>(null);
  const chatBottomRef = useRef<HTMLDivElement>(null);
  const callActiveRef = useRef<boolean>(false);
  const autoCallLoopRef = useRef<boolean>(true);
  const autoSendVoiceRef = useRef<boolean>(true);
  const messagesRef = useRef<ChatMessage[]>([]);
  const neuralVoiceRef = useRef(preferredNeuralVoice);
  const silenceMsRef = useRef<number>(preferredSilencePauseMs);
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startListeningInCallRef = useRef<() => void>(() => {});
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

  useEffect(() => {
    fetchAiStatus().then(setAiStatus);
    fetchSpeakingHistory(userProfile?.id).then(setSessionHistoryList);
  }, [userProfile?.id]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = localStorage.getItem('vivid_speaking_prefs');
      if (raw) {
        const p = JSON.parse(raw);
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
    } catch {}
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    localStorage.setItem(
      'vivid_speaking_prefs',
      JSON.stringify({
        persona,
        correctionStrictness,
        replyLength,
        autoTts,
        autoTranslate,
        autoCallLoop,
        autoSendVoice
      })
    );
  }, [persona, correctionStrictness, replyLength, autoTts, autoTranslate, autoCallLoop, autoSendVoice]);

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
      } catch {}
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

  const sayAsEmma = (text: string, onPlaybackStart?: () => void) => {
    return speakEnglish(text, accent, speechRate, {
      neuralVoice: neuralVoiceRef.current,
      onStart: onPlaybackStart
    });
  };

  const enterScenario = (topic: SpeakingTopic, mode: InterfaceMode) => {
    stopSpeaking();
    stopAudioMeter();
    setActiveTopicId(topic.id);
    setInterfaceMode(mode);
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
    setShowSummaryModal(false);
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

    if (mode === 'voice_call') {
      setTimeout(() => {
        setCallActive(true);
        callActiveRef.current = true;
        setVoiceStatus(neuralVoiceRef.current === 'browser' ? 'speaking' : 'thinking');
        sayAsEmma(topic.starterQuestion, () => {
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
    } else if (autoTts) {
      sayAsEmma(topic.starterQuestion);
    }
  };

  const handleFinishSession = async (returnToLobby: boolean = false) => {
    endVoiceCall();
    if (turnEvaluations.length > 0) {
      const avg = Math.round(
        turnEvaluations.reduce((s, e) => s + e.overallScore, 0) / turnEvaluations.length
      );
      const lastCefr = turnEvaluations[turnEvaluations.length - 1]?.cefrLevel || 'B1';
      await saveSpeakingSession({
        userId: userProfile?.id,
        topicId: activeTopic.id,
        topicTitle: globalLang === 'vi' ? activeTopic.titleVi : activeTopic.titleEn,
        turnsCount: turnEvaluations.length,
        avgScore: avg,
        cefrLevel: lastCefr
      });
      fetchSpeakingHistory(userProfile?.id).then(setSessionHistoryList);
    }
    if (returnToLobby) {
      setInSession(false);
    } else {
      setShowSummaryModal(true);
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
      roleEn: 'You & Emma · Custom Scenario',
      roleVi: 'Bạn & Emma · Nhập vai tự do',
      starterQuestion: prompt,
      starterQuestionVi: `Hãy bắt đầu nói chuyện về "${customScenarioTitle.trim()}".`,
      missionsVi: [
        'Mở đầu tự nhiên đúng bối cảnh đã chọn',
        'Trả lời hoặc đặt câu hỏi qua lại với Emma',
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
    setCallActive(true);
    callActiveRef.current = true;
    setVoiceStatus(neuralVoiceRef.current === 'browser' ? 'speaking' : 'thinking');
    const latestList = messagesRef.current;
    const starterText = latestList[latestList.length - 1]?.text || activeTopic.starterQuestion;
    sayAsEmma(starterText, () => {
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
      } catch {}
    }
    setCallActive(false);
    setVoiceStatus('idle');
    setIsRecording(false);
    setInterimTranscript('');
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

    // Immediate barge-in: stop Emma speaking if active
    clearSilenceTimer();
    stopSpeaking();
    setVoiceStatus('listening');
    setIsRecording(true);
    setInterimTranscript('');
    startAudioMeter();

    let buffer = '';
    let liveInterim = '';

    const scheduleSilenceSend = () => {
      clearSilenceTimer();
      if (!autoCallLoopRef.current) return;
      silenceTimerRef.current = setTimeout(() => {
        if ((buffer + ' ' + liveInterim).trim() && recognitionRef.current) {
          try {
            recognitionRef.current.stop();
          } catch {}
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
      () => {
        clearSilenceTimer();
        stopAudioMeter();
        setVoiceStatus('idle');
        setIsRecording(false);
      },
      () => {
        clearSilenceTimer();
        stopAudioMeter();
        setIsRecording(false);
        const fullSpoken = `${buffer} ${liveInterim}`.trim();
        if (fullSpoken) {
          handleUserSpokenInput(fullSpoken);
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
        }
      }
    );

    if (recognizer) {
      recognitionRef.current = recognizer;
      try {
        recognizer.start();
      } catch {}
    }
  };

  startListeningInCallRef.current = startListeningInCall;

  const stopListeningInCall = () => {
    clearSilenceTimer();
    stopAudioMeter();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
    }
  };

  // Interactive 1-Tap Orb Action (just like ChatGPT Voice)
  const handleOrbTap = () => {
    if (!callActive) {
      startVoiceCall();
      return;
    }
    if (voiceStatus === 'speaking') {
      // Barge-in! Interrupt Emma immediately and listen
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

  const handleUserSpokenInput = async (text: string) => {
    setIsRecording(false);
    setInterimTranscript('');
    setVoiceStatus('thinking');

    if (!recordGuestSpeakingTurn()) {
      setVoiceStatus('idle');
      return;
    }

    const userMsg: ChatMessage = {
      id: 'user-' + Date.now(),
      sender: 'user',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    const nextHistory = [...messagesRef.current, userMsg];
    messagesRef.current = nextHistory;
    setMessages(nextHistory);
    addXp(25, 'Luyện đàm thoại tiếng Anh');

    await processAiTutorResponse(text, nextHistory, true);
  };

  const handleSendText = async (textToSend?: string) => {
    const text = (textToSend || inputVal).trim();
    if (!text) return;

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
    addXp(20, 'Gửi câu trả lời luyện nói');

    await processAiTutorResponse(text, nextHistory, interfaceMode === 'voice_call');
  };

  const processAiTutorResponse = async (
    userText: string,
    conversationHistory: ChatMessage[],
    isFromCall: boolean = false
  ) => {
    setIsEvaluating(true);
    setShadowResult(null);
    setShadowTranscript('');
    let evaluation: SpeakingEvaluationResult | null = null;

    const userTurnCount = conversationHistory.filter((m) => m.sender === 'user').length;

    try {
      evaluation = await evaluateSpeakingWithAI({
        transcript: userText,
        topicTitle: activeTopic.titleEn,
        starterQuestion: activeTopic.starterQuestion,
        targetWords: activeTopic.targetWords,
        history: conversationHistory.map((m) => ({ sender: m.sender, text: m.text })),
        turnIndex: Math.max(0, userTurnCount - 1),
        lang: globalLang,
        userLevel: tutorLevel,
        persona,
        correctionStrictness,
        replyLength
      });
      setLatestEvaluation(evaluation);
      setTurnEvaluations((prev) => [...prev, evaluation!]);

      if (evaluation && Array.isArray(evaluation.diagnosedMistakes) && evaluation.diagnosedMistakes.length > 0) {
        for (const m of evaluation.diagnosedMistakes) {
          await recordMistake({
            userId: userProfile?.id,
            category: 'grammar',
            topicId: activeTopic.id,
            topicTitle: globalLang === 'vi' ? activeTopic.titleVi : activeTopic.titleEn,
            questionText: userText,
            wrongAnswer: m.original,
            correctAnswer: m.correction,
            quickRule: m.reason,
            similarExample: evaluation.nativeUpgrade
          });
        }
        refreshDeficitCount();
      }
    } catch (err) {
      console.error('Failed to evaluate speaking:', err);
    } finally {
      setIsEvaluating(false);
    }

    const responseText =
      evaluation?.aiReplyText || "Oh really? Tell me a bit more about that—I'm curious!";
    const responseVi =
      evaluation?.aiReplyTextVi || 'Ồ thật sao? Kể mình nghe thêm chút đi!';

    const newId = 'tutor-' + Date.now();
    const tutorMsg: ChatMessage = {
      id: newId,
      sender: 'assistant',
      text: responseText,
      textVi: responseVi,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      corrections:
        evaluation && evaluation.diagnosedMistakes.length > 0
          ? evaluation.diagnosedMistakes.map((m) => ({
              original: m.original,
              improved: m.correction,
              explanationVi: m.reason
            }))
          : undefined,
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

    if (autoTts || isFromCall) {
      if (isFromCall) {
        setVoiceStatus(neuralVoiceRef.current === 'browser' ? 'speaking' : 'thinking');
      }
      sayAsEmma(responseText, () => {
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
        } catch {}
      }
      setIsRecording(false);
      return;
    }

    stopSpeaking();
    let captured = '';
    setInterimTranscript('');
    const recognizer = createSpeechRecognizer(
      (chunk) => {
        captured = `${captured} ${chunk}`.trim();
        setInterimTranscript(captured);
      },
      () => {
        setIsRecording(false);
      },
      () => {
        setIsRecording(false);
        const finalSpoken = captured.trim();
        setInterimTranscript('');
        if (finalSpoken) {
          if (autoSendVoiceRef.current) {
            handleSendText(finalSpoken);
          } else {
            setInputVal((prev) => (prev ? `${prev} ${finalSpoken}` : finalSpoken));
          }
        }
      },
      accent,
      {
        continuous: true,
        onInterim: (interim) => setInterimTranscript(`${captured} ${interim}`.trim())
      }
    );

    if (recognizer) {
      recognitionRef.current = recognizer;
      try {
        recognizer.start();
        setIsRecording(true);
      } catch {}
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

  const handleStartShadowing = () => {
    if (!latestEvaluation?.nativeUpgrade) return;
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
      } catch {}
      setIsShadowing(false);
      return;
    }

    let captured = '';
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
        if (captured.trim() && latestEvaluation?.nativeUpgrade) {
          const match = computeShadowingMatch(latestEvaluation.nativeUpgrade, captured);
          setShadowResult(match);
          if (match.percent >= 70) {
            addXp(25, 'Hoàn thành Shadowing');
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
      } catch {}
    }
  };

  const toggleTranslation = (id: string) => {
    setRevealedTranslations((prev) => ({
      ...prev,
      [id]: !(prev[id] ?? autoTranslate)
    }));
  };

  const handleSaveMistakeToSrs = async (word: string, rule: string, example: string) => {
    await createQuickSrsCard({
      userId: userProfile?.id,
      word,
      topic: globalLang === 'vi' ? activeTopic.titleVi : activeTopic.titleEn,
      quickRule: rule,
      example
    });
    setSavedMistakeIds((prev) => ({ ...prev, [word]: true }));
  };

  const handleRedoLastTurn = () => {
    const lastUserIdx = messages.findLastIndex((m) => m.sender === 'user');
    if (lastUserIdx === -1) return;
    const removedText = messages[lastUserIdx].text;
    setMessages((prev) => prev.slice(0, lastUserIdx));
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

  const avgScores =
    turnEvaluations.length > 0
      ? {
          overall: Math.round(turnEvaluations.reduce((s, e) => s + e.overallScore, 0) / turnEvaluations.length),
          fluency: Math.round(turnEvaluations.reduce((s, e) => s + e.fluencyScore, 0) / turnEvaluations.length),
          grammar: Math.round(turnEvaluations.reduce((s, e) => s + e.grammarScore, 0) / turnEvaluations.length),
          vocab: Math.round(turnEvaluations.reduce((s, e) => s + e.vocabularyScore, 0) / turnEvaluations.length),
          cefr: turnEvaluations[turnEvaluations.length - 1]?.cefrLevel || 'B1'
        }
      : null;

  const micSupported = isSpeechRecognitionSupported();
  const hasCoachFeedback =
    Boolean(latestEvaluation?.nativeUpgrade) ||
    Boolean(latestEvaluation?.diagnosedMistakes && latestEvaluation.diagnosedMistakes.length > 0);

  // ============================================================================
  // SCREEN 1: FRIENDLY VOICE-FIRST LOBBY
  // ============================================================================
  if (!inSession) {
    return (
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Top Title + AI Engine Status + Options */}
        <div className="card-editorial p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-accent-500 to-streak-500 text-white flex items-center justify-center font-heading font-bold text-base shrink-0 shadow-sm">
              <Headphones className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="font-heading text-xl sm:text-2xl font-bold text-editorial-ink dark:text-white">
                  {globalLang === 'vi' ? 'Trò chuyện Voice AI với Emma' : 'Voice Chat Studio with Emma'}
                </h1>
                <span
                  className={`px-2.5 py-0.5 rounded-lg text-xs font-semibold ${
                    aiStatus.configured
                      ? 'bg-growth-50 text-growth-600 dark:bg-growth-500/15 dark:text-growth-400'
                      : 'bg-editorial-cream text-editorial-inkMuted border border-editorial-sand'
                  }`}
                >
                  {aiStatus.configured
                    ? `Live AI · ${aiStatus.model || aiStatus.provider.toUpperCase()}`
                    : (globalLang === 'vi' ? 'ESL Coach · Tích hợp sẵn' : 'Built-in ESL Coach')}
                </span>
              </div>
              <p className="text-sm text-editorial-inkMuted dark:text-slate-400 max-w-2xl">
                {globalLang === 'vi'
                  ? 'Nói chuyện tự nhiên qua micro giống ChatGPT Voice — không gò bó kịch bản, ngắt lời bất cứ lúc nào và chỉnh câu nhẹ nhàng.'
                  : 'Natural real-time voice conversation like ChatGPT Voice — no rigid script, instant barge-in, gentle feedback.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {!isAuthenticated ? (
              <span className="px-3 py-1.5 rounded-xl bg-streak-50 dark:bg-streak-500/15 text-streak-600 dark:text-streak-400 text-xs font-semibold">
                {globalLang === 'vi' ? `Dùng thử: ${guestSpeakingTurns}/3 lượt` : `Guest: ${guestSpeakingTurns}/3`}
              </span>
            ) : (
              <span className="px-3 py-1.5 rounded-xl bg-growth-50 dark:bg-growth-500/15 text-growth-600 dark:text-growth-400 text-xs font-semibold">
                {globalLang === 'vi' ? 'Không giới hạn' : 'Unlimited'}
              </span>
            )}
            <button
              onClick={() => setShowCoachOptions((s) => !s)}
              className="px-3.5 py-2 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-white dark:bg-editorial-dark text-xs font-semibold text-editorial-ink dark:text-slate-200 hover:border-accent-500 inline-flex items-center gap-1.5 transition-colors"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-accent-500" />
              <span>{globalLang === 'vi' ? 'Tùy chỉnh AI' : 'Options'}</span>
            </button>
          </div>
        </div>

        {/* Optional Coach Settings Drawer */}
        {showCoachOptions && (
          <div className="card-editorial p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div className="space-y-1.5">
              <label className="font-bold text-editorial-ink dark:text-white block">
                {globalLang === 'vi' ? 'Trình độ nói chuyện' : 'Speaking Level'}
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['A2', 'B1-B2', 'C1'] as const).map((lv) => (
                  <button
                    key={lv}
                    onClick={() => setTutorLevel(lv)}
                    className={`py-2 rounded-lg border font-semibold ${
                      tutorLevel === lv
                        ? 'bg-accent-500 text-white border-transparent'
                        : 'bg-editorial-cream dark:bg-editorial-dark border-editorial-sand dark:border-editorial-sandDark text-editorial-inkMuted'
                    }`}
                  >
                    {lv}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-editorial-ink dark:text-white block">
                {globalLang === 'vi' ? 'Tính cách Emma' : 'Personality'}
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'friendly' as const, vi: 'Bạn thân', en: 'Friendly' },
                  { id: 'examiner' as const, vi: 'IELTS', en: 'IELTS' },
                  { id: 'business' as const, vi: 'Công sở', en: 'Work' }
                ].map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setPersona(p.id)}
                    className={`py-2 rounded-lg border font-semibold ${
                      persona === p.id
                        ? 'bg-editorial-ink text-white dark:bg-white dark:text-editorial-ink border-transparent'
                        : 'bg-editorial-cream dark:bg-editorial-dark border-editorial-sand dark:border-editorial-sandDark text-editorial-inkMuted'
                    }`}
                  >
                    {globalLang === 'vi' ? p.vi : p.en}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-editorial-ink dark:text-white block">
                {globalLang === 'vi' ? 'Giọng & Tốc độ' : 'Voice & Speed'}
              </label>
              <div className="flex gap-1.5">
                <button
                  onClick={() => setAccent(accent === 'en-US' ? 'en-GB' : 'en-US')}
                  className="flex-1 py-2 px-2 rounded-lg border border-editorial-sand dark:border-editorial-sandDark bg-editorial-cream dark:bg-editorial-dark font-semibold"
                >
                  {accent === 'en-US' ? (globalLang === 'vi' ? 'Mỹ (US)' : 'US English') : (globalLang === 'vi' ? 'Anh (UK)' : 'UK English')}
                </button>
                <button
                  onClick={() => setSpeechRate((r) => (r < 0.85 ? 0.95 : r < 1.0 ? 1.1 : 0.75))}
                  className="flex-1 py-2 px-2 rounded-lg border border-editorial-sand dark:border-editorial-sandDark bg-editorial-cream dark:bg-editorial-dark font-semibold"
                >
                  {speechRate < 0.85 ? '0.75x' : speechRate > 1.0 ? '1.1x' : '0.95x'}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-editorial-ink dark:text-white block">
                {globalLang === 'vi' ? 'Sửa lỗi & Phụ đề' : 'Corrections & Subtitles'}
              </label>
              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() => setCorrectionStrictness((c) => (c === 'gentle' ? 'detailed' : 'gentle'))}
                  className="px-2.5 py-2 rounded-lg border border-editorial-sand dark:border-editorial-sandDark bg-editorial-cream dark:bg-editorial-dark font-semibold"
                >
                  {correctionStrictness === 'detailed' ? (globalLang === 'vi' ? 'Chấm kỹ lỗi' : 'Detailed Fixes') : (globalLang === 'vi' ? 'Nhẹ nhàng' : 'Gentle')}
                </button>
                <button
                  onClick={() => setAutoTranslate((v) => !v)}
                  className={`px-2.5 py-2 rounded-lg border font-semibold ${
                    autoTranslate
                      ? 'bg-growth-50 text-growth-600 border-growth-500/30'
                      : 'bg-editorial-cream border-editorial-sand text-editorial-inkMuted'
                  }`}
                >
                  {autoTranslate ? (globalLang === 'vi' ? '✓ Kèm dịch' : '✓ Subtitles') : (globalLang === 'vi' ? 'Chỉ EN' : 'EN Only')}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* HERO CARD: 1-Tap Free Talk (ChatGPT Voice Style) */}
        <div className="card-editorial p-6 sm:p-8 bg-gradient-to-br from-editorial-cream via-white to-accent-50/40 dark:from-editorial-dark dark:via-editorial-darkSoft dark:to-accent-950/20 border-accent-500/30 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            {/* Ambient Preview Orb */}
            <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
              <span className="absolute inset-0 rounded-full bg-accent-500/20 animate-ping" style={{ animationDuration: '3s' }} />
              <div className="relative w-16 h-16 rounded-full bg-gradient-to-tr from-accent-500 via-streak-500 to-accent-400 shadow-lg flex items-center justify-center text-white">
                <Mic className="w-7 h-7" />
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-accent-50 dark:bg-accent-500/15 text-accent-600 dark:text-accent-300 text-[11px] font-bold">
                <Sparkles className="w-3 h-3" />
                <span>{globalLang === 'vi' ? 'Nói tự do như gọi GPT Voice' : 'Open GPT-Style Voice'}</span>
              </div>
              <h2 className="font-heading text-xl font-bold text-editorial-ink dark:text-white">
                {globalLang === 'vi' ? FREE_TALK_TOPIC.titleVi : FREE_TALK_TOPIC.titleEn}
              </h2>
              <p className="text-xs sm:text-sm text-editorial-inkMuted max-w-xl leading-relaxed">
                {globalLang === 'vi' ? FREE_TALK_TOPIC.roleVi : FREE_TALK_TOPIC.roleEn}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full md:w-auto shrink-0">
            <button
              onClick={() => enterScenario(FREE_TALK_TOPIC, 'voice_call')}
              className="px-6 py-3.5 rounded-2xl bg-accent-500 hover:bg-accent-600 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition-all"
            >
              <PhoneCall className="w-4 h-4" />
              <span>{globalLang === 'vi' ? 'Bấm để nói chuyện ngay' : 'Start Voice Chat'}</span>
            </button>
            <button
              onClick={() => enterScenario(FREE_TALK_TOPIC, 'interactive_chat')}
              className="px-4 py-3.5 rounded-2xl border border-editorial-sand dark:border-editorial-sandDark bg-white dark:bg-editorial-dark text-editorial-ink dark:text-slate-200 hover:border-accent-500 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
            >
              <MessageSquare className="w-4 h-4" />
              <span>{globalLang === 'vi' ? 'Chat chữ' : 'Text Chat'}</span>
            </button>
          </div>
        </div>

        {/* Optional Situational Starters */}
        <div className="space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-editorial-inkMuted px-1">
            {globalLang === 'vi'
              ? 'Hoặc chọn chủ đề gợi mở (nếu muốn nhập vai cụ thể):'
              : 'Or pick a situational starter:'}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {SPEAKING_TOPICS.map((topic) => (
              <div key={topic.id} className="card-editorial p-5 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <span className="inline-block px-2.5 py-0.5 rounded-lg bg-editorial-cream dark:bg-editorial-dark border border-editorial-sand dark:border-editorial-sandDark text-editorial-inkMuted text-[11px] font-semibold">
                    {globalLang === 'vi' ? topic.categoryVi : topic.categoryEn}
                  </span>
                  <div>
                    <h3 className="font-heading text-base font-bold text-editorial-ink dark:text-white">
                      {globalLang === 'vi' ? topic.titleVi : topic.titleEn}
                    </h3>
                    <p className="text-xs text-editorial-inkMuted mt-0.5">
                      {globalLang === 'vi' ? topic.roleVi : topic.roleEn}
                    </p>
                  </div>
                </div>

                <div className="flex gap-2 pt-3 border-t border-editorial-sand dark:border-editorial-sandDark">
                  <button
                    onClick={() => enterScenario(topic, 'voice_call')}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-accent-500 hover:bg-accent-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <PhoneCall className="w-3.5 h-3.5" />
                    <span>{globalLang === 'vi' ? 'Nói Voice 1:1' : 'Voice Chat'}</span>
                  </button>
                  <button
                    onClick={() => enterScenario(topic, 'interactive_chat')}
                    className="py-2.5 px-3 rounded-xl border border-editorial-sand dark:border-editorial-sandDark text-editorial-ink dark:text-slate-200 hover:border-accent-500 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>{globalLang === 'vi' ? 'Chat' : 'Chat'}</span>
                  </button>
                </div>
              </div>
            ))}

            {/* Custom Topic Card */}
            <div className="card-editorial p-5 border-dashed flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <span className="inline-block px-2.5 py-0.5 rounded-lg bg-accent-50 dark:bg-accent-500/15 text-accent-600 dark:text-accent-300 text-[11px] font-semibold">
                  {globalLang === 'vi' ? 'Chủ đề riêng' : 'Custom'}
                </span>
                <h3 className="font-heading text-base font-bold text-editorial-ink dark:text-white">
                  {globalLang === 'vi' ? 'Nói về chủ đề bạn tự chọn' : 'Talk About Any Topic'}
                </h3>
                <p className="text-xs text-editorial-inkMuted leading-relaxed">
                  {globalLang === 'vi'
                    ? 'Nhập bất kỳ chủ đề nào bạn thích (review phim, họp sếp, tâm sự...) để gọi với Emma.'
                    : 'Enter any topic or situation you want to talk through.'}
                </p>
              </div>

              {!showCustomForm ? (
                <button
                  onClick={() => setShowCustomForm(true)}
                  className="w-full py-2.5 rounded-xl border border-accent-500/40 bg-accent-50 dark:bg-accent-500/15 text-accent-600 dark:text-accent-300 text-xs font-semibold flex items-center justify-center gap-1.5 hover:border-accent-500 transition-colors"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>{globalLang === 'vi' ? 'Nhập chủ đề riêng' : 'Custom Topic'}</span>
                </button>
              ) : (
                <form onSubmit={(e) => handleApplyCustomTopic(e, 'voice_call')} className="space-y-2">
                  <input
                    type="text"
                    required
                    value={customScenarioTitle}
                    onChange={(e) => setCustomScenarioTitle(e.target.value)}
                    placeholder={globalLang === 'vi' ? 'Ví dụ: Thảo luận dự án mới...' : 'Topic...'}
                    className="w-full px-3 py-2 rounded-xl bg-editorial-cream dark:bg-editorial-dark border border-editorial-sand dark:border-editorial-sandDark text-xs focus:outline-none focus:border-accent-500"
                  />
                  <input
                    type="text"
                    value={customStarterPrompt}
                    onChange={(e) => setCustomStarterPrompt(e.target.value)}
                    placeholder={globalLang === 'vi' ? 'Câu mở đầu tiếng Anh (tùy chọn)' : 'Starter (optional)'}
                    className="w-full px-3 py-2 rounded-xl bg-editorial-cream dark:bg-editorial-dark border border-editorial-sand dark:border-editorial-sandDark text-xs focus:outline-none focus:border-accent-500"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setShowCustomForm(false)}
                      className="px-3 py-2 rounded-xl border border-editorial-sand text-xs font-semibold text-editorial-inkMuted"
                    >
                      {globalLang === 'vi' ? 'Hủy' : 'Cancel'}
                    </button>
                    <button
                      type="submit"
                      className="flex-1 py-2 rounded-xl bg-accent-500 text-white text-xs font-semibold"
                    >
                      {globalLang === 'vi' ? 'Gọi ngay →' : 'Call Now →'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>

        {/* Past Speaking Sessions History */}
        {sessionHistoryList.length > 0 && (
          <div className="card-editorial p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-editorial-ink dark:text-white">
              <Clock className="w-4 h-4 text-accent-500" />
              <span>{globalLang === 'vi' ? 'Các buổi trò chuyện gần đây' : 'Recent Sessions'}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {sessionHistoryList.slice(0, 4).map((s, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-editorial-cream dark:bg-editorial-dark border border-editorial-sand dark:border-editorial-sandDark text-xs space-y-1"
                >
                  <div className="font-bold text-editorial-ink dark:text-white truncate">{s.topicTitle}</div>
                  <div className="flex items-center justify-between text-editorial-inkMuted">
                    <span>{s.turnsCount} {globalLang === 'vi' ? 'lượt' : 'turns'} · CEFR {s.cefrLevel}</span>
                    <span className="font-bold text-growth-600">{s.avgScore}/100</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ============================================================================
  // SCREEN 2: CHATGPT VOICE STUDIO (Default) OR TEXT CHAT WORKSPACE
  // ============================================================================
  if (interfaceMode === 'voice_call') {
    const orbScale = isRecording ? 1 + Math.min(0.28, micLevel * 0.32) : voiceStatus === 'speaking' ? 1.06 : 1;

    return (
      <div className="max-w-3xl mx-auto space-y-4">
        {/* Clean Minimal Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => handleFinishSession(true)}
              className="px-3 py-1.5 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-white dark:bg-editorial-darkSoft text-xs font-semibold text-editorial-ink dark:text-slate-200 hover:border-accent-500 inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{globalLang === 'vi' ? 'Quay lại' : 'Back'}</span>
            </button>
            <div className="text-xs">
              <div className="font-bold text-editorial-ink dark:text-white flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${callActive ? 'bg-growth-500 animate-pulse' : 'bg-editorial-sand'}`} />
                <span className="truncate max-w-[180px] sm:max-w-xs">
                  {globalLang === 'vi' ? activeTopic.titleVi : activeTopic.titleEn}
                </span>
              </div>
              <div className="text-[11px] text-editorial-inkMuted">
                {callActive ? `${formatTimer(callDuration)} · ` : ''}
                {aiStatus.configured ? 'Gemini Live AI' : 'ESL Coach'} · {tutorLevel}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <select
              value={preferredNeuralVoice}
              onChange={(e) => setPreferredNeuralVoice(e.target.value as any)}
              className="px-2.5 py-1.5 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-white dark:bg-editorial-darkSoft text-xs font-semibold text-editorial-ink dark:text-slate-200 focus:outline-none focus:border-accent-500"
              title={globalLang === 'vi' ? 'Chọn giọng đọc AI' : 'Choose AI voice'}
            >
              <option value="Aoede">{globalLang === 'vi' ? 'Giọng: Aoede (AI)' : 'Voice: Aoede (AI)'}</option>
              <option value="Kore">{globalLang === 'vi' ? 'Giọng: Kore (AI)' : 'Voice: Kore (AI)'}</option>
              <option value="Puck">{globalLang === 'vi' ? 'Giọng: Puck (AI)' : 'Voice: Puck (AI)'}</option>
              <option value="browser">{globalLang === 'vi' ? 'Giọng: Máy (Nhanh)' : 'Voice: Local'}</option>
            </select>

            <button
              onClick={() => setSpeechRate((r) => (r < 0.85 ? 0.95 : r < 1.0 ? 1.1 : 0.75))}
              className="px-2.5 py-1.5 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-white dark:bg-editorial-darkSoft text-xs font-semibold inline-flex items-center gap-1"
              title={globalLang === 'vi' ? 'Tốc độ giọng Emma' : 'Voice speed'}
            >
              <Gauge className="w-3.5 h-3.5 text-accent-500" />
              <span>{speechRate < 0.85 ? '0.75x' : speechRate > 1.0 ? '1.1x' : '0.95x'}</span>
            </button>

            <button
              onClick={() => setShowVoiceHistory((h) => !h)}
              className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-colors ${
                showVoiceHistory
                  ? 'bg-accent-500 text-white border-transparent'
                  : 'bg-white dark:bg-editorial-darkSoft border-editorial-sand text-editorial-inkMuted hover:text-accent-600'
              }`}
            >
              {globalLang === 'vi' ? `Lịch sử (${messages.length})` : `Log (${messages.length})`}
            </button>

            <button
              onClick={() => setShowCallCaptions((c) => !c)}
              className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-colors ${
                showCallCaptions
                  ? 'bg-editorial-ink text-white dark:bg-white dark:text-editorial-ink border-transparent'
                  : 'bg-white dark:bg-editorial-darkSoft border-editorial-sand text-editorial-inkMuted'
              }`}
            >
              {globalLang === 'vi' ? 'Phụ đề' : 'Captions'}
            </button>

            <button
              onClick={() => {
                stopSpeaking();
                stopAudioMeter();
                setInterfaceMode('interactive_chat');
              }}
              className="px-3 py-1.5 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-white dark:bg-editorial-darkSoft text-xs font-semibold inline-flex items-center gap-1.5 hover:border-accent-500"
            >
              <MessageSquare className="w-3.5 h-3.5 text-accent-500" />
              <span>{globalLang === 'vi' ? 'Xem khung chat' : 'Chat View'}</span>
            </button>

            <button
              onClick={() => handleFinishSession(false)}
              className="px-3 py-1.5 rounded-xl bg-growth-50 dark:bg-growth-500/15 border border-growth-500/30 text-growth-600 dark:text-growth-400 text-xs font-semibold inline-flex items-center gap-1"
            >
              <Award className="w-3.5 h-3.5" />
              <span>{globalLang === 'vi' ? 'Tổng kết' : 'Summary'}</span>
            </button>
          </div>
        </div>

        {/* Summary Report Overlay when requested */}
        {showSummaryModal && (
          <div className="card-editorial p-5 border-growth-500/40 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="font-heading text-base font-bold text-editorial-ink dark:text-white flex items-center gap-2">
                <Award className="w-5 h-5 text-growth-500" />
                <span>{globalLang === 'vi' ? 'Tổng kết cuộc trò chuyện' : 'Conversation Summary'}</span>
              </h3>
              <div className="flex items-center gap-2">
                {messages.length > 1 && (
                  <button
                    onClick={() => {
                      const lines = messages.map((m) => `[${m.timestamp}] ${m.sender === 'assistant' ? 'Emma' : 'You'}: ${m.text}`);
                      const blob = new Blob([lines.join('\n\n')], { type: 'text/plain;charset=utf-8' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `voice-chat-${activeTopic.id}.txt`;
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    className="px-3 py-1.5 rounded-xl border border-editorial-sand text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{globalLang === 'vi' ? 'Lưu bản chép (.txt)' : 'Export .txt'}</span>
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

            {avgScores ? (
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-center">
                <div className="p-3 rounded-xl bg-editorial-cream dark:bg-editorial-dark">
                  <div className="text-xs text-editorial-inkMuted">{globalLang === 'vi' ? 'Lượt nói' : 'Turns'}</div>
                  <div className="font-heading text-xl font-bold">{turnEvaluations.length}</div>
                </div>
                <div className="p-3 rounded-xl bg-editorial-cream dark:bg-editorial-dark">
                  <div className="text-xs text-editorial-inkMuted">CEFR</div>
                  <div className="font-heading text-xl font-bold text-growth-600">{avgScores.cefr}</div>
                </div>
                <div className="p-3 rounded-xl bg-editorial-cream dark:bg-editorial-dark">
                  <div className="text-xs text-editorial-inkMuted">{globalLang === 'vi' ? 'Tổng quan' : 'Overall'}</div>
                  <div className="font-heading text-xl font-bold text-accent-600">{avgScores.overall}</div>
                </div>
                <div className="p-3 rounded-xl bg-editorial-cream dark:bg-editorial-dark">
                  <div className="text-xs text-editorial-inkMuted">{globalLang === 'vi' ? 'Trôi chảy' : 'Fluency'}</div>
                  <div className="font-heading text-xl font-bold">{avgScores.fluency}</div>
                </div>
                <div className="p-3 rounded-xl bg-editorial-cream dark:bg-editorial-dark">
                  <div className="text-xs text-editorial-inkMuted">{globalLang === 'vi' ? 'Ngữ pháp' : 'Grammar'}</div>
                  <div className="font-heading text-xl font-bold">{avgScores.grammar}</div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-editorial-inkMuted">
                {globalLang === 'vi' ? 'Hãy nói ít nhất 1 câu với Emma để xem thống kê chi tiết.' : 'Speak at least 1 turn to generate a summary.'}
              </p>
            )}
          </div>
        )}

        {/* SERENE VOICE ORB STAGE */}
        <div className="card-editorial p-6 sm:p-10 flex flex-col items-center justify-between min-h-[560px] bg-gradient-to-b from-white via-editorial-cream/50 to-white dark:from-editorial-darkSoft dark:via-editorial-dark dark:to-editorial-darkSoft relative overflow-hidden">
          {/* Subtle Top Helpers Toggle Strip */}
          <div className="w-full flex items-center justify-between gap-2 text-xs z-10">
            <button
              type="button"
              onClick={() => setAutoCallLoop((v) => !v)}
              className={`px-3 py-1.5 rounded-full border font-semibold transition-colors ${
                autoCallLoop
                  ? 'bg-growth-50 dark:bg-growth-500/15 border-growth-500/40 text-growth-600 dark:text-growth-400'
                  : 'bg-white dark:bg-editorial-dark border-editorial-sand text-editorial-inkMuted'
              }`}
            >
              {autoCallLoop
                ? (globalLang === 'vi' ? '● Rảnh tay: Bật' : '● Hands-free: On')
                : (globalLang === 'vi' ? '○ Rảnh tay: Tắt' : '○ Hands-free: Off')}
            </button>

            <div className="flex items-center gap-2">
              {hasCoachFeedback && (
                <button
                  type="button"
                  onClick={() => setShowVoiceCoachDrawer((d) => !d)}
                  className={`px-3 py-1.5 rounded-full border font-semibold inline-flex items-center gap-1.5 transition-colors ${
                    showVoiceCoachDrawer
                      ? 'bg-accent-500 text-white border-transparent'
                      : 'bg-accent-50 dark:bg-accent-500/15 border-accent-500/40 text-accent-600 dark:text-accent-300'
                  }`}
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                  <span>{globalLang === 'vi' ? 'Mẹo hay từ Emma' : 'Emma Tips'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowVoiceQuickType((q) => !q)}
                className={`px-3 py-1.5 rounded-full border font-semibold inline-flex items-center gap-1 ${
                  showVoiceQuickType
                    ? 'bg-editorial-ink text-white border-transparent'
                    : 'bg-white dark:bg-editorial-dark border-editorial-sand text-editorial-inkMuted hover:text-accent-600'
                }`}
              >
                <Send className="w-3 h-3" />
                <span>{globalLang === 'vi' ? 'Gõ nhanh' : 'Type'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowTranslateAssist((s) => !s)}
                className={`px-3 py-1.5 rounded-full border font-semibold inline-flex items-center gap-1 ${
                  showTranslateAssist
                    ? 'bg-editorial-ink text-white border-transparent'
                    : 'bg-white dark:bg-editorial-dark border-editorial-sand text-editorial-inkMuted hover:text-accent-600'
                }`}
              >
                <Languages className="w-3.5 h-3.5" />
                <span>{globalLang === 'vi' ? 'Bí từ?' : 'Stuck?'}</span>
              </button>
            </div>
          </div>

          {/* CENTER: LIVING BREATHING ORB */}
          <div className="my-auto py-6 flex flex-col items-center text-center space-y-6 w-full max-w-lg z-10">
            <button
              type="button"
              onClick={handleOrbTap}
              aria-label={globalLang === 'vi' ? 'Chạm để nói hoặc ngắt lời Emma' : 'Tap orb to speak or interrupt'}
              className="relative w-44 h-44 flex items-center justify-center focus:outline-none group cursor-pointer"
            >
              {/* Outer audio-reactive halo */}
              <span
                className={`absolute inset-0 rounded-full transition-transform duration-150 ${
                  voiceStatus === 'listening'
                    ? 'bg-pitfall-500/15'
                    : voiceStatus === 'speaking'
                    ? 'bg-growth-500/20 animate-ping'
                    : voiceStatus === 'thinking'
                    ? 'bg-accent-500/20 animate-pulse'
                    : 'bg-accent-500/10 group-hover:bg-accent-500/20'
                }`}
                style={{
                  transform: `scale(${orbScale + 0.14})`,
                  animationDuration: voiceStatus === 'speaking' ? '1.8s' : '2.4s'
                }}
              />

              {/* Mid translucent aura */}
              <span
                className={`absolute inset-4 rounded-full transition-all duration-150 ${
                  voiceStatus === 'listening'
                    ? 'bg-pitfall-500/25'
                    : voiceStatus === 'speaking'
                    ? 'bg-growth-500/25'
                    : 'bg-accent-500/20'
                }`}
                style={{ transform: `scale(${orbScale + 0.05})` }}
              />

              {/* Thinking orbital spinner ring */}
              {voiceStatus === 'thinking' && (
                <span className="absolute inset-3 rounded-full border-2 border-dashed border-accent-500/70 animate-spin" style={{ animationDuration: '4s' }} />
              )}

              {/* Core fluid sphere */}
              <div
                className={`relative w-32 h-32 rounded-full shadow-xl flex flex-col items-center justify-center text-white transition-all duration-200 ${
                  voiceStatus === 'listening'
                    ? 'bg-gradient-to-tr from-pitfall-600 via-pitfall-500 to-streak-400'
                    : voiceStatus === 'speaking'
                    ? 'bg-gradient-to-tr from-growth-600 via-growth-500 to-teal-400'
                    : voiceStatus === 'thinking'
                    ? 'bg-gradient-to-tr from-accent-600 via-accent-500 to-amber-400'
                    : 'bg-gradient-to-tr from-accent-500 via-streak-500 to-accent-400 group-hover:scale-105'
                }`}
                style={{ transform: `scale(${orbScale})` }}
              >
                {voiceStatus === 'listening' ? (
                  <>
                    <Mic className="w-8 h-8 mb-1" />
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
                    <Volume2 className="w-8 h-8 mb-1 animate-pulse" />
                    <span className="text-[11px] font-bold tracking-wide opacity-90">
                      {globalLang === 'vi' ? 'Chạm để ngắt lời' : 'Tap to interrupt'}
                    </span>
                  </>
                ) : voiceStatus === 'thinking' ? (
                  <Sparkles className="w-8 h-8 animate-pulse" />
                ) : (
                  <>
                    <Mic className="w-8 h-8 mb-1" />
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
              <p className="font-heading text-base sm:text-lg font-bold text-editorial-ink dark:text-white">
                {!callActive
                  ? (globalLang === 'vi' ? 'Chạm vào vòng tròn để gọi Emma' : 'Tap the orb to start talking')
                  : voiceStatus === 'speaking'
                  ? (globalLang === 'vi' ? 'Emma đang nói với bạn...' : 'Emma is speaking...')
                  : voiceStatus === 'listening'
                  ? (globalLang === 'vi' ? 'Mình đang nghe đây, cứ nói tự nhiên nhé...' : 'Listening to you...')
                  : voiceStatus === 'thinking'
                  ? (globalLang === 'vi' ? 'Emma đang lắng nghe ý bạn...' : 'Emma is thinking...')
                  : (globalLang === 'vi' ? 'Đến lượt bạn — chạm vòng tròn để nói' : 'Your turn — tap orb to speak')}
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

            {/* Gentle Live Captions from Emma (clickable words) */}
            {showCallCaptions && latestTutorMessage && !isRecording && (
              <div className="w-full p-4 rounded-2xl bg-white/90 dark:bg-editorial-dark/90 border border-editorial-sand dark:border-editorial-sandDark text-left space-y-2 shadow-sm">
                <div className="flex items-center justify-between text-[11px] font-bold text-accent-600">
                  <span>Emma</span>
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
                <button type="button" onClick={() => setShowVoiceHistory(false)}>✕</button>
              </div>
              {messages.map((m) => (
                <div key={m.id} className="space-y-0.5">
                  <div className="flex items-center justify-between">
                    <span className={`font-bold ${m.sender === 'assistant' ? 'text-accent-600' : 'text-editorial-ink dark:text-white'}`}>
                      {m.sender === 'assistant' ? 'Emma' : (globalLang === 'vi' ? 'Bạn' : 'You')}
                    </span>
                    {m.sender === 'assistant' && (
                      <button type="button" onClick={() => sayAsEmma(m.text)} className="text-accent-500 hover:text-accent-600">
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

          {/* Quick Inline Type Input inside Voice Mode */}
          {showVoiceQuickType && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!inputVal.trim() || isEvaluating) return;
                handleSendText();
                setShowVoiceQuickType(false);
              }}
              className="w-full max-w-lg mb-3 flex items-center gap-2 z-10"
            >
              <input
                type="text"
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
                placeholder={globalLang === 'vi' ? 'Gõ câu tiếng Anh để Emma trả lời bằng giọng nói...' : 'Type English reply...'}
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
            <div className="w-full max-w-lg mb-3 p-4 rounded-2xl bg-white dark:bg-editorial-dark border border-accent-500/30 text-xs space-y-2.5 z-10 shadow-sm text-left">
              <div className="flex items-center justify-between">
                <span className="font-bold text-accent-600 flex items-center gap-1.5">
                  <Lightbulb className="w-3.5 h-3.5" />
                  <span>{globalLang === 'vi' ? 'Góc nhỏ tinh chỉnh câu nói từ Emma' : 'Quick Coaching Note'}</span>
                </span>
                <button onClick={() => setShowVoiceCoachDrawer(false)} className="text-editorial-inkMuted hover:text-editorial-ink">
                  ✕
                </button>
              </div>
              {latestEvaluation.diagnosedMistakes?.map((m, i) => (
                <div key={i} className="p-2.5 rounded-xl bg-pitfall-50 dark:bg-pitfall-500/10 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="line-through text-pitfall-600 mr-1.5">{m.original}</span>
                      <span className="font-bold text-growth-600">→ {m.correction}</span>
                    </div>
                    <button
                      disabled={savedMistakeIds[m.correction]}
                      onClick={() => handleSaveMistakeToSrs(m.correction, m.reason, latestEvaluation.nativeUpgrade)}
                      className="px-2 py-0.5 rounded bg-white border border-editorial-sand text-[10px] font-semibold text-accent-600 disabled:text-growth-600 shrink-0"
                    >
                      {savedMistakeIds[m.correction] ? (globalLang === 'vi' ? '✓ Đã lưu' : '✓ Saved') : (globalLang === 'vi' ? '+ Lưu ôn' : '+ Save')}
                    </button>
                  </div>
                  <p className="text-editorial-inkMuted">{m.reason}</p>
                </div>
              ))}
              {latestEvaluation.nativeUpgrade && (
                <div className="p-2.5 rounded-xl bg-editorial-cream dark:bg-editorial-darkSoft space-y-1.5">
                  <div className="font-bold text-editorial-inkMuted">{globalLang === 'vi' ? 'Nói tự nhiên hơn:' : 'Natural phrasing:'}</div>
                  <p className="text-sm font-medium italic text-editorial-ink dark:text-white">
                    "{renderInteractiveText(latestEvaluation.nativeUpgrade)}"
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => speakEnglish(latestEvaluation.nativeUpgrade, accent, speechRate)}
                      className="px-2.5 py-1 rounded-lg bg-white border border-editorial-sand font-semibold inline-flex items-center gap-1"
                    >
                      <Volume2 className="w-3 h-3 text-accent-500" />
                      <span>{globalLang === 'vi' ? 'Nghe' : 'Listen'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleStartShadowing}
                      className="px-2.5 py-1 rounded-lg bg-accent-500 text-white font-semibold inline-flex items-center gap-1"
                    >
                      <Mic className="w-3 h-3" />
                      <span>{isShadowing ? '...' : (globalLang === 'vi' ? 'Đọc theo' : 'Shadow')}</span>
                    </button>
                  </div>
                  {shadowResult && (
                    <div className="text-[11px] font-bold text-growth-600">
                      {globalLang === 'vi' ? `Độ khớp: ${shadowResult.percent}%` : `Match: ${shadowResult.percent}%`}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* BOTTOM CHATGPT VOICE DOCK */}
          <div className="w-full flex items-center justify-center gap-3 pt-4 border-t border-editorial-sand dark:border-editorial-sandDark z-10">
            {!callActive ? (
              <button
                onClick={startVoiceCall}
                className="px-7 py-3.5 rounded-full bg-accent-500 hover:bg-accent-600 text-white font-semibold text-sm flex items-center gap-2 shadow-sm transition-all"
              >
                <PhoneCall className="w-4 h-4" />
                <span>{globalLang === 'vi' ? 'Bắt đầu nói chuyện' : 'Start Conversation'}</span>
              </button>
            ) : (
              <>
                {latestTutorMessage && (
                  <button
                    type="button"
                    onClick={() => sayAsEmma(latestTutorMessage.text)}
                    className="w-11 h-11 rounded-full border border-editorial-sand dark:border-editorial-sandDark bg-white dark:bg-editorial-dark flex items-center justify-center text-editorial-inkMuted hover:text-accent-500 transition-colors"
                    title={globalLang === 'vi' ? 'Nghe lại câu Emma vừa nói' : 'Replay'}
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleOrbTap}
                  className={`px-6 py-3.5 rounded-full font-semibold text-sm flex items-center gap-2 shadow-sm transition-colors ${
                    isRecording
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
                      : (globalLang === 'vi' ? 'Nói với Emma' : 'Speak')}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={endVoiceCall}
                  className="w-11 h-11 rounded-full bg-pitfall-50 dark:bg-pitfall-500/15 border border-pitfall-500/30 text-pitfall-600 flex items-center justify-center hover:bg-pitfall-500 hover:text-white transition-colors"
                  title={globalLang === 'vi' ? 'Tạm dừng cuộc gọi' : 'End Voice'}
                >
                  <PhoneOff className="w-4 h-4" />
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
    <div className="max-w-6xl mx-auto space-y-4">
      {/* TOP BAR */}
      <div className="card-editorial px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={() => handleFinishSession(true)}
            className="px-3 py-1.5 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-editorial-cream dark:bg-editorial-dark text-xs font-semibold text-editorial-ink dark:text-slate-200 hover:border-accent-500 inline-flex items-center gap-1.5 shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{globalLang === 'vi' ? 'Quay lại' : 'Back'}</span>
          </button>

          <div className="min-w-0">
            <div className="font-heading font-bold text-sm sm:text-base text-editorial-ink dark:text-white truncate">
              {globalLang === 'vi' ? activeTopic.titleVi : activeTopic.titleEn}
            </div>
            <div className="text-[11px] text-editorial-inkMuted truncate">
              {aiStatus.configured ? 'Live AI · Gemini' : 'ESL Coach'} ·{' '}
              <span className="text-accent-600 font-semibold">{tutorLevel}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 bg-editorial-cream dark:bg-editorial-dark border border-editorial-sand dark:border-editorial-sandDark p-0.5 rounded-xl text-xs font-semibold">
            <button
              onClick={() => {
                setInterfaceMode('voice_call');
                startVoiceCall();
              }}
              className="px-3 py-1.5 rounded-lg flex items-center gap-1.5 text-editorial-inkMuted hover:text-accent-600 transition-colors"
            >
              <Headphones className="w-3.5 h-3.5" />
              <span>{globalLang === 'vi' ? 'Chế độ Voice GPT' : 'Voice Mode'}</span>
            </button>
            <button
              onClick={() => setInterfaceMode('interactive_chat')}
              className="px-3 py-1.5 rounded-lg flex items-center gap-1.5 bg-editorial-ink text-white dark:bg-white dark:text-editorial-ink"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>{globalLang === 'vi' ? 'Khung Chat' : 'Text Chat'}</span>
            </button>
          </div>

          <button
            onClick={() => setSpeechRate((r) => (r < 0.85 ? 0.95 : r < 1.0 ? 1.1 : 0.75))}
            className="px-2.5 py-1.5 rounded-xl border border-editorial-sand dark:border-editorial-sandDark text-xs font-semibold text-editorial-ink dark:text-slate-200 inline-flex items-center gap-1"
          >
            <Gauge className="w-3.5 h-3.5 text-accent-500" />
            <span>{speechRate < 0.85 ? '0.75x' : speechRate > 1.0 ? '1.1x' : '0.95x'}</span>
          </button>

          <button
            onClick={() => handleFinishSession(false)}
            className="px-3 py-1.5 rounded-xl bg-growth-50 dark:bg-growth-500/15 border border-growth-500/30 text-growth-600 dark:text-growth-400 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Award className="w-3.5 h-3.5" />
            <span>{globalLang === 'vi' ? 'Tổng kết' : 'Summary'}</span>
          </button>
        </div>
      </div>

      {/* Summary Report Card */}
      {showSummaryModal && (
        <div className="card-editorial p-5 sm:p-6 border-growth-500/40 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h3 className="font-heading text-lg font-bold text-editorial-ink dark:text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-growth-500" />
              <span>{globalLang === 'vi' ? 'Tổng kết buổi trò chuyện' : 'Session Report'}</span>
            </h3>
            <div className="flex items-center gap-2">
              {messages.length > 1 && (
                <button
                  onClick={() => {
                    const lines = messages.map((m) => `[${m.timestamp}] ${m.sender === 'assistant' ? 'Emma' : 'You'}: ${m.text}`);
                    const blob = new Blob([lines.join('\n\n')], { type: 'text/plain;charset=utf-8' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `speaking-${activeTopic.id}.txt`;
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                  className="px-3 py-1.5 rounded-xl border border-editorial-sand text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{globalLang === 'vi' ? 'Tải biên bản (.txt)' : 'Export .txt'}</span>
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
          {avgScores && (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-center">
              <div className="p-3 rounded-xl bg-editorial-cream dark:bg-editorial-dark">
                <div className="text-xs text-editorial-inkMuted">{globalLang === 'vi' ? 'Lượt nói' : 'Turns'}</div>
                <div className="font-heading text-xl font-bold">{turnEvaluations.length}</div>
              </div>
              <div className="p-3 rounded-xl bg-editorial-cream dark:bg-editorial-dark">
                <div className="text-xs text-editorial-inkMuted">CEFR</div>
                <div className="font-heading text-xl font-bold text-growth-600">{avgScores.cefr}</div>
              </div>
              <div className="p-3 rounded-xl bg-editorial-cream dark:bg-editorial-dark">
                <div className="text-xs text-editorial-inkMuted">{globalLang === 'vi' ? 'Điểm TB' : 'Avg'}</div>
                <div className="font-heading text-xl font-bold text-accent-600">{avgScores.overall}/100</div>
              </div>
              <div className="p-3 rounded-xl bg-editorial-cream dark:bg-editorial-dark">
                <div className="text-xs text-editorial-inkMuted">{globalLang === 'vi' ? 'Trôi chảy' : 'Fluency'}</div>
                <div className="font-heading text-xl font-bold">{avgScores.fluency}</div>
              </div>
              <div className="p-3 rounded-xl bg-editorial-cream dark:bg-editorial-dark">
                <div className="text-xs text-editorial-inkMuted">{globalLang === 'vi' ? 'Ngữ pháp' : 'Grammar'}</div>
                <div className="font-heading text-xl font-bold">{avgScores.grammar}</div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Mobile Tab Switcher */}
      <div className="grid grid-cols-2 gap-2 lg:hidden">
        <button
          onClick={() => setMobilePanel('chat')}
          className={`py-2.5 rounded-xl text-xs font-bold border ${
            mobilePanel === 'chat'
              ? 'bg-editorial-ink text-white border-transparent'
              : 'bg-white dark:bg-editorial-darkSoft border-editorial-sand text-editorial-inkMuted'
          }`}
        >
          {globalLang === 'vi' ? '1. Hội thoại' : '1. Conversation'}
        </button>
        <button
          onClick={() => setMobilePanel('coach')}
          className={`py-2.5 rounded-xl text-xs font-bold border ${
            mobilePanel === 'coach'
              ? 'bg-editorial-ink text-white border-transparent'
              : 'bg-white dark:bg-editorial-darkSoft border-editorial-sand text-editorial-inkMuted'
          }`}
        >
          {globalLang === 'vi' ? '2. Sửa lỗi & Đọc theo' : '2. Coach Tips'}
        </button>
      </div>

      {/* 2-COLUMN WORKSPACE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className={`lg:col-span-7 ${mobilePanel === 'chat' ? 'block' : 'hidden lg:block'}`}>
          <div className="card-editorial p-4 sm:p-5 flex flex-col h-[580px]">
            <div className="flex-1 overflow-y-auto space-y-4 pr-1">
              {messages.map((msg, msgIdx) => {
                const isUser = msg.sender === 'user';
                const isLastAssistant = !isUser && msgIdx === messages.length - 1;
                const showTrans = revealedTranslations[msg.id] ?? autoTranslate;

                return (
                  <div key={msg.id} className={`flex gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}>
                    {!isUser && (
                      <div className="w-8 h-8 rounded-xl bg-accent-500 text-white flex items-center justify-center shrink-0 mt-0.5 font-heading font-bold text-xs">
                        EM
                      </div>
                    )}

                    <div className={`max-w-[88%] space-y-1.5 ${isUser ? 'items-end' : 'items-start'}`}>
                      <div
                        className={`p-3.5 rounded-2xl text-sm leading-relaxed ${
                          isUser
                            ? 'bg-editorial-ink text-white dark:bg-white dark:text-editorial-ink'
                            : 'bg-editorial-cream dark:bg-editorial-dark text-editorial-ink dark:text-slate-100 border border-editorial-sand dark:border-editorial-sandDark'
                        }`}
                      >
                        <div>{isUser ? msg.text : renderInteractiveText(msg.text)}</div>
                        {!isUser && msg.textVi && showTrans && (
                          <div className="text-xs text-editorial-inkMuted dark:text-slate-400 border-t border-editorial-sand dark:border-editorial-sandDark pt-2 mt-2">
                            {msg.textVi}
                          </div>
                        )}
                      </div>

                      {isUser && msg.id === lastUserMsgId && !isEvaluating && (
                        <div className="flex justify-end px-1">
                          <button
                            type="button"
                            onClick={handleRedoLastTurn}
                            className="text-[11px] font-semibold text-editorial-inkMuted hover:text-accent-600 inline-flex items-center gap-1"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>{globalLang === 'vi' ? 'Nói / sửa lại lượt này' : 'Redo turn'}</span>
                          </button>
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

                      {isLastAssistant && msg.suggestedResponses && msg.suggestedResponses.length > 0 && (
                        <div className="space-y-1.5 pt-1.5">
                          <div className="text-[11px] font-semibold text-editorial-inkMuted">
                            {globalLang === 'vi' ? 'Gợi ý đáp nhanh:' : 'Quick replies:'}
                          </div>
                          <div className="flex flex-col gap-1.5">
                            {msg.suggestedResponses.map((sug, sIdx) => (
                              <div key={sIdx} className="flex items-center gap-1.5">
                                <button
                                  onClick={() => handleSendText(sug)}
                                  className="flex-1 text-xs px-3 py-2 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-white dark:bg-editorial-darkSoft text-editorial-ink dark:text-slate-200 hover:border-accent-500 hover:text-accent-600 transition-colors text-left"
                                >
                                  {sug}
                                </button>
                                <button
                                  onClick={() => speakEnglish(sug, accent, speechRate)}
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
                  <span>{globalLang === 'vi' ? 'Emma đang suy nghĩ câu trả lời...' : 'Emma is replying...'}</span>
                </div>
              )}

              <div ref={chatBottomRef} />
            </div>

            <div className="pt-3 border-t border-editorial-sand dark:border-editorial-sandDark space-y-2">
              <div className="flex items-center justify-between text-xs gap-2">
                <button
                  type="button"
                  onClick={() => setShowTranslateAssist((s) => !s)}
                  className={`inline-flex items-center gap-1.5 font-semibold transition-colors ${
                    showTranslateAssist ? 'text-accent-600' : 'text-editorial-inkMuted hover:text-accent-600'
                  }`}
                >
                  <Languages className="w-3.5 h-3.5" />
                  <span>{globalLang === 'vi' ? 'Bí từ? Nhập tiếng Việt để gợi ý' : 'Translate Vietnamese idea'}</span>
                </button>

                {micSupported && (
                  <button
                    type="button"
                    onClick={() => setAutoSendVoice((v) => !v)}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors ${
                      autoSendVoice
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
                    ● {globalLang === 'vi' ? 'Đang nghe:' : 'Listening:'}{' '}
                    <strong className="text-editorial-ink dark:text-white">{interimTranscript || '...'}</strong>
                  </span>
                  <button onClick={handleToggleVoiceChat} className="px-3 py-1 rounded-lg bg-pitfall-500 text-white font-bold shrink-0">
                    {globalLang === 'vi' ? 'Xong' : 'Done'}
                  </button>
                </div>
              )}

              <div className="flex items-center gap-2">
                <button
                  onClick={handleToggleVoiceChat}
                  className={`px-3.5 py-2.5 rounded-xl border font-semibold text-xs inline-flex items-center gap-1.5 shrink-0 transition-colors ${
                    isRecording
                      ? 'bg-pitfall-500 text-white border-pitfall-500'
                      : 'bg-editorial-cream dark:bg-editorial-dark border-editorial-sand text-editorial-ink dark:text-slate-200 hover:border-accent-500'
                  }`}
                >
                  {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-accent-500" />}
                  <span className="hidden sm:inline">
                    {isRecording ? (globalLang === 'vi' ? 'Dừng' : 'Stop') : (globalLang === 'vi' ? 'Nói' : 'Speak')}
                  </span>
                </button>

                <input
                  type="text"
                  value={inputVal}
                  onChange={(e) => setInputVal(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendText()}
                  placeholder={globalLang === 'vi' ? 'Gõ câu tiếng Anh hoặc bấm Nói...' : 'Type English or tap Speak...'}
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-editorial-cream dark:bg-editorial-dark text-sm focus:outline-none focus:border-accent-500"
                />

                <button
                  onClick={() => handleSendText()}
                  disabled={!inputVal.trim() || isEvaluating}
                  className="px-4 py-2.5 rounded-xl bg-accent-500 hover:bg-accent-600 disabled:opacity-40 text-white font-semibold text-sm inline-flex items-center gap-1.5 shrink-0"
                >
                  <Send className="w-4 h-4" />
                  <span className="hidden sm:inline">{globalLang === 'vi' ? 'Gửi' : 'Send'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COACH COLUMN */}
        <div className={`lg:col-span-5 space-y-4 ${mobilePanel === 'coach' ? 'block' : 'hidden lg:block'}`}>
          {activeTopic.id === FREE_TALK_TOPIC.id ? (
            <div className="card-editorial p-5 space-y-2">
              <div className="text-xs font-bold text-editorial-ink dark:text-white flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-accent-500" />
                <span>{globalLang === 'vi' ? 'Trò chuyện mở tự do' : 'Open Conversation'}</span>
              </div>
              <p className="text-xs text-editorial-inkMuted leading-relaxed">
                {globalLang === 'vi'
                  ? 'Không giới hạn chủ đề — bạn muốn kể chuyện gì hôm nay, hỏi quan điểm hay đổi chủ đề giữa chừng đều được Emma bắt nhịp tự nhiên.'
                  : 'Speak about anything naturally — change topics anytime and Emma follows right along.'}
              </p>
            </div>
          ) : (
            <div className="card-editorial p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-editorial-ink dark:text-white flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-accent-500" />
                  <span>{globalLang === 'vi' ? 'Mục tiêu gợi ý' : 'Suggested Goals'}</span>
                </span>
                <span className="text-xs font-semibold text-editorial-inkMuted">
                  {completedMissionsCount}/{missionsList.length}
                </span>
              </div>
              <div className="space-y-2">
                {missionsList.map((m, idx) => {
                  const done = missionDoneStates[idx];
                  return (
                    <div
                      key={idx}
                      className={`p-2.5 rounded-xl border text-xs flex items-start gap-2 transition-colors ${
                        done
                          ? 'bg-growth-50 dark:bg-growth-500/15 border-growth-500/30 text-growth-600 dark:text-growth-400 font-semibold'
                          : 'bg-editorial-cream dark:bg-editorial-dark border-editorial-sand text-editorial-inkMuted'
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 className="w-4 h-4 text-growth-500 shrink-0 mt-0.5" />
                      ) : (
                        <span className="w-4 h-4 rounded-full border border-editorial-inkMuted/40 flex items-center justify-center text-[10px] shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                      )}
                      <span>{m}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Coach Feedback & Shadowing */}
          <div className="card-editorial p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-editorial-sand dark:border-editorial-sandDark pb-3">
              <span className="text-xs font-bold text-editorial-ink dark:text-white flex items-center gap-1.5">
                <Bot className="w-4 h-4 text-accent-500" />
                <span>{globalLang === 'vi' ? 'Nhận xét & Cách nói tự nhiên' : 'Coaching & Natural Upgrade'}</span>
              </span>
              {latestEvaluation && (
                <span className="px-2.5 py-0.5 rounded-lg bg-growth-50 text-growth-600 text-xs font-bold">
                  CEFR {latestEvaluation.cefrLevel} · {latestEvaluation.overallScore}/100
                </span>
              )}
            </div>

            {!latestEvaluation ? (
              <div className="py-6 text-center text-xs text-editorial-inkMuted">
                {globalLang === 'vi'
                  ? 'Khi bạn nói hoặc gửi câu đầu tiên, Emma sẽ tinh chỉnh cách diễn đạt tự nhiên hơn ngay tại đây.'
                  : 'Send one message to see gentle feedback and natural phrasing.'}
              </div>
            ) : (
              <div className="space-y-4">
                {latestEvaluation.diagnosedMistakes && latestEvaluation.diagnosedMistakes.length > 0 ? (
                  <div className="space-y-2">
                    <div className="text-xs font-bold text-pitfall-600 flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span>{globalLang === 'vi' ? 'Gợi ý chỉnh câu:' : 'Suggested Fixes:'}</span>
                    </div>
                    {latestEvaluation.diagnosedMistakes.map((m, i) => {
                      const saved = savedMistakeIds[m.correction];
                      return (
                        <div key={i} className="p-3 rounded-xl bg-pitfall-50 dark:bg-pitfall-500/10 border border-pitfall-500/20 text-xs space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className="line-through text-pitfall-600 mr-2">{m.original}</span>
                              <span className="font-bold text-growth-600">→ {m.correction}</span>
                            </div>
                            <button
                              disabled={saved}
                              onClick={() => handleSaveMistakeToSrs(m.correction, m.reason, latestEvaluation.nativeUpgrade)}
                              className="px-2 py-1 rounded-lg bg-white border border-editorial-sand text-[11px] font-semibold text-accent-600 disabled:text-growth-600 shrink-0 inline-flex items-center gap-1"
                            >
                              <BookmarkPlus className="w-3 h-3" />
                              <span>{saved ? (globalLang === 'vi' ? 'Đã lưu' : 'Saved') : (globalLang === 'vi' ? 'Lưu ôn' : 'Save')}</span>
                            </button>
                          </div>
                          <p className="text-editorial-inkMuted">{m.reason}</p>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-growth-50 dark:bg-growth-500/15 border border-growth-500/30 text-xs font-semibold text-growth-600 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{globalLang === 'vi' ? 'Câu vừa rồi tự nhiên & đúng ngữ pháp!' : 'Clean natural phrasing!'}</span>
                  </div>
                )}

                {latestEvaluation.nativeUpgrade && (
                  <div className="p-3.5 rounded-2xl bg-editorial-cream dark:bg-editorial-dark border border-editorial-sand space-y-2.5 text-xs">
                    <div className="font-bold text-accent-600">
                      {globalLang === 'vi' ? 'Nói tự nhiên như người bản xứ:' : 'Natural Upgrade:'}
                    </div>
                    <p className="text-sm font-medium text-editorial-ink dark:text-white italic leading-relaxed">
                      "{renderInteractiveText(latestEvaluation.nativeUpgrade)}"
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => speakEnglish(latestEvaluation.nativeUpgrade, accent, speechRate)}
                        className="px-3 py-1.5 rounded-xl bg-white border border-editorial-sand text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        <Volume2 className="w-3.5 h-3.5 text-accent-500" />
                        <span>{globalLang === 'vi' ? 'Nghe mẫu' : 'Listen'}</span>
                      </button>
                      <button
                        onClick={handleStartShadowing}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 ${
                          isShadowing ? 'bg-pitfall-500 text-white' : 'bg-accent-500 text-white'
                        }`}
                      >
                        {isShadowing ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                        <span>{isShadowing ? (globalLang === 'vi' ? 'Đang nghe...' : 'Listening...') : (globalLang === 'vi' ? 'Đọc theo' : 'Shadowing')}</span>
                      </button>
                    </div>
                    {shadowResult && (
                      <div className="p-2.5 rounded-xl bg-white border border-editorial-sand text-[11px] font-bold text-growth-600">
                        {globalLang === 'vi' ? `Độ khớp: ${shadowResult.percent}%` : `Word match: ${shadowResult.percent}%`}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
