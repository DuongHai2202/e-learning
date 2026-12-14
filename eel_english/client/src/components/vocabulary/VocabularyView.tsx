'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useLearning } from '../../context/LearningContext';
import {
  fetchVocabularyTopics,
  fetchVocabularyCards,
  fetchVocabularyExercises,
  getAudioPronunciationUrl,
  recordMistake,
  createQuickSrsCard
} from '../../lib/api';
import { speakEnglish } from '../../utils/speech';
import { localizePosNoteEn } from '../../utils/i18nData';
import {
  explainMistakeWithAI,
  getQuestionGuidanceWithAI,
  ErrorDiagnosisResult,
  QuestionGuidanceResult
} from '../../lib/aiService';
import {
  Search,
  ArrowLeft,
  ArrowRight,
  Volume2,
  Bookmark,
  Check,
  BookOpen,
  RotateCcw,
  CheckCircle2,
  HelpCircle,
  Trophy,
  Filter,
  Sparkles,
  Layers,
  Lightbulb,
  Bot,
  AlertCircle,
  Zap
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface WordItem {
  id: string;
  word: string;
  meaning: string;
  note: string;
  examples: string[];
  ipa: string;
}

interface TopicMeta {
  icon: string;
  titleVi: string;
  titleEn: string;
  eyebrowVi: string;
  eyebrowEn: string;
  descVi: string;
  descEn: string;
}

export const TOPIC_METADATA_BILINGUAL: Record<string, TopicMeta> = {
  'oxford-a1': {
    icon: '',
    titleVi: 'Từ vựng Nền tảng A1',
    titleEn: 'Oxford A1 Foundation',
    eyebrowVi: 'CEFR · Bậc A1',
    eyebrowEn: 'CEFR · Level A1',
    descVi: 'Trọn bộ từ vựng nền tảng bậc A1 theo chuẩn CEFR, những từ tiếng Anh thông dụng nhất cho giao tiếp thường nhật.',
    descEn: 'Foundational CEFR A1 vocabulary: the most essential words for daily personal introduction and basic actions.'
  },
  'oxford-a2': {
    icon: '',
    titleVi: 'Từ vựng Sơ cấp A2',
    titleEn: 'Oxford A2 Elementary',
    eyebrowVi: 'CEFR · Bậc A2',
    eyebrowEn: 'CEFR · Level A2',
    descVi: 'Trọn bộ từ vựng bậc A2 theo chuẩn CEFR, mở rộng vốn từ cho công việc, học tập và đời sống hàng ngày.',
    descEn: 'CEFR A2 elementary vocabulary covering everyday work, study, shopping, and family routines.'
  },
  'oxford-b1': {
    icon: '',
    titleVi: 'Từ vựng Trung cấp B1',
    titleEn: 'Oxford B1 Intermediate',
    eyebrowVi: 'CEFR · Bậc B1',
    eyebrowEn: 'CEFR · Level B1',
    descVi: 'Trọn bộ từ vựng bậc B1 theo chuẩn CEFR, diễn đạt ý kiến, cảm xúc, kế hoạch và các chủ đề xã hội.',
    descEn: 'CEFR B1 intermediate vocabulary for expressing viewpoints, emotions, plans, and social issues.'
  },
  'oxford-b2': {
    icon: '',
    titleVi: 'Từ vựng Trung cao B2',
    titleEn: 'Oxford B2 Upper-Intermediate',
    eyebrowVi: 'CEFR · Bậc B2',
    eyebrowEn: 'CEFR · Level B2',
    descVi: 'Trọn bộ từ vựng bậc B2 theo chuẩn CEFR, từ ngữ học thuật và trừu tượng phục vụ tranh luận và phân tích.',
    descEn: 'CEFR B2 upper-intermediate vocabulary for academic analysis, nuanced debate, and formal discussions.'
  },
  'oxford-c1': {
    icon: '',
    titleVi: 'Từ vựng Cao cấp C1',
    titleEn: 'Oxford C1 Advanced',
    eyebrowVi: 'CEFR · Bậc C1',
    eyebrowEn: 'CEFR · Level C1',
    descVi: 'Trọn bộ từ vựng bậc C1 theo chuẩn Oxford 5000, sắc thái tinh tế dùng trong văn viết và học thuật chuyên sâu.',
    descEn: 'Oxford 5000 C1 advanced vocabulary: sophisticated idioms, stylistic nuances, and formal academic prose.'
  },
  'oxford-c2': {
    icon: '',
    titleVi: 'Từ vựng Tinh hoa C2',
    titleEn: 'Oxford C2 Mastery',
    eyebrowVi: 'CEFR · Bậc C2',
    eyebrowEn: 'CEFR · Level C2',
    descVi: 'Bộ từ vựng bậc C2 tinh hoa: sắc thái học thuật và văn chương ở mức độ tự nhiên tương đương người bản ngữ.',
    descEn: 'Mastery C2 lexicon: near-native idiomatic precision, literary nuance, and advanced rhetoric.'
  },
  education: {
    icon: '',
    titleVi: 'Giáo dục & Học đường',
    titleEn: 'Education & Learning Systems',
    eyebrowVi: 'IELTS Chuyên đề 01',
    eyebrowEn: 'IELTS Topic 01',
    descVi: 'Từ vựng về hệ thống giáo dục, cơ hội học tập, thi cử và quá trình phát triển kỹ năng tư duy.',
    descEn: 'Key vocabulary on academic pedagogy, curriculum reform, assessment standards, and lifelong learning.'
  },
  environment: {
    icon: '',
    titleVi: 'Môi trường & Biến đổi Khí hậu',
    titleEn: 'Environment & Climate Change',
    eyebrowVi: 'IELTS Chuyên đề 02',
    eyebrowEn: 'IELTS Topic 02',
    descVi: 'Từ vựng về biến đổi khí hậu, bảo tồn tài nguyên sinh thái và các chính sách môi trường toàn cầu.',
    descEn: 'Essential terms on biodiversity conservation, carbon footprint reduction, and environmental policies.'
  },
  technology: {
    icon: '',
    titleVi: 'Công nghệ & Kỷ nguyên AI',
    titleEn: 'Technology & Digital Age',
    eyebrowVi: 'IELTS Chuyên đề 03',
    eyebrowEn: 'IELTS Topic 03',
    descVi: 'Từ vựng về trí tuệ nhân tạo, quyền riêng tư dữ liệu, tự động hóa và chuyển đổi số.',
    descEn: 'Lexicon on artificial intelligence, data privacy, automation ethics, and digital transformation.'
  },
  health: {
    icon: '',
    titleVi: 'Y học & Sức khỏe Cộng đồng',
    titleEn: 'Healthcare & Public Well-being',
    eyebrowVi: 'IELTS Chuyên đề 04',
    eyebrowEn: 'IELTS Topic 04',
    descVi: 'Từ vựng về hệ thống chăm sóc sức khỏe, y tế dự phòng, tâm lý học và chất lượng sống.',
    descEn: 'Vocabulary on healthcare systems, mental well-being, preventative medicine, and medical research.'
  },
  work: {
    icon: '',
    titleVi: 'Việc làm & Thị trường Lao động',
    titleEn: 'Employment & Modern Labor',
    eyebrowVi: 'IELTS Chuyên đề 05',
    eyebrowEn: 'IELTS Topic 05',
    descVi: 'Từ vựng về thị trường lao động, xu hướng làm việc linh hoạt, thăng tiến và quan hệ nhân sự.',
    descEn: 'Workplace dynamics, remote work models, career progression, and labor market demands.'
  },
  economy: {
    icon: '',
    titleVi: 'Kinh tế & Thị trường',
    titleEn: 'Economics & Global Markets',
    eyebrowVi: 'IELTS Chuyên đề 06',
    eyebrowEn: 'IELTS Topic 06',
    descVi: 'Từ vựng về kinh tế vĩ mô, lạm phát, thương mại quốc tế và các hiệp định kinh tế.',
    descEn: 'Macroeconomic principles, inflation management, fiscal stimulus, and international commerce.'
  },
  cities: {
    icon: '',
    titleVi: 'Đô thị & Kiến trúc',
    titleEn: 'Urbanization & Infrastructure',
    eyebrowVi: 'IELTS Chuyên đề 07',
    eyebrowEn: 'IELTS Topic 07',
    descVi: 'Từ vựng về quy hoạch đô thị, kiến trúc bền vững, đô thị thông minh và hạ tầng giao thông.',
    descEn: 'Urban planning, sustainable architecture, city congestion, and smart metropolis development.'
  },
  transport: {
    icon: '',
    titleVi: 'Giao thông & Hạ tầng',
    titleEn: 'Transportation & Mobility',
    eyebrowVi: 'IELTS Chuyên đề 08',
    eyebrowEn: 'IELTS Topic 08',
    descVi: 'Từ vựng về mạng lưới giao thông công cộng, xe điện, logistics và giải pháp giảm ùn tắc.',
    descEn: 'Public transit networks, electric vehicle adoption, logistics, and traffic alleviation.'
  },
  crime: {
    icon: '',
    titleVi: 'Pháp luật & Tư pháp',
    titleEn: 'Law, Justice & Criminology',
    eyebrowVi: 'IELTS Chuyên đề 09',
    eyebrowEn: 'IELTS Topic 09',
    descVi: 'Từ vựng về hệ thống tư pháp, chính sách cải tạo phạm nhân, phòng chống tội phạm và luật pháp.',
    descEn: 'Judicial systems, rehabilitation programs, deterrence laws, and criminal justice policies.'
  },
  government: {
    icon: '',
    titleVi: 'Chính sách & Quản trị',
    titleEn: 'Government & Public Policy',
    eyebrowVi: 'IELTS Chuyên đề 10',
    eyebrowEn: 'IELTS Topic 10',
    descVi: 'Từ vựng về chính sách công, quy trình lập pháp, phân bổ ngân sách và trách nhiệm giải trình.',
    descEn: 'Public policy, democratic processes, resource allocation, and civic accountability.'
  },
  media: {
    icon: '',
    titleVi: 'Truyền thông & Báo chí',
    titleEn: 'Media, News & Advertising',
    eyebrowVi: 'IELTS Chuyên đề 11',
    eyebrowEn: 'IELTS Topic 11',
    descVi: 'Từ vựng về báo chí, truyền thông kỹ thuật số, đạo đức quảng cáo và xử lý tin giả.',
    descEn: 'Journalistic integrity, digital media consumption, information bias, and targeted advertising.'
  },
  culture: {
    icon: '',
    titleVi: 'Văn hóa & Di sản',
    titleEn: 'Culture, Arts & Heritage',
    eyebrowVi: 'IELTS Chuyên đề 12',
    eyebrowEn: 'IELTS Topic 12',
    descVi: 'Từ vựng về bảo tồn di sản văn hóa, phong tục truyền thống và nghệ thuật đương đại.',
    descEn: 'Tangible and intangible heritage conservation, indigenous traditions, and artistic expression.'
  },
  globalisation: {
    icon: '',
    titleVi: 'Toàn cầu hóa & Giao thương',
    titleEn: 'Globalization & Integration',
    eyebrowVi: 'IELTS Chuyên đề 13',
    eyebrowEn: 'IELTS Topic 13',
    descVi: 'Từ vựng về chuỗi cung ứng toàn cầu, giao thoa văn hóa và xu hướng công dân toàn cầu.',
    descEn: 'Cross-border cultural exchange, supply chain interdependence, and global citizenship.'
  },
  science: {
    icon: '',
    titleVi: 'Khoa học & Nghiên cứu',
    titleEn: 'Scientific Research & Discovery',
    eyebrowVi: 'IELTS Chuyên đề 14',
    eyebrowEn: 'IELTS Topic 14',
    descVi: 'Từ vựng về phương pháp nghiên cứu thực nghiệm, đổi mới công nghệ và đạo đức khoa học.',
    descEn: 'Empirical methodology, laboratory innovation, bioethics, and technological discoveries.'
  },
  family: {
    icon: '',
    titleVi: 'Gia đình & Nuôi dạy Trẻ em',
    titleEn: 'Family Dynamics & Upbringing',
    eyebrowVi: 'IELTS Chuyên đề 15',
    eyebrowEn: 'IELTS Topic 15',
    descVi: 'Từ vựng về nuôi dạy trẻ em, khoảng cách thế hệ và cấu trúc gia đình hiện đại.',
    descEn: 'Childhood development, parenting styles, generational shifts, and domestic support structures.'
  },
  food: {
    icon: '',
    titleVi: 'Ẩm thực & Nông nghiệp',
    titleEn: 'Food Systems & Agriculture',
    eyebrowVi: 'IELTS Chuyên đề 16',
    eyebrowEn: 'IELTS Topic 16',
    descVi: 'Từ vựng về an ninh lương thực, canh tác hữu cơ, chuỗi cung ứng thực phẩm và dinh dưỡng.',
    descEn: 'Sustainable farming, dietary nutrition, food security, and agricultural supply chains.'
  },
  tourism: {
    icon: '',
    titleVi: 'Du lịch & Trải nghiệm',
    titleEn: 'Tourism & Eco-Travel',
    eyebrowVi: 'IELTS Chuyên đề 17',
    eyebrowEn: 'IELTS Topic 17',
    descVi: 'Từ vựng về du lịch sinh thái, bảo tồn điểm đến và đóng góp kinh tế cộng đồng địa phương.',
    descEn: 'Ecotourism principles, destination preservation, cultural respect, and hospitality economy.'
  },
  housing: {
    icon: '',
    titleVi: 'Nhà ở & Không gian Cộng đồng',
    titleEn: 'Housing & Community Living',
    eyebrowVi: 'IELTS Chuyên đề 18',
    eyebrowEn: 'IELTS Topic 18',
    descVi: 'Từ vựng về nhà ở xã hội, quyền lợi người thuê, kiến trúc khu dân cư và không gian công cộng.',
    descEn: 'Affordable housing solutions, tenant rights, residential architecture, and neighborhood zoning.'
  },
  energy: {
    icon: '',
    titleVi: 'Năng lượng Tái tạo',
    titleEn: 'Renewable Energy & Resources',
    eyebrowVi: 'IELTS Chuyên đề 19',
    eyebrowEn: 'IELTS Topic 19',
    descVi: 'Từ vựng về năng lượng mặt trời, điện gió, chuyển dịch năng lượng xanh và tiết kiệm điện.',
    descEn: 'Clean solar and wind power, grid resilience, fossil fuel phase-out, and energy conservation.'
  },
  equality: {
    icon: '',
    titleVi: 'Bình đẳng & Tiến bộ Xã hội',
    titleEn: 'Equality & Social Justice',
    eyebrowVi: 'IELTS Chuyên đề 20',
    eyebrowEn: 'IELTS Topic 20',
    descVi: 'Từ vựng về bình đẳng giới, cơ hội công bằng, bảo trợ xã hội và quyền bình đẳng.',
    descEn: 'Gender equality, equal opportunity access, vulnerable group support, and civil rights.'
  },
  communication: {
    icon: '',
    titleVi: 'Ngôn ngữ & Giao tiếp',
    titleEn: 'Language & Communication',
    eyebrowVi: 'IELTS Chuyên đề 21',
    eyebrowEn: 'IELTS Topic 21',
    descVi: 'Từ vựng về sự biến đổi ngôn ngữ, giao tiếp phi ngôn ngữ và kỹ năng đàm phán.',
    descEn: 'Linguistic evolution, non-verbal communication, interpersonal negotiation, and language preservation.'
  },
  population: {
    icon: '',
    titleVi: 'Dân số & Dịch chuyển Dân cư',
    titleEn: 'Population & Migration',
    eyebrowVi: 'IELTS Chuyên đề 22',
    eyebrowEn: 'IELTS Topic 22',
    descVi: 'Từ vựng về già hóa dân số, hiện tượng chảy máu chất xám và xu hướng di cư quốc tế.',
    descEn: 'Aging populations, brain drain, urban migration trends, and demographic dividends.'
  },
  'active-life': {
    icon: '',
    titleVi: 'Thể thao & Lối sống',
    titleEn: 'Sports, Fitness & Active Living',
    eyebrowVi: 'IELTS Chuyên đề 23',
    eyebrowEn: 'IELTS Topic 23',
    descVi: 'Từ vựng về rèn luyện thể chất, thể thao cộng đồng và lối sống lành mạnh.',
    descEn: 'Physical exercise habits, community athletic programs, mental endurance, and active lifestyles.'
  },
  oceans: {
    icon: '',
    titleVi: 'Đại dương & Thủy quyển',
    titleEn: 'Oceans & Marine Ecosystems',
    eyebrowVi: 'IELTS Chuyên đề 24',
    eyebrowEn: 'IELTS Topic 24',
    descVi: 'Từ vựng về hệ sinh thái biển, axít hóa đại dương, bảo vệ bờ biển và phục hồi rạn san hô.',
    descEn: 'Marine biodiversity, ocean acidification, coastal erosion, and coral reef rehabilitation.'
  },
  'personal-finance': {
    icon: '',
    titleVi: 'Tài chính Cá nhân',
    titleEn: 'Personal Finance & Wealth',
    eyebrowVi: 'IELTS Chuyên đề 25',
    eyebrowEn: 'IELTS Topic 25',
    descVi: 'Từ vựng về lập ngân sách, kiến thức tài chính, đầu tư và quản lý tài sản cá nhân.',
    descEn: 'Budgeting discipline, investment principles, financial literacy, and debt management.'
  }
};

function parseCardRow(row: any, idx: number): WordItem {
  if (Array.isArray(row)) {
    return {
      id: String(row[5] ?? idx),
      word: String(row[0] || ''),
      meaning: String(row[1] || ''),
      note: String(row[2] || ''),
      examples: Array.isArray(row[3]) ? row[3] : (row[3] ? [String(row[3])] : []),
      ipa: String(row[4] || '')
    };
  }
  return {
    id: row.id || String(idx),
    word: row.word || '',
    meaning: row.meaning || row.definitionVi || '',
    note: row.note || row.partOfSpeech || '',
    examples: row.examples || (row.exampleEn ? [row.exampleEn] : []),
    ipa: row.ipa || row.phonetic || ''
  };
}

export const VocabularyView: React.FC = () => {
  const {
    userProfile,
    language,
    addXp,
    isAuthenticated,
    openAuthModal,
    saveWordToDeck,
    refreshDeficitCount,
    showToast,
    preferredAccent,
    preferredSpeechRate
  } = useLearning();

  const [topics, setTopics] = useState<any[]>([]);
  const [loadingTopics, setLoadingTopics] = useState<boolean>(true);
  const [topicFilter, setTopicFilter] = useState<'all' | 'cefr' | 'ielts'>('all');
  const [searchTopicQuery, setSearchTopicQuery] = useState<string>('');

  const [selectedTopic, setSelectedTopic] = useState<any | null>(null);

  // Topic detail states
  const [activeSubTab, setActiveSubTab] = useState<'words' | 'exercises' | 'flashcards'>('words');
  const [words, setWords] = useState<WordItem[]>([]);
  const [loadingWords, setLoadingWords] = useState<boolean>(false);
  const [searchWordQuery, setSearchWordQuery] = useState<string>('');
  const [wordPage, setWordPage] = useState<number>(0);
  const WORDS_PER_PAGE = 20;
  const [savedWordsMap, setSavedWordsMap] = useState<Record<string, boolean>>({});
  const [playingWord, setPlayingWord] = useState<string | null>(null);

  // Context exercises state
  const [exercisesRaw, setExercisesRaw] = useState<any | null>(null);
  const [exerciseIndex, setExerciseIndex] = useState<number>(0);
  const [exerciseSelectedOption, setExerciseSelectedOption] = useState<string | null>(null);
  const [exerciseScore, setExerciseScore] = useState<number>(0);
  const [exerciseAnswered, setExerciseAnswered] = useState<boolean>(false);

  // AI Assistance in Context Arena
  const [aiExerciseHint, setAiExerciseHint] = useState<QuestionGuidanceResult | null>(null);
  const [isLoadingExerciseHint, setIsLoadingExerciseHint] = useState<boolean>(false);
  const [showExerciseHint, setShowExerciseHint] = useState<boolean>(false);

  const [aiExerciseDiagnosis, setAiExerciseDiagnosis] = useState<ErrorDiagnosisResult | null>(null);
  const [isLoadingExerciseDiagnosis, setIsLoadingExerciseDiagnosis] = useState<boolean>(false);
  const [showExerciseDiagnosis, setShowExerciseDiagnosis] = useState<boolean>(false);
  const [exerciseCardCreated, setExerciseCardCreated] = useState<boolean>(false);

  // Flashcards state
  const [flashcardIndex, setFlashcardIndex] = useState<number>(0);
  const [isFlipped, setIsFlipped] = useState<boolean>(false);

  // Load all 31 topics
  useEffect(() => {
    let isMounted = true;
    setLoadingTopics(true);

    fetchVocabularyTopics()
      .then((data) => {
        if (!isMounted) return;
        setTopics(Array.isArray(data) ? data : []);
      })
      .catch((err) => console.error('Failed to load topics:', err))
      .finally(() => {
        if (isMounted) setLoadingTopics(false);
      });

    return () => { isMounted = false; };
  }, []);

  // Fetch words and exercises when topic is selected
  useEffect(() => {
    if (!selectedTopic) {
      setWords([]);
      setExercisesRaw(null);
      return;
    }

    let isMounted = true;
    setLoadingWords(true);
    setActiveSubTab('words');
    setSearchWordQuery('');
    setWordPage(0);
    setExerciseIndex(0);
    setExerciseSelectedOption(null);
    setExerciseScore(0);
    setExerciseAnswered(false);
    setFlashcardIndex(0);
    setIsFlipped(false);
    setAiExerciseHint(null);
    setShowExerciseHint(false);
    setAiExerciseDiagnosis(null);
    setShowExerciseDiagnosis(false);
    setExerciseCardCreated(false);

    fetchVocabularyCards(selectedTopic.id)
      .then((data) => {
        if (!isMounted) return;
        const rows = data?.rows || (Array.isArray(data) ? data : []);
        const parsed = rows.map((r: any, i: number) => parseCardRow(r, i));
        setWords(parsed);
      })
      .catch((err) => console.error('Failed to load cards:', err))
      .finally(() => {
        if (isMounted) setLoadingWords(false);
      });

    fetchVocabularyExercises(selectedTopic.id)
      .then((data) => {
        if (!isMounted) return;
        setExercisesRaw(data);
      })
      .catch((err) => console.error('Failed to load exercises:', err));

    return () => { isMounted = false; };
  }, [selectedTopic]);

  // Audio pronunciation with fallback honoring user's global accent & speed
  const playWordAudio = (word: string) => {
    setPlayingWord(word);
    if (preferredSpeechRate < 0.9 || preferredAccent === 'en-GB') {
      speakEnglish(word, preferredAccent, preferredSpeechRate).finally(() => setPlayingWord(null));
      return;
    }
    const url = getAudioPronunciationUrl(word);
    const audio = new Audio(url);
    audio.playbackRate = preferredSpeechRate;

    audio.onended = () => setPlayingWord(null);
    audio.onerror = () => {
      speakEnglish(word, preferredAccent, preferredSpeechRate).finally(() => setPlayingWord(null));
    };

    audio.play().catch(() => {
      speakEnglish(word, preferredAccent, preferredSpeechRate).finally(() => setPlayingWord(null));
    });
  };

  const filteredTopics = useMemo(() => {
    return topics.filter((t) => {
      const isCefr = t.cefr || t.id.startsWith('oxford-') || (t.eyebrow && t.eyebrow.includes('CEFR'));
      if (topicFilter === 'cefr' && !isCefr) return false;
      if (topicFilter === 'ielts' && isCefr) return false;

      if (searchTopicQuery.trim()) {
        const q = searchTopicQuery.toLowerCase();
        const meta = TOPIC_METADATA_BILINGUAL[t.id];
        const titleMatch = (t.title || '').toLowerCase().includes(q) ||
          (meta?.titleEn || '').toLowerCase().includes(q) ||
          (meta?.titleVi || '').toLowerCase().includes(q);
        const descMatch = (t.description || '').toLowerCase().includes(q) ||
          (meta?.descEn || '').toLowerCase().includes(q) ||
          (meta?.descVi || '').toLowerCase().includes(q);
        if (!titleMatch && !descMatch) return false;
      }
      return true;
    });
  }, [topics, topicFilter, searchTopicQuery]);

  const filteredWords = useMemo(() => {
    if (!searchWordQuery.trim()) return words;
    const q = searchWordQuery.toLowerCase();
    return words.filter((w) => {
      return w.word.toLowerCase().includes(q) ||
        w.meaning.toLowerCase().includes(q) ||
        w.note.toLowerCase().includes(q);
    });
  }, [words, searchWordQuery]);

  const totalWordPages = Math.max(1, Math.ceil(filteredWords.length / WORDS_PER_PAGE));
  const safeWordPage = Math.min(wordPage, totalWordPages - 1);
  const paginatedWords = useMemo(() => {
    const start = safeWordPage * WORDS_PER_PAGE;
    return filteredWords.slice(start, start + WORDS_PER_PAGE);
  }, [filteredWords, safeWordPage]);

  const handleSaveWord = (w: WordItem) => {
    saveWordToDeck({
      id: `saved-${w.word}`,
      word: w.word,
      phonetic: w.ipa,
      partOfSpeech: 'phrase',
      level: 'B1',
      topicId: selectedTopic?.id || 'custom',
      definitionEn: localizePosNoteEn(w.note),
      definitionVi: w.meaning,
      collocations: [],
      exampleEn: w.examples[0] || '',
      exampleVi: ''
    });

    setSavedWordsMap((prev) => ({ ...prev, [w.word]: true }));
    setTimeout(() => {
      setSavedWordsMap((prev) => ({ ...prev, [w.word]: false }));
    }, 2000);
  };

  const exerciseQuestions = useMemo(() => {
    if (!exercisesRaw || !exercisesRaw.words) return [];
    const questions: { sentence: string; answer: string; options: string[]; ipa?: string; meaning?: string }[] = [];
    const wordKeys = Object.keys(exercisesRaw.words);
    const wordLookup = new Map<string, WordItem>();
    words.forEach((item) => wordLookup.set(item.word.toLowerCase(), item));

    wordKeys.forEach((w, wIdx) => {
      const wordObj = exercisesRaw.words[w];
      const items = (wordObj.s && wordObj.s.length > 0) ? wordObj.s : (wordObj.l || []);
      items.slice(0, 2).forEach((item: [string, string], qIdx: number) => {
        const [sentence, answer] = item;
        if (sentence && answer) {
          // Deterministic distractor selection
          const candidates = wordKeys.filter((k) => k.toLowerCase() !== answer.toLowerCase());
          const distractors: string[] = [];
          for (let offset = 1; distractors.length < 3 && offset <= candidates.length; offset++) {
            const pick = candidates[(wIdx * 7 + qIdx * 3 + offset) % candidates.length];
            if (pick && !distractors.includes(pick)) distractors.push(pick);
          }
          const options = [...distractors];
          const insertPos = (wIdx + qIdx) % (options.length + 1);
          options.splice(insertPos, 0, answer);
          const metaWord = wordLookup.get(answer.toLowerCase());
          questions.push({
            sentence,
            answer,
            options,
            ipa: metaWord?.ipa ? `/${metaWord.ipa.replace(/\//g, '')}/` : '',
            meaning: metaWord?.meaning || ''
          });
        }
      });
    });

    return questions;
  }, [exercisesRaw, words]);

  const currentExercise = exerciseQuestions[exerciseIndex];

  const handleSelectExerciseOption = (opt: string) => {
    if (exerciseAnswered || !currentExercise) return;
    setExerciseSelectedOption(opt);
    setExerciseAnswered(true);

    const isCorrect = opt.trim().toLowerCase() === currentExercise.answer.trim().toLowerCase();
    if (isCorrect) {
      setExerciseScore((prev) => prev + 1);
      addXp(10);
      playWordAudio(currentExercise.answer);
      try {
        confetti({ particleCount: 30, spread: 50, origin: { y: 0.7 } });
      } catch {}
    } else {
      // Record vocabulary mistake to diagnostic engine
      recordMistake({
        userId: userProfile?.id,
        category: 'vocabulary',
        topicId: selectedTopic?.id || 'vocabulary',
        topicTitle: topicTitle,
        questionText: currentExercise.sentence,
        wrongAnswer: opt,
        correctAnswer: currentExercise.answer,
        quickRule:
          language === 'vi'
            ? (currentExercise.meaning
                ? `${currentExercise.answer}: ${currentExercise.meaning}`
                : `Dùng từ "${currentExercise.answer}" trong ngữ cảnh chủ đề ${topicTitle}.`)
            : `Use "${currentExercise.answer}" in the context of ${topicTitle}: "${currentExercise.sentence}".`,
        similarExample: currentExercise.sentence,
        source: 'vocabulary_exercise',
        skill: 'vocabulary',
        severity: 'medium'
      }).then(() => refreshDeficitCount());
    }
  };

  const handleCreateExerciseQuickCard = async () => {
    if (!currentExercise) return;
    if (!isAuthenticated || !userProfile?.id) {
      openAuthModal('login');
      return;
    }
    try {
      const result = await createQuickSrsCard({
        userId: userProfile?.id,
        word: currentExercise.answer,
        topic: topicTitle,
        quickRule:
          language === 'vi'
            ? (currentExercise.meaning || `Ngữ cảnh: "${currentExercise.sentence}"`)
            : `Context sentence: "${currentExercise.sentence}"`,
        example: currentExercise.sentence
      });
      if (!result) {
        showToast(
          language === 'vi' ? 'Chưa thể tạo thẻ SRS lúc này.' : 'The SRS card could not be created right now.',
          'warning'
        );
        return;
      }
      setExerciseCardCreated(true);
      if (Number(result.xpEarned) > 0) {
        addXp(Number(result.xpEarned), language === 'vi' ? 'Lưu thẻ ghi nhớ' : 'Saved flashcard');
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleNextExercise = () => {
    if (exerciseIndex < exerciseQuestions.length - 1) {
      setExerciseIndex((prev) => prev + 1);
      setExerciseSelectedOption(null);
      setExerciseAnswered(false);
      setAiExerciseHint(null);
      setShowExerciseHint(false);
      setAiExerciseDiagnosis(null);
      setShowExerciseDiagnosis(false);
      setExerciseCardCreated(false);
    }
  };

  // AI Hint Action in Context Arena
  const handleTriggerExerciseHint = async () => {
    if (!currentExercise) return;
    if (aiExerciseHint) {
      setShowExerciseHint((prev) => !prev);
      return;
    }
    setIsLoadingExerciseHint(true);
    setShowExerciseHint(true);
    try {
      const topicMeta = TOPIC_METADATA_BILINGUAL[selectedTopic?.id] || null;
      const res = await getQuestionGuidanceWithAI({
        question: currentExercise.sentence,
        options: currentExercise.options,
        formula: topicMeta ? (language === 'vi' ? topicMeta.titleVi : topicMeta.titleEn) : 'Academic Vocabulary Context',
        lang: language
      });
      setAiExerciseHint(res);
    } catch {
      // offline fallback
    } finally {
      setIsLoadingExerciseHint(false);
    }
  };

  // AI Error Diagnosis in Context Arena
  const handleTriggerExerciseDiagnosis = async () => {
    if (!currentExercise || !exerciseSelectedOption) return;
    if (aiExerciseDiagnosis) {
      setShowExerciseDiagnosis((prev) => !prev);
      return;
    }
    setIsLoadingExerciseDiagnosis(true);
    setShowExerciseDiagnosis(true);
    try {
      const topicMeta = TOPIC_METADATA_BILINGUAL[selectedTopic?.id] || null;
      const res = await explainMistakeWithAI({
        question: currentExercise.sentence,
        options: currentExercise.options,
        chosenAnswer: exerciseSelectedOption,
        correctAnswer: currentExercise.answer,
        contextRule: topicMeta ? (language === 'vi' ? topicMeta.titleVi : topicMeta.titleEn) : 'Collocation & Lexical Accuracy',
        lang: language
      });
      setAiExerciseDiagnosis(res);
    } catch {
      // offline fallback
    } finally {
      setIsLoadingExerciseDiagnosis(false);
    }
  };

  // ========================================================
  // VIEW 1: THEMATIC VOCABULARY DIRECTORY (HUB)
  // ========================================================
  if (!selectedTopic) {
    return (
      <div className="space-y-6">

        {/* ─── EDITORIAL HEADER ─── */}
        <div className="border-b border-editorial-sand dark:border-editorial-sandDark pb-5">
          <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-accent-600 dark:text-accent-400">
                {language === 'vi' ? 'Từ điển & Chủ đề Từ vựng' : 'Vocabulary Curriculum'}
              </div>
              <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-editorial-ink dark:text-white">
                {language === 'vi' ? 'Từ vựng theo chủ đề' : 'Vocabulary by Topic'}
              </h1>
              <p className="text-sm text-editorial-inkMuted dark:text-slate-400 max-w-2xl">
                {language === 'vi'
                  ? 'Chọn 1 chủ đề bên dưới để xem danh sách từ có phát âm, làm bài điền từ và lật thẻ ôn tập.'
                  : 'Choose a topic below to study words with audio, practice fill-in-the-blank, and review flashcards.'}
              </p>
            </div>

            <div className="px-3.5 py-2 rounded-xl bg-white dark:bg-editorial-darkSoft border border-editorial-sand dark:border-editorial-sandDark text-xs font-medium text-editorial-inkMuted dark:text-slate-300 shrink-0">
              <strong className="text-editorial-ink dark:text-white">31</strong> {language === 'vi' ? 'chủ đề' : 'topics'} ·{' '}
              <strong className="text-editorial-ink dark:text-white">9.922</strong> {language === 'vi' ? 'từ vựng' : 'words'}
            </div>
          </div>
        </div>

        {/* ─── THEMATIC FILTER CHIPS & SEARCH ─── */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Filter Pills */}
          <div className="inline-flex items-center gap-1 bg-editorial-creamSoft dark:bg-editorial-darkSoft border border-editorial-sand dark:border-editorial-sandDark p-1 rounded-xl text-xs sm:text-sm overflow-x-auto">
            <button
              onClick={() => setTopicFilter('all')}
              className={`px-3.5 py-2 rounded-lg font-semibold transition-all whitespace-nowrap ${
                topicFilter === 'all'
                  ? 'bg-editorial-ink text-white dark:bg-white dark:text-editorial-ink shadow-xs'
                  : 'text-editorial-inkMuted hover:text-editorial-ink dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {language === 'vi' ? 'Tất cả (31)' : 'All (31)'}
            </button>
            <button
              onClick={() => setTopicFilter('cefr')}
              className={`px-3.5 py-2 rounded-lg font-semibold transition-all whitespace-nowrap ${
                topicFilter === 'cefr'
                  ? 'bg-editorial-ink text-white dark:bg-white dark:text-editorial-ink shadow-xs'
                  : 'text-editorial-inkMuted hover:text-editorial-ink dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {language === 'vi' ? 'Cơ bản đến Nâng cao (6)' : 'Oxford CEFR (6)'}
            </button>
            <button
              onClick={() => setTopicFilter('ielts')}
              className={`px-3.5 py-2 rounded-lg font-semibold transition-all whitespace-nowrap ${
                topicFilter === 'ielts'
                  ? 'bg-editorial-ink text-white dark:bg-white dark:text-editorial-ink shadow-xs'
                  : 'text-editorial-inkMuted hover:text-editorial-ink dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {language === 'vi' ? 'Chủ đề thực tế & IELTS (25)' : 'Academic Topics (25)'}
            </button>
          </div>

          {/* Search Box */}
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-editorial-inkMuted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTopicQuery}
              onChange={(e) => setSearchTopicQuery(e.target.value)}
              placeholder={language === 'vi' ? 'Tìm tên chủ đề...' : 'Search topics...'}
              className="w-full pl-10 pr-3.5 py-2.5 bg-white dark:bg-editorial-darkSoft border border-editorial-sand dark:border-editorial-sandDark rounded-xl text-sm text-editorial-ink dark:text-white placeholder:text-editorial-inkMuted/70 focus:outline-none focus:border-accent-500 transition-colors"
            />
          </div>
        </div>

        {/* ─── REFINED THEMATIC TOPICS GRID ─── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {loadingTopics ? (
            <div className="col-span-full py-16 text-center space-y-2.5">
              <div className="w-6 h-6 mx-auto border-2 border-accent-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-sm text-editorial-inkMuted">
                {language === 'vi' ? 'Đang tải danh sách chủ đề...' : 'Loading topics...'}
              </p>
            </div>
          ) : filteredTopics.length === 0 ? (
            <div className="col-span-full card-editorial p-10 text-center text-editorial-inkMuted text-sm">
              {language === 'vi' ? 'Không tìm thấy chủ đề phù hợp.' : 'No topics found.'}
            </div>
          ) : (
            filteredTopics.map((topic) => {
              const meta = TOPIC_METADATA_BILINGUAL[topic.id] || {
                icon: '',
                titleVi: topic.title || 'Chủ đề',
                titleEn: topic.title || 'Topic',
                eyebrowVi: topic.cefr ? 'Khung Chuẩn CEFR' : 'Chuyên đề thực tế',
                eyebrowEn: topic.cefr ? 'CEFR Framework' : 'Academic Topic',
                descVi: topic.description || '',
                descEn: topic.description || ''
              };

              const wordCount = topic.count || topic.cardCount || 200;
              const displayTitle = language === 'vi' ? meta.titleVi : meta.titleEn;
              const displayEyebrow = language === 'vi' ? meta.eyebrowVi : meta.eyebrowEn;
              const displayDesc = language === 'vi' ? meta.descVi : meta.descEn;
              const isCefr = topic.cefr || topic.id.startsWith('oxford-');

              return (
                <button
                  type="button"
                  key={topic.id}
                  onClick={() => setSelectedTopic(topic)}
                  className="text-left cursor-pointer card-editorial p-5 hover:border-accent-500/70 dark:hover:border-accent-500/60 group flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    {/* Top row: Level/Track pill + Word count */}
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                          isCefr
                            ? 'bg-accent-50 text-accent-600 dark:bg-accent-500/15 dark:text-accent-300'
                            : 'bg-editorial-cream text-editorial-inkMuted dark:bg-editorial-dark dark:text-slate-300 border border-editorial-sand dark:border-editorial-sandDark'
                        }`}
                      >
                        {displayEyebrow}
                      </span>

                      <span className="text-xs font-medium text-editorial-inkMuted dark:text-slate-400 shrink-0">
                        {wordCount} {language === 'vi' ? 'từ' : 'words'}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-heading font-bold text-base sm:text-lg text-editorial-ink dark:text-white group-hover:text-accent-600 dark:group-hover:text-accent-400 transition-colors line-clamp-1">
                        {displayTitle}
                      </h3>
                      <p className="text-sm text-editorial-inkMuted dark:text-slate-400 line-clamp-2 mt-1.5 leading-relaxed">
                        {displayDesc}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 pt-3.5 border-t border-editorial-sand/70 dark:border-editorial-sandDark flex items-center justify-between text-sm font-semibold text-accent-600 dark:text-accent-400">
                    <span>{language === 'vi' ? 'Bắt đầu học' : 'Open Topic'}</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </div>
                </button>
              );
            })
          )}
        </div>

      </div>
    );
  }

  // ========================================================
  // VIEW 2: DEDICATED TOPIC LEARNING STUDIO
  // ========================================================
  const currentMeta = TOPIC_METADATA_BILINGUAL[selectedTopic.id] || {
    icon: '',
    titleVi: selectedTopic.title || 'Chủ đề',
    titleEn: selectedTopic.title || 'Topic',
    eyebrowVi: selectedTopic.eyebrow || 'Chuyên đề',
    eyebrowEn: selectedTopic.eyebrow || 'Topic',
    descVi: selectedTopic.description || '',
    descEn: selectedTopic.description || ''
  };

  const topicTitle = language === 'vi' ? currentMeta.titleVi : currentMeta.titleEn;
  const topicEyebrow = language === 'vi' ? currentMeta.eyebrowVi : currentMeta.eyebrowEn;
  const topicDesc = language === 'vi' ? currentMeta.descVi : currentMeta.descEn;

  return (
    <div className="space-y-6">

      {/* ─── BACK NAVIGATION ─── */}
      <button
        onClick={() => setSelectedTopic(null)}
        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-editorial-darkSoft border border-editorial-sand dark:border-editorial-sandDark text-sm font-medium text-editorial-ink dark:text-slate-200 hover:border-accent-500/60 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{language === 'vi' ? 'Quay lại danh sách chủ đề' : 'Back to topics'}</span>
      </button>

      {/* ─── TOPIC BANNER ─── */}
      <div className="card-editorial p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <span className="inline-block px-2.5 py-0.5 rounded-lg bg-accent-50 text-accent-600 dark:bg-accent-500/15 dark:text-accent-300 text-xs font-semibold">
            {topicEyebrow}
          </span>
          <h2 className="font-heading text-xl sm:text-2xl font-bold text-editorial-ink dark:text-white">
            {topicTitle}
          </h2>
          <p className="text-sm text-editorial-inkMuted dark:text-slate-400 max-w-2xl leading-relaxed">
            {topicDesc}
          </p>
        </div>

        <div className="px-4 py-2 rounded-xl bg-editorial-cream dark:bg-editorial-dark border border-editorial-sand dark:border-editorial-sandDark text-sm font-medium text-editorial-inkMuted dark:text-slate-300 shrink-0">
          <strong className="text-editorial-ink dark:text-white font-bold">{words.length}</strong>{' '}
          {language === 'vi' ? 'từ vựng' : 'words'}
        </div>
      </div>

      {/* ─── 3 INTERACTIVE STUDIO MODES (FRIENDLY PILL TABS) ─── */}
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          onClick={() => setActiveSubTab('words')}
          className={`px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 transition-all ${
            activeSubTab === 'words'
              ? 'bg-editorial-ink text-white dark:bg-white dark:text-editorial-ink shadow-sm'
              : 'bg-white dark:bg-editorial-darkSoft text-editorial-inkMuted dark:text-slate-300 border border-editorial-sand dark:border-editorial-sandDark hover:border-accent-500/50'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>{language === 'vi' ? `1. Danh sách từ (${words.length})` : `1. Word List (${words.length})`}</span>
        </button>

        <button
          onClick={() => setActiveSubTab('exercises')}
          className={`px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 transition-all ${
            activeSubTab === 'exercises'
              ? 'bg-editorial-ink text-white dark:bg-white dark:text-editorial-ink shadow-sm'
              : 'bg-white dark:bg-editorial-darkSoft text-editorial-inkMuted dark:text-slate-300 border border-editorial-sand dark:border-editorial-sandDark hover:border-accent-500/50'
          }`}
        >
          <HelpCircle className="w-4 h-4" />
          <span>{language === 'vi' ? `2. Điền từ vào câu (${exerciseQuestions.length})` : `2. Practice Sentences (${exerciseQuestions.length})`}</span>
        </button>

        <button
          onClick={() => setActiveSubTab('flashcards')}
          className={`px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 transition-all ${
            activeSubTab === 'flashcards'
              ? 'bg-editorial-ink text-white dark:bg-white dark:text-editorial-ink shadow-sm'
              : 'bg-white dark:bg-editorial-darkSoft text-editorial-inkMuted dark:text-slate-300 border border-editorial-sand dark:border-editorial-sandDark hover:border-accent-500/50'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>{language === 'vi' ? '3. Lật thẻ ghi nhớ' : '3. Flashcards'}</span>
        </button>
      </div>

      {/* ======================================================== */}
      {/* STUDIO 1: INTERACTIVE WORD EXPLORER & SOUND WAVE         */}
      {/* ======================================================== */}
      {activeSubTab === 'words' && (
        <div className="space-y-4">

          {/* Quick Search inside Word Studio + Range Counter */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-editorial-inkMuted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchWordQuery}
                onChange={(e) => {
                  setSearchWordQuery(e.target.value);
                  setWordPage(0);
                }}
                placeholder={
                  language === 'vi'
                    ? `Tìm nhanh từ tiếng Anh hoặc nghĩa tiếng Việt...`
                    : `Filter words in ${topicTitle}...`
                }
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white dark:bg-editorial-darkSoft border border-editorial-sand dark:border-editorial-sandDark text-sm text-editorial-ink dark:text-white placeholder:text-editorial-inkMuted/70 focus:outline-none focus:border-accent-500 transition-colors"
              />
            </div>

            {filteredWords.length > 0 && (
              <div className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-editorial-darkSoft border border-editorial-sand dark:border-editorial-sandDark text-xs sm:text-sm font-medium text-editorial-inkMuted dark:text-slate-300 shrink-0 text-center">
                {language === 'vi'
                  ? `Đang xem ${safeWordPage * WORDS_PER_PAGE + 1}–${Math.min((safeWordPage + 1) * WORDS_PER_PAGE, filteredWords.length)} / ${filteredWords.length} từ`
                  : `Showing ${safeWordPage * WORDS_PER_PAGE + 1}–${Math.min((safeWordPage + 1) * WORDS_PER_PAGE, filteredWords.length)} of ${filteredWords.length}`}
              </div>
            )}
          </div>

          {loadingWords ? (
            <div className="py-20 text-center space-y-2.5">
              <div className="w-6 h-6 mx-auto border-2 border-accent-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-sm text-editorial-inkMuted">
                {language === 'vi' ? 'Đang tải danh sách từ vựng...' : 'Loading words...'}
              </p>
            </div>
          ) : filteredWords.length === 0 ? (
            <div className="card-editorial p-12 text-center border-dashed text-editorial-inkMuted text-sm">
              {language === 'vi' ? 'Không tìm thấy từ vựng phù hợp.' : 'No words found.'}
            </div>
          ) : (
            <div className="space-y-3">
              {paginatedWords.map((w, idx) => {
                const isSaved = !!savedWordsMap[w.word];
                const isPlaying = playingWord === w.word;
                const absoluteIndex = safeWordPage * WORDS_PER_PAGE + idx + 1;

                return (
                  <div
                    key={w.id || absoluteIndex}
                    className="card-editorial p-5 hover:border-accent-500/40 space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-1.5">
                        {/* Word + IPA + Audio Player */}
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span className="text-xs font-semibold text-editorial-inkMuted dark:text-slate-400">
                            {String(absoluteIndex).padStart(2, '0')}.
                          </span>

                          <h3 className="font-heading font-bold text-lg text-editorial-ink dark:text-white">
                            {w.word}
                          </h3>

                          {w.ipa && (
                            <span className="ipa-badge">
                              /{w.ipa.replace(/\//g, '')}/
                            </span>
                          )}

                          {/* Interactive Audio Button with clear text label */}
                          <button
                            onClick={() => playWordAudio(w.word)}
                            className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
                              isPlaying
                                ? 'bg-accent-500 text-white border-accent-500'
                                : 'bg-editorial-cream dark:bg-editorial-dark border-editorial-sand dark:border-editorial-sandDark text-editorial-ink dark:text-slate-200 hover:border-accent-500'
                            }`}
                            title={language === 'vi' ? 'Nghe phát âm chuẩn' : 'Listen pronunciation'}
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                            <span>
                              {isPlaying
                                ? (language === 'vi' ? 'Đang đọc...' : 'Playing...')
                                : (language === 'vi' ? 'Nghe phát âm' : 'Listen')}
                            </span>
                          </button>
                        </div>

                        {/* Meaning */}
                        <p className="text-sm sm:text-base font-medium text-editorial-ink dark:text-slate-200">
                          {language === 'vi' ? w.meaning : localizePosNoteEn(w.note)}
                        </p>
                      </div>

                      {/* Save to wordbook */}
                      <button
                        onClick={() => handleSaveWord(w)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors shrink-0 self-start ${
                          isSaved
                            ? 'bg-growth-50 text-growth-600 dark:bg-growth-500/15 dark:text-growth-400 border border-growth-500/30'
                            : 'bg-white dark:bg-editorial-dark border border-editorial-sand dark:border-editorial-sandDark text-editorial-inkMuted dark:text-slate-300 hover:border-accent-500 hover:text-accent-600'
                        }`}
                      >
                        {isSaved ? <Check className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                        <span>{isSaved ? (language === 'vi' ? 'Đã lưu' : 'Saved') : (language === 'vi' ? 'Lưu sổ từ' : 'Save')}</span>
                      </button>
                    </div>

                    {w.note && language === 'vi' && (
                      <div className="px-3.5 py-2.5 rounded-xl bg-editorial-cream dark:bg-editorial-dark border border-editorial-sand dark:border-editorial-sandDark text-xs sm:text-sm text-editorial-inkMuted dark:text-slate-300 leading-relaxed">
                        <span className="font-semibold text-editorial-ink dark:text-white mr-1.5">
                          Ghi nhớ:
                        </span>
                        {w.note}
                      </div>
                    )}

                    {/* Example sentences */}
                    {w.examples && w.examples.length > 0 && (
                      <div className="pt-0.5 space-y-1">
                        {w.examples.map((eg, egIdx) => (
                          <p key={egIdx} className="text-xs sm:text-sm italic text-editorial-inkMuted dark:text-slate-400">
                            "{eg}"
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Pagination Controls for large 200-1300 word decks */}
              {totalWordPages > 1 && (
                <div className="card-editorial p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <button
                    disabled={safeWordPage === 0}
                    onClick={() => {
                      setWordPage((p) => Math.max(0, p - 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-editorial-sand dark:border-editorial-sandDark text-sm font-semibold text-editorial-ink dark:text-slate-200 hover:border-accent-500 disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center gap-2 transition-colors"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>{language === 'vi' ? 'Trang trước' : 'Previous Page'}</span>
                  </button>

                  <span className="text-sm font-semibold text-editorial-inkMuted dark:text-slate-300">
                    {language === 'vi'
                      ? `Trang ${safeWordPage + 1} / ${totalWordPages}`
                      : `Page ${safeWordPage + 1} of ${totalWordPages}`}
                  </span>

                  <button
                    disabled={safeWordPage >= totalWordPages - 1}
                    onClick={() => {
                      setWordPage((p) => Math.min(totalWordPages - 1, p + 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-accent-500 hover:bg-accent-600 text-white text-sm font-semibold disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center gap-2 transition-colors"
                  >
                    <span>{language === 'vi' ? 'Trang tiếp' : 'Next Page'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          )}

        </div>
      )}

      {/* ======================================================== */}
      {/* STUDIO 2: CONTEXT ARENA (WITH AI GUIDANCE & ERROR DIAG)   */}
      {/* ======================================================== */}
      {activeSubTab === 'exercises' && (
        <div className="space-y-6 max-w-2xl mx-auto">
          {exerciseQuestions.length === 0 ? (
            <div className="card-editorial p-12 text-center border-dashed text-editorial-inkMuted text-sm">
              {language === 'vi' ? 'Đang chuẩn bị câu hỏi bài tập...' : 'Preparing context exercises...'}
            </div>
          ) : currentExercise ? (
            <div className="card-editorial p-6 sm:p-8 space-y-6">

              {/* Progress counter */}
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-editorial-inkMuted dark:text-slate-400">
                  {language === 'vi' ? 'Câu' : 'Question'} {exerciseIndex + 1} / {exerciseQuestions.length}
                </span>
                <span className="px-3 py-1 rounded-lg bg-growth-50 text-growth-600 dark:bg-growth-500/15 dark:text-growth-400 font-semibold text-xs sm:text-sm">
                  {language === 'vi' ? 'Đúng' : 'Score'}: {exerciseScore}
                </span>
              </div>

              {/* Progress Bar */}
              <div className="w-full h-2 bg-editorial-cream dark:bg-editorial-dark rounded-full overflow-hidden">
                <div
                  className="h-full bg-accent-500 transition-all duration-300 rounded-full"
                  style={{ width: `${((exerciseIndex + 1) / exerciseQuestions.length) * 100}%` }}
                />
              </div>

              {/* Sentence Prompt with interactive gap */}
              <div className="p-5 rounded-2xl bg-editorial-cream dark:bg-editorial-dark border border-editorial-sand dark:border-editorial-sandDark space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-semibold text-editorial-inkMuted dark:text-slate-400">
                    {language === 'vi' ? 'Chọn từ thích hợp điền vào chỗ trống' : 'Select the word that fits the sentence'}
                  </span>

                  {/* Hint Trigger Button */}
                  <button
                    onClick={handleTriggerExerciseHint}
                    disabled={isLoadingExerciseHint}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white dark:bg-editorial-darkSoft border border-editorial-sand dark:border-editorial-sandDark text-editorial-ink dark:text-slate-200 hover:border-streak-500 transition-colors"
                  >
                    <Lightbulb className="w-3.5 h-3.5 text-streak-500" />
                    <span>
                      {isLoadingExerciseHint
                        ? (language === 'vi' ? 'Đang tìm gợi ý...' : 'Thinking...')
                        : showExerciseHint
                        ? (language === 'vi' ? 'Ẩn gợi ý' : 'Hide Hint')
                        : (language === 'vi' ? 'Gợi ý cách chọn' : 'Show Hint')}
                    </span>
                  </button>
                </div>

                <p className="font-heading text-lg sm:text-xl font-bold text-editorial-ink dark:text-white leading-relaxed">
                  {currentExercise.sentence}
                </p>
              </div>

              {/* Socratic Hint Drawer */}
              {showExerciseHint && aiExerciseHint && (
                <div className="p-4 rounded-2xl border border-streak-500/30 bg-streak-50 dark:bg-streak-500/10 text-sm space-y-2 animate-in fade-in duration-150">
                  <div className="flex items-center gap-2 text-streak-600 dark:text-streak-400 font-semibold">
                    <Lightbulb className="w-4 h-4" />
                    <span>{language === 'vi' ? 'Gợi ý giúp bạn tự chọn đáp án' : 'Guidance Hint'}</span>
                  </div>
                  <div className="space-y-1.5 text-editorial-ink dark:text-slate-200 leading-relaxed">
                    <p>• <strong>{language === 'vi' ? 'Trọng tâm:' : 'Core Focus:'}</strong> {aiExerciseHint.coreFocus}</p>
                    <p>• <strong>{language === 'vi' ? 'Mẹo loại trừ:' : 'Elimination:'}</strong> {aiExerciseHint.eliminationClue}</p>
                    {aiExerciseHint.helpfulTip && (
                      <p className="italic text-editorial-inkMuted dark:text-slate-400 text-xs sm:text-sm">{aiExerciseHint.helpfulTip}</p>
                    )}
                  </div>
                </div>
              )}

              {/* 4 Interactive Option Chips */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentExercise.options.map((opt, optIdx) => {
                  const isSelected = exerciseSelectedOption === opt;
                  const isCorrect = opt.trim().toLowerCase() === currentExercise.answer.trim().toLowerCase();
                  let buttonStyle = "bg-white dark:bg-editorial-darkSoft border-editorial-sand dark:border-editorial-sandDark text-editorial-ink dark:text-slate-200 hover:border-accent-500";

                  if (exerciseAnswered) {
                    if (isCorrect) {
                      buttonStyle = "bg-growth-50 dark:bg-growth-500/15 border-growth-500 text-growth-600 dark:text-growth-400 font-bold";
                    } else if (isSelected) {
                      buttonStyle = "bg-pitfall-50 dark:bg-pitfall-500/15 border-pitfall-500 text-pitfall-600 dark:text-pitfall-400 font-bold";
                    }
                  }

                  return (
                    <button
                      key={optIdx}
                      disabled={exerciseAnswered}
                      onClick={() => handleSelectExerciseOption(opt)}
                      className={`min-h-[52px] px-4 py-3 rounded-xl border text-left text-sm sm:text-base font-medium transition-all flex items-center justify-between ${buttonStyle}`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-7 h-7 rounded-lg bg-editorial-cream dark:bg-editorial-dark border border-editorial-sand dark:border-editorial-sandDark text-editorial-inkMuted text-xs font-bold flex items-center justify-center shrink-0">
                          {String.fromCharCode(65 + optIdx)}
                        </span>
                        <span>{opt}</span>
                      </div>
                      {exerciseAnswered && isCorrect && <Check className="w-4 h-4 text-growth-600 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {/* Feedback & Mistake Diagnosis */}
              {exerciseAnswered && (
                <div className="space-y-4 pt-4 border-t border-editorial-sand dark:border-editorial-sandDark">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1.5">
                      {exerciseSelectedOption?.trim().toLowerCase() === currentExercise.answer.trim().toLowerCase() ? (
                        <span className="text-growth-600 dark:text-growth-400 font-bold text-sm flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>{language === 'vi' ? 'Chính xác! (+10 XP)' : 'Correct! (+10 XP)'}</span>
                        </span>
                      ) : (
                        <div className="space-y-2">
                          <span className="text-pitfall-600 dark:text-pitfall-400 font-bold text-sm flex items-center gap-2">
                            <AlertCircle className="w-4 h-4" />
                            <span>{language === 'vi' ? `Đáp án đúng: "${currentExercise.answer}"` : `Correct answer: "${currentExercise.answer}"`}</span>
                          </span>

                          {/* Explanation CTA & Instant Flashcard */}
                          <div className="flex items-center gap-3 pt-1 flex-wrap">
                            <button
                              onClick={handleTriggerExerciseDiagnosis}
                              disabled={isLoadingExerciseDiagnosis}
                              className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent-600 dark:text-accent-400 underline hover:no-underline"
                            >
                              <Bot className="w-4 h-4" />
                              <span>
                                {isLoadingExerciseDiagnosis
                                  ? (language === 'vi' ? 'Đang giải thích...' : 'Explaining...')
                                  : showExerciseDiagnosis
                                  ? (language === 'vi' ? 'Thu gọn giải thích' : 'Hide')
                                  : (language === 'vi' ? 'Xem giải thích vì sao sai' : 'Explain mistake')}
                              </span>
                            </button>

                            <button
                              onClick={handleCreateExerciseQuickCard}
                              disabled={exerciseCardCreated}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                                exerciseCardCreated
                                  ? 'bg-growth-50 dark:bg-growth-500/15 text-growth-600 dark:text-growth-400 border-growth-500/30'
                                  : 'border-editorial-sand dark:border-editorial-sandDark text-editorial-ink dark:text-slate-300 hover:border-streak-500'
                              }`}
                            >
                              <Zap className="w-3.5 h-3.5 text-streak-500" />
                              <span>{exerciseCardCreated ? (language === 'vi' ? 'Đã lưu để ôn lại' : 'Saved to SRS') : (language === 'vi' ? 'Lưu để ôn lại' : 'Save Flashcard')}</span>
                            </button>
                          </div>
                        </div>
                      )}

                      {(currentExercise.ipa || currentExercise.meaning) && (
                        <div className="text-sm text-editorial-inkMuted dark:text-slate-300 pt-1">
                          <strong className="text-editorial-ink dark:text-white">{currentExercise.answer}</strong>{' '}
                          {currentExercise.ipa && <span className="ipa-badge mx-1">{currentExercise.ipa}</span>}
                          {currentExercise.meaning && <span> — {currentExercise.meaning}</span>}
                        </div>
                      )}
                    </div>

                    <button
                      onClick={handleNextExercise}
                      className="px-5 py-2.5 rounded-xl bg-accent-500 hover:bg-accent-600 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors self-end sm:self-auto shrink-0"
                    >
                      <span>{language === 'vi' ? 'Câu tiếp theo' : 'Next Question'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Mistake Diagnosis Drawer */}
                  {showExerciseDiagnosis && aiExerciseDiagnosis && (
                    <div className="p-4 rounded-2xl border border-pitfall-500/30 bg-pitfall-50 dark:bg-pitfall-500/10 text-sm space-y-2.5 animate-in fade-in duration-150">
                      <div className="flex items-center gap-2 text-pitfall-600 dark:text-pitfall-400 font-semibold">
                        <Bot className="w-4 h-4" />
                        <span>{language === 'vi' ? 'Giải thích chi tiết lỗi vừa chọn' : 'Mistake Explanation'}</span>
                      </div>

                      <div className="space-y-2 text-editorial-ink dark:text-slate-200 leading-relaxed">
                        <div>
                          <strong className="text-pitfall-600 dark:text-pitfall-400">{language === 'vi' ? 'Lý do chưa đúng:' : 'Why incorrect:'}</strong>
                          <p className="mt-0.5">{aiExerciseDiagnosis.whyWrong}</p>
                        </div>

                        <div>
                          <strong className="text-growth-600 dark:text-growth-400">{language === 'vi' ? 'Giải thích đáp án đúng:' : 'Why correct:'}</strong>
                          <p className="mt-0.5">{aiExerciseDiagnosis.whyCorrect}</p>
                        </div>

                        {aiExerciseDiagnosis.reflexRule && (
                          <div className="p-3 rounded-xl bg-white dark:bg-editorial-dark border border-editorial-sand dark:border-editorial-sandDark text-xs sm:text-sm">
                            <strong className="text-editorial-ink dark:text-white">{language === 'vi' ? 'Mẹo nhớ nhanh:' : 'Rule:'}</strong> {aiExerciseDiagnosis.reflexRule}
                          </div>
                        )}

                        {aiExerciseDiagnosis.similarExample && (
                          <p className="italic text-editorial-inkMuted dark:text-slate-400 text-xs sm:text-sm">
                            {language === 'vi' ? 'Ví dụ:' : 'Example:'} "{aiExerciseDiagnosis.similarExample.sentence}"
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                </div>
              )}

            </div>
          ) : null}
        </div>
      )}

      {/* ======================================================== */}
      {/* STUDIO 3: TACTILE FLASHCARDS REFLEX STUDIO               */}
      {/* ======================================================== */}
      {activeSubTab === 'flashcards' && (
        <div className="space-y-5 max-w-xl mx-auto py-2">
          {words.length === 0 ? (
            <div className="card-editorial p-12 text-center border-dashed text-editorial-inkMuted text-sm">
              {language === 'vi' ? 'Không có từ vựng nào trong chủ đề này.' : 'No words found.'}
            </div>
          ) : (
            <div className="space-y-4">

              {/* Counter */}
              <div className="flex items-center justify-between text-sm font-medium text-editorial-inkMuted dark:text-slate-400">
                <span>
                  {language === 'vi' ? 'Thẻ' : 'Card'} <strong className="text-editorial-ink dark:text-white">{flashcardIndex + 1}</strong> / {words.length}
                </span>
                <span>
                  {language === 'vi' ? 'Nhấn vào thẻ hoặc bấm nút Lật thẻ ở dưới' : 'Click card or press Flip button'}
                </span>
              </div>

              {/* Tactile Flashcard */}
              <div
                onClick={() => setIsFlipped(!isFlipped)}
                className="cursor-pointer min-h-[290px] card-editorial p-8 sm:p-10 hover:border-accent-500/60 flex flex-col justify-between select-none relative"
              >
                {!isFlipped ? (
                  /* FRONT */
                  <div className="space-y-4 my-auto text-center">
                    <span className="px-3 py-1 rounded-lg bg-editorial-cream dark:bg-editorial-dark border border-editorial-sand dark:border-editorial-sandDark text-xs font-semibold text-editorial-inkMuted inline-block">
                      {topicTitle}
                    </span>

                    <h3 className="font-heading text-3xl sm:text-4xl font-bold tracking-tight text-editorial-ink dark:text-white">
                      {words[flashcardIndex]?.word}
                    </h3>

                    {words[flashcardIndex]?.ipa && (
                      <div>
                        <span className="ipa-badge">
                          /{words[flashcardIndex]?.ipa.replace(/\//g, '')}/
                        </span>
                      </div>
                    )}

                    <div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          playWordAudio(words[flashcardIndex]?.word);
                        }}
                        className="px-4 py-2 rounded-xl bg-editorial-cream dark:bg-editorial-dark border border-editorial-sand dark:border-editorial-sandDark text-sm font-semibold text-editorial-ink dark:text-slate-200 hover:border-accent-500 transition-colors inline-flex items-center gap-2"
                        title={language === 'vi' ? 'Nghe phát âm' : 'Pronounce'}
                      >
                        <Volume2 className="w-4 h-4 text-accent-500" />
                        <span>{language === 'vi' ? 'Nghe từ này' : 'Listen'}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  /* BACK */
                  <div className="space-y-3.5 my-auto text-center">
                    <span className="px-3 py-1 rounded-lg bg-growth-50 dark:bg-growth-500/15 text-growth-600 dark:text-growth-400 text-xs font-semibold inline-block">
                      {language === 'vi' ? 'Nghĩa & Cách dùng' : 'Meaning & Context'}
                    </span>

                    <h4 className="font-heading text-2xl sm:text-3xl font-bold text-editorial-ink dark:text-white">
                      {words[flashcardIndex]?.meaning}
                    </h4>

                    {words[flashcardIndex]?.note && (
                      <p className="text-sm text-editorial-inkMuted dark:text-slate-300 max-w-md mx-auto">
                        <strong className="text-editorial-ink dark:text-white mr-1">
                          {language === 'vi' ? 'Ghi nhớ:' : 'Note:'}
                        </strong>
                        {words[flashcardIndex]?.note}
                      </p>
                    )}

                    {words[flashcardIndex]?.examples[0] && (
                      <p className="text-sm italic text-editorial-inkMuted dark:text-slate-400 max-w-md mx-auto pt-3 border-t border-editorial-sand dark:border-editorial-sandDark">
                        "{words[flashcardIndex]?.examples[0]}"
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Explicit Prev / Flip Card / Next Bar */}
              <div className="flex items-center justify-between gap-2.5">
                <button
                  disabled={flashcardIndex === 0}
                  onClick={() => {
                    setIsFlipped(false);
                    setFlashcardIndex((i) => Math.max(0, i - 1));
                  }}
                  className="px-4 py-2.5 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-white dark:bg-editorial-darkSoft text-sm font-semibold text-editorial-ink dark:text-slate-200 hover:border-accent-500 disabled:opacity-40 disabled:pointer-events-none flex items-center gap-1.5 transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>{language === 'vi' ? 'Thẻ trước' : 'Prev'}</span>
                </button>

                <button
                  onClick={() => setIsFlipped((f) => !f)}
                  className="flex-1 sm:flex-initial px-6 py-2.5 rounded-xl bg-accent-500 hover:bg-accent-600 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors shadow-sm"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>
                    {isFlipped
                      ? (language === 'vi' ? 'Xem từ tiếng Anh' : 'Show English')
                      : (language === 'vi' ? 'Lật xem nghĩa' : 'Flip for Meaning')}
                  </span>
                </button>

                <button
                  disabled={flashcardIndex === words.length - 1}
                  onClick={() => {
                    setIsFlipped(false);
                    setFlashcardIndex((i) => Math.min(words.length - 1, i + 1));
                  }}
                  className="px-4 py-2.5 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-white dark:bg-editorial-darkSoft text-sm font-semibold text-editorial-ink dark:text-slate-200 hover:border-accent-500 disabled:opacity-40 disabled:pointer-events-none flex items-center gap-1.5 transition-colors"
                >
                  <span>{language === 'vi' ? 'Thẻ sau' : 'Next'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              {/* 4 SRS Reaction Buttons */}
              <div className="space-y-2 pt-1">
                <p className="text-xs font-medium text-center text-editorial-inkMuted dark:text-slate-400">
                  {language === 'vi' ? 'Bạn đã nhớ từ này ở mức nào?' : 'How well do you remember this word?'}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs sm:text-sm font-semibold">
                  <button
                    onClick={() => {
                      setIsFlipped(false);
                      if (flashcardIndex < words.length - 1) setFlashcardIndex((i) => i + 1);
                    }}
                    className="p-3 rounded-xl border border-pitfall-500/30 bg-pitfall-50 dark:bg-pitfall-500/10 text-pitfall-600 dark:text-pitfall-400 hover:border-pitfall-500 text-center transition-colors"
                  >
                    {language === 'vi' ? 'Chưa nhớ' : 'Again'}
                  </button>
                  <button
                    onClick={() => {
                      setIsFlipped(false);
                      if (flashcardIndex < words.length - 1) setFlashcardIndex((i) => i + 1);
                    }}
                    className="p-3 rounded-xl border border-streak-500/30 bg-streak-50 dark:bg-streak-500/10 text-streak-600 dark:text-streak-400 hover:border-streak-500 text-center transition-colors"
                  >
                    {language === 'vi' ? 'Còn khó' : 'Hard'}
                  </button>
                  <button
                    onClick={() => {
                      addXp(5);
                      setIsFlipped(false);
                      if (flashcardIndex < words.length - 1) setFlashcardIndex((i) => i + 1);
                    }}
                    className="p-3 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-white dark:bg-editorial-darkSoft text-editorial-ink dark:text-slate-200 hover:border-accent-500 text-center transition-colors"
                  >
                    {language === 'vi' ? 'Đã nhớ (+5 XP)' : 'Good (+5 XP)'}
                  </button>
                  <button
                    onClick={() => {
                      addXp(10);
                      setIsFlipped(false);
                      if (flashcardIndex < words.length - 1) setFlashcardIndex((i) => i + 1);
                    }}
                    className="p-3 rounded-xl border border-growth-500/30 bg-growth-50 dark:bg-growth-500/10 text-growth-600 dark:text-growth-400 hover:border-growth-500 text-center transition-colors"
                  >
                    {language === 'vi' ? 'Thuộc lòng (+10 XP)' : 'Mastered (+10 XP)'}
                  </button>
                </div>
              </div>

            </div>
          )}
        </div>
      )}

    </div>
  );
};
