const fs = require('fs');
const path = require('path');

const roadmapCode = `import { CefrLevel, GrammarLesson } from '../types';

export interface LevelMetadata {
  level: CefrLevel;
  nameVi: string;
  nameEn: string;
  badge: string;
  targetAudience: string;
  totalLessons: number;
  totalVocab: number;
  tabActive: string;
  pillBg: string;
  pillText: string;
  accentBorder: string;
}

export const CEFR_LEVELS_META: LevelMetadata[] = [
  {
    level: 'A1',
    nameVi: 'Khởi đầu (Breakthrough)',
    nameEn: 'Beginner',
    badge: 'A1 Nền Tảng',
    targetAudience: 'Người mới bắt đầu hoặc mất gốc cần lấy lại nền tảng ngữ pháp câu cơ bản',
    totalLessons: 4,
    totalVocab: 600,
    tabActive: 'bg-sky-600 text-white border-sky-600 shadow-sm ring-2 ring-sky-300 dark:ring-sky-800',
    pillBg: 'bg-sky-50 dark:bg-sky-950/70 border-sky-200 dark:border-sky-800/60',
    pillText: 'text-sky-700 dark:text-sky-300',
    accentBorder: 'border-sky-500'
  },
  {
    level: 'A2',
    nameVi: 'Sơ cấp (Waystage)',
    nameEn: 'Elementary',
    badge: 'A2 Căn Bản',
    targetAudience: 'Giao tiếp hàng ngày, miêu tả quá khứ, dự định tương lai và so sánh',
    totalLessons: 4,
    totalVocab: 900,
    tabActive: 'bg-blue-600 text-white border-blue-600 shadow-sm ring-2 ring-blue-300 dark:ring-blue-800',
    pillBg: 'bg-blue-50 dark:bg-blue-950/70 border-blue-200 dark:border-blue-800/60',
    pillText: 'text-blue-700 dark:text-blue-300',
    accentBorder: 'border-blue-500'
  },
  {
    level: 'B1',
    nameVi: 'Trung cấp (Threshold)',
    nameEn: 'Intermediate',
    badge: 'B1 Tự Tin',
    targetAudience: 'Tự tin đàm thoại, thì hiện tại hoàn thành, câu điều kiện và câu bị động',
    totalLessons: 4,
    totalVocab: 1200,
    tabActive: 'bg-indigo-600 text-white border-indigo-600 shadow-sm ring-2 ring-indigo-300 dark:ring-indigo-800',
    pillBg: 'bg-indigo-50 dark:bg-indigo-950/70 border-indigo-200 dark:border-indigo-800/60',
    pillText: 'text-indigo-700 dark:text-indigo-300',
    accentBorder: 'border-indigo-500'
  },
  {
    level: 'B2',
    nameVi: 'Trung cấp cao (Vantage)',
    nameEn: 'Upper-Intermediate',
    badge: 'B2 Vững Vàng',
    targetAudience: 'IELTS 5.5 - 6.5, mệnh đề quan hệ, phỏng đoán quá khứ, điều kiện hỗn hợp',
    totalLessons: 4,
    totalVocab: 1500,
    tabActive: 'bg-teal-600 text-white border-teal-600 shadow-sm ring-2 ring-teal-300 dark:ring-teal-800',
    pillBg: 'bg-teal-50 dark:bg-teal-950/70 border-teal-200 dark:border-teal-800/60',
    pillText: 'text-teal-700 dark:text-teal-300',
    accentBorder: 'border-teal-500'
  },
  {
    level: 'C1',
    nameVi: 'Cao cấp (Effective Operational)',
    nameEn: 'Advanced',
    badge: 'C1 Chuyên Sâu',
    targetAudience: 'IELTS 7.0 - 8.0, cấu trúc đảo ngữ, mệnh đề chẻ và rút gọn phân từ',
    totalLessons: 4,
    totalVocab: 1800,
    tabActive: 'bg-amber-600 text-white border-amber-600 shadow-sm ring-2 ring-amber-300 dark:ring-amber-800',
    pillBg: 'bg-amber-50 dark:bg-amber-950/70 border-amber-200 dark:border-amber-800/60',
    pillText: 'text-amber-700 dark:text-amber-300',
    accentBorder: 'border-amber-500'
  },
  {
    level: 'C2',
    nameVi: 'Thành thạo (Mastery)',
    nameEn: 'Proficiency',
    badge: 'C2 Bậc Thầy',
    targetAudience: 'IELTS 8.5 - 9.0, đảo ngữ điều kiện lược If, danh từ hóa và ngôn ngữ học thuật cao cấp',
    totalLessons: 4,
    totalVocab: 2000,
    tabActive: 'bg-rose-600 text-white border-rose-600 shadow-sm ring-2 ring-rose-300 dark:ring-rose-800',
    pillBg: 'bg-rose-50 dark:bg-rose-950/70 border-rose-200 dark:border-rose-800/60',
    pillText: 'text-rose-700 dark:text-rose-300',
    accentBorder: 'border-rose-500'
  }
];

export const GRAMMAR_LESSONS: GrammarLesson[] = [
  // ========================================================
  // LEVEL A1: NỀN TẢNG CĂN BẢN (BREAKTHROUGH)
  // ========================================================
  {
    id: 'a1-be-present',
    lessonCode: 'A1.01',
    titleEn: 'Present Simple of "To Be"',
    titleVi: 'Thì Hiện tại đơn với Động từ "To Be"',
    level: 'A1',
    category: 'Tenses & Verbs',
    moduleNameVi: 'Chương 1: Động từ cốt lõi & Đại từ',
    moduleNameEn: 'Unit 1: Core Verbs & Pronouns',
    durationMinutes: 8,
    xpReward: 50,
    formula: 'S + am / is / are + (Noun / Adjective / Prepositional Phrase)',
    theoryEn: 'The verb "to be" is the bedrock of English sentence construction. It links a subject to its identity, quality, nationality, emotion, or location. Remember: "I" pairs with "am", singular third-person (he/she/it) with "is", and plurals (we/you/they) with "are".',
    theoryVi: 'Động từ "to be" là nền móng của ngữ pháp tiếng Anh, dùng để liên kết chủ ngữ với nghề nghiệp, tính chất, quốc tịch, cảm xúc hoặc vị trí. Mẹo nhớ: I + am, He/She/It + is, We/You/They + are. Phủ định thêm not ngay sau to be.',
    keyTakeaways: [
      'Khẳng định: S + am / is / are + Bổ ngữ',
      'Phủ định: S + am not / isn\\'t / aren\\'t',
      'Nghi vấn: Am / Is / Are + S + Bổ ngữ?',
      'Không dùng trợ động từ "do/does" với động từ "to be" ở thì hiện tại đơn'
    ],
    examples: [
      { en: 'I am a passionate English learner.', vi: 'Tôi là một người tự học tiếng Anh đầy nhiệt huyết.' },
      { en: 'She is fluent in both English and Vietnamese.', vi: 'Cô ấy nói trôi chảy cả tiếng Anh lẫn tiếng Việt.' },
      { en: 'They are in the library researching IELTS topics.', vi: 'Họ đang ở trong thư viện để nghiên cứu các chủ đề IELTS.' }
    ],
    commonMistakes: [
      {
        incorrect: 'She does not is a student.',
        correct: 'She is not a student.',
        reasonVi: 'Không mượn trợ động từ "does" khi vị ngữ đã là động từ to be "is".',
        reasonEn: 'Never use auxiliary "do/does" with the verb "to be" in present simple.'
      },
      {
        incorrect: 'I is ready for the speaking test.',
        correct: 'I am ready for the speaking test.',
        reasonVi: 'Chủ ngữ "I" luôn luôn đi kèm với "am", không dùng "is".',
        reasonEn: 'First-person singular pronoun "I" strictly agrees with "am".'
      }
    ],
    quizzes: [
      {
        id: 'q-a1-be-1',
        difficulty: 'easy',
        questionEn: 'Choose the correct form: "She ___ an accomplished software engineer."',
        questionVi: 'Chọn dạng đúng của to be: "She ___ an accomplished software engineer."',
        options: ['am', 'is', 'are', 'be'],
        correctAnswer: 'is',
        explanationEn: 'The singular third-person pronoun "She" requires "is".',
        explanationVi: 'Chủ ngữ "She" là ngôi thứ ba số ít nên động từ to be bắt buộc là "is".'
      },
      {
        id: 'q-a1-be-2',
        difficulty: 'medium',
        questionEn: 'Select the correct negative question form:',
        questionVi: 'Chọn dạng câu hỏi phủ định đúng ngữ pháp:',
        options: ['Aren\\'t you ready yet?', 'Don\\'t you are ready yet?', 'Isn\\'t you ready yet?', 'Are not you be ready?'],
        correctAnswer: 'Aren\\'t you ready yet?',
        explanationEn: 'With subject "you", the contracted negative form is "Aren\\'t you...?"',
        explanationVi: 'Với chủ ngữ "you", câu hỏi phủ định dùng "Aren\\'t you...?". Tuyệt đối không mượn trợ động từ "don\\'t".'
      },
      {
        id: 'q-a1-be-3',
        difficulty: 'hard',
        questionEn: 'Identify the sentence with correct subject-verb agreement with to be:',
        questionVi: 'Chọn câu có sự hòa hợp chủ - vị chính xác tuyệt đối:',
        options: [
          'Neither the teacher nor the students are in the lecture hall.',
          'Neither the teacher nor the students is in the lecture hall.',
          'Neither the teacher nor the students am in the lecture hall.',
          'Neither the teacher nor the students be in the lecture hall.'
        ],
        correctAnswer: 'Neither the teacher nor the students are in the lecture hall.',
        explanationEn: 'With "Neither... nor...", the verb agrees with the closer subject ("students" -> plural -> "are").',
        explanationVi: 'Với cấu trúc "Neither... nor...", động từ to be chia theo chủ ngữ gần nó nhất ("the students" số nhiều -> chọn "are").'
      }
    ]
  },
  {
    id: 'a1-pronouns-possessives',
    lessonCode: 'A1.02',
    titleEn: 'Subject Pronouns & Possessive Adjectives',
    titleVi: 'Đại từ nhân xưng & Tính từ sở hữu',
    level: 'A1',
    category: 'Modifiers & Pronouns',
    moduleNameVi: 'Chương 1: Động từ cốt lõi & Đại từ',
    moduleNameEn: 'Unit 1: Core Verbs & Pronouns',
    durationMinutes: 7,
    xpReward: 45,
    formula: 'Subject (I/You/He/She/It/We/They) vs Possessive Adjective (My/Your/His/Her/Its/Our/Their) + Noun',
    theoryEn: 'Subject pronouns replace nouns as the agent of the clause. Possessive adjectives must always precede a noun to show ownership. Notice the crucial difference: "its" (possessive adjective) has NO apostrophe, whereas "it\\'s" is a contraction of "it is".',
    theoryVi: 'Đại từ nhân xưng đứng làm chủ ngữ trong câu. Tính từ sở hữu (my, your, his, her, its, our, their) bắt buộc phải đi kèm một danh từ phía sau để chỉ sự sở hữu. Chú ý bẫy kinh điển: "its" (của nó) KHÔNG có dấu nháy đơn, khác với "it\\'s" (viết tắt của it is).',
    keyTakeaways: [
      'I -> My, You -> Your, He -> His, She -> Her',
      'It -> Its (không nháy đơn), We -> Our, They -> Their',
      'Tính từ sở hữu không bao giờ đứng đơn độc, luôn đi trước danh từ',
      'Đại từ tân ngữ đứng sau động từ: me, you, him, her, it, us, them'
    ],
    examples: [
      { en: 'This is my notebook, and that is her textbook.', vi: 'Đây là vở ghi của tôi, còn kia là sách giáo khoa của cô ấy.' },
      { en: 'The company published its annual sustainability report.', vi: 'Công ty đã công bố báo cáo phát triển bền vững thường niên của mình.' },
      { en: 'We cherish our daily morning English routine.', vi: 'Chúng tôi trân trọng thói quen học tiếng Anh mỗi sáng của mình.' }
    ],
    commonMistakes: [
      {
        incorrect: 'The cat licked it\\'s paw.',
        correct: 'The cat licked its paw.',
        reasonVi: '"its" là tính từ sở hữu (của nó). "it\\'s" là viết tắt của "it is".',
        reasonEn: '"Its" is possessive; "it\\'s" is the contraction of "it is".'
      }
    ],
    quizzes: [
      {
        id: 'q-a1-pro-1',
        difficulty: 'easy',
        questionEn: 'Complete the blank: "Maria lost ___ student identity card yesterday."',
        questionVi: 'Điền từ thích hợp: "Maria lost ___ student identity card yesterday."',
        options: ['her', 'hers', 'she', 'his'],
        correctAnswer: 'her',
        explanationEn: 'Maria is female, requiring the possessive adjective "her" before the noun.',
        explanationVi: 'Maria là nữ giới, đứng trước danh từ "card" ta cần tính từ sở hữu "her".'
      },
      {
        id: 'q-a1-pro-2',
        difficulty: 'medium',
        questionEn: 'Choose the correct sentence:',
        questionVi: 'Chọn câu chính xác về mặt sở hữu:',
        options: [
          'The phone lost its signal during the call.',
          'The phone lost it\\'s signal during the call.',
          'The phone lost its\\' signal during the call.',
          'The phone lost his signal during the call.'
        ],
        correctAnswer: 'The phone lost its signal during the call.',
        explanationEn: '"its" is the neutral singular possessive adjective with no apostrophe.',
        explanationVi: '"its" là tính từ sở hữu cho vật số ít, viết liền không có dấu nháy đơn.'
      },
      {
        id: 'q-a1-pro-3',
        difficulty: 'hard',
        questionEn: 'Fill in both blanks: "___ car is older than ___, but it runs very smoothly."',
        questionVi: 'Điền vào 2 chỗ trống: "___ car is older than ___, but it runs very smoothly."',
        options: ['Their / ours', 'They / our', 'Them / us', 'Theirs / our'],
        correctAnswer: 'Their / ours',
        explanationEn: '"Their" functions as a possessive adjective before "car", and "ours" acts as an independent possessive pronoun.',
        explanationVi: 'Vị trí 1 đứng trước danh từ "car" cần tính từ sở hữu "Their". Vị trí 2 đứng một mình sau so sánh cần đại từ sở hữu "ours".'
      }
    ]
  },
  {
    id: 'a1-present-simple',
    lessonCode: 'A1.03',
    titleEn: 'Present Simple for Habits & Facts',
    titleVi: 'Thì Hiện tại đơn với Thói quen & Chân lý',
    level: 'A1',
    category: 'Tenses & Verbs',
    moduleNameVi: 'Chương 2: Thì Hiện tại & Trật tự câu',
    moduleNameEn: 'Unit 2: Present Tense & Syntax',
    durationMinutes: 10,
    xpReward: 50,
    formula: '(+) S + V(s/es) | (-) S + do/does + not + V(bare) | (?) Do/Does + S + V(bare)?',
    theoryEn: 'The Present Simple expresses timeless facts, scientific truths, permanent states, and habitual routines. Crucial rule: Add -s or -es to the base verb ONLY when the subject is third-person singular (he/she/it). In negative sentences and questions, use auxiliary "do" or "does", and return the main verb to its base infinitive form.',
    theoryVi: 'Hiện tại đơn dùng để diễn tả sự thật hiển nhiên, chân lý khoa học, sở thích và thói quen lặp đi lặp lại. Quy tắc bất di bất dịch: Chỉ thêm đuôi -s/-es khi chủ ngữ là ngôi thứ 3 số ít (he/she/it/danh từ số ít). Khi đã mượn trợ động từ does/doesn\\'t, động từ chính luôn trở về nguyên thể (V-bare).',
    keyTakeaways: [
      'Chủ ngữ số ít (He/She/It): V + s/es (runs, watches, studies)',
      'Chủ ngữ số nhiều (I/We/You/They): V nguyên mẫu (run, watch, study)',
      'Phủ định: S + don\\'t / doesn\\'t + V(nguyên mẫu)',
      'Dấu hiệu nhận biết: always, usually, often, sometimes, every day/week'
    ],
    examples: [
      { en: 'The sun rises in the east and sets in the west.', vi: 'Mặt trời mọc ở hướng đông và lặn ở hướng tây.' },
      { en: 'He studies English grammar for thirty minutes every morning.', vi: 'Anh ấy học ngữ pháp tiếng Anh 30 phút vào mỗi buổi sáng.' },
      { en: 'They do not commute by car; they take the subway.', vi: 'Họ không đi làm bằng ô tô; họ đi bằng tàu điện ngầm.' }
    ],
    commonMistakes: [
      {
        incorrect: 'He does not likes waking up early.',
        correct: 'He does not like waking up early.',
        reasonVi: 'Sau trợ động từ "does not", động từ chính phải giữ nguyên thể "like", không thêm -s.',
        reasonEn: 'After the auxiliary "does not", the lexical verb must remain in base form.'
      }
    ],
    quizzes: [
      {
        id: 'q-a1-ps-1',
        difficulty: 'easy',
        questionEn: 'Choose the correct verb: "Water ___ at 100 degrees Celsius."',
        questionVi: 'Chọn động từ đúng: "Water ___ at 100 degrees Celsius."',
        options: ['boil', 'boils', 'boiling', 'is boil'],
        correctAnswer: 'boils',
        explanationEn: '"Water" is an uncountable singular noun describing a scientific truth, requiring "boils".',
        explanationVi: '"Water" là danh từ không đếm được (tương đương số ít), diễn tả chân lý khoa học nên chia "boils".'
      },
      {
        id: 'q-a1-ps-2',
        difficulty: 'medium',
        questionEn: 'Identify the grammatically correct question:',
        questionVi: 'Chọn câu hỏi có cấu trúc đúng chuẩn ngữ pháp:',
        options: [
          'Does your brother speak English fluently?',
          'Does your brother speaks English fluently?',
          'Do your brother speak English fluently?',
          'Is your brother speak English fluently?'
        ],
        correctAnswer: 'Does your brother speak English fluently?',
        explanationEn: '"Your brother" is singular, so auxiliary is "Does", and main verb reverts to base form "speak".',
        explanationVi: '"Your brother" là ngôi thứ 3 số ít nên dùng trợ động từ "Does", động từ chính giữ nguyên thể "speak".'
      },
      {
        id: 'q-a1-ps-3',
        difficulty: 'hard',
        questionEn: 'Which sentence correctly positions the frequency adverb?',
        questionVi: 'Câu nào đặt trạng từ chỉ tần suất đúng vị trí ngữ pháp?',
        options: [
          'She is always punctual for IELTS classes.',
          'She always is punctual for IELTS classes.',
          'Always she is punctual for IELTS classes.',
          'She is punctual always for IELTS classes.'
        ],
        correctAnswer: 'She is always punctual for IELTS classes.',
        explanationEn: 'Adverbs of frequency follow the verb "to be" but precede ordinary lexical verbs.',
        explanationVi: 'Trạng từ chỉ tần suất (always) đứng sau động từ to be (is) và đứng trước động từ thường.'
      }
    ]
  },
  {
    id: 'a1-there-is-are',
    lessonCode: 'A1.04',
    titleEn: 'There is / There are & Quantifiers',
    titleVi: 'Cấu trúc "There is / There are" & Lượng từ',
    level: 'A1',
    category: 'Sentence Structure',
    moduleNameVi: 'Chương 2: Thì Hiện tại & Trật tự câu',
    moduleNameEn: 'Unit 2: Present Tense & Syntax',
    durationMinutes: 8,
    xpReward: 45,
    formula: 'There is + Singular / Uncountable Noun | There are + Plural Countable Noun',
    theoryEn: 'We use "there is" and "there are" to state the existence or presence of someone or something. Use "there is" with singular countable nouns and all uncountable nouns (water, money, advice). Use "there are" with plural countable nouns. When listing items, the verb agrees with the first item in the list.',
    theoryVi: 'Dùng "There is" và "There are" để chỉ sự tồn tại hoặc có mặt của người hoặc vật. Dùng "There is" cho danh từ số ít và danh từ không đếm được. Dùng "There are" cho danh từ số nhiều. Khi liệt kê nhiều đồ vật, chia theo danh từ đứng ngay sau to be.',
    keyTakeaways: [
      'There is + a/an + danh từ đếm được số ít (There is an apple)',
      'There is + danh từ không đếm được (There is some water)',
      'There are + danh từ số nhiều (There are many books)',
      'Nghi vấn: Is there...? / Are there...?'
    ],
    examples: [
      { en: 'There is a comprehensive grammar roadmap on this platform.', vi: 'Có một lộ trình ngữ pháp toàn diện trên nền tảng này.' },
      { en: 'There are five thousand academic words in this IELTS curriculum.', vi: 'Có 5.000 từ vựng học thuật trong chương trình IELTS này.' },
      { en: 'Is there any effective way to improve English speaking quickly?', vi: 'Có phương pháp hiệu quả nào để nâng cao khả năng nói tiếng Anh nhanh không?' }
    ],
    commonMistakes: [
      {
        incorrect: 'There is many students in the classroom.',
        correct: 'There are many students in the classroom.',
        reasonVi: '"students" là danh từ đếm được số nhiều nên bắt buộc dùng "There are".',
        reasonEn: '"students" is plural, requiring "There are".'
      }
    ],
    quizzes: [
      {
        id: 'q-a1-th-1',
        difficulty: 'easy',
        questionEn: 'Complete the sentence: "There ___ a lot of useful advice in this book."',
        questionVi: 'Điền vào chỗ trống: "There ___ a lot of useful advice in this book."',
        options: ['is', 'are', 'were', 'have'],
        correctAnswer: 'is',
        explanationEn: '"Advice" is an uncountable noun in English, requiring singular "is".',
        explanationVi: '"Advice" (lời khuyên) là danh từ không đếm được trong tiếng Anh nên dùng "There is".'
      },
      {
        id: 'q-a1-th-2',
        difficulty: 'medium',
        questionEn: 'Choose the correct form for the list: "There ___ a pen and three notebooks on the desk."',
        questionVi: 'Chọn dạng đúng khi liệt kê: "There ___ a pen and three notebooks on the desk."',
        options: ['is', 'are', 'be', 'were'],
        correctAnswer: 'is',
        explanationEn: 'In British and standard prescriptive English, the verb agrees with the immediate first noun ("a pen" -> singular -> "is").',
        explanationVi: 'Theo quy tắc ngữ pháp chuẩn, động từ chia theo danh từ đứng đầu danh sách liệt kê ("a pen" số ít -> chọn "is").'
      },
      {
        id: 'q-a1-th-3',
        difficulty: 'hard',
        questionEn: 'Select the grammatically impeccable negative question:',
        questionVi: 'Chọn câu hỏi phủ định hoàn hảo về mặt ngữ pháp:',
        options: [
          'Aren\\'t there any solutions to this environmental crisis?',
          'Isn\\'t there any solutions to this environmental crisis?',
          'Don\\'t there are any solutions to this environmental crisis?',
          'Are there not any solution to this crisis?'
        ],
        correctAnswer: 'Aren\\'t there any solutions to this environmental crisis?',
        explanationEn: '"solutions" is plural, matching negative plural contraction "Aren\\'t there...".',
        explanationVi: '"solutions" là danh từ số nhiều nên câu hỏi phủ định chuẩn là "Aren\\'t there...".'
      }
    ]
  },

  // ========================================================
  // LEVEL A2: SƠ CẤP CĂN BẢN (WAYSTAGE)
  // ========================================================
  {
    id: 'a2-past-simple',
    lessonCode: 'A2.01',
    titleEn: 'Past Simple: Regular & Irregular Verbs',
    titleVi: 'Thì Quá khứ đơn: Động từ có quy tắc & Bất quy tắc',
    level: 'A2',
    category: 'Tenses & Verbs',
    moduleNameVi: 'Chương 1: Kể chuyện & Thời quá khứ',
    moduleNameEn: 'Unit 1: Narrative & Past Events',
    durationMinutes: 10,
    xpReward: 55,
    formula: '(+) S + V2/ed | (-) S + did not + V(bare) | (?) Did + S + V(bare)?',
    theoryEn: 'The Past Simple describes completed actions that started and finished at a specific point in the past. Regular verbs add -ed (watch -> watched, live -> lived). Irregular verbs change completely (go -> went, see -> saw, buy -> bought). In negative sentences and questions, the auxiliary "did" absorbs the past tense, returning the main verb to base form.',
    theoryVi: 'Quá khứ đơn diễn tả hành động đã xảy ra và kết thúc hoàn toàn trong quá khứ tại một thời điểm xác định. Động từ có quy tắc thêm đuôi -ed, động từ bất quy tắc tra bảng cột 2 (V2). Khi phủ định hoặc nghi vấn, trợ động từ "did/didn\\'t" đã mang thì quá khứ nên động từ chính bắt buộc về nguyên mẫu.',
    keyTakeaways: [
      'Hành động đã chấm dứt hoàn toàn trong quá khứ',
      'Động từ thường: V-ed hoặc V2 trong bảng bất quy tắc',
      'Động từ to be: was (I/he/she/it) hoặc were (you/we/they)',
      'Dấu hiệu: yesterday, last night/week, two years ago, in 2020'
    ],
    examples: [
      { en: 'I started my self-study English journey two years ago.', vi: 'Tôi đã bắt đầu hành trình tự học tiếng Anh cách đây hai năm.' },
      { en: 'They did not attend the international conference yesterday.', vi: 'Hôm qua họ đã không tham dự hội nghị quốc tế.' },
      { en: 'Did you memorize all twenty-five irregular verbs last week?', vi: 'Bạn đã ghi nhớ hết 25 động từ bất quy tắc tuần trước chưa?' }
    ],
    commonMistakes: [
      {
        incorrect: 'I didn\\'t went to school yesterday.',
        correct: 'I didn\\'t go to school yesterday.',
        reasonVi: 'Sau trợ động từ "didn\\'t", động từ chính phải về nguyên thể "go", không dùng "went".',
        reasonEn: 'The auxiliary "did" carries the past marker; the following verb must be base infinitive.'
      }
    ],
    quizzes: [
      {
        id: 'q-a2-ps-1',
        difficulty: 'easy',
        questionEn: 'Choose the correct past form: "She ___ an inspiring article about AI last night."',
        questionVi: 'Chọn dạng quá khứ đúng: "She ___ an inspiring article about AI last night."',
        options: ['writes', 'wrote', 'written', 'was write'],
        correctAnswer: 'wrote',
        explanationEn: '"wrote" is the correct V2 past simple form of "write".',
        explanationVi: '"wrote" là dạng quá khứ V2 của động từ bất quy tắc "write".'
      },
      {
        id: 'q-a2-ps-2',
        difficulty: 'medium',
        questionEn: 'Choose the correct negative sentence in the past:',
        questionVi: 'Chọn câu phủ định thì quá khứ đơn đúng ngữ pháp:',
        options: [
          'We didn\\'t see any grammatical errors in his essay.',
          'We didn\\'t saw any grammatical errors in his essay.',
          'We not saw any grammatical errors in his essay.',
          'We didn\\'t seen any grammatical errors in his essay.'
        ],
        correctAnswer: 'We didn\\'t see any grammatical errors in his essay.',
        explanationEn: '"didn\\'t see" is the correct structure (did not + base verb).',
        explanationVi: 'Công thức phủ định quá khứ đơn: didn\\'t + V-nguyên thể ("see").'
      },
      {
        id: 'q-a2-ps-3',
        difficulty: 'hard',
        questionEn: 'Identify the sentence with correct past tense usage for repeated past actions:',
        questionVi: 'Chọn câu diễn tả đúng hành vi thói quen trong quá khứ:',
        options: [
          'Whenever he felt stressed, he took a brisk walk along the lake.',
          'Whenever he felt stressed, he takes a brisk walk along the lake.',
          'Whenever he feel stressed, he took a brisk walk along the lake.',
          'Whenever he felt stressed, he was taking walk along the lake.'
        ],
        correctAnswer: 'Whenever he felt stressed, he took a brisk walk along the lake.',
        explanationEn: 'Both clauses narrate a habitual past sequence, requiring consistent past simple ("felt" ... "took").',
        explanationVi: 'Cả hai vế đều diễn tả chuỗi thói quen trong quá khứ nên phải đồng nhất ở quá khứ đơn ("felt" ... "took").'
      }
    ]
  },
  {
    id: 'a2-past-continuous',
    lessonCode: 'A2.02',
    titleEn: 'Past Continuous for Interrupted Actions',
    titleVi: 'Thì Quá khứ tiếp diễn & Hành động bị cắt ngang',
    level: 'A2',
    category: 'Tenses & Verbs',
    moduleNameVi: 'Chương 1: Kể chuyện & Thời quá khứ',
    moduleNameEn: 'Unit 1: Narrative & Past Events',
    durationMinutes: 9,
    xpReward: 50,
    formula: 'S + was / were + V-ing (Background action) + when + S + V2/ed (Interruption)',
    theoryEn: 'The Past Continuous describes an action that was actively ongoing at a specific moment in the past, or serving as a background narrative scene when another shorter action interrupted it. Use "when" before the shorter interrupting Past Simple clause, and "while" before the continuous background clause.',
    theoryVi: 'Quá khứ tiếp diễn dùng để diễn tả một hành động đang diễn ra tại một thời điểm cụ thể trong quá khứ, hoặc làm bối cảnh nền cho một hành động khác xen vào. Quy tắc: Hành động đang xảy ra (kéo dài) chia Quá khứ tiếp diễn (was/were + V-ing); hành động ngắn xen vào chia Quá khứ đơn (V2/ed).',
    keyTakeaways: [
      'was + V-ing (I, he, she, it) | were + V-ing (we, you, they)',
      'While + Past Continuous (Trong khi đang...)',
      'When + Past Simple (Khi hành động ngắn xen vào...)',
      'Hai hành động diễn ra song song: While S1 was V-ing, S2 was V-ing'
    ],
    examples: [
      { en: 'I was practicing IELTS speaking when my phone suddenly rang.', vi: 'Tôi đang luyện nói IELTS thì điện thoại bất ngờ reo.' },
      { en: 'While she was reading an academic paper, the power went out.', vi: 'Trong lúc cô ấy đang đọc một bài báo học thuật thì mất điện.' },
      { en: 'At 8 PM yesterday, we were reviewing flashcard vocabulary.', vi: 'Vào lúc 8 giờ tối hôm qua, chúng tôi đang ôn tập từ vựng flashcard.' }
    ],
    commonMistakes: [
      {
        incorrect: 'When I was walking home, it was starting to rain.',
        correct: 'When I was walking home, it started to rain.',
        reasonVi: 'Hành động trời bắt đầu mưa là hành động ngắn cắt ngang nên dùng quá khứ đơn "started", không dùng tiếp diễn.',
        reasonEn: 'The sudden interruption must be expressed in Past Simple ("started").'
      }
    ],
    quizzes: [
      {
        id: 'q-a2-pc-1',
        difficulty: 'easy',
        questionEn: 'Complete: "They ___ dinner when the doorbell rang."',
        questionVi: 'Điền vào chỗ trống: "They ___ dinner when the doorbell rang."',
        options: ['were having', 'was having', 'had', 'are having'],
        correctAnswer: 'were having',
        explanationEn: '"They" requires plural "were having" for the continuous background action.',
        explanationVi: 'Chủ ngữ "They" đi với "were having" để diễn tả hành động đang ăn tối thì chuông cửa reo.'
      },
      {
        id: 'q-a2-pc-2',
        difficulty: 'medium',
        questionEn: 'Select the sentence expressing two simultaneous parallel past actions:',
        questionVi: 'Chọn câu diễn tả 2 hành động song song cùng diễn ra trong quá khứ:',
        options: [
          'While Alice was preparing slides, Bob was drafting the report.',
          'While Alice prepared slides, Bob was drafting the report.',
          'Alice was preparing slides when Bob drafted the report.',
          'Alice prepared slides while Bob drafted the report.'
        ],
        correctAnswer: 'While Alice was preparing slides, Bob was drafting the report.',
        explanationEn: 'Two concurrent ongoing background activities both use Past Continuous linked by "While".',
        explanationVi: 'Hai hành động dài diễn ra đồng thời trong quá khứ dùng thì Quá khứ tiếp diễn ở cả hai vế.'
      },
      {
        id: 'q-a2-pc-3',
        difficulty: 'hard',
        questionEn: 'Which sentence correctly avoids using a stative verb in continuous form?',
        questionVi: 'Câu nào chính xác khi không chia động từ chỉ trạng thái (stative verb) ở dạng tiếp diễn?',
        options: [
          'While I was working on the essay, I suddenly understood the concept.',
          'While I was working on the essay, I was understanding the concept.',
          'While I worked on the essay, I was understanding the concept.',
          'I was knowing the answer when the teacher called on me.'
        ],
        correctAnswer: 'While I was working on the essay, I suddenly understood the concept.',
        explanationEn: '"Understand" is a stative verb of cognition that is not used in continuous aspect.',
        explanationVi: '"Understand" là động từ chỉ nhận thức (stative verb), không chia ở thì tiếp diễn, phải dùng "understood".'
      }
    ]
  },
  {
    id: 'a2-future-forms',
    lessonCode: 'A2.03',
    titleEn: 'Future Forms: "Be Going To" vs "Will"',
    titleVi: 'Các dạng Tương lai: "Be Going To" và "Will"',
    level: 'A2',
    category: 'Sentence Structure',
    moduleNameVi: 'Chương 2: Tương lai & Cấu trúc so sánh',
    moduleNameEn: 'Unit 2: Future & Comparisons',
    durationMinutes: 9,
    xpReward: 50,
    formula: 'Will + V(bare) (Spontaneous / Promise) vs Be going to + V(bare) (Pre-planned / Evidence)',
    theoryEn: 'Mastering the nuance between "will" and "be going to" elevates English fluency. Use "will" for spontaneous decisions made at the exact moment of speaking, promises, and general opinions. Use "be going to" for premeditated plans made prior to speaking and predictions based on present physical evidence.',
    theoryVi: 'Phân biệt "will" và "be going to" là điểm mấu chốt ở bậc A2: "Will" dùng cho quyết định tức thì ngay lúc nói, lời hứa hẹn hoặc phỏng đoán cảm tính. "Be going to" dùng cho kế hoạch/dự định đã được lên lịch từ trước, hoặc dự đoán có bằng chứng cụ thể trước mắt.',
    keyTakeaways: [
      'Will: Quyết định bộc phát (I will help you with that bag)',
      'Be going to: Dự định có sẵn (I am going to take IELTS in December)',
      'Bằng chứng trước mắt: Look at those dark clouds! It is going to rain.',
      'Lời hứa / Cam kết: I promise I will not forget your advice.'
    ],
    examples: [
      { en: 'I am going to take the IELTS test this coming November.', vi: 'Tôi dự định sẽ thi IELTS vào tháng 11 tới đây.' },
      { en: 'Look at those heavy black clouds; it is going to rain.', vi: 'Nhìn những đám mây đen kịt kìa; trời sắp mưa rồi đấy.' },
      { en: 'The phone is ringing. I will answer it!', vi: 'Điện thoại đang reo kìa. Tôi sẽ nhấc máy trả lời!' }
    ],
    commonMistakes: [
      {
        incorrect: 'I decided yesterday. I will visit London next week.',
        correct: 'I decided yesterday. I am going to visit London next week.',
        reasonVi: 'Kế hoạch đã quyết định từ hôm qua (có sự chuẩn bị trước) phải dùng "be going to", không dùng "will".',
        reasonEn: 'Prior decisions made before speaking require "be going to".'
      }
    ],
    quizzes: [
      {
        id: 'q-a2-ff-1',
        difficulty: 'easy',
        questionEn: 'Someone says: "I forgot my wallet!" You respond: "Don\\'t worry, I ___ for lunch."',
        questionVi: 'Ai đó nói: "Tôi quên ví rồi!" Bạn trả lời: "Đừng lo, tôi ___ tiền bữa trưa."',
        options: ['will pay', 'am going to pay', 'am paying', 'paid'],
        correctAnswer: 'will pay',
        explanationEn: 'A spontaneous offer made at the moment of speaking requires "will".',
        explanationVi: 'Quyết định bộc phát đưa ra ngay lúc nói để giúp đỡ người khác dùng "will pay".'
      },
      {
        id: 'q-a2-ff-2',
        difficulty: 'medium',
        questionEn: 'Choose the correct sentence based on clear visual evidence:',
        questionVi: 'Chọn câu diễn tả dự đoán dựa trên bằng chứng thấy rõ trước mắt:',
        options: [
          'Watch out! That unstable ladder is going to collapse!',
          'Watch out! That unstable ladder will collapse!',
          'Watch out! That unstable ladder collapses!',
          'Watch out! That unstable ladder is collapsing soon!'
        ],
        correctAnswer: 'Watch out! That unstable ladder is going to collapse!',
        explanationEn: 'Predictions backed by immediate physical evidence use "be going to".',
        explanationVi: 'Dự đoán có bằng chứng vật lý hiển hiện trước mắt (thang đang lung lay) dùng "is going to collapse".'
      },
      {
        id: 'q-a2-ff-3',
        difficulty: 'hard',
        questionEn: 'Which sentence correctly expresses a pre-arranged schedule or official timetable?',
        questionVi: 'Câu nào diễn tả đúng lịch trình/thời khóa biểu cố định trong tương lai?',
        options: [
          'The flight to Singapore departs at 6:30 AM tomorrow.',
          'The flight to Singapore will be departing at 6:30 AM tomorrow.',
          'The flight to Singapore is going to depart at 6:30 AM tomorrow.',
          'The flight to Singapore will depart at 6:30 AM tomorrow.'
        ],
        correctAnswer: 'The flight to Singapore departs at 6:30 AM tomorrow.',
        explanationEn: 'Fixed official timetables (flights, trains, schedules) use Present Simple for future meaning.',
        explanationVi: 'Lịch trình tàu xe, máy bay cố định dùng thì Hiện tại đơn ("departs") để diễn đạt tương lai.'
      }
    ]
  },
  {
    id: 'a2-comparatives',
    lessonCode: 'A2.04',
    titleEn: 'Comparative & Superlative Structures',
    titleVi: 'Cấu trúc So sánh hơn & So sánh nhất',
    level: 'A2',
    category: 'Modifiers & Pronouns',
    moduleNameVi: 'Chương 2: Tương lai & Cấu trúc so sánh',
    moduleNameEn: 'Unit 2: Future & Comparisons',
    durationMinutes: 9,
    xpReward: 50,
    formula: 'Short adj-er + than / More + Long adj + than | The + Short adj-est / The most + Long adj',
    theoryEn: 'Comparisons allow learners to contrast two or more entities. Short adjectives (one syllable) take -er / -est (fast -> faster -> fastest). Long adjectives (two or more syllables) take more / most (efficient -> more efficient -> most efficient). Irregular forms: good -> better -> best, bad -> worse -> worst, far -> farther/further -> furthest.',
    theoryVi: 'So sánh hơn dùng để đối chiếu 2 đối tượng, so sánh nhất dùng cho từ 3 đối tượng trở lên. Tính từ ngắn thêm -er/-est. Tính từ dài dùng more/the most. Các trường hợp bất quy tắc bắt buộc thuộc lòng: good -> better -> best, bad -> worse -> worst, far -> further -> furthest.',
    keyTakeaways: [
      'Tính từ ngắn 1 âm tiết: adj + er + than (taller than, faster than)',
      'Tính từ dài 2+ âm tiết: more + adj + than (more difficult than)',
      'So sánh nhất luôn có "the": the tallest, the most powerful',
      'Đuôi -y đổi thành -ier: happy -> happier, easy -> easier'
    ],
    examples: [
      { en: 'Practicing speaking daily is far more effective than just memorizing rules.', vi: 'Luyện nói mỗi ngày hiệu quả hơn nhiều so với việc chỉ học vẹt quy tắc.' },
      { en: 'This is the most comprehensive English self-study platform I have ever used.', vi: 'Đây là nền tảng tự học tiếng Anh toàn diện nhất mà tôi từng sử dụng.' },
      { en: 'Her pronunciation is significantly better than it was last month.', vi: 'Phát âm của cô ấy tốt hơn đáng kể so với tháng trước.' }
    ],
    commonMistakes: [
      {
        incorrect: 'This exam is more easier than the previous one.',
        correct: 'This exam is easier than the previous one.',
        reasonVi: '"easy" là tính từ 2 âm tiết kết thúc bằng "y", đổi thành "easier", không dùng cùng lúc "more easier".',
        reasonEn: 'Never double-mark comparatives with both "more" and "-er".'
      }
    ],
    quizzes: [
      {
        id: 'q-a2-comp-1',
        difficulty: 'easy',
        questionEn: 'Choose the correct comparative: "Health is ___ than wealth."',
        questionVi: 'Chọn dạng so sánh đúng: "Health is ___ than wealth."',
        options: ['more important', 'importanter', 'most important', 'as important'],
        correctAnswer: 'more important',
        explanationEn: '"Important" is a three-syllable long adjective, requiring "more important".',
        explanationVi: '"Important" là tính từ dài 3 âm tiết nên so sánh hơn dùng "more important".'
      },
      {
        id: 'q-a2-comp-2',
        difficulty: 'medium',
        questionEn: 'Identify the sentence with correct irregular superlative usage:',
        questionVi: 'Chọn câu sử dụng dạng so sánh nhất bất quy tắc chính xác:',
        options: [
          'That was the worst presentation I have ever witnessed.',
          'That was the baddest presentation I have ever witnessed.',
          'That was the most bad presentation I have ever witnessed.',
          'That was the worse presentation I have ever witnessed.'
        ],
        correctAnswer: 'That was the worst presentation I have ever witnessed.',
        explanationEn: '"worst" is the superlative form of "bad" (bad -> worse -> worst).',
        explanationVi: '"worst" là dạng so sánh nhất của tính từ bất quy tắc "bad".'
      },
      {
        id: 'q-a2-comp-3',
        difficulty: 'hard',
        questionEn: 'Choose the correct double-comparative structure: "___ you practice speaking, ___ you become."',
        questionVi: 'Chọn cấu trúc so sánh kép (Càng... càng...): "___ you practice speaking, ___ you become."',
        options: [
          'The more / the more confident',
          'More / more confident',
          'The most / the most confident',
          'As more / as confident'
        ],
        correctAnswer: 'The more / the more confident',
        explanationEn: 'The correlative double comparative follows the pattern "The + comparative, the + comparative".',
        explanationVi: 'Cấu trúc so sánh kép "Càng... thì càng..." có công thức chuẩn: The + comparative..., the + comparative...'
      }
    ]
  },

  // ========================================================
  // LEVEL B1: TRUNG CẤP TỰ TIN (THRESHOLD)
  // ========================================================
  {
    id: 'b1-present-perfect',
    lessonCode: 'B1.01',
    titleEn: 'Present Perfect with "Since" & "For"',
    titleVi: 'Thì Hiện tại hoàn thành với "Since" & "For"',
    level: 'B1',
    category: 'Tenses & Verbs',
    moduleNameVi: 'Chương 1: Trải nghiệm & Kết quả hiện tại',
    moduleNameEn: 'Unit 1: Experience & Present Relevance',
    durationMinutes: 11,
    xpReward: 60,
    formula: 'S + have / has + V3/ed + since (point in time) / for (duration of time)',
    theoryEn: 'The Present Perfect bridges the past with the present. It describes actions that commenced in the past and continue into the present, life experiences up to now, or past actions whose consequences directly impact the present moment. Key rule: "since" specifies a starting point (since 2020, since childhood), while "for" quantifies an unbroken duration (for five years, for two weeks).',
    theoryVi: 'Hiện tại hoàn thành là cây cầu nối quá khứ với hiện tại. Thì này diễn tả hành động bắt đầu trong quá khứ và vẫn đang tiếp diễn, hoặc trải nghiệm tính đến thời điểm này, hoặc hành động vừa mới xảy ra để lại kết quả ở hiện tại. Mẹo nhớ: "since" đi với mốc thời gian (since 2021), "for" đi với khoảng thời gian (for 3 months).',
    keyTakeaways: [
      'Công thức: have/has + V3 (past participle)',
      'Since + mốc thời gian cụ thể (since yesterday, since I graduated)',
      'For + khoảng độ dài thời gian (for 6 months, for a decade)',
      'Từ khóa nhận biết: already, yet, just, ever, never, so far, recently'
    ],
    examples: [
      { en: 'I have studied English consistently for three years.', vi: 'Tôi đã kiên trì học tiếng Anh được ba năm nay rồi.' },
      { en: 'She has lived in Da Nang since she graduated from university in 2021.', vi: 'Cô ấy đã sống ở Đà Nẵng kể từ khi tốt nghiệp đại học năm 2021.' },
      { en: 'Have you ever conversed with a native speaker for thirty minutes?', vi: 'Bạn đã bao giờ trò chuyện với người bản xứ trong 30 phút chưa?' }
    ],
    commonMistakes: [
      {
        incorrect: 'I have lived here since five years.',
        correct: 'I have lived here for five years.',
        reasonVi: '"five years" là một khoảng thời gian (duration) nên bắt buộc dùng "for", không dùng "since".',
        reasonEn: '"five years" is a duration, which strictly demands "for".'
      }
    ],
    quizzes: [
      {
        id: 'q-b1-pp-1',
        difficulty: 'easy',
        questionEn: 'Choose the correct preposition: "Dr. Evans has worked at the research institute ___ 2018."',
        questionVi: 'Chọn giới từ đúng: "Dr. Evans has worked at the research institute ___ 2018."',
        options: ['since', 'for', 'in', 'from'],
        correctAnswer: 'since',
        explanationEn: '"2018" is a specific starting point in time, requiring "since".',
        explanationVi: '"2018" là mốc thời gian xuất phát điểm nên đi kèm với "since".'
      },
      {
        id: 'q-b1-pp-2',
        difficulty: 'medium',
        questionEn: 'Choose the correct question with "ever":',
        questionVi: 'Chọn câu hỏi trải nghiệm với "ever" đúng ngữ pháp:',
        options: [
          'Have you ever delivered a presentation in English?',
          'Did you ever delivered a presentation in English?',
          'Have you ever deliver a presentation in English?',
          'Do you ever have delivered a presentation?'
        ],
        correctAnswer: 'Have you ever delivered a presentation in English?',
        explanationEn: 'Present Perfect interrogative: Have + Subject + ever + past participle (V3).',
        explanationVi: 'Cấu trúc hỏi trải nghiệm: Have + S + ever + V3 ("delivered").'
      },
      {
        id: 'q-b1-pp-3',
        difficulty: 'hard',
        questionEn: 'Contrast: "She ___ three novels so far, but she ___ her latest one last December."',
        questionVi: 'Phân biệt thì: "She ___ three novels so far, but she ___ her latest one last December."',
        options: [
          'has written / published',
          'wrote / published',
          'has written / has published',
          'wrote / has published'
        ],
        correctAnswer: 'has written / published',
        explanationEn: '"so far" signals Present Perfect ("has written"); "last December" is a closed past point demanding Past Simple ("published").',
        explanationVi: '"so far" báo hiệu Hiện tại hoàn thành ("has written"); "last December" là mốc quá khứ đã đóng đòi hỏi Quá khứ đơn ("published").'
      }
    ]
  },
  {
    id: 'b1-conditionals-1-2',
    lessonCode: 'B1.02',
    titleEn: 'Conditionals Type 1 & Type 2',
    titleVi: 'Câu Điều kiện Loại 1 & Loại 2',
    level: 'B1',
    category: 'Sentence Structure',
    moduleNameVi: 'Chương 2: Giả thuyết & Thể bị động',
    moduleNameEn: 'Unit 2: Hypotheticals & Voice',
    durationMinutes: 11,
    xpReward: 60,
    formula: 'Type 1: If + S + V(present), S + will + V(bare) | Type 2: If + S + V2/were, S + would + V(bare)',
    theoryEn: 'First Conditional deals with real, plausible conditions in the present or future and their likely consequences. Second Conditional describes hypothetical, imaginary, or impossible scenarios in the present or future. Formal rule: in Second Conditional, use "were" for all persons (If I were you, If she were here).',
    theoryVi: 'Câu điều kiện loại 1 diễn tả giả định có thật, hoàn toàn có thể xảy ra ở hiện tại hoặc tương lai. Câu điều kiện loại 2 diễn tả giả định trái ngược với thực tế ở hiện tại hoặc tương lai (tình huống giả tưởng). Chú ý quy tắc ngữ pháp chuẩn: Trong câu điều kiện loại 2, động từ to be luôn chia là "were" cho tất cả các ngôi.',
    keyTakeaways: [
      'Loại 1 (Có thật): If + Hiện tại đơn, Tương lai đơn (will + V)',
      'Loại 2 (Giả tưởng hiện tại): If + Quá khứ đơn (were), would + V',
      'Khuyên bảo: If I were you, I would take the mock test.',
      'Đảo vị trí mệnh đề: S + will/would + V + if + Mệnh đề điều kiện (không có dấu phẩy)'
    ],
    examples: [
      { en: 'If you allocate thirty minutes daily to speaking, your fluency will surge.', vi: 'Nếu bạn dành 30 phút mỗi ngày để luyện nói, độ trôi chảy của bạn sẽ tăng vọt.' },
      { en: 'If I had more leisure time, I would learn a third foreign language.', vi: 'Nếu tôi có nhiều thời gian rảnh hơn, tôi sẽ học thêm một ngoại ngữ thứ ba.' },
      { en: 'If she were the project manager, she would organize daily standup meetings.', vi: 'Nếu cô ấy là trưởng dự án, cô ấy sẽ tổ chức các buổi họp ngắn hàng ngày.' }
    ],
    commonMistakes: [
      {
        incorrect: 'If I will have time tomorrow, I will call you.',
        correct: 'If I have time tomorrow, I will call you.',
        reasonVi: 'Trong mệnh đề chứa "If" của câu điều kiện loại 1, tuyệt đối không dùng "will", chỉ dùng hiện tại đơn.',
        reasonEn: 'The conditional "if-clause" never takes "will".'
      }
    ],
    quizzes: [
      {
        id: 'q-b1-cond-1',
        difficulty: 'easy',
        questionEn: 'Complete the First Conditional: "If the weather is favorable tomorrow, we ___ a picnic in the park."',
        questionVi: 'Hoàn thành câu điều kiện loại 1: "If the weather is favorable tomorrow, we ___ a picnic in the park."',
        options: ['will have', 'would have', 'had', 'have had'],
        correctAnswer: 'will have',
        explanationEn: 'First conditional main clause takes "will + base verb".',
        explanationVi: 'Mệnh đề chính của câu điều kiện loại 1 dùng "will + V-nguyên thể" (will have).'
      },
      {
        id: 'q-b1-cond-2',
        difficulty: 'medium',
        questionEn: 'Choose the correct Second Conditional form: "If I ___ in your position, I ___ accept the scholarship immediately."',
        questionVi: 'Chọn dạng đúng của câu điều kiện loại 2: "If I ___ in your position, I ___ accept the scholarship immediately."',
        options: ['were / would', 'am / will', 'was / will', 'had been / would'],
        correctAnswer: 'were / would',
        explanationEn: 'Formal hypothetical Second Conditional uses subjunctive "were" in the if-clause and "would" in the main clause.',
        explanationVi: 'Câu điều kiện loại 2 giả định trái thực tế hiện tại dùng "were" ở vế If và "would" ở mệnh đề chính.'
      },
      {
        id: 'q-b1-cond-3',
        difficulty: 'hard',
        questionEn: 'Select the sentence that properly expresses an unreal present condition:',
        questionVi: 'Chọn câu thể hiện chính xác tình huống giả định trái ngược với sự thật ở hiện tại:',
        options: [
          'If he knew the password, he would log into the portal right now.',
          'If he knows the password, he would log into the portal right now.',
          'If he had known the password, he will log into the portal right now.',
          'If he knew the password, he will log into the portal right now.'
        ],
        correctAnswer: 'If he knew the password, he would log into the portal right now.',
        explanationEn: 'Second Conditional requires past simple "knew" paired with "would log".',
        explanationVi: 'Tình huống giả định ở hiện tại ("right now") cần vế If ở quá khứ đơn ("knew") và vế chính "would log".'
      }
    ]
  },
  {
    id: 'b1-passive-voice',
    lessonCode: 'B1.03',
    titleEn: 'Passive Voice in Present & Past',
    titleVi: 'Thể Bị động ở Hiện tại & Quá khứ',
    level: 'B1',
    category: 'Sentence Structure',
    moduleNameVi: 'Chương 2: Giả thuyết & Thể bị động',
    moduleNameEn: 'Unit 2: Hypotheticals & Voice',
    durationMinutes: 10,
    xpReward: 55,
    formula: 'Subject + Be (am/is/are/was/were) + V3/ed (+ by Agent)',
    theoryEn: 'The Passive Voice shifts emphasis from the performer of the action to the recipient or the action itself. It is widely used in academic texts, scientific reporting, and news journalism where the agent is unknown, obvious, or less important than the result. Transform: Active Object becomes Passive Subject.',
    theoryVi: 'Thể bị động chuyển trọng tâm từ người thực hiện sang đối tượng chịu tác động hoặc chính bản thân hành động. Thể bị động xuất hiện dày đặc trong bài thi IELTS Writing Task 1 và Task 2 để tạo tính khách quan, trang trọng. Công thức nền tảng: S + to be (chia theo thì) + V3/ed.',
    keyTakeaways: [
      'Hiện tại đơn bị động: S + am / is / are + V3/ed',
      'Quá khứ đơn bị động: S + was / were + V3/ed',
      'Hiện tại tiếp diễn bị động: S + am/is/are + being + V3/ed',
      'Chỉ dùng "by + tân ngữ" khi tác nhân quan trọng cần được chỉ rõ'
    ],
    examples: [
      { en: 'English is spoken by over 1.5 billion people worldwide.', vi: 'Tiếng Anh được nói bởi hơn 1,5 tỷ người trên toàn thế giới.' },
      { en: 'The ancient manuscript was discovered by archeologists in 1922.', vi: 'Bản thảo cổ đại đã được các nhà khảo cổ phát hiện vào năm 1922.' },
      { en: 'The new environmental policy is being reviewed by the ministry.', vi: 'Chính sách môi trường mới đang được bộ xem xét.' }
    ],
    commonMistakes: [
      {
        incorrect: 'The accident was happened yesterday.',
        correct: 'The accident happened yesterday.',
        reasonVi: '"happen" là nội động từ (intransitive verb), không bao giờ được chia ở thể bị động.',
        reasonEn: '"Happen" is intransitive and cannot form a passive voice.'
      }
    ],
    quizzes: [
      {
        id: 'q-b1-pv-1',
        difficulty: 'easy',
        questionEn: 'Change to passive: "Scientists discover new species every year."',
        questionVi: 'Chuyển sang bị động: "Scientists discover new species every year."',
        options: [
          'New species are discovered by scientists every year.',
          'New species is discovered by scientists every year.',
          'New species were discovered by scientists every year.',
          'New species are discovering by scientists every year.'
        ],
        correctAnswer: 'New species are discovered by scientists every year.',
        explanationEn: '"species" is plural here, requiring "are discovered".',
        explanationVi: '"New species" ở đây là số nhiều, thì hiện tại đơn nên chuyển thành "are discovered".'
      },
      {
        id: 'q-b1-pv-2',
        difficulty: 'medium',
        questionEn: 'Choose the correct past passive form: "The university library ___ in 1995."',
        questionVi: 'Chọn dạng bị động quá khứ đơn đúng: "The university library ___ in 1995."',
        options: ['was founded', 'is founded', 'founded', 'has been founded'],
        correctAnswer: 'was founded',
        explanationEn: 'Specific past year "in 1995" requires Past Simple passive "was founded".',
        explanationVi: 'Mốc thời gian xác định "in 1995" đòi hỏi dạng bị động quá khứ đơn "was founded".'
      },
      {
        id: 'q-b1-pv-3',
        difficulty: 'hard',
        questionEn: 'Which sentence correctly forms a continuous passive?',
        questionVi: 'Câu nào chia thể bị động tiếp diễn chính xác?',
        options: [
          'The road is being repaired this week.',
          'The road is repairing this week.',
          'The road is been repaired this week.',
          'The road was being repair this week.'
        ],
        correctAnswer: 'The road is being repaired this week.',
        explanationEn: 'Present Continuous passive follows "is/are + being + V3".',
        explanationVi: 'Bị động hiện tại tiếp diễn có công thức: is/are + being + V3 ("is being repaired").'
      }
    ]
  },
  {
    id: 'b1-modal-verbs',
    lessonCode: 'B1.04',
    titleEn: 'Modal Verbs of Obligation & Permission',
    titleVi: 'Động từ Khuyết thiếu: Bắt buộc & Cho phép',
    level: 'B1',
    category: 'Modifiers & Pronouns',
    moduleNameVi: 'Chương 2: Giả thuyết & Thể bị động',
    moduleNameEn: 'Unit 2: Hypotheticals & Voice',
    durationMinutes: 9,
    xpReward: 50,
    formula: 'Must (Internal obligation) / Have to (External rule) / Should (Advice) + V(bare)',
    theoryEn: 'Modal auxiliary verbs modify the meaning of the main verb. "Must" expresses strong personal conviction or urgency coming from the speaker. "Have to" expresses external rules, laws, or obligations imposed by an outside authority. "Should" offers recommendations and constructive advice.',
    theoryVi: 'Động từ khuyết thiếu giúp biểu đạt sắc thái lời nói: "Must" thể hiện sự bắt buộc từ ý thức chủ quan của người nói hoặc mệnh lệnh khẩn cấp. "Have to" thể hiện sự bắt buộc do nội quy, luật pháp hoặc hoàn cảnh khách quan bên ngoài chi phối. "Should" dùng để đưa ra lời khuyên hữu ích.',
    keyTakeaways: [
      'Must: Bắt buộc từ bản thân (I must study harder)',
      'Have to: Bắt buộc do luật / quy định (You have to wear a helmet)',
      'Mustn\\'t: Cấm đoán tuyệt đối (You mustn\\'t park here)',
      'Don\\'t have to: Không cần thiết (You don\\'t have to come early)'
    ],
    examples: [
      { en: 'Candidates have to present their passports before entering the exam room.', vi: 'Thí sinh bắt buộc phải xuất trình hộ chiếu trước khi vào phòng thi.' },
      { en: 'I must improve my pronunciation before the interview next week.', vi: 'Tôi nhất định phải cải thiện phát âm của mình trước buổi phỏng vấn tuần tới.' },
      { en: 'You should read academic editorials to broaden your analytical vocabulary.', vi: 'Bạn nên đọc các bài xã luận học thuật để mở rộng vốn từ phân tích.' }
    ],
    commonMistakes: [
      {
        incorrect: 'You mustn\\'t pay for this service; it is free.',
        correct: 'You don\\'t have to pay for this service; it is free.',
        reasonVi: '"mustn\\'t" là cấm đoán (bạn không được phép). "don\\'t have to" mới mang nghĩa không cần thiết (miễn phí).',
        reasonEn: '"Mustn\\'t" means prohibition; "don\\'t have to" expresses absence of obligation.'
      }
    ],
    quizzes: [
      {
        id: 'q-b1-mv-1',
        difficulty: 'easy',
        questionEn: 'Choose the modal for recommendation: "You ___ practice with the voice coach for twenty minutes daily."',
        questionVi: 'Chọn modal verb khuyên bảo: "You ___ practice with the voice coach for twenty minutes daily."',
        options: ['should', 'mustn\\'t', 'have to', 'would'],
        correctAnswer: 'should',
        explanationEn: '"should" is standard for constructive advice and guidance.',
        explanationVi: '"should" dùng để đưa ra lời khuyên hợp lý và mang tính xây dựng.'
      },
      {
        id: 'q-b1-mv-2',
        difficulty: 'medium',
        questionEn: 'Select the sentence that means: "It is not necessary for you to attend."',
        questionVi: 'Chọn câu đồng nghĩa với: "Bạn không nhất thiết phải tham dự."',
        options: [
          'You don\\'t have to attend the session.',
          'You mustn\\'t attend the session.',
          'You couldn\\'t attend the session.',
          'You shouldn\\'t have attended the session.'
        ],
        correctAnswer: 'You don\\'t have to attend the session.',
        explanationEn: '"don\\'t have to" indicates lack of necessity.',
        explanationVi: '"don\\'t have to" diễn tả việc không bắt buộc / không cần thiết phải làm.'
      },
      {
        id: 'q-b1-mv-3',
        difficulty: 'hard',
        questionEn: 'Identify the sentence showing an objective external regulation:',
        questionVi: 'Chọn câu thể hiện quy định pháp lý khách quan từ bên ngoài:',
        options: [
          'All international passengers have to clear customs before leaving the terminal.',
          'All international passengers must clear customs because I say so.',
          'All international passengers should clear customs if they like.',
          'All international passengers would clear customs.'
        ],
        correctAnswer: 'All international passengers have to clear customs before leaving the terminal.',
        explanationEn: 'External legal requirements and institutional regulations strictly employ "have to".',
        explanationVi: 'Quy định pháp lý của cơ quan chức năng (hải quan sân bay) bắt buộc dùng "have to".'
      }
    ]
  },

  // ========================================================
  // LEVEL B2: TRUNG CẤP CAO (VANTAGE - IELTS 5.5 - 6.5)
  // ========================================================
  {
    id: 'b2-relative-clauses',
    lessonCode: 'B2.01',
    titleEn: 'Defining vs Non-Defining Relative Clauses',
    titleVi: 'Mệnh đề quan hệ Xác định & Không xác định',
    level: 'B2',
    category: 'Clauses & Inversion',
    moduleNameVi: 'Chương 1: Mệnh đề phức & Phỏng đoán',
    moduleNameEn: 'Unit 1: Complex Clauses & Deductions',
    durationMinutes: 12,
    xpReward: 65,
    formula: 'Defining: Essential info (no commas, "that" permitted) | Non-defining: Extra info (enclosed in commas, NO "that")',
    theoryEn: 'Relative clauses modify nouns by adding vital context or supplementary details. Defining relative clauses provide essential information necessary to identify the noun; no commas are used, and "that" can replace "who" or "which". Non-defining relative clauses provide extra, non-essential commentary; they are always separated by commas, and "that" is STRICTLY FORBIDDEN.',
    theoryVi: 'Mệnh đề quan hệ xác định cung cấp thông tin cốt lõi để nhận diện danh từ, không có dấu phẩy, có thể dùng "that". Mệnh đề quan hệ không xác định chỉ bổ sung thông tin phụ (lược bỏ đi câu vẫn đủ nghĩa), bắt buộc ngăn cách bởi dấu phẩy, và TUYỆT ĐỐI KHÔNG dùng "that".',
    keyTakeaways: [
      'Defining: Không có dấu phẩy, dùng được who, which, that, whose',
      'Non-defining: Bắt buộc có dấu phẩy, CẤM dùng "that"',
      'Đại từ quan hệ làm tân ngữ có thể được lược bỏ trong Defining Clause',
      'Whose thay thế cho sở hữu (whose book, whose research)'
    ],
    examples: [
      { en: 'The students who practice active recall every day consistently achieve Band 7.5+.', vi: 'Những học viên chủ động luyện tập active recall mỗi ngày đều đạt Band 7.5+ trở lên.' },
      { en: 'Antigravity, which is built on advanced AI, accelerates programming workflows.', vi: 'Antigravity, nền tảng được xây dựng trên AI tiên tiến, giúp tăng tốc quy trình lập trình.' },
      { en: 'Dr. Katherine, whose research paper won the international prize, will speak today.', vi: 'Tiến sĩ Katherine, người có công trình nghiên cứu đoạt giải quốc tế, sẽ phát biểu hôm nay.' }
    ],
    commonMistakes: [
      {
        incorrect: 'My mother, that lives in Hanoi, is a high school teacher.',
        correct: 'My mother, who lives in Hanoi, is a high school teacher.',
        reasonVi: '"My mother" đã là danh từ xác định nên mệnh đề sau dấu phẩy là không xác định, cấm dùng "that", phải dùng "who".',
        reasonEn: 'In non-defining relative clauses (separated by commas), "that" is grammatically invalid; use "who".'
      }
    ],
    quizzes: [
      {
        id: 'q-b2-rc-1',
        difficulty: 'easy',
        questionEn: 'Choose the correct relative pronoun: "The research methodology ___ was implemented yielded reliable data."',
        questionVi: 'Chọn đại từ quan hệ đúng: "The research methodology ___ was implemented yielded reliable data."',
        options: ['which', 'who', 'whom', 'where'],
        correctAnswer: 'which',
        explanationEn: '"methodology" is an abstract inanimate object, requiring "which" (or "that").',
        explanationVi: '"methodology" là danh từ chỉ vật nên đại từ quan hệ thay thế là "which".'
      },
      {
        id: 'q-b2-rc-2',
        difficulty: 'medium',
        questionEn: 'Choose the sentence with correct non-defining punctuation:',
        questionVi: 'Chọn câu có dấu câu mệnh đề quan hệ không xác định chuẩn xác:',
        options: [
          'Oxford University, which was founded centuries ago, remains a world leader in research.',
          'Oxford University that was founded centuries ago remains a world leader in research.',
          'Oxford University, that was founded centuries ago, remains a world leader in research.',
          'Oxford University which was founded centuries ago, remains a world leader in research.'
        ],
        correctAnswer: 'Oxford University, which was founded centuries ago, remains a world leader in research.',
        explanationEn: '"Oxford University" is a proper noun, demanding a non-defining clause enclosed in commas with "which".',
        explanationVi: '"Oxford University" là danh từ riêng, mệnh đề bổ sung phải nằm giữa 2 dấu phẩy và dùng "which", không dùng "that".'
      },
      {
        id: 'q-b2-rc-3',
        difficulty: 'hard',
        questionEn: 'In which sentence can the relative pronoun be safely omitted?',
        questionVi: 'Trong câu nào đại từ quan hệ có thể được lược bỏ an toàn mà câu vẫn đúng?',
        options: [
          'The academic journal (which) I subscribed to arrived yesterday.',
          'The professor who gave the opening keynote was very articulate.',
          'The conference, which was held in Geneva, ended yesterday.',
          'The scholar whose dissertation won the grant was overjoyed.'
        ],
        correctAnswer: 'The academic journal (which) I subscribed to arrived yesterday.',
        explanationEn: 'The relative pronoun functions as the object of the preposition "to" in a defining clause, making it omissible.',
        explanationVi: 'Đại từ quan hệ "which" đóng vai trò làm tân ngữ trong mệnh đề xác định nên có thể lược bỏ hoàn toàn.'
      }
    ]
  },
  {
    id: 'b2-past-modals',
    lessonCode: 'B2.02',
    titleEn: 'Past Modals of Deduction: Must / Can\\'t / Might Have',
    titleVi: 'Động từ khuyết thiếu Phỏng đoán Quá khứ',
    level: 'B2',
    category: 'Tenses & Verbs',
    moduleNameVi: 'Chương 1: Mệnh đề phức & Phỏng đoán',
    moduleNameEn: 'Unit 1: Complex Clauses & Deductions',
    durationMinutes: 11,
    xpReward: 65,
    formula: 'Must have + V3 (95% certain true) | Can\\'t have + V3 (95% certain impossible) | Might/Could have + V3 (Possible)',
    theoryEn: 'Past modals of deduction express varying degrees of certainty regarding events that occurred in the past based on present clues. "Must have + V3" indicates logical certainty that something happened (Chắc chắn đã xảy ra). "Can\\'t have / Couldn\\'t have + V3" shows certainty that something was impossible (Không thể nào đã xảy ra). "Might/May/Could have + V3" denotes mere possibility (Có lẽ đã xảy ra).',
    theoryVi: 'Động từ khuyết thiếu phỏng đoán quá khứ dùng để suy luận logic về các sự việc trong quá khứ dựa trên manh mối ở hiện tại. "Must have + V3" chắc chắn 95% việc đó đã xảy ra. "Can\\'t have / Couldn\\'t have + V3" chắc chắn việc đó không thể nào xảy ra. "Might have + V3" diễn tả khả năng có thể đã xảy ra.',
    keyTakeaways: [
      'Must have + V3: Chắc chắn là đã (She got 9.0; she must have studied diligently)',
      'Can\\'t have + V3: Chắc chắn không thể nào đã (He can\\'t have stolen it; he was with me)',
      'Should have + V3: Lẽ ra nên làm nhưng đã không làm (I should have checked the timer)',
      'Might have + V3: Có thể là đã (They might have missed the announcement)'
    ],
    examples: [
      { en: 'He scored Band 8.5 in IELTS Speaking; he must have practiced intensely with AI.', vi: 'Anh ấy đạt 8.5 IELTS Speaking; chắc chắn anh ấy đã luyện tập rất chuyên sâu với AI.' },
      { en: 'She cannot have forgotten the meeting; I sent her three reminders this morning.', vi: 'Cô ấy không thể nào quên cuộc họp được; tôi đã gửi 3 tin nhắc nhở sáng nay.' },
      { en: 'I should have reviewed the pronunciation guide before taking the oral assessment.', vi: 'Lẽ ra tôi nên xem lại hướng dẫn phát âm trước khi tham gia bài đánh giá nói.' }
    ],
    commonMistakes: [
      {
        incorrect: 'He must not have been at the party because he was in Tokyo.',
        correct: 'He can\\'t have been at the party because he was in Tokyo.',
        reasonVi: 'Để diễn tả suy luận "chắc chắn không thể xảy ra trong quá khứ", tiếng Anh chuẩn dùng "can\\'t have been", không dùng "must not have been".',
        reasonEn: 'Logical negative deduction in the past strictly uses "can\\'t have + V3", not "must not have".'
      }
    ],
    quizzes: [
      {
        id: 'q-b2-pm-1',
        difficulty: 'easy',
        questionEn: 'The streets are soaking wet this morning. It ___ heavily last night.',
        questionVi: 'Đường phố ướt sũng sáng nay. Trời ___ rất to đêm qua.',
        options: ['must have rained', 'can\\'t have rained', 'should rain', 'must rain'],
        correctAnswer: 'must have rained',
        explanationEn: 'Present physical evidence (wet streets) leads to logical deduction in the past: "must have rained".',
        explanationVi: 'Manh mối rõ ràng ở hiện tại (đường ướt) dẫn đến suy luận chắc chắn trong quá khứ: "must have rained".'
      },
      {
        id: 'q-b2-pm-2',
        difficulty: 'medium',
        questionEn: 'Express regret about an omitted past action: "I ___ harder for the entrance examination."',
        questionVi: 'Diễn tả sự hối tiếc về một việc lẽ ra nên làm: "I ___ harder for the entrance examination."',
        options: ['should have studied', 'must have studied', 'could study', 'would study'],
        correctAnswer: 'should have studied',
        explanationEn: '"should have studied" conveys regret or criticism about an action that was not performed.',
        explanationVi: '"should have + V3" diễn tả sự tiếc nuối: lẽ ra nên học chăm hơn trong quá khứ nhưng thực tế đã không làm.'
      },
      {
        id: 'q-b2-pm-3',
        difficulty: 'hard',
        questionEn: 'Select the sentence with accurate negative deduction:',
        questionVi: 'Chọn câu diễn tả sự suy luận phủ định chắc chắn nhất:',
        options: [
          'He cannot have committed the crime because he was under surveillance at that exact moment.',
          'He must not have committed the crime because he was under surveillance at that exact moment.',
          'He should not have committed the crime because he was under surveillance.',
          'He may not have committed the crime because he was under surveillance.'
        ],
        correctAnswer: 'He cannot have committed the crime because he was under surveillance at that exact moment.',
        explanationEn: '"cannot have + V3" denotes absolute certainty of impossibility based on verifiable evidence.',
        explanationVi: '"cannot have committed" thể hiện sự khẳng định chắc chắn 100% không thể nào làm điều đó vì có bằng chứng giám sát.'
      }
    ]
  },
  {
    id: 'b2-mixed-conditionals',
    lessonCode: 'B2.03',
    titleEn: 'Mixed Conditionals (Past Cause & Present Result)',
    titleVi: 'Câu Điều kiện Hỗn hợp (Nguyên nhân Quá khứ & Kết quả Hiện tại)',
    level: 'B2',
    category: 'Sentence Structure',
    moduleNameVi: 'Chương 2: Cấu trúc nâng cao & Luận điểm',
    moduleNameEn: 'Unit 2: Advanced Syntax & Argumentation',
    durationMinutes: 12,
    xpReward: 65,
    formula: 'If + S + had (not) + V3 (Past Condition), S + would (not) + V(bare) (Present Result)',
    theoryEn: 'Mixed Conditionals merge elements of Second and Third Conditionals. The most prominent type connects an unreal past circumstance (Third Conditional if-clause) with its ongoing hypothetical consequence in the present (Second Conditional main clause). This construction is prized in IELTS Writing and Speaking to exhibit sophisticated analytical ability.',
    theoryVi: 'Câu điều kiện hỗn hợp kết hợp giữa loại 3 và loại 2. Dạng phổ biến nhất: Giả định một hành động trái ngược với quá khứ (If + had + V3) dẫn đến kết quả trái ngược ở hiện tại (would + V-bare). Đây là cấu trúc ghi điểm vượt trội trong IELTS Writing & Speaking.',
    keyTakeaways: [
      'Vế If: Giả định quá khứ -> chia Quá khứ hoàn thành (had + V3)',
      'Vế chính: Kết quả ở hiện tại -> chia would/could + V-bare',
      'Dấu hiệu thời gian: If I had studied (past)... I would be fluent now (present).',
      'Thường đi kèm các từ chỉ thời gian: now, today, at present'
    ],
    examples: [
      { en: 'If I had enrolled in this English course earlier, I would be completely fluent today.', vi: 'Nếu tôi đăng ký khóa học tiếng Anh này sớm hơn, hôm nay tôi đã hoàn toàn nói trôi chảy rồi.' },
      { en: 'If they had taken the project deadline seriously, they would not be in trouble now.', vi: 'Nếu họ nghiêm túc với hạn chót của dự án thì bây giờ họ đã không gặp rắc rối.' },
      { en: 'If she had not won the scholarship last year, she would not be studying in London right now.', vi: 'Nếu năm ngoái cô ấy không giành được học bổng thì hiện tại cô ấy đã không đang học ở London.' }
    ],
    commonMistakes: [
      {
        incorrect: 'If I had studied harder in high school, I would have been happier now.',
        correct: 'If I had studied harder in high school, I would be happier now.',
        reasonVi: 'Từ "now" chỉ kết quả ở hiện tại, nên vế chính dùng "would be", không dùng "would have been".',
        reasonEn: 'The present temporal marker "now" requires the Second Conditional result form ("would be").'
      }
    ],
    quizzes: [
      {
        id: 'q-b2-mc-1',
        difficulty: 'easy',
        questionEn: 'Complete the mixed conditional: "If he had accepted that job offer in Canada, he ___ living abroad right now."',
        questionVi: 'Hoàn thành câu điều kiện hỗn hợp: "If he had accepted that job offer in Canada, he ___ living abroad right now."',
        options: ['would be', 'would have been', 'will be', 'had been'],
        correctAnswer: 'would be',
        explanationEn: '"right now" anchors the consequence in the present, demanding "would be".',
        explanationVi: '"right now" thể hiện kết quả ở hiện tại nên mệnh đề chính dùng "would be".'
      },
      {
        id: 'q-b2-mc-2',
        difficulty: 'medium',
        questionEn: 'Identify the grammatically impeccable mixed conditional sentence:',
        questionVi: 'Chọn câu điều kiện hỗn hợp có cấu trúc ngữ pháp chuẩn xác:',
        options: [
          'If we had invested in renewable energy a decade ago, our city would be less polluted today.',
          'If we invested in renewable energy a decade ago, our city would be less polluted today.',
          'If we had invested in renewable energy a decade ago, our city would have been less polluted today.',
          'If we had invested in renewable energy a decade ago, our city will be less polluted today.'
        ],
        correctAnswer: 'If we had invested in renewable energy a decade ago, our city would be less polluted today.',
        explanationEn: 'Past cause ("a decade ago" -> had invested) + present result ("today" -> would be).',
        explanationVi: 'Nguyên nhân quá khứ ("a decade ago" -> had invested) kết hợp kết quả hiện tại ("today" -> would be).'
      },
      {
        id: 'q-b2-mc-3',
        difficulty: 'hard',
        questionEn: 'Contrast the reverse mixed conditional (Present state causing past result): "If she ___ so terrified of flying, she ___ on the transatlantic trip last week."',
        questionVi: 'Câu điều kiện hỗn hợp đảo (Bản chất hiện tại dẫn đến kết quả quá khứ): "If she ___ so terrified of flying, she ___ on the transatlantic trip last week."',
        options: [
          'weren\\'t / would have gone',
          'hadn\\'t been / would go',
          'wasn\\'t / went',
          'weren\\'t / went'
        ],
        correctAnswer: 'weren\\'t / would have gone',
        explanationEn: 'General present trait (If she weren\\'t so terrified) influenced a past event (would have gone last week).',
        explanationVi: 'Bản chất cố hữu ở hiện tại (If she weren\\'t) đã cản trở hành động trong quá khứ (would have gone last week).'
      }
    ]
  },
  {
    id: 'b2-past-perfect',
    lessonCode: 'B2.04',
    titleEn: 'Past Perfect Simple & Continuous',
    titleVi: 'Thì Quá khứ hoàn thành Đơn & Tiếp diễn',
    level: 'B2',
    category: 'Tenses & Verbs',
    moduleNameVi: 'Chương 2: Cấu trúc nâng cao & Luận điểm',
    moduleNameEn: 'Unit 2: Advanced Syntax & Argumentation',
    durationMinutes: 10,
    xpReward: 60,
    formula: 'Past Perfect Simple: had + V3 | Past Perfect Continuous: had been + V-ing',
    theoryEn: 'The Past Perfect Simple designates the "past before the past"—an action completed before another past event. The Past Perfect Continuous emphasizes the duration or ongoing process of an activity leading directly up to another past incident. Key triggers: before, after, by the time, because, when.',
    theoryVi: 'Quá khứ hoàn thành đơn diễn tả một hành động xảy ra và kết thúc TRƯỚC một hành động khác trong quá khứ. Quá khứ hoàn thành tiếp diễn nhấn mạnh vào tính liên tục, độ dài của hành động diễn ra cho tới khi một hành động quá khứ khác chen vào.',
    keyTakeaways: [
      'By the time + S + V(quá khứ đơn), S + had + V3',
      'Hành động xảy ra trước: had + V3 / had been + V-ing',
      'Hành động xảy ra sau: V2/ed (quá khứ đơn)',
      'Nhấn mạnh nguyên nhân: He was exhausted because he had been driving for 8 hours'
    ],
    examples: [
      { en: 'By the time the webinar commenced, over five hundred learners had already joined.', vi: 'Trước khi buổi hội thảo trực tuyến bắt đầu, hơn 500 học viên đã tham gia rồi.' },
      { en: 'She had been researching the topic for six months before she submitted her paper.', vi: 'Cô ấy đã nghiên cứu đề tài này suốt 6 tháng trước khi nộp bài luận.' },
      { en: 'I had never witnessed such rapid technological transformation before visiting Tokyo.', vi: 'Tôi chưa từng chứng kiến sự chuyển mình công nghệ nhanh đến vậy trước khi đến thăm Tokyo.' }
    ],
    commonMistakes: [
      {
        incorrect: 'When I arrived at the station, the train already left.',
        correct: 'When I arrived at the station, the train had already left.',
        reasonVi: 'Tàu đã rời đi TRƯỚC khi tôi đến ga, nên hành động tàu rời đi phải dùng quá khứ hoàn thành "had already left".',
        reasonEn: 'The departure happened prior to arrival, demanding Past Perfect ("had already left").'
      }
    ],
    quizzes: [
      {
        id: 'q-b2-pp-1',
        difficulty: 'easy',
        questionEn: 'Complete: "By the time we reached the cinema, the movie ___."',
        questionVi: 'Điền vào chỗ trống: "By the time we reached the cinema, the movie ___."',
        options: ['had already begun', 'already began', 'has already begun', 'was already beginning'],
        correctAnswer: 'had already begun',
        explanationEn: 'The action completed prior to reaching the cinema uses Past Perfect "had already begun".',
        explanationVi: 'Hành động phim chiếu xảy ra trước hành động đến rạp nên dùng quá khứ hoàn thành "had already begun".'
      },
      {
        id: 'q-b2-pp-2',
        difficulty: 'medium',
        questionEn: 'Choose the sentence highlighting continuous duration before a past turning point:',
        questionVi: 'Chọn câu nhấn mạnh độ dài liên tục trước một cột mốc quá khứ:',
        options: [
          'They had been negotiating for three straight hours before reaching consensus.',
          'They negotiated for three straight hours before reaching consensus.',
          'They have been negotiating for three straight hours before reaching consensus.',
          'They were negotiating for three straight hours when they reached consensus.'
        ],
        correctAnswer: 'They had been negotiating for three straight hours before reaching consensus.',
        explanationEn: 'Emphasizing the unbroken 3-hour duration prior to reaching consensus demands Past Perfect Continuous.',
        explanationVi: 'Nhấn mạnh quá trình đàm phán 3 tiếng liên tục trước khi đạt đồng thuận dùng Quá khứ hoàn thành tiếp diễn.'
      },
      {
        id: 'q-b2-pp-3',
        difficulty: 'hard',
        questionEn: 'Choose the correct sequence of tenses: "He ___ exhausted because he ___ without a break all day."',
        questionVi: 'Chọn chuỗi thì chính xác: "He ___ exhausted because he ___ without a break all day."',
        options: [
          'was / had been working',
          'had been / worked',
          'is / had worked',
          'was / worked'
        ],
        correctAnswer: 'was / had been working',
        explanationEn: 'Past state ("was exhausted") caused by a preceding continuous effort ("had been working all day").',
        explanationVi: 'Trạng thái quá khứ ("was exhausted") xuất phát từ quá trình làm việc liên tục cả ngày trước đó ("had been working").'
      }
    ]
  },

  // ========================================================
  // LEVEL C1: CAO CẤP CHUYÊN SÂU (ADVANCED - IELTS 7.0 - 8.0)
  // ========================================================
  {
    id: 'c1-negative-inversion',
    lessonCode: 'C1.01',
    titleEn: 'Inversion with Negative & Restrictive Adverbials',
    titleVi: 'Cấu trúc Đảo ngữ với Trạng từ Phủ định',
    level: 'C1',
    category: 'Clauses & Inversion',
    moduleNameVi: 'Chương 1: Đảo ngữ & Cấu trúc Nhấn mạnh',
    moduleNameEn: 'Unit 1: Inversion & Cleft Sentences',
    durationMinutes: 14,
    xpReward: 75,
    formula: 'Negative Adverbial (Seldom / Rarely / Never / Under no circumstances / Not only) + Auxiliary + Subject + Main Verb',
    theoryEn: 'Negative Inversion is one of the most prominent rhetorical stylistic devices in formal English and IELTS Band 8.0+ writing. When a restrictive or negative adverbial phrase is placed at the head of a sentence for emphasis, the clause adopts question word order: the auxiliary verb (or to be) is placed immediately before the subject.',
    theoryVi: 'Đảo ngữ với trạng từ phủ định là một trong những công cụ tu từ mạnh mẽ nhất trong tiếng Anh học thuật và IELTS Writing/Speaking Band 8.0+. Khi đặt các trạng từ mang nghĩa phủ định hoặc giới hạn (Rarely, Seldom, Never, Under no circumstances, Not only...) lên đầu câu để nhấn mạnh, trật tự câu sẽ đảo trợ động từ lên trước chủ ngữ giống cấu trúc câu hỏi.',
    keyTakeaways: [
      'Never / Rarely / Seldom / Scarcely + Trợ động từ + S + V',
      'Under no circumstances + Trợ động từ + S + V (Dù trong bất kỳ hoàn cảnh nào cũng không)',
      'Not only + Trợ động từ + S + V, but S also + V (Không những... mà còn...)',
      'No sooner + had + S + V3 + than + S + V2 (Vừa mới... thì...)'
    ],
    examples: [
      { en: 'Seldom have I encountered such an intellectually stimulating perspective.', vi: 'Hiếm khi nào tôi bắt gặp một góc nhìn kích thích trí tuệ sâu sắc đến như vậy.' },
      { en: 'Under no circumstances should sensitive personal data be disseminated publicly.', vi: 'Dưới bất kỳ hoàn cảnh nào, dữ liệu cá nhân nhạy cảm cũng không được phép phát tán công khai.' },
      { en: 'Not only did the policy curb carbon emissions, but it also stimulated economic innovation.', vi: 'Chính sách này không những cắt giảm lượng khí thải carbon mà còn thúc đẩy đổi mới kinh tế.' }
    ],
    commonMistakes: [
      {
        incorrect: 'Rarely I have seen such dedication.',
        correct: 'Rarely have I seen such dedication.',
        reasonVi: 'Khi "Rarely" đứng đầu câu để nhấn mạnh, bắt buộc phải đảo trợ động từ "have" lên trước chủ ngữ "I".',
        reasonEn: 'Initial restrictive adverbials require subject-auxiliary inversion.'
      }
    ],
    quizzes: [
      {
        id: 'q-c1-inv-1',
        difficulty: 'easy',
        questionEn: 'Complete the inverted sentence: "Never before ___ such an overwhelming consensus on climate action."',
        questionVi: 'Hoàn thành câu đảo ngữ: "Never before ___ such an overwhelming consensus on climate action."',
        options: ['has there been', 'there has been', 'is there', 'there was'],
        correctAnswer: 'has there been',
        explanationEn: '"Never before" requires inversion: auxiliary "has" + dummy subject "there" + participle "been".',
        explanationVi: '"Never before" đứng đầu câu bắt buộc đảo trợ động từ "has" lên trước chủ ngữ giả "there".'
      },
      {
        id: 'q-c1-inv-2',
        difficulty: 'medium',
        questionEn: 'Transform using "Not only": "The team finished the milestone ahead of schedule, and they also reduced overall project expenditure."',
        questionVi: 'Chuyển câu sang đảo ngữ với "Not only":',
        options: [
          'Not only did the team finish the milestone ahead of schedule, but they also reduced expenditure.',
          'Not only the team finished the milestone ahead of schedule, but they also reduced expenditure.',
          'Not only finished the team the milestone ahead of schedule, but they also reduced expenditure.',
          'Not only does the team finish the milestone ahead of schedule, but they also reduced expenditure.'
        ],
        correctAnswer: 'Not only did the team finish the milestone ahead of schedule, but they also reduced expenditure.',
        explanationEn: 'Past simple action requires auxiliary "did" + subject "the team" + base verb "finish".',
        explanationVi: 'Hành động quá khứ đơn cần mượn trợ động từ "did" đưa lên trước chủ ngữ "the team", động từ về nguyên thể "finish".'
      },
      {
        id: 'q-c1-inv-3',
        difficulty: 'hard',
        questionEn: 'Select the sentence with impeccable inversion after "Only when":',
        questionVi: 'Chọn câu đảo ngữ chính xác tuyệt đối sau "Only when":',
        options: [
          'Only when all empirical data had been analyzed did the researchers publish their findings.',
          'Only when all empirical data had been analyzed the researchers published their findings.',
          'Only when did all empirical data be analyzed the researchers published their findings.',
          'Only when all empirical data had been analyzed published the researchers their findings.'
        ],
        correctAnswer: 'Only when all empirical data had been analyzed did the researchers publish their findings.',
        explanationEn: 'With "Only when / Only after / Only if", the inversion takes place in the MAIN CLAUSE, not in the time clause.',
        explanationVi: 'Với cấu trúc "Only when / Only after / Only if", mệnh đề thời gian giữ nguyên, hiện tượng đảo ngữ diễn ra ở MỆNH ĐỀ CHÍNH ("did the researchers publish").'
      }
    ]
  },
  {
    id: 'c1-cleft-sentences',
    lessonCode: 'C1.02',
    titleEn: 'Cleft Sentences for Focus & Emphasis',
    titleVi: 'Câu Chẻ (Cleft Sentences) để Nhấn mạnh Trọng tâm',
    level: 'C1',
    category: 'Sentence Structure',
    moduleNameVi: 'Chương 1: Đảo ngữ & Cấu trúc Nhấn mạnh',
    moduleNameEn: 'Unit 1: Inversion & Cleft Sentences',
    durationMinutes: 12,
    xpReward: 70,
    formula: 'It is / was + Emphasized Element + that / who... | What + Clause + is / was + Focus',
    theoryEn: 'Cleft sentences divide a single proposition into two distinct sections to place laser focus on a specific piece of information (the agent, the cause, the time, or the action). It-clefts (It was X that...) and Wh-clefts (What X did was...) are fundamental tools in academic writing to eliminate ambiguity and build convincing rhetorical arguments.',
    theoryVi: 'Câu chẻ (Cleft Sentence) chia tách một câu đơn thành 2 mệnh đề riêng biệt nhằm chiếu ánh đèn trọng tâm vào một thành phần cụ thể (chủ thể, nguyên nhân, thời điểm, hoặc hành động). Câu chẻ "It is/was... that" và "What... is/was..." là kỹ thuật thượng thừa trong viết luận học thuật để lập luận sắc bén và loại bỏ sự mơ hồ.',
    keyTakeaways: [
      'It-cleft: It is / was + [Thành phần cần nhấn mạnh] + that + [Phần còn lại]',
      'Wh-cleft: What + S + V + is/was + [Thành phần cần nhấn mạnh]',
      'Nhấn mạnh hành động: What we must do is (to) accelerate renewable investments',
      'Tạo nhịp điệu và sức nặng thuyết phục cho đoạn văn IELTS Writing Task 2'
    ],
    examples: [
      { en: 'It was deliberate, structured practice that unlocked his English speaking fluency.', vi: 'Chính sự luyện tập có chủ đích và có phương pháp mới là thứ khai mở độ trôi chảy khi nói tiếng Anh của anh ấy.' },
      { en: 'What concerns environmental scientists most is the accelerating rate of polar ice melt.', vi: 'Điều làm các nhà khoa học môi trường lo ngại nhất chính là tốc độ tan băng vùng cực đang tăng nhanh.' },
      { en: 'It is not the lack of talent but the lack of consistency that hinders language learners.', vi: 'Chính sự thiếu kiên trì chứ không phải sự thiếu năng khiếu là thứ cản trở người học ngoại ngữ.' }
    ],
    commonMistakes: [
      {
        incorrect: 'It was in 2020 which the project commenced.',
        correct: 'It was in 2020 that the project commenced.',
        reasonVi: 'Trong cấu trúc câu chẻ It-cleft nhấn mạnh trạng ngữ thời gian, liên từ chuẩn mực là "that", không dùng "which".',
        reasonEn: 'In standard It-cleft constructions focusing on adverbials, "that" is obligatory; "which" is ungrammatical.'
      }
    ],
    quizzes: [
      {
        id: 'q-c1-cleft-1',
        difficulty: 'easy',
        questionEn: 'Transform for focus on "the lack of funding": "The lack of funding stalled the scientific expedition."',
        questionVi: 'Chuyển sang câu chẻ nhấn mạnh "the lack of funding":',
        options: [
          'It was the lack of funding that stalled the scientific expedition.',
          'It was the lack of funding which stalled the scientific expedition.',
          'What stalled the expedition was it lack of funding.',
          'The lack of funding it was that stalled the expedition.'
        ],
        correctAnswer: 'It was the lack of funding that stalled the scientific expedition.',
        explanationEn: 'The canonical It-cleft formula: It was + focus noun phrase + that + remainder.',
        explanationVi: 'Công thức câu chẻ chuẩn: It was + cụm danh từ trọng tâm + that + phần còn lại của câu.'
      },
      {
        id: 'q-c1-cleft-2',
        difficulty: 'medium',
        questionEn: 'Complete the Wh-cleft: "___ surprised the delegates was the unprecedented candor of the keynote speaker."',
        questionVi: 'Hoàn thành câu chẻ Wh-cleft: "___ surprised the delegates was the unprecedented candor of the keynote speaker."',
        options: ['What', 'That', 'Which', 'It'],
        correctAnswer: 'What',
        explanationEn: 'Wh-cleft uses nominal relative pronoun "What" meaning "the thing that".',
        explanationVi: 'Câu chẻ Wh-cleft mở đầu bằng đại từ quan hệ danh từ "What" mang nghĩa "điều mà...".'
      },
      {
        id: 'q-c1-cleft-3',
        difficulty: 'hard',
        questionEn: 'Select the all-cleft structure expressing exclusivity:',
        questionVi: 'Chọn cấu trúc câu chẻ với "All" diễn tả sự duy nhất:',
        options: [
          'All I am asking for is a fair evaluation of our methodological data.',
          'All that I am asking for it is a fair evaluation of data.',
          'It is all that I ask for a fair evaluation of data.',
          'What is all I ask is a fair evaluation of data.'
        ],
        correctAnswer: 'All I am asking for is a fair evaluation of our methodological data.',
        explanationEn: '"All (that) + clause + is + focus" cleanly emphasizes exclusivity (Tất cả những gì tôi mong muốn chỉ là...).',
        explanationVi: '"All I am asking for is..." là cấu trúc câu chẻ nhấn mạnh tính duy nhất rất thanh lịch trong diễn ngôn trang trọng.'
      }
    ]
  },
  {
    id: 'c1-participle-clauses',
    lessonCode: 'C1.03',
    titleEn: 'Reduced Relative & Participle Clauses',
    titleVi: 'Rút gọn Mệnh đề & Mệnh đề Phân từ',
    level: 'C1',
    category: 'Academic Writing',
    moduleNameVi: 'Chương 2: Văn phong Tinh gọn & Phân từ',
    moduleNameEn: 'Unit 2: Conciseness & Participles',
    durationMinutes: 13,
    xpReward: 70,
    formula: 'Active: V-ing (Present Participle) | Passive: V3/ed (Past Participle) | Completed earlier: Having + V3 (Perfect Participle)',
    theoryEn: 'Participle clauses provide an economical, highly sophisticated mechanism to pack dense information into concise academic prose. Present participles (V-ing) replace active relative clauses. Past participles (V3) replace passive relative clauses. Perfect participles (Having + V3) emphasize that an action concluded prior to the main clause event.',
    theoryVi: 'Mệnh đề phân từ là kỹ thuật nén thông tin bậc thầy trong văn phong học thuật, giúp câu văn gọn gàng, súc tích và mạch lạc. V-ing thay thế cho mệnh đề chủ động. V3/ed thay thế cho mệnh đề bị động. Having + V3 nhấn mạnh hành động đã hoàn tất trọn vẹn trước khi hành động ở mệnh đề chính diễn ra.',
    keyTakeaways: [
      'Chủ động: The woman who speaks -> The woman speaking',
      'Bị động: The article which was written -> The article written',
      'Xong trước: Having finished his doctoral thesis, he took a month off.',
      'Cảnh báo lỗi Dangling Modifier: Chủ ngữ của mệnh đề phân từ phải trùng với chủ ngữ mệnh đề chính'
    ],
    examples: [
      { en: 'Having analyzed over ten thousand survey responses, the researchers reached a definitive conclusion.', vi: 'Sau khi đã phân tích hơn 10.000 phản hồi khảo sát, các nhà nghiên cứu đã đi đến một kết luận dứt khoát.' },
      { en: 'The architectural framework implemented in this software ensures extreme scalability.', vi: 'Khung kiến trúc được triển khai trong phần mềm này đảm bảo khả năng mở rộng vượt trội.' },
      { en: 'Operating under severe resource constraints, the startup still delivered exceptional performance.', vi: 'Hoạt động dưới những hạn chế ngặt nghèo về nguồn lực, công ty khởi nghiệp vẫn mang lại hiệu suất xuất sắc.' }
    ],
    commonMistakes: [
      {
        incorrect: 'Walking down the boulevard, the monumental cathedral came into view.',
        correct: 'Walking down the boulevard, we saw the monumental cathedral come into view.',
        reasonVi: 'Lỗi "Dangling Modifier" (Bổ ngữ treo lơ lửng): Tòa nhà thánh đường không thể tự đi bộ trên đại lộ; chủ ngữ mệnh đề chính phải là con người ("we").',
        reasonEn: 'Dangling modifier: The cathedral cannot walk. The subject of the main clause must perform the participle action.'
      }
    ],
    quizzes: [
      {
        id: 'q-c1-part-1',
        difficulty: 'easy',
        questionEn: 'Reduce the relative clause: "All manuscripts that are submitted after midnight will be rejected."',
        questionVi: 'Rút gọn mệnh đề quan hệ: "All manuscripts that are submitted after midnight will be rejected."',
        options: [
          'All manuscripts submitted after midnight will be rejected.',
          'All manuscripts submitting after midnight will be rejected.',
          'All manuscripts being submitted after midnight will be rejected.',
          'All manuscripts having submitted after midnight will be rejected.'
        ],
        correctAnswer: 'All manuscripts submitted after midnight will be rejected.',
        explanationEn: 'Passive relative clause "that are submitted" reduces directly to past participle "submitted".',
        explanationVi: 'Mệnh đề quan hệ bị động "that are submitted" rút gọn thành quá khứ phân từ "submitted".'
      },
      {
        id: 'q-c1-part-2',
        difficulty: 'medium',
        questionEn: 'Choose the sentence that correctly employs a Perfect Participle:',
        questionVi: 'Chọn câu sử dụng Phân từ Hoàn thành (Perfect Participle) chính xác:',
        options: [
          'Having completed the comprehensive review, the auditor signed the financial statement.',
          'Completing the comprehensive review, the auditor had signed the financial statement.',
          'Having being completed the review, the auditor signed the financial statement.',
          'Have completed the review, the auditor signed the statement.'
        ],
        correctAnswer: 'Having completed the comprehensive review, the auditor signed the financial statement.',
        explanationEn: '"Having completed" clearly demarcates that the review concluded before the signature took place.',
        explanationVi: '"Having completed" thể hiện rõ ràng việc rà soát đã xong xuôi hoàn toàn trước khi kiểm toán viên ký xác nhận.'
      },
      {
        id: 'q-c1-part-3',
        difficulty: 'hard',
        questionEn: 'Identify the sentence that is FREE of a dangling modifier error:',
        questionVi: 'Chọn câu KHÔNG mắc lỗi phân từ treo lơ lửng (Dangling Modifier):',
        options: [
          'Exhausted by the long flight, Dr. Miller postponed the press conference until morning.',
          'Exhausted by the long flight, the press conference was postponed until morning by Dr. Miller.',
          'Exhausted by the long flight, the hotel room was booked immediately by Dr. Miller.',
          'Exhausted by the long flight, his bed seemed extraordinarily comfortable.'
        ],
        correctAnswer: 'Exhausted by the long flight, Dr. Miller postponed the press conference until morning.',
        explanationEn: 'Dr. Miller is the person who was exhausted, aligning perfectly with the subject of the main clause.',
        explanationVi: 'Tiến sĩ Miller chính là người bị kiệt sức, sự hòa hợp giữa mệnh đề phân từ và chủ ngữ chính xác 100%.'
      }
    ]
  },
  {
    id: 'c1-subjunctive-mood',
    lessonCode: 'C1.04',
    titleEn: 'The Subjunctive Mood in Formal English',
    titleVi: 'Thể Giả định (Subjunctive Mood) trong Văn phong Trang trọng',
    level: 'C1',
    category: 'Academic Writing',
    moduleNameVi: 'Chương 2: Văn phong Tinh gọn & Phân từ',
    moduleNameEn: 'Unit 2: Conciseness & Participles',
    durationMinutes: 11,
    xpReward: 70,
    formula: 'Demand / Recommend / Insist / Vital / Imperative + that + Subject + V(bare infinitive)',
    theoryEn: 'The present subjunctive is used in formal, academic, and administrative English to express urgency, recommendation, requirement, or necessity. The distinctive grammatical trait of the mandative subjunctive is that the verb in the that-clause remains strictly in its bare infinitive form (be, go, submit) regardless of the subject\\'s person or tense.',
    theoryVi: 'Thể giả định được sử dụng trong văn phong học thuật và hành chính trang trọng khi đưa ra yêu cầu, khuyến nghị, tính cấp thiết hoặc mệnh lệnh. Đặc điểm nhận diện cốt lõi: Động từ trong mệnh đề "that" luôn luôn giữ ở dạng NGUYÊN MẪU KHÔNG TO (bare infinitive: be, submit, attend...), bất kể chủ ngữ là ngôi thứ ba số ít hay câu đang ở thì quá khứ.',
    keyTakeaways: [
      'Động từ: recommend, demand, insist, propose, suggest + that + S + V(bare)',
      'Tính từ: essential, vital, imperative, crucial + that + S + V(bare)',
      'Với to be: It is crucial that he BE informed immediately (không dùng is/was)',
      'Phủ định: that + S + NOT + V(bare) (không mượn don\\'t / doesn\\'t)'
    ],
    examples: [
      { en: 'It is imperative that every learner be given individualized feedback.', vi: 'Điều tối quan trọng là mỗi học viên phải được nhận phản hồi mang tính cá nhân hóa.' },
      { en: 'The committee recommended that the proposal not be adopted without revision.', vi: 'Ủy ban đã khuyến nghị rằng đề xuất này không nên được thông qua nếu chưa chỉnh sửa.' },
      { en: 'She insisted that he submit the revised draft prior to the board meeting.', vi: 'Cô ấy khăng khăng yêu cầu anh ta phải nộp bản thảo đã sửa trước cuộc họp hội đồng.' }
    ],
    commonMistakes: [
      {
        incorrect: 'The professor demanded that he submits his paper on time.',
        correct: 'The professor demanded that he submit his paper on time.',
        reasonVi: 'Sau động từ giả định "demanded that", động từ phải ở dạng nguyên mẫu "submit", không thêm -s dù chủ ngữ là "he".',
        reasonEn: 'In mandative subjunctive, the verb in the that-clause takes bare infinitive form ("submit").'
      }
    ],
    quizzes: [
      {
        id: 'q-c1-sub-1',
        difficulty: 'easy',
        questionEn: 'Complete with correct subjunctive form: "It is crucial that she ___ present at the hearing."',
        questionVi: 'Chọn dạng giả định đúng: "It is crucial that she ___ present at the hearing."',
        options: ['be', 'is', 'was', 'should be being'],
        correctAnswer: 'be',
        explanationEn: 'The subjunctive mood requires the bare infinitive "be" with the adjective "crucial".',
        explanationVi: 'Sau tính từ "crucial that", động từ to be bắt buộc ở dạng nguyên mẫu "be".'
      },
      {
        id: 'q-c1-sub-2',
        difficulty: 'medium',
        questionEn: 'Choose the correct negative subjunctive sentence:',
        questionVi: 'Chọn câu giả định phủ định chính xác:',
        options: [
          'The doctor recommended that he not consume excessive caffeine.',
          'The doctor recommended that he doesn\\'t consume excessive caffeine.',
          'The doctor recommended that he not to consume excessive caffeine.',
          'The doctor recommended that he didn\\'t consume excessive caffeine.'
        ],
        correctAnswer: 'The doctor recommended that he not consume excessive caffeine.',
        explanationEn: 'Subjunctive negation simply places "not" directly before the bare infinitive without auxiliary "do".',
        explanationVi: 'Phủ định trong thể giả định chỉ cần đặt "not" ngay trước động từ nguyên thể ("not consume").'
      },
      {
        id: 'q-c1-sub-3',
        difficulty: 'hard',
        questionEn: 'Which sentence exemplifies formal mandative subjunctive in past narration?',
        questionVi: 'Câu nào thể hiện đúng thể giả định trong lời kể quá khứ:',
        options: [
          'The board of directors insisted that the chief executive officer step down immediately.',
          'The board of directors insisted that the chief executive officer stepped down immediately.',
          'The board of directors insisted that the chief executive officer steps down immediately.',
          'The board of directors insisted that the chief executive officer had stepped down immediately.'
        ],
        correctAnswer: 'The board of directors insisted that the chief executive officer step down immediately.',
        explanationEn: 'Even though the main verb "insisted" is past tense, the subjunctive verb remains bare infinitive "step down".',
        explanationVi: 'Mặc dù "insisted" ở quá khứ, động từ trong mệnh đề giả định bắt buộc giữ nguyên thể "step down".'
      }
    ]
  },

  // ========================================================
  // LEVEL C2: THÀNH THẠO BẬC THẦY (PROFICIENCY - IELTS 8.5 - 9.0)
  // ========================================================
  {
    id: 'c2-conditional-inversion',
    lessonCode: 'C2.01',
    titleEn: 'Conditional Inversion without "If" (Had / Were / Should)',
    titleVi: 'Đảo ngữ Điều kiện Lược bỏ "If" (Had / Were / Should)',
    level: 'C2',
    category: 'Clauses & Inversion',
    moduleNameVi: 'Chương 1: Bậc thầy Ngữ pháp Tu từ',
    moduleNameEn: 'Unit 1: Mastery of Rhetorical Syntax',
    durationMinutes: 14,
    xpReward: 85,
    formula: 'Type 1: Should S + V(bare) | Type 2: Were S (to + V) | Type 3: Had S + V3/ed',
    theoryEn: 'In high-level literary and diplomatic English, conditional sentences frequently omit the conjunction "if" altogether by inverting the operator to sentence-initial position. "Should you require assistance" replaces "If you should require assistance"; "Were she to accept" replaces "If she accepted"; "Had we known" replaces "If we had known".',
    theoryVi: 'Trong văn phong ngoại giao và học thuật đỉnh cao (IELTS 8.5 - 9.0), liên từ "if" thường được lược bỏ hoàn toàn bằng cách đảo các trợ động từ Had, Were, Should lên đầu câu. Kỹ thuật này nâng tầm toàn bộ bài luận, tạo nên ngữ điệu sắc sảo, tự tin và uyên bác.',
    keyTakeaways: [
      'Loại 1: Should you have any inquiries, do not hesitate to contact us.',
      'Loại 2: Were the government to implement this policy, economic stability would ensue.',
      'Loại 3: Had the warning signs been heed earlier, the catastrophe could have been averted.',
      'Phủ định: Had S NOT + V3 (không viết tắt Hadn\\'t)'
    ],
    examples: [
      { en: 'Had the regulatory framework been enforced strictly, the banking collapse would have been mitigated.', vi: 'Nếu khung pháp lý được thực thi nghiêm ngặt, sự sụp đổ của hệ thống ngân hàng đã được giảm nhẹ.' },
      { en: 'Were the global community to unify its initiatives, the climate crisis could be halted.', vi: 'Nếu cộng đồng quốc tế thống nhất các sáng kiến của mình, cuộc khủng hoảng khí hậu đã có thể bị ngăn chặn.' },
      { en: 'Should you encounter any discrepancy in the audit log, notify senior management immediately.', vi: 'Nếu bạn phát hiện bất kỳ sự bất nhất nào trong nhật ký kiểm toán, hãy thông báo cho ban quản lý cấp cao ngay.' }
    ],
    commonMistakes: [
      {
        incorrect: 'Hadn\\'t we intervened in time, the project would have failed.',
        correct: 'Had we not intervened in time, the project would have failed.',
        reasonVi: 'Trong đảo ngữ câu điều kiện loại 3 phủ định, tuyệt đối không viết tắt "Hadn\\'t", phải viết tách "Had we not".',
        reasonEn: 'Inverted conditionals never allow contraction in the negative; use "Had we not", not "Hadn\\'t we".'
      }
    ],
    quizzes: [
      {
        id: 'q-c2-cinv-1',
        difficulty: 'easy',
        questionEn: 'Invert: "If you need further clarification, please reach out to our support team."',
        questionVi: 'Đảo ngữ câu điều kiện lược bỏ "If":',
        options: [
          'Should you need further clarification, please reach out to our support team.',
          'Were you need further clarification, please reach out to our support team.',
          'Had you needed further clarification, please reach out to our support team.',
          'Do you need further clarification, please reach out to our support team.'
        ],
        correctAnswer: 'Should you need further clarification, please reach out to our support team.',
        explanationEn: 'First conditional inversion with polite directive uses initial "Should + subject + bare infinitive".',
        explanationVi: 'Đảo ngữ điều kiện loại 1 mang sắc thái lịch thiệp dùng "Should + S + V-nguyên thể".'
      },
      {
        id: 'q-c2-cinv-2',
        difficulty: 'medium',
        questionEn: 'Invert this Third Conditional negative: "If they had not provided emergency liquidity, the firm would have folded."',
        questionVi: 'Đảo ngữ phủ định câu điều kiện loại 3:',
        options: [
          'Had they not provided emergency liquidity, the firm would have folded.',
          'Hadn\\'t they provided emergency liquidity, the firm would have folded.',
          'Were they not provided emergency liquidity, the firm would have folded.',
          'Did they not have provided emergency liquidity, the firm would have folded.'
        ],
        correctAnswer: 'Had they not provided emergency liquidity, the firm would have folded.',
        explanationEn: 'Inverted third conditional negative must remain uncontracted: "Had they not provided...".',
        explanationVi: 'Đảo ngữ điều kiện loại 3 phủ định bắt buộc giữ dạng không viết tắt: "Had they not provided...".'
      },
      {
        id: 'q-c2-cinv-3',
        difficulty: 'hard',
        questionEn: 'Select the inverted hypothetical involving future improbability:',
        questionVi: 'Chọn câu đảo ngữ giả định tình huống tương lai gần như khó xảy ra:',
        options: [
          'Were the experimental prototype to malfunction, redundant backup systems would activate.',
          'Had the experimental prototype malfunctioned, backup systems would have activated.',
          'Should the experimental prototype malfunctioned, backup systems activate.',
          'Was the experimental prototype to malfunction, backup systems would activate.'
        ],
        correctAnswer: 'Were the experimental prototype to malfunction, redundant backup systems would activate.',
        explanationEn: '"Were + Subject + to-infinitive" elegantly expresses hypothetical future events with low likelihood.',
        explanationVi: '"Were + S + to-V" là cấu trúc đảo ngữ bậc thầy diễn tả một tình huống giả định khó xảy ra trong tương lai.'
      }
    ]
  },
  {
    id: 'c2-nominalization-hedging',
    lessonCode: 'C2.02',
    titleEn: 'Nominalization & Academic Hedging',
    titleVi: 'Danh từ hóa (Nominalization) & Ngôn ngữ Thận trọng (Hedging)',
    level: 'C2',
    category: 'Academic Writing',
    moduleNameVi: 'Chương 2: Diễn ngôn Học thuật Đỉnh cao',
    moduleNameEn: 'Unit 2: Academic Discourse & Hedging',
    durationMinutes: 15,
    xpReward: 90,
    formula: 'Verb/Adj -> Abstract Noun (Dense Information) + Hedging Modifiers (tends to, appears to, plausibly, arguably)',
    theoryEn: 'Nominalization (converting verbs and adjectives into abstract nouns) transforms casual discourse into high-density academic authority. Hedging is the linguistic technique of softening categorical claims to avoid dogmatism and reflect scientific prudence. Band 9.0 IELTS candidates combine both to craft nuanced, unassailable academic arguments.',
    theoryVi: 'Danh từ hóa (Nominalization) biến động từ và tính từ thành các cụm danh từ trừu tượng, gia tăng mật độ thông tin và độ khách quan của văn bản. Hedging (ngôn ngữ thận trọng) là kỹ thuật làm mềm các nhận định tuyệt đối bằng các từ như "tends to", "arguably", "plausibly" để tránh võ đoán. Kết hợp cả hai là bí quyết đạt điểm 9.0 IELTS Writing Task 2.',
    keyTakeaways: [
      'Casual: "Because the climate is warming rapidly..." -> Academic: "Rapid climate warming has prompted..."',
      'Casual: "This proves that..." -> Academic Hedged: "This evidence strongly suggests that..."',
      'Động từ Hedging: tend to, appear to, indicate, suggest, imply',
      'Trạng từ Hedging: arguably, substantially, conceivably, plausibly'
    ],
    examples: [
      { en: 'The proliferation of algorithmic decision-making appears to exacerbate socioeconomic stratification.', vi: 'Sự gia tăng nhanh chóng của quá trình ra quyết định bằng thuật toán dường như đang làm trầm trọng thêm sự phân tầng kinh tế xã hội.' },
      { en: 'Empirical data arguably indicates a discernible shift in consumer purchasing habits.', vi: 'Dữ liệu thực nghiệm có thể cho thấy một sự chuyển dịch rõ rệt trong thói quen mua sắm của người tiêu dùng.' },
      { en: 'The implementation of stricter fiscal policies tends to moderate inflationary pressures.', vi: 'Việc thực thi các chính sách tài khóa thắt chặt hơn có xu hướng làm dịu bớt các áp lực lạm phát.' }
    ],
    commonMistakes: [
      {
        incorrect: 'This study completely proves that social media destroys human attention spans entirely.',
        correct: 'This study strongly suggests that excessive social media consumption may diminish attention spans.',
        reasonVi: 'Trong văn phong học thuật đỉnh cao, tuyên bố tuyệt đối mang tính cực đoan ("completely proves", "destroys entirely") bị coi là thiếu cẩn trọng khoa học; bắt buộc phải dùng kỹ thuật Hedging ("strongly suggests", "may diminish").',
        reasonEn: 'Categorical overstatements without hedging damage academic credibility; use cautious modals and verbs.'
      }
    ],
    quizzes: [
      {
        id: 'q-c2-nom-1',
        difficulty: 'easy',
        questionEn: 'Transform using nominalization: "Because cities are expanding rapidly, farmland is declining."',
        questionVi: 'Chuyển sang dạng danh từ hóa học thuật (Nominalization):',
        options: [
          'Rapid urban expansion has precipitated a decline in arable farmland.',
          'Cities are expanding rapidly which causes farmland to decline.',
          'Because of rapid expanding cities, farmland is declining.',
          'Urban expands rapidly so farmland declines.'
        ],
        correctAnswer: 'Rapid urban expansion has precipitated a decline in arable farmland.',
        explanationEn: 'Verbal actions "cities expand rapidly" and "farmland declines" are nominalized into "Rapid urban expansion" and "a decline in arable farmland".',
        explanationVi: 'Hành động động từ được chuyển thành các cụm danh từ học thuật ("Rapid urban expansion", "a decline in arable farmland").'
      },
      {
        id: 'q-c2-nom-2',
        difficulty: 'medium',
        questionEn: 'Identify the sentence with appropriate academic hedging:',
        questionVi: 'Chọn câu thể hiện ngôn ngữ học thuật thận trọng (Hedging) chuẩn mực:',
        options: [
          'The findings appear to indicate a plausible correlation between early literacy and cognitive resilience.',
          'The findings definitively prove that early literacy causes cognitive resilience 100%.',
          'Early literacy always results in cognitive resilience without exception.',
          'Nobody can deny that early literacy is the only factor in cognitive resilience.'
        ],
        correctAnswer: 'The findings appear to indicate a plausible correlation between early literacy and cognitive resilience.',
        explanationEn: '"appear to indicate" and "plausible correlation" reflect authentic academic hedging.',
        explanationVi: '"appear to indicate" (dường như chỉ ra) và "plausible correlation" (mối tương quan hợp lý) thể hiện đúng chuẩn mực học thuật quốc tế.'
      },
      {
        id: 'q-c2-nom-3',
        difficulty: 'hard',
        questionEn: 'Which revision exhibits both elegant nominalization and refined hedging?',
        questionVi: 'Câu nào kết hợp hoàn hảo cả kỹ thuật Danh từ hóa và Ngôn ngữ thận trọng:',
        options: [
          'The implementation of algorithmic oversight tends to alleviate regulatory bottlenecks.',
          'We implement algorithmic oversight and it will fix all bottlenecks.',
          'Implementing algorithmic oversight certainly destroys all bottlenecks completely.',
          'The algorithmic oversight implementation will definitely solve every problem.'
        ],
        correctAnswer: 'The implementation of algorithmic oversight tends to alleviate regulatory bottlenecks.',
        explanationEn: 'Subject is nominalized ("The implementation of... oversight"), verb is hedged ("tends to alleviate"), avoiding absolute claims.',
        explanationVi: 'Chủ ngữ danh từ hóa trang nhã ("The implementation...") kết hợp động từ thận trọng ("tends to alleviate"), đạt chuẩn Band 9.0 IELTS.'
      }
    ]
  }
];
`;

fs.writeFileSync(path.join(__dirname, '../src/data/cefrRoadmap.ts'), roadmapCode, 'utf8');
console.log('Successfully generated comprehensive cefrRoadmap.ts with 20+ lessons!');

