export const GRAMMAR_GROUP_EN_MAP: Record<string, string> = {
  'Từ loại': 'Parts of Speech',
  'Mạo từ': 'Articles',
  'Lượng từ': 'Quantifiers',
  'Giới từ': 'Prepositions',
  'Thì': 'Tenses',
  'Dạng thức động từ': 'Verb Forms',
  'Cấu trúc câu': 'Sentence Structures',
  'Động từ khuyết thiếu': 'Modal Verbs',
  'So sánh': 'Comparisons',
  'Liên từ': 'Conjunctions',
  'Mệnh đề': 'Clauses',
  'Thói quen': 'Habits & Routines',
  'Bị động': 'Passive Voice',
  'Cấu trúc bổ trợ': 'Supportive Structures',
  'Tường thuật': 'Reported Speech',
  'Nhấn mạnh': 'Emphasis',
  'Thì nâng cao': 'Advanced Tenses',
  'Điều kiện': 'Conditionals',
  'Rút gọn mệnh đề': 'Reduced Clauses',
  'Giả định cách': 'Subjunctive Mood',
  'Ngữ pháp học thuật': 'Academic Grammar',
  'Liên kết văn bản': 'Cohesion & Coherence',
  'Tinh chỉnh': 'Style Refinement',
  'Thì hiện tại đơn': 'Present Simple',
  'Hiện tại đơn': 'Present Simple',
  'Động từ to be': 'Verb "To Be"',
  'Thì quá khứ': 'Past Tenses',
  'Quá khứ đơn': 'Past Simple',
  'Thì tương lai': 'Future Tenses',
  'Tương lai đơn': 'Future Simple',
  'Thì hoàn thành': 'Perfect Tenses',
  'Hiện tại hoàn thành': 'Present Perfect',
  'Đại từ': 'Pronouns',
  'Danh từ': 'Nouns',
  'Tính từ': 'Adjectives',
  'Trạng từ': 'Adverbs',
  'Tính từ & Trạng từ': 'Adjectives & Adverbs',
  'Câu điều kiện': 'Conditionals',
  'Câu bị động': 'Passive Voice',
  'Mệnh đề quan hệ': 'Relative Clauses',
  'Câu so sánh': 'Comparisons',
  'Mệnh đề danh từ': 'Noun Clauses',
  'Đảo ngữ': 'Inversion',
  'Cụm động từ': 'Phrasal Verbs',
  'Ngữ pháp căn bản': 'Core Grammar',
  'Ngữ pháp nâng cao': 'Advanced Grammar'
};

const VI_DIACRITIC_RE =
  /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ]/;

export function hasVietnamese(text?: string | null): boolean {
  if (!text) return false;
  return VI_DIACRITIC_RE.test(text);
}

export function localizeGrammarGroup(group: string | undefined, language: 'vi' | 'en'): string {
  const g = (group || '').trim();
  if (language === 'vi') return g || 'Ngữ pháp';
  if (!g) return 'Core Grammar';
  return GRAMMAR_GROUP_EN_MAP[g] || (hasVietnamese(g) ? 'Core Grammar' : g);
}

export function pickEnSafe(candidate: string | undefined | null, fallback: string): string {
  const val = (candidate || '').trim();
  if (!val || hasVietnamese(val)) return fallback;
  return val;
}

const POS_REPLACEMENTS: Array<[RegExp, string]> = [
  [/danh từ đếm được/gi, 'Countable noun'],
  [/danh từ không đếm được/gi, 'Uncountable noun'],
  [/cụm danh từ/gi, 'Noun phrase'],
  [/danh từ số nhiều/gi, 'Plural noun'],
  [/danh từ/gi, 'Noun'],
  [/cụm động từ/gi, 'Phrasal verb'],
  [/ngoại động từ/gi, 'Transitive verb'],
  [/nội động từ/gi, 'Intransitive verb'],
  [/động từ/gi, 'Verb'],
  [/cụm tính từ/gi, 'Adjective phrase'],
  [/tính từ/gi, 'Adjective'],
  [/trạng từ/gi, 'Adverb'],
  [/giới từ/gi, 'Preposition'],
  [/liên từ/gi, 'Conjunction'],
  [/thành ngữ/gi, 'Idiom'],
  [/cụm từ cố định/gi, 'Collocation'],
  [/dùng với/gi, 'used with'],
  [/số liệu/gi, 'number / figure'],
  [/địa điểm/gi, 'place'],
  [/thời gian/gi, 'time'],
  [/số ít/gi, 'singular'],
  [/số nhiều/gi, 'plural'],
  [/trang trọng/gi, 'formal'],
  [/thông dụng/gi, 'common']
];

export function localizePosNoteEn(rawNote?: string | null): string {
  if (!rawNote) return 'Vocabulary term';
  let out = rawNote.trim();
  for (const [re, rep] of POS_REPLACEMENTS) {
    out = out.replace(re, rep);
  }
  const cleanSegments = out
    .split(/[;·]/)
    .map((s) => s.trim())
    .filter((s) => s && !hasVietnamese(s));
  if (cleanSegments.length > 0) {
    return cleanSegments.join(' · ');
  }
  return 'Vocabulary term';
}
