import { IeltsTopic, FlashcardWord } from '../types';

export const IELTS_TOPICS: IeltsTopic[] = [
  {
    id: 'topic-environment',
    nameEn: 'Environment & Climate Change',
    nameVi: 'Môi trường & Biến đổi Khí hậu',
    iconName: 'Globe',
    cardCount: 16,
    colorGradient: 'from-emerald-500 to-teal-600',
    descriptionVi: 'Từ vựng học thuật trọng điểm về hiệu ứng nhà kính, đa dạng sinh học và phát triển bền vững.',
    descriptionEn: 'Essential academic vocabulary covering greenhouse effect, biodiversity and sustainability.'
  },
  {
    id: 'topic-technology',
    nameEn: 'Technology & Artificial Intelligence',
    nameVi: 'Công nghệ & Kỷ nguyên AI',
    iconName: 'Cpu',
    cardCount: 18,
    colorGradient: 'from-indigo-500 to-violet-600',
    descriptionVi: 'Các thuật ngữ về tự động hóa, thuật toán AI, đạo đức công nghệ và chuyển đổi số.',
    descriptionEn: 'Core terminology on automation, AI algorithms, tech ethics and the digital era.'
  },
  {
    id: 'topic-education',
    nameEn: 'Education & Academic Life',
    nameVi: 'Giáo dục & Đời sống Học đường',
    iconName: 'GraduationCap',
    cardCount: 20,
    colorGradient: 'from-blue-500 to-indigo-600',
    descriptionVi: 'Từ vựng về phương pháp sư phạm, giáo dục từ xa, tư duy phản biện và bình đẳng học tập.',
    descriptionEn: 'Pedagogy, distance learning, critical thinking and educational equality.'
  },
  {
    id: 'topic-society',
    nameEn: 'Society, Culture & Urbanization',
    nameVi: 'Xã hội, Bản sắc & Đô thị hóa',
    iconName: 'Users',
    cardCount: 16,
    colorGradient: 'from-violet-500 to-purple-600',
    descriptionVi: 'Phân tích các hiện tượng xã hội, di cư, bảo tồn bản sắc và cơ sở hạ tầng đô thị.',
    descriptionEn: 'Social phenomena, migration, cultural preservation and urban infrastructure.'
  },
  {
    id: 'topic-health',
    nameEn: 'Health, Medicine & Well-being',
    nameVi: 'Y học, Sức khỏe & Thể chất',
    iconName: 'HeartPulse',
    cardCount: 15,
    colorGradient: 'from-rose-500 to-pink-600',
    descriptionVi: 'Hệ thống y tế công cộng, bệnh mạn tính, dinh dưỡng và sức khỏe tâm thần.',
    descriptionEn: 'Public healthcare systems, chronic ailments, nutrition and mental well-being.'
  },
  {
    id: 'topic-economy',
    nameEn: 'Economy, Business & Globalization',
    nameVi: 'Kinh tế, Khởi nghiệp & Toàn cầu hóa',
    iconName: 'TrendingUp',
    cardCount: 17,
    colorGradient: 'from-amber-500 to-orange-600',
    descriptionVi: 'Thị trường tài chính, lạm phát, thương mại quốc tế và chuỗi cung ứng toàn cầu.',
    descriptionEn: 'Financial markets, inflation, cross-border trade and global supply chains.'
  }
];

export const TOPIC_VOCABULARY: FlashcardWord[] = [
  // Environment
  {
    id: 'voc-env-1',
    word: 'biodiversity',
    phonetic: '/ˌbaɪəʊdaɪˈvɜːsəti/',
    partOfSpeech: 'noun',
    level: 'B2',
    topicId: 'topic-environment',
    definitionEn: 'The variety of plant and animal life in the world or in a particular habitat.',
    definitionVi: 'Sự đa dạng sinh học của các loài động thực vật trong tự nhiên.',
    collocations: ['conserve biodiversity', 'threat to biodiversity', 'biodiversity loss'],
    exampleEn: 'The rapid deforestation in the Amazon poses a catastrophic threat to global biodiversity.',
    exampleVi: 'Nạn phá rừng nhanh chóng ở vùng Amazon gây ra mối đe dọa thảm khốc đối với đa dạng sinh học toàn cầu.'
  },
  {
    id: 'voc-env-2',
    word: 'sustainability',
    phonetic: '/səˌsteɪnəˈbɪləti/',
    partOfSpeech: 'noun',
    level: 'B2',
    topicId: 'topic-environment',
    definitionEn: 'The ability to be maintained at a certain rate or level without depleting natural resources.',
    definitionVi: 'Tính bền vững; khả năng duy trì lâu dài mà không làm cạn kiệt tài nguyên thiên nhiên.',
    collocations: ['environmental sustainability', 'long-term sustainability', 'promote sustainability'],
    exampleEn: 'Modern urban planners must prioritize ecological sustainability over short-term economic gains.',
    exampleVi: 'Các nhà quy hoạch đô thị hiện đại phải ưu tiên tính bền vững sinh thái hơn là lợi ích kinh tế ngắn hạn.'
  },
  {
    id: 'voc-env-3',
    word: 'ubiquitous',
    phonetic: '/juːˈbɪkwɪtəs/',
    partOfSpeech: 'adjective',
    level: 'C1',
    topicId: 'topic-environment',
    definitionEn: 'Present, appearing, or found everywhere simultaneously.',
    definitionVi: 'Phổ biến khắp nơi; có mặt ở mọi nơi cùng một lúc.',
    collocations: ['ubiquitous presence', 'become ubiquitous', 'ubiquitous plastic pollutants'],
    exampleEn: 'Microplastics have unfortunately become ubiquitous across marine ecosystems globally.',
    exampleVi: 'Vi nhựa đáng tiếc đã trở nên phổ biến khắp các hệ sinh thái biển trên toàn cầu.'
  },
  {
    id: 'voc-env-4',
    word: 'mitigate',
    phonetic: '/ˈmɪtɪɡeɪt/',
    partOfSpeech: 'verb',
    level: 'C1',
    topicId: 'topic-environment',
    definitionEn: 'To make something bad less severe, serious, or painful.',
    definitionVi: 'Làm giảm nhẹ, xoa dịu hoặc hạn chế tác động tiêu cực của một vấn đề.',
    collocations: ['mitigate climate change', 'mitigate the risks', 'mitigate negative impacts'],
    exampleEn: 'Governments must implement renewable energy transitions to mitigate the perils of climate change.',
    exampleVi: 'Các chính phủ cần thực thi chuyển đổi năng lượng tái tạo nhằm giảm nhẹ các hiểm họa biến đổi khí hậu.'
  },

  // Technology
  {
    id: 'voc-tech-1',
    word: 'algorithm',
    phonetic: '/ˈælɡərɪðəm/',
    partOfSpeech: 'noun',
    level: 'B2',
    topicId: 'topic-technology',
    definitionEn: 'A process or set of rules to be followed in calculations or problem-solving operations, especially by a computer.',
    definitionVi: 'Thuật toán; quy trình các bước logic để giải quyết bài toán trên máy tính.',
    collocations: ['sophisticated algorithm', 'search algorithm', 'algorithmic bias'],
    exampleEn: 'Recommendation algorithms analyze learner behavior to personalize grammar paths.',
    exampleVi: 'Các thuật toán đề xuất phân tích hành vi người học để cá nhân hóa lộ trình ngữ pháp.'
  },
  {
    id: 'voc-tech-2',
    word: 'unprecedented',
    phonetic: '/ʌnˈpresɪdentɪd/',
    partOfSpeech: 'adjective',
    level: 'C1',
    topicId: 'topic-technology',
    definitionEn: 'Never done or known before; completely novel.',
    definitionVi: 'Chưa từng có tiền lệ; hoàn toàn mới mẻ chưa từng thấy trong lịch sử.',
    collocations: ['unprecedented growth', 'on an unprecedented scale', 'unprecedented breakthrough'],
    exampleEn: 'Generative AI models are evolving at an unprecedented velocity.',
    exampleVi: 'Các mô hình AI tạo sinh đang phát triển với vận tốc chưa từng có tiền lệ.'
  },
  {
    id: 'voc-tech-3',
    word: 'authenticate',
    phonetic: '/ɔːˈθentɪkeɪt/',
    partOfSpeech: 'verb',
    level: 'B2',
    topicId: 'topic-technology',
    definitionEn: 'To prove or show something to be true, genuine, or valid.',
    definitionVi: 'Xác thực, chứng thực tính chân thực hoặc danh tính.',
    collocations: ['biometric authentication', 'authenticate identity', 'safely authenticate'],
    exampleEn: 'Modern language learning platforms authenticate user profiles to synchronize cross-device progress.',
    exampleVi: 'Nền tảng học ngôn ngữ hiện đại xác thực hồ sơ để đồng bộ tiến độ trên nhiều thiết bị.'
  },

  // Education
  {
    id: 'voc-edu-1',
    word: 'pedagogy',
    phonetic: '/ˈpedəɡɒdʒi/',
    partOfSpeech: 'noun',
    level: 'C1',
    topicId: 'topic-education',
    definitionEn: 'The method and practice of teaching, especially as an academic subject or theoretical concept.',
    definitionVi: 'Khoa học sư phạm; phương pháp giảng dạy mang tính học thuật.',
    collocations: ['innovative pedagogy', 'digital pedagogy', 'pedagogical approach'],
    exampleEn: 'Gamified pedagogy encourages active recall and sustains long-term motivation in students.',
    exampleVi: 'Phương pháp sư phạm trò chơi hóa kích thích khả năng chủ động ghi nhớ và duy trì động lực lâu dài.'
  },
  {
    id: 'voc-edu-2',
    word: 'meticulous',
    phonetic: '/məˈtɪkjələs/',
    partOfSpeech: 'adjective',
    level: 'C1',
    topicId: 'topic-education',
    definitionEn: 'Showing great attention to detail; very careful and precise.',
    definitionVi: 'Tỉ mỉ, cẩn trọng đến từng chi tiết nhỏ nhất.',
    collocations: ['meticulous preparation', 'meticulous attention to detail', 'meticulous research'],
    exampleEn: 'Acquiring an 8.0 IELTS score demands meticulous daily vocabulary review and deliberate practice.',
    exampleVi: 'Đạt điểm IELTS 8.0 đòi hỏi sự ôn tập từ vựng tỉ mỉ mỗi ngày và thực hành có chủ đích.'
  },
  {
    id: 'voc-edu-3',
    word: 'proficiency',
    phonetic: '/prəˈfɪʃnsi/',
    partOfSpeech: 'noun',
    level: 'B2',
    topicId: 'topic-education',
    definitionEn: 'A high degree of competence or skill; expertise.',
    definitionVi: 'Sự thông thạo, năng lực thành thục một kỹ năng hay ngôn ngữ.',
    collocations: ['language proficiency', 'reach high proficiency', 'demonstrate proficiency'],
    exampleEn: 'Consistent conversational simulation rapidly elevates speaking proficiency.',
    exampleVi: 'Việc kiên trì mô phỏng hội thoại giúp nâng cao nhanh chóng năng lực giao tiếp thực tế.'
  },

  // Society
  {
    id: 'voc-soc-1',
    word: 'demographic',
    phonetic: '/ˌdeməˈɡræfɪk/',
    partOfSpeech: 'noun',
    level: 'B2',
    topicId: 'topic-society',
    definitionEn: 'A particular sector of a population, especially relating to age, income, or background.',
    definitionVi: 'Nhóm nhân khẩu học; nhóm dân số theo độ tuổi, thu nhập hoặc đặc điểm xã hội.',
    collocations: ['target demographic', 'demographic shift', 'demographic change'],
    exampleEn: 'Young professionals comprise the primary demographic embracing AI language mentors.',
    exampleVi: 'Những người trẻ đi làm chiếm tỷ trọng nhân khẩu học chính đón nhận trợ lý học ngôn ngữ AI.'
  },
  {
    id: 'voc-soc-2',
    word: 'cohesion',
    phonetic: '/kəʊˈhiːʒn/',
    partOfSpeech: 'noun',
    level: 'C1',
    topicId: 'topic-society',
    definitionEn: 'The action or state of cohering or sticking together; unity.',
    definitionVi: 'Sự gắn kết, cố kết xã hội hoặc sự liền mạch logic trong diễn ngôn.',
    collocations: ['social cohesion', 'lexical cohesion', 'strengthen community cohesion'],
    exampleEn: 'Multilingual fluency fosters intercultural understanding and social cohesion.',
    exampleVi: 'Sự thành thạo đa ngôn ngữ thúc đẩy sự hiểu biết liên văn hóa và gắn kết xã hội.'
  },

  // Health
  {
    id: 'voc-health-1',
    word: 'sedentary',
    phonetic: '/ˈsedntri/',
    partOfSpeech: 'adjective',
    level: 'B2',
    topicId: 'topic-health',
    definitionEn: 'Tending to spend much time seated; somewhat inactive.',
    definitionVi: 'Ít vận động, ngồi nhiều một chỗ.',
    collocations: ['sedentary lifestyle', 'sedentary occupation', 'remain sedentary'],
    exampleEn: 'A sedentary lifestyle is one of the leading contributors to cardiovascular complications.',
    exampleVi: 'Lối sống ít vận động là một trong những nguyên nhân hàng đầu dẫn đến các biến chứng tim mạch.'
  },
  {
    id: 'voc-health-2',
    word: 'resilience',
    phonetic: '/rɪˈzɪliəns/',
    partOfSpeech: 'noun',
    level: 'B2',
    topicId: 'topic-health',
    definitionEn: 'The capacity to withstand or recover quickly from difficulties; toughness.',
    definitionVi: 'Khả năng phục hồi, sự kiên cường vượt qua khó khăn thử thách.',
    collocations: ['psychological resilience', 'build resilience', 'emotional resilience'],
    exampleEn: 'Language acquisition cultivates mental resilience and cognitive flexibility.',
    exampleVi: 'Quá trình tiếp thu ngôn ngữ giúp trau dồi sự bền bỉ tinh thần và tính linh hoạt trong nhận thức.'
  },

  // Economy
  {
    id: 'voc-econ-1',
    word: 'fiscal',
    phonetic: '/ˈfɪskl/',
    partOfSpeech: 'adjective',
    level: 'B2',
    topicId: 'topic-economy',
    definitionEn: 'Relating to government revenue, especially taxes.',
    definitionVi: 'Thuộc về tài chính công, ngân sách và chính sách thuế của chính phủ.',
    collocations: ['fiscal policy', 'fiscal year', 'fiscal deficit'],
    exampleEn: 'Prudent fiscal policies are essential to curb skyrocketing inflation rates.',
    exampleVi: 'Các chính sách tài khóa thận trọng là điều cần thiết để kiềm chế tỷ lệ lạm phát phi mã.'
  },
  {
    id: 'voc-econ-2',
    word: 'lucrative',
    phonetic: '/ˈluːkrətɪv/',
    partOfSpeech: 'adjective',
    level: 'C1',
    topicId: 'topic-economy',
    definitionEn: 'Producing a great deal of profit; highly profitable.',
    definitionVi: 'Sinh lợi cao, mang lại nhiều tiền tài lợi nhuận.',
    collocations: ['lucrative career', 'lucrative investment', 'lucrative market'],
    exampleEn: 'Achieving advanced English proficiency unlocks lucrative international employment opportunities.',
    exampleVi: 'Đạt được trình độ tiếng Anh cao cấp mở ra những cơ hội việc làm quốc tế có thu nhập hấp dẫn.'
  }
];
