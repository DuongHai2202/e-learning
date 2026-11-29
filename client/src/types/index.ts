export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export interface QuizQuestion {
  id: string;
  difficulty: 'easy' | 'medium' | 'hard';
  type?: 'multiple_choice' | 'fill_in_the_blank';
  questionEn: string;
  questionVi: string;
  options: string[];
  correctAnswer: string;
  explanationEn: string;
  explanationVi: string;
}

export interface LessonUseCase {
  title: string;
  detail: string;
  example?: string;
}

export interface LessonFormation {
  step: string;
  detail: string;
  example?: string;
}

export interface LessonContrastItem {
  form: string;
  meaning: string;
  example?: string;
}

export interface LessonContrast {
  title: string;
  items: LessonContrastItem[];
}

export interface LessonErrorItem {
  wrong: string;
  correct: string;
  note: string;
}

export interface LessonExampleItem {
  label?: string;
  sentence: string;
  translation?: string;
  note?: string;
}

export interface QuizPoolQuestion {
  type?: string;
  level?: string; // "NỀN TẢNG" | "ÁP DỤNG" | "NGỮ CẢNH" | "NÂNG CAO"
  prompt?: string;
  sentence?: string;
  options?: string[];
  answer: string;
  explain?: string;
  guidance?: string;
}

export interface RichGrammarLesson {
  id: string;
  cefr: CefrLevel;
  title: string;
  titleVi: string;
  group: string;
  summary: string;
  formula?: string;
  example?: string;
  mistake?: string;
  worldId?: string;
  worldTitle?: string;
  lesson?: {
    purpose?: string;
    useCases?: LessonUseCase[];
    formation?: LessonFormation[];
    contrast?: LessonContrast;
    checklist?: string[];
    errors?: LessonErrorItem[];
    examples?: LessonExampleItem[];
  };
  pool?: QuizPoolQuestion[];
  levels?: {
    easy?: number[];
    medium?: number[];
    hard?: number[];
    overlap?: number;
  };
  questions?: number[];
}

export interface GrammarLesson {
  id: string;
  lessonCode?: string;
  titleEn: string;
  titleVi: string;
  level: CefrLevel;
  category: 'Tenses & Verbs' | 'Sentence Structure' | 'Academic Writing' | 'Clauses & Inversion' | 'Modifiers & Pronouns' | string;
  moduleNameVi?: string;
  moduleNameEn?: string;
  durationMinutes: number;
  xpReward: number;
  formula?: string;
  theoryEn: string;
  theoryVi: string;
  keyTakeaways?: string[];
  examples: {
    en: string;
    vi: string;
    audioText?: string;
  }[];
  commonMistakes?: {
    incorrect: string;
    correct: string;
    reasonVi: string;
    reasonEn: string;
  }[];
  quizzes: QuizQuestion[];
  rawLesson?: RichGrammarLesson;
}

export interface FlashcardWord {
  id: string;
  word: string;
  phonetic: string;
  partOfSpeech: 'noun' | 'verb' | 'adjective' | 'adverb' | 'idiom' | 'phrase';
  level: CefrLevel;
  topicId?: string;
  definitionEn: string;
  definitionVi: string;
  collocations?: string[];
  exampleEn: string;
  exampleVi: string;
  masteryLevel?: 'learning' | 'reviewing' | 'mastered';
  nextReviewDate?: string;
  intervalDays?: number;
  repetitionCount?: number;
}

export interface IeltsTopic {
  id: string;
  nameEn: string;
  nameVi: string;
  iconName: string;
  cardCount: number;
  colorGradient: string;
  descriptionVi: string;
  descriptionEn: string;
}

export interface DictionaryEntry {
  word: string;
  phonetic: string;
  partOfSpeech: string;
  level: CefrLevel;
  definitions: {
    meaningEn: string;
    meaningVi: string;
    exampleEn: string;
    exampleVi: string;
  }[];
  collocations: string[];
  synonyms: string[];
  antonyms?: string[];
}

export interface PlantStage {
  id: number;
  nameVi: string;
  nameEn: string;
  requiredXp: number;
  icon: string;
  color: string;
  descriptionVi: string;
  descriptionEn: string;
}

export interface AchievementBadge {
  id: string;
  titleVi: string;
  titleEn: string;
  descriptionVi: string;
  descriptionEn: string;
  icon: string;
  unlockedAt?: string;
  progress: number;
  maxProgress: number;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant' | 'system';
  text: string;
  textVi?: string;
  timestamp: string;
  corrections?: {
    original: string;
    improved: string;
    explanationVi: string;
  }[];
  suggestedResponses?: string[];
}
