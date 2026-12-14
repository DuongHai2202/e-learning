import { DictionaryEntry } from '../types';
import { lookupDictionary } from '../lib/api';

export const LOCAL_DICTIONARY: Record<string, DictionaryEntry> = {
  learn: {
    word: 'learn',
    phonetic: '/lɜːn/',
    partOfSpeech: 'verb',
    level: 'A1',
    definitions: [
      {
        meaningEn: 'To gain knowledge or skill by studying, practicing, being taught, or experiencing something.',
        meaningVi: 'Học hỏi, tiếp thu kiến thức hoặc kỹ năng qua học tập, rèn luyện hoặc trải nghiệm.',
        exampleEn: 'She is learning English using an interactive roadmap.',
        exampleVi: 'Cô ấy đang học tiếng Anh bằng lộ trình tương tác bài bản.'
      }
    ],
    collocations: ['learn by heart', 'learn from mistakes', 'learn a skill', 'willingness to learn'],
    synonyms: ['acquire', 'master', 'study', 'grasp'],
    antonyms: ['forget', 'unlearn']
  },
  study: {
    word: 'study',
    phonetic: '/ˈstʌdi/',
    partOfSpeech: 'verb / noun',
    level: 'A1',
    definitions: [
      {
        meaningEn: 'The devotion of time and attention to acquiring knowledge on an academic subject.',
        meaningVi: 'Nghiên cứu, học tập bài bản một bộ môn hoặc chuyên ngành.',
        exampleEn: 'He studies grammar rules for thirty minutes each morning.',
        exampleVi: 'Anh ấy học các quy tắc ngữ pháp trong 30 phút mỗi sáng.'
      }
    ],
    collocations: ['study abroad', 'field of study', 'intensive study'],
    synonyms: ['examine', 'research', 'analyze', 'learn']
  },
  ubiquitous: {
    word: 'ubiquitous',
    phonetic: '/juːˈbɪkwɪtəs/',
    partOfSpeech: 'adjective',
    level: 'C1',
    definitions: [
      {
        meaningEn: 'Present, appearing, or found everywhere at the same time.',
        meaningVi: 'Có mặt ở khắp mọi nơi; nhan nhản, phổ biến cùng một thời điểm.',
        exampleEn: 'Smartphones have become ubiquitous across all age groups in modern society.',
        exampleVi: 'Điện thoại thông minh đã trở nên phổ biến ở mọi lứa tuổi trong xã hội hiện đại.'
      }
    ],
    collocations: ['ubiquitous presence', 'ubiquitous technology', 'become ubiquitous'],
    synonyms: ['omnipresent', 'pervasive', 'universal', 'worldwide'],
    antonyms: ['rare', 'scarce', 'isolated']
  },
  mitigate: {
    word: 'mitigate',
    phonetic: '/ˈmɪtɪɡeɪt/',
    partOfSpeech: 'verb',
    level: 'C1',
    definitions: [
      {
        meaningEn: 'To make something less severe, harmful, or painful.',
        meaningVi: 'Làm dịu bớt, giảm nhẹ mức độ nghiêm trọng hoặc thiệt hại của điều gì.',
        exampleEn: 'Adequate preparation mitigates anxiety before the IELTS Speaking exam.',
        exampleVi: 'Sự chuẩn bị kỹ lưỡng giúp làm giảm bớt lo âu trước kỳ thi Nói IELTS.'
      }
    ],
    collocations: ['mitigate risks', 'mitigate the effects', 'mitigate circumstances'],
    synonyms: ['alleviate', 'diminish', 'lessen', 'attenuate'],
    antonyms: ['aggravate', 'exacerbate', 'worsen']
  },
  fluency: {
    word: 'fluency',
    phonetic: '/ˈfluːənsi/',
    partOfSpeech: 'noun',
    level: 'B2',
    definitions: [
      {
        meaningEn: 'The ability to speak or write a foreign language easily, smoothly, and effectively.',
        meaningVi: 'Sự trôi chảy, lưu loát khi nói hoặc viết ngoại ngữ.',
        exampleEn: 'Speaking daily with the AI coach significantly improved his fluency.',
        exampleVi: 'Luyện nói mỗi ngày với trợ lý AI đã cải thiện đáng kể độ trôi chảy của anh ấy.'
      }
    ],
    collocations: ['spoken fluency', 'native-like fluency', 'achieve fluency'],
    synonyms: ['eloquence', 'smoothness', 'articulacy'],
    antonyms: ['hesitation', 'inarticulacy']
  },
  grammar: {
    word: 'grammar',
    phonetic: '/ˈɡræmə(r)/',
    partOfSpeech: 'noun',
    level: 'A2',
    definitions: [
      {
        meaningEn: 'The whole system and structure of a language, usually consisting of syntax and morphology.',
        meaningVi: 'Ngữ pháp; hệ thống các quy tắc liên kết từ loại và cấu trúc câu trong một ngôn ngữ.',
        exampleEn: 'Mastering grammar provides the backbone for accurate speaking and writing.',
        exampleVi: 'Nắm vững ngữ pháp tạo nên xương sống cho việc nói và viết chính xác.'
      }
    ],
    collocations: ['grammar rules', 'grammatical accuracy', 'check grammar'],
    synonyms: ['syntax', 'rules', 'morphology']
  },
  vocabulary: {
    word: 'vocabulary',
    phonetic: '/vəˈkæbjələri/',
    partOfSpeech: 'noun',
    level: 'A2',
    definitions: [
      {
        meaningEn: 'A body of words known and used to a particular person or in a particular subject.',
        meaningVi: 'Vốn từ vựng; tập hợp các từ ngữ mà một người hiểu và sử dụng.',
        exampleEn: 'Expanding your academic vocabulary unlocks higher bands in IELTS Writing.',
        exampleVi: 'Mở rộng vốn từ vựng học thuật mở ra cơ hội đạt band cao hơn trong IELTS Writing.'
      }
    ],
    collocations: ['rich vocabulary', 'vocabulary acquisition', 'expand vocabulary'],
    synonyms: ['lexicon', 'word stock', 'glossary']
  },
  pronounce: {
    word: 'pronounce',
    phonetic: '/prəˈnaʊns/',
    partOfSpeech: 'verb',
    level: 'A2',
    definitions: [
      {
        meaningEn: 'To make the sound of a word or letter in a particular way.',
        meaningVi: 'Phát âm một từ hoặc ngữ âm theo cách chuẩn xác.',
        exampleEn: 'Click the speaker icon to hear how native speakers pronounce this word.',
        exampleVi: 'Bấm biểu tượng loa để nghe cách người bản xứ phát âm từ này.'
      }
    ],
    collocations: ['pronounce correctly', 'difficult to pronounce', 'pronunciation guide'],
    synonyms: ['articulate', 'enunciate', 'utter']
  },
  pedagogy: {
    word: 'pedagogy',
    phonetic: '/ˈpedəɡɒdʒi/',
    partOfSpeech: 'noun',
    level: 'C1',
    definitions: [
      {
        meaningEn: 'The method and practice of teaching, especially as an academic subject.',
        meaningVi: 'Phương pháp sư phạm; nghệ thuật và khoa học giảng dạy.',
        exampleEn: 'Modern pedagogy focuses on interactive, learner-centric experiences.',
        exampleVi: 'Sư phạm hiện đại tập trung vào trải nghiệm tương tác lấy người học làm trung tâm.'
      }
    ],
    collocations: ['digital pedagogy', 'critical pedagogy', 'pedagogical methods'],
    synonyms: ['teaching', 'instruction', 'education', 'tutelage']
  },
  resilient: {
    word: 'resilient',
    phonetic: '/rɪˈzɪliənt/',
    partOfSpeech: 'adjective',
    level: 'B2',
    definitions: [
      {
        meaningEn: 'Able to withstand or recover quickly from difficult conditions.',
        meaningVi: 'Kiên cường, bền bỉ; có khả năng phục hồi nhanh chóng sau khó khăn thử thách.',
        exampleEn: 'Language learners must stay resilient when facing complex grammar hurdles.',
        exampleVi: 'Người học ngoại ngữ cần giữ sự bền bỉ khi đối mặt với những rào cản ngữ pháp phức tạp.'
      }
    ],
    collocations: ['resilient mindset', 'highly resilient', 'resilient economy'],
    synonyms: ['tough', 'tenacious', 'hardy', 'buoyant'],
    antonyms: ['fragile', 'vulnerable', 'weak']
  }
};

export async function lookupWordOnline(rawWord: string): Promise<DictionaryEntry | null> {
  const cleanWord = rawWord.trim().toLowerCase().replace(/[^a-z\-]/g, '');
  if (!cleanWord) return null;

  // Check local first
  if (LOCAL_DICTIONARY[cleanWord]) {
    return LOCAL_DICTIONARY[cleanWord];
  }

  // 1. Check our 10,000+ Oxford & IELTS PostgreSQL Lexicon via Go API
  try {
    const dbRes = await lookupDictionary(cleanWord);
    if (dbRes && Array.isArray(dbRes.entries) && dbRes.entries.length > 0 && dbRes.entries[0].definition && !String(dbRes.entries[0].definition).startsWith('Chưa có dữ liệu chi tiết') && !String(dbRes.entries[0].definition).startsWith('Từ vựng:')) {
      const firstEntry = dbRes.entries[0];
      const exList: string[] = Array.isArray(firstEntry.examples) ? firstEntry.examples : [];
      return {
        word: dbRes.word || cleanWord,
        phonetic: dbRes.phonetic || '',
        partOfSpeech: firstEntry.partOfSpeech || 'term',
        level: 'B1',
        definitions: [
          {
            meaningEn: firstEntry.partOfSpeech || dbRes.topic || 'Core Lexicon',
            meaningVi: firstEntry.definition || '',
            exampleEn: exList[0] || `Practice using "${cleanWord}" in context.`,
            exampleVi: exList[1] ? `Ví dụ thêm: ${exList[1]}` : ''
          }
        ],
        collocations: firstEntry.partOfSpeech ? [firstEntry.partOfSpeech] : [],
        synonyms: []
      };
    }
  } catch {}

  // 2. Fallback to free public dictionary API
  try {
    const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(cleanWord)}`);
    if (!res.ok) return null;
    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) return null;

    const first = data[0];
    const phonetic = first.phonetic || (first.phonetics && first.phonetics.find((p: any) => p.text)?.text) || '';
    const meaningGroup = first.meanings && first.meanings[0];
    const partOfSpeech = meaningGroup?.partOfSpeech || 'word';

    const defs = (meaningGroup?.definitions || []).slice(0, 2).map((d: any) => ({
      meaningEn: d.definition || '',
      meaningVi: `(Nghĩa) ${d.definition || ''}`,
      exampleEn: d.example || `Example sentence for "${cleanWord}".`,
      exampleVi: `Ví dụ câu minh họa cho từ "${cleanWord}".`
    }));

    const entry: DictionaryEntry = {
      word: first.word || cleanWord,
      phonetic: phonetic,
      partOfSpeech: partOfSpeech,
      level: 'B1',
      definitions: defs.length > 0 ? defs : [{
        meaningEn: 'General term',
        meaningVi: 'Từ ngữ thông dụng',
        exampleEn: `I encountered the word "${cleanWord}" during reading.`,
        exampleVi: `Tôi bắt gặp từ "${cleanWord}" khi đang đọc bài.`
      }],
      collocations: [`common phrase with ${cleanWord}`],
      synonyms: (meaningGroup?.synonyms || []).slice(0, 4)
    };

    return entry;
  } catch (e) {
    console.warn('Online dictionary lookup failed:', e);
    return null;
  }
}

