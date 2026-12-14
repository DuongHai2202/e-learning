const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api';

function apiHeaders(json = false): Record<string, string> {
  const headers: Record<string, string> = {};
  if (json) headers['Content-Type'] = 'application/json';
  if (typeof window !== 'undefined') {
    const token = window.localStorage.getItem('vivid_auth_token');
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

const COACH_REQUEST_TIMEOUT_MS = 18_000;

async function fetchWithTimeout(
  input: RequestInfo | URL,
  init: RequestInit,
  timeoutMs: number = COACH_REQUEST_TIMEOUT_MS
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

// Helper FNV-1a for client-side deterministic audio lookup
function fnv1a(data: Uint8Array): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < data.length; i++) {
    h ^= data[i];
    h = Math.imul(h, 0x1000193) >>> 0;
  }
  return h >>> 0;
}

export function getAudioPronunciationUrl(word: string): string {
  const trimmed = word.trim().toLowerCase();
  const t = new TextEncoder().encode(trimmed);
  const n = new Uint8Array(t.length + 1);
  n.set(t);
  n[t.length] = 35; // '#'
  const h1 = fnv1a(t).toString(16).padStart(8, '0');
  const h2 = fnv1a(n).toString(16).padStart(8, '0');
  return `https://rcfbuqdpqascyvhpknod.supabase.co/storage/v1/object/public/pronunciation/${h1}${h2}.mp3?v=8`;
}

export async function fetchHealth(): Promise<{ status: string; version: string } | null> {
  try {
    const res = await fetch(`${API_BASE}/health`, { cache: 'no-store' });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function fetchCurriculumMetadata(): Promise<any> {
  try {
    const res = await fetch(`${API_BASE}/curriculum/metadata`);
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn('Go server offline, loading client fallback metadata');
  }
  // Fallback to local crawled
  try {
    const mod = await import('../data/crawled/metadata.json');
    return mod.default || mod;
  } catch {
    return null;
  }
}

export async function fetchGrammarLesson(id: string): Promise<any> {
  try {
    const res = await fetch(`${API_BASE}/grammar/lesson?id=${encodeURIComponent(id)}`);
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn(`Go server offline for lesson ${id}, loading client fallback`);
  }
  // Fallback: search in crawled levels
  try {
    const prefix = id.slice(0, 2).toLowerCase(); // a1, a2, b1, b2, c1, c2
    const mod = await import(`../data/crawled/grammar/${prefix}.json`);
    const units = (mod.default || mod).units || [];
    return units.find((u: any) => u.id === id) || null;
  } catch {
    return null;
  }
}

export async function fetchVocabularyTopics(): Promise<any[]> {
  try {
    const res = await fetch(`${API_BASE}/vocabulary/topics`);
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn('Go server offline for vocabulary topics, loading client fallback');
  }
  try {
    const mod = await import('../data/crawled/metadata.json');
    const meta = mod.default || mod;
    return meta.topics || [];
  } catch {
    return [];
  }
}

export async function fetchVocabularyCards(topic: string): Promise<any> {
  try {
    const res = await fetch(`${API_BASE}/vocabulary/cards?topic=${encodeURIComponent(topic)}`);
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn(`Go server offline for topic cards ${topic}, loading client fallback`);
  }
  try {
    const mod = await import(`../data/crawled/vocabulary_cards/${topic}.json`);
    return mod.default || mod;
  } catch {
    return null;
  }
}

export async function fetchVocabularyExercises(topic: string): Promise<any> {
  try {
    const res = await fetch(`${API_BASE}/vocabulary/exercises?topic=${encodeURIComponent(topic)}`);
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn(`Go server offline for topic exercises ${topic}, loading client fallback`);
  }
  try {
    const mod = await import(`../data/crawled/vocabulary_exercises/${topic}.json`);
    return mod.default || mod;
  } catch {
    return null;
  }
}

export async function lookupDictionary(word: string): Promise<any> {
  try {
    const res = await fetch(`${API_BASE}/dictionary/lookup?word=${encodeURIComponent(word)}`);
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn(`Go server lookup failed for ${word}`);
  }
  return {
    word,
    phonetic: '',
    audioUrl: getAudioPronunciationUrl(word),
    entries: [{ partOfSpeech: 'term', definition: `Từ vựng: ${word}` }]
  };
}

export async function fetchGrammarLevels(level?: string): Promise<any> {
  const query = level ? `?level=${encodeURIComponent(level.toLowerCase())}` : '';
  try {
    const res = await fetch(`${API_BASE}/grammar/levels${query}`);
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn(`Go server offline for grammar levels, loading local crawled fallback`);
  }
  // Local fallback
  try {
    if (level) {
      const mod = await import(`../data/crawled/grammar/${level.toLowerCase()}.json`);
      return { level, units: (mod.default || mod).units || [] };
    }
    const allMod = await import('../data/crawled/grammar/all_grammar.json');
    return allMod.default || allMod;
  } catch {
    return null;
  }
}

export async function submitGrammarQuiz(payload: {
  userId?: string;
  lessonId: string;
  scorePercent: number;
  stars?: number;
  xpReward?: number;
}): Promise<any> {
  try {
    const res = await fetch(`${API_BASE}/grammar/submit`, {
      method: 'POST',
      headers: apiHeaders(true),
      body: JSON.stringify(payload)
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn('Failed to submit grammar quiz to Go server:', e);
  }
  return null;
}

export interface ExamAttemptQuestionPayload {
  id: string;
  skill: string;
  category?: string;
  topicId: string;
  topicTitle: string;
  conceptId?: string;
  questionText: string;
  answer: string;
  correctAnswer: string;
  quickRule?: string;
  similarExample?: string;
}

export async function submitExamAttempt(payload: {
  userId?: string;
  attemptId: string;
  mode: string;
  level: string;
  durationSeconds: number;
  questions: ExamAttemptQuestionPayload[];
}): Promise<any> {
  try {
    const res = await fetch(`${API_BASE}/exams/submit`, {
      method: 'POST',
      headers: apiHeaders(true),
      body: JSON.stringify(payload)
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn('Failed to submit exam attempt:', e);
  }
  return null;
}

export async function syncUserProgress(state: any): Promise<void> {
  try {
    await fetch(`${API_BASE}/user/progress`, {
      method: 'POST',
      headers: apiHeaders(true),
      body: JSON.stringify(state)
    });
  } catch {
    // silently fail, local storage has state
  }
}

export async function recordStudyActivityApi(payload: {
  userId?: string;
  source?: string;
}): Promise<{ activityDate: string; streak: number; alreadyRecorded: boolean } | null> {
  try {
    const res = await fetch(`${API_BASE}/user/activity`, {
      method: 'POST',
      headers: apiHeaders(true),
      body: JSON.stringify(payload)
    });
    if (res.ok) return await res.json();
  } catch {
    // The UI can keep the current state and retry on the next learning action.
  }
  return null;
}

// ─────────────────────────────────────────────────────────────────────────────
// MVP SPEC ENHANCEMENTS: MISTAKES VAULT, QUICK CARD, EMAIL & RECOVERY ANALYTICS
// ─────────────────────────────────────────────────────────────────────────────

export interface MistakeRecordPayload {
  userId?: string;
  category: 'grammar' | 'vocabulary';
  topicId: string;
  topicTitle: string;
  questionText: string;
  wrongAnswer: string;
  correctAnswer: string;
  quickRule: string;
  similarExample?: string;
  conceptId?: string;
  source?: 'grammar_quiz' | 'vocabulary_exercise' | 'speaking' | 'diagnostic' | string;
  skill?: string;
  severity?: 'low' | 'medium' | 'high' | string;
  confidence?: number;
}

export async function recordMistake(payload: MistakeRecordPayload): Promise<any> {
  try {
    const res = await fetch(`${API_BASE}/mistakes/record`, {
      method: 'POST',
      headers: apiHeaders(true),
      body: JSON.stringify(payload)
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn('Failed to record mistake to server:', e);
  }
  return null;
}

export async function fetchMistakesVault(userId?: string): Promise<any> {
  const q = userId ? `?user_id=${encodeURIComponent(userId)}` : '';
  try {
    const res = await fetch(`${API_BASE}/mistakes/vault${q}`, { cache: 'no-store', headers: apiHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn('Failed to fetch mistakes vault:', e);
  }
  return { totalUnresolved: 0, totalResolved: 0, groups: [], recentMistakes: [] };
}

export async function fetchDiagnosticMatrix(userId?: string): Promise<any> {
  const q = userId ? `?user_id=${encodeURIComponent(userId)}` : '';
  try {
    const res = await fetch(`${API_BASE}/mistakes/matrix${q}`, { cache: 'no-store', headers: apiHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn('Failed to fetch diagnostic matrix:', e);
  }
  return null;
}

export async function resolveMistake(payload: { userId?: string; mistakeId?: number; questionText?: string }): Promise<any> {
  try {
    const res = await fetch(`${API_BASE}/mistakes/resolve`, {
      method: 'POST',
      headers: apiHeaders(true),
      body: JSON.stringify(payload)
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn('Failed to resolve mistake:', e);
  }
  return null;
}

export async function createQuickSrsCard(payload: {
  userId?: string;
  word: string;
  topic: string;
  quickRule: string;
  example?: string;
  frontText?: string;
  backText?: string;
  meaning?: string;
  note?: string;
  conceptId?: string;
  source?: string;
}): Promise<any> {
  try {
    const res = await fetch(`${API_BASE}/srs/quick-card`, {
      method: 'POST',
      headers: apiHeaders(true),
      body: JSON.stringify(payload)
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn('Failed to create quick SRS card:', e);
  }
  return null;
}

export async function fetchWeeklyRecoveryAnalytics(userId?: string): Promise<any> {
  const q = userId ? `?user_id=${encodeURIComponent(userId)}` : '';
  try {
    const res = await fetch(`${API_BASE}/analytics/weekly-recovery${q}`, { cache: 'no-store', headers: apiHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn('Failed to fetch weekly recovery analytics:', e);
  }
  return null;
}

export async function sendEmailNudge(userEmail?: string, userId?: string): Promise<any> {
  try {
    const res = await fetch(`${API_BASE}/email/send-nudge`, {
      method: 'POST',
      headers: apiHeaders(true),
      body: JSON.stringify({ userEmail, userId })
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn('Failed to send email nudge:', e);
  }
  return null;
}

export interface ReminderPreferences {
  enabled: boolean;
  localTime: string;
  timezone: string;
  email: string;
  smtpConfigured: boolean;
}

export async function fetchReminderPreferences(): Promise<ReminderPreferences | null> {
  try {
    const res = await fetch(`${API_BASE}/reminders/preferences`, {
      cache: 'no-store',
      headers: apiHeaders()
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn('Failed to fetch reminder preferences:', e);
  }
  return null;
}

export async function saveReminderPreferences(payload: {
  enabled: boolean;
  localTime: string;
  timezone: string;
}): Promise<ReminderPreferences | null> {
  try {
    const res = await fetch(`${API_BASE}/reminders/preferences`, {
      method: 'PUT',
      headers: apiHeaders(true),
      body: JSON.stringify(payload)
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn('Failed to save reminder preferences:', e);
  }
  return null;
}

export interface LearnerPreferences {
  targetLevel: 'A2' | 'B1-B2' | 'C1';
  dailyXpGoal: 30 | 60 | 120;
  preferredAccent: 'en-US' | 'en-GB';
  preferredSpeechRate: number;
  preferredNeuralVoice: 'browser' | 'Aoede' | 'Kore' | 'Puck';
  preferredSilencePauseMs: 1400 | 2000 | 2800;
  language: 'vi' | 'en';
  textSize: 's' | 'm' | 'l';
  updatedAt?: string;
}

export async function fetchLearnerPreferencesApi(): Promise<LearnerPreferences | null> {
  try {
    const res = await fetch(`${API_BASE}/user/preferences`, {
      cache: 'no-store',
      headers: apiHeaders()
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn('Failed to fetch learner preferences:', e);
  }
  return null;
}

export async function saveLearnerPreferencesApi(payload: LearnerPreferences): Promise<LearnerPreferences | null> {
  try {
    const res = await fetch(`${API_BASE}/user/preferences`, {
      method: 'PUT',
      headers: apiHeaders(true),
      body: JSON.stringify(payload)
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn('Failed to save learner preferences:', e);
  }
  return null;
}

export async function fetch1ClickWorkout(token?: string, userId?: string): Promise<any> {
  const params = new URLSearchParams();
  if (token) params.set('token', token);
  if (userId) params.set('user_id', userId);
  try {
    const res = await fetch(`${API_BASE}/workout/one-click?${params.toString()}`, { cache: 'no-store', headers: apiHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn('Failed to fetch 1-click workout:', e);
  }
  return null;
}

export async function complete1ClickWorkout(payload: {
  token: string;
  userId?: string;
  completionId?: string;
  resolvedTexts: string[];
}): Promise<any> {
  try {
    const res = await fetch(`${API_BASE}/workout/complete`, {
      method: 'POST',
      headers: apiHeaders(true),
      body: JSON.stringify(payload)
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn('Failed to complete 1-click workout:', e);
  }
  return null;
}

export async function loginUserApi(email: string, password: string): Promise<any> {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  if (res.ok) return await res.json();
  const err = await res.json().catch(() => ({}));
  throw new Error(err.error || 'Login failed');
}

export async function registerUserApi(email: string, password: string, name: string): Promise<any> {
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, name })
  });
  if (res.ok) return await res.json();
  const err = await res.json().catch(() => ({}));
  throw new Error(err.error || 'Registration failed');
}

export async function fetchUserProgressApi(userId?: string): Promise<any> {
  try {
    const q = userId ? `?user_id=${encodeURIComponent(userId)}` : '';
    const res = await fetch(`${API_BASE}/user/progress${q}`, { cache: 'no-store', headers: apiHeaders() });
    if (res.ok) return await res.json();
  } catch {}
  return null;
}

export async function exportUserDataApi(userId?: string): Promise<any> {
  try {
    const q = userId ? `?user_id=${encodeURIComponent(userId)}` : '';
    const res = await fetch(`${API_BASE}/user/export${q}`, { cache: 'no-store', headers: apiHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn('Failed to export learner data:', e);
  }
  return null;
}

export async function saveWordbookApi(payload: {
  userId?: string;
  word: string;
  meaning?: string;
  phonetic?: string;
  note?: string;
}): Promise<any> {
  try {
    const res = await fetch(`${API_BASE}/wordbook/save`, {
      method: 'POST',
      headers: apiHeaders(true),
      body: JSON.stringify(payload)
    });
    if (res.ok) return await res.json();
  } catch {}
  return null;
}

export async function removeWordbookApi(payload: { userId?: string; word: string }): Promise<any> {
  try {
    const res = await fetch(`${API_BASE}/wordbook/remove`, {
      method: 'POST',
      headers: apiHeaders(true),
      body: JSON.stringify(payload)
    });
    if (res.ok) return await res.json();
  } catch {}
  return null;
}

export async function fetchDueSrsCards(userId?: string): Promise<any[]> {
  try {
    const q = userId ? `?user_id=${encodeURIComponent(userId)}` : '';
    const res = await fetch(`${API_BASE}/srs/due${q}`, { cache: 'no-store', headers: apiHeaders() });
    if (res.ok) return await res.json();
  } catch {}
  return [];
}

export async function fetchSrsStats(userId?: string): Promise<{
  totalCards: number;
  dueNow: number;
  masteredCount: number;
  learningCount: number;
  reviewedToday: number;
  wordReps?: Record<string, number>;
}> {
  try {
    const q = userId ? `?user_id=${encodeURIComponent(userId)}` : '';
    const res = await fetch(`${API_BASE}/srs/stats${q}`, { cache: 'no-store', headers: apiHeaders() });
    if (res.ok) return await res.json();
  } catch {}
  return { totalCards: 0, dueNow: 0, masteredCount: 0, learningCount: 0, reviewedToday: 0, wordReps: {} };
}

export async function fetchAiStatus(): Promise<{
  configured: boolean;
  provider: string;
  model: string;
}> {
  try {
    const res = await fetch(`${API_BASE}/ai/status`, { cache: 'no-store', headers: apiHeaders() });
    if (res.ok) return await res.json();
  } catch {}
  return { configured: false, provider: 'smart-rules', model: 'builtin-esl-engine' };
}

export async function submitSrsReview(payload: {
  userId?: string;
  word: string;
  topic?: string;
  quality: 'again' | 'hard' | 'good' | 'easy';
  reviewId?: string;
}): Promise<any> {
  try {
    const res = await fetch(`${API_BASE}/srs/review`, {
      method: 'POST',
      headers: apiHeaders(true),
      body: JSON.stringify(payload)
    });
    if (res.ok) return await res.json();
  } catch {}
  return null;
}

export async function fetchCurrentUserApi(token?: string, userId?: string): Promise<any> {
  try {
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const q = userId ? `?user_id=${encodeURIComponent(userId)}` : '';
    const res = await fetch(`${API_BASE}/auth/me${q}`, { headers });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn('Failed to fetch current user:', e);
  }
  return null;
}

export async function saveSpeakingSession(payload: {
  userId?: string;
  topicId: string;
  topicTitle: string;
  turnsCount: number;
  avgScore: number;
  cefrLevel: string;
}): Promise<any> {
  try {
    const res = await fetch(`${API_BASE}/speaking/session`, {
      method: 'POST',
      headers: apiHeaders(true),
      body: JSON.stringify(payload)
    });
    if (res.ok) return await res.json();
  } catch {}
  return null;
}

export async function saveSpeakingTurn(payload: {
  userId?: string;
  clientSessionId: string;
  turnIndex: number;
  transcript: string;
  assistantText?: string;
  correctedSentence?: string;
  evaluation?: Record<string, any> | null;
  engineMode?: string;
  provider?: string;
}): Promise<any> {
  try {
    const res = await fetch(`${API_BASE}/speaking/turn`, {
      method: 'POST',
      headers: apiHeaders(true),
      body: JSON.stringify(payload)
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn('Failed to save speaking turn:', e);
  }
  return null;
}

export async function fetchSpeakingHistory(userId?: string): Promise<Array<{
  topicId: string;
  topicTitle: string;
  turnsCount: number;
  avgScore: number;
  cefrLevel: string;
  createdAt: string;
}>> {
  try {
    const q = userId ? `?user_id=${encodeURIComponent(userId)}` : '';
    const res = await fetch(`${API_BASE}/speaking/history${q}`, { cache: 'no-store', headers: apiHeaders() });
    if (res.ok) return await res.json();
  } catch {}
  return [];
}

export interface CoachMissionV2 {
  id: number;
  title: string;
  scenario: string;
  mode: string;
  taskType?: string;
  communicationGoals?: string[];
  supportPolicy?: string[];
  estimatedMinutes?: number;
  targetSkill: string;
  targetConcepts: string[];
  targetWords: string[];
  cefrLevel: string;
  difficulty: string;
  successCriteria: string[];
  status: string;
  createdAt?: string;
}

export interface CoachTurnV2Result {
  sessionId: number;
  turnId: number;
  turnIndex: number;
  evaluation: any;
  assistantText: string;
  xpAwarded: number;
  engineMode?: string;
  provider?: string;
  state?: 'continue' | 'support' | 'repair' | 'complete' | 'uncertain' | string;
  supportLevel?: number;
  transcriptConfidence?: number;
  scoringAvailable?: boolean;
  priorityFeedback?: {
    original: string;
    correction: string;
    category?: string;
    reason: string;
  } | null;
  duplicate?: boolean;
}

export interface CoachOutcomeV2 {
  status: 'met' | 'partial' | 'not_started' | string;
  metCount: number;
  total: number;
  repairPasses?: number;
  nextAction?: string;
  nextActionVi?: string;
  evidenceSummary?: string;
  scoringLabel?: string;
  confidence?: number;
  nextReviewAt?: string;
  criteria: Array<{
    criterion: string;
    met: boolean;
  }>;
}

export interface CoachOverviewV2 {
  unresolvedMistakes: number;
  dueCards: number;
  turnsLast7Days: number;
  repairsPassed: number;
  xpLast7Days: number;
  skillStates: Array<{
    skill: string;
    conceptId: string;
    masteryScore: number;
    attemptCount: number;
    successCount: number;
    lastSeenAt?: string;
  }>;
  activeMission?: CoachMissionV2;
}

export async function fetchCoachOverviewV2(): Promise<CoachOverviewV2 | null> {
  try {
    const res = await fetch(`${API_BASE}/coach/overview`, { cache: 'no-store', headers: apiHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn('Failed to fetch Coach overview:', e);
  }
  return null;
}

export async function createCoachMissionV2(payload?: {
  forceNew?: boolean;
  mode?: string;
  userLevel?: string;
  topicTitle?: string;
  scenario?: string;
  targetWords?: string[];
}): Promise<CoachMissionV2 | null> {
  try {
    const res = await fetchWithTimeout(`${API_BASE}/coach/missions/next`, {
      method: 'POST',
      headers: apiHeaders(true),
      body: JSON.stringify(payload || {})
    });
    if (res.ok) {
      const data = await res.json();
      return data.mission || null;
    }
  } catch (e) {
    console.warn('Failed to create Coach mission:', e);
  }
  return null;
}

export async function createCoachSessionV2(payload: { missionId: number; mode?: string }): Promise<{ id: number; missionId: number; mode: string; status: string } | null> {
  try {
    const res = await fetchWithTimeout(`${API_BASE}/coach/sessions`, {
      method: 'POST',
      headers: apiHeaders(true),
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      const data = await res.json();
      return data.session || null;
    }
  } catch (e) {
    console.warn('Failed to create Coach session:', e);
  }
  return null;
}

export async function submitCoachTurnV2(sessionId: number, payload: {
  requestId: string;
  turnIndex: number;
  transcript: string;
  inputMode?: 'text' | 'voice';
  transcriptConfidence?: number;
  audioMetadata?: Record<string, any>;
  lang?: string;
  userLevel?: string;
  levelMode?: string;
  previousDetectedCefr?: string;
  teachingMode?: string;
  taskType?: string;
  scenario?: string;
  communicationGoals?: string[];
  successCriteria?: string[];
  supportPolicy?: string[];
  persona?: string;
  supportLevel?: number;
  taskState?: string;
  correctionStrictness?: string;
  replyLength?: string;
  audioBase64?: string;
  audioMimeType?: string;
  durationSeconds?: number;
}): Promise<CoachTurnV2Result | null> {
  try {
    const res = await fetchWithTimeout(`${API_BASE}/coach/sessions/${sessionId}/turns`, {
      method: 'POST',
      headers: { ...apiHeaders(true), 'Idempotency-Key': payload.requestId },
      body: JSON.stringify(payload)
    });
    if (res.ok) return await res.json();
    const err = await res.json().catch(() => ({}));
    console.warn('Coach turn rejected:', err.error || res.statusText);
  } catch (e) {
    console.warn('Failed to submit Coach turn:', e);
  }
  return null;
}

export async function submitCoachRepairV2(sessionId: number, payload: {
  turnId: number;
  mistakeId?: number;
  targetSentence: string;
  submittedText: string;
  attemptNumber?: number;
}): Promise<{ repairId: number; score: number; passed: boolean; xpAwarded: number } | null> {
  try {
    const res = await fetchWithTimeout(`${API_BASE}/coach/sessions/${sessionId}/repairs`, {
      method: 'POST',
      headers: apiHeaders(true),
      body: JSON.stringify(payload)
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn('Failed to submit Coach repair:', e);
  }
  return null;
}

export async function completeCoachSessionV2(sessionId: number): Promise<{
  sessionId: number;
  status: string;
  aggregateEvaluation?: {
    turns: number;
    overall: number;
    fluency: number;
    grammar: number;
    vocabulary: number;
    pronunciation: number;
    outcome?: CoachOutcomeV2;
  };
} | null> {
  try {
    const res = await fetchWithTimeout(`${API_BASE}/coach/sessions/${sessionId}/complete`, {
      method: 'POST',
      headers: apiHeaders(true),
      body: JSON.stringify({})
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn('Failed to complete Coach session:', e);
  }
  return null;
}
