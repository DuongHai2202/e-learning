# VividEnglish — Trạng Thái Dự Án (Status Tracker)

> Cập nhật lần cuối: **2026-11-12**  
> Trạng thái tổng quan: **Đã hoàn thành Crawl dữ liệu, cài đặt PostgreSQL 18, khởi chạy cả 2 server Go + Next.js**

---

## 1. Trạng Thái Hệ Thống (Infrastructure & Services)

| Thành phần | Công nghệ / Địa chỉ | Trạng thái | Ghi chú |
| :--- | :--- | :--- | :--- |
| **Frontend Client** | Next.js 14 (App Router) • `http://localhost:3000` | 🟢 **RUNNING** | Đã loại bỏ hoàn toàn tag pills, badge capsules, dock nổi |
| **Backend API** | Golang 1.27 • `http://localhost:8080` | 🟢 **RUNNING** | Đã kết nối PostgreSQL, cung cấp toàn bộ REST API |
| **Database** | PostgreSQL 18 • `localhost:5432/vivid_english` | 🟢 **CONNECTED** | 101 bài ngữ pháp, 31 chủ đề từ vựng, tài khoản Hải Dương |
| **Audio Pronunciation** | FNV-1a Hash $\rightarrow$ Supabase Storage CDN | 🟢 **ACTIVE** | Tính toán hash offline không cần phụ thuộc 3rd party API |

---

## 2. Bảng Theo Dõi Tiến Độ Từng Nhóm Chức Năng

### Thiết Kế Giao Diện "Editorial Typography-First" (Anti-Card, Tối Giản Học Thuật) — 🟢 HOÀN THÀNH TOÀN DIỆN
- [x] **Xóa Bỏ Triệt Để "Hội Chứng SaaS Card" (Không còn thẻ lồng thẻ, box lồng box)**:
  - Loại bỏ toàn bộ `academic-card`, `rounded-2xl/3xl`, drop shadow đa lớp, khung viền dày xung quanh từng bài học.
  - Thay thế hoàn toàn bằng **đường kẻ ngang mảnh 1px (`rule`)** và **khoảng trắng (whitespace)** làm phân cấp không gian.
- [x] **Bộ Phông Chữ Đẳng Cấp & Hỗ Trợ Tiếng Việt Tuyệt Đối**:
  - **Lora (Google Fonts Serif)**: Cho toàn bộ tiêu đề bài học H1, H2, H3, mang thần thái sách giáo khoa xuất bản cao cấp. Hỗ trợ chữ nghiêng (*italic*) tinh tế khi rê chuột.
  - **Inter (Clean Geometric Sans)**: Cho toàn bộ văn bản nội dung, mô tả ngữ pháp và giao diện UI, dễ đọc trên mọi độ phân giải.
  - **JetBrains Mono (Monospace)**: Dành riêng cho số thứ tự bài học (`01`, `02`, `03`...), công thức ngữ pháp, thời lượng (`15m`) và metadata.
- [x] **Bảng Màu Giấy Bông Ấm ("Warm Ink on Cotton Paper")**:
  - Nền giấy sợi bông tự nhiên `#F9F8F6` (sáng) và `#111111` Obsidian đen sâu (tối), chấm dứt hiện tượng chói mắt của nền trắng kỹ thuật số.
  - Màu mực `#1A1918` với độ đậm nhạt phân cấp qua opacity thay vì đổi màu tùy tiện.
  - Sắc xanh rêu sâu `#1a5c3a` làm accent chủ đạo duy nhất cho trạng thái hoàn thành và tiến độ.
  - Sắc vàng mật ong `#c4a35a` chỉ dùng cho XP, streak ngọn lửa.
- [x] **Cấu Trúc Danh Sách Bài Học Dạng Tracklist Album Vinyl / Mục Lục Sách**:
  - Mỗi bài học nằm gọn trên một hàng với số thứ tự mono ở lề trái, tiêu đề serif ở trung tâm và nút hành động tối giản ở lề phải.
  - Hiệu ứng **Hover Reveal**: Rê chuột vào bài học để tiêu đề chuyển sang *italic*, công thức ngữ pháp hé lộ mượt mà.
  - Bộ chọn cấp độ CEFR A1-C2 dạng dòng chữ tối giản với gạch chân tinh tế thay cho các nút card to thô.
- [x] **Đồng Bộ Hóa Toàn Diện Hệ Thống**:
  - `RoadmapView.tsx`: Danh sách tracklist editorial, tìm kiếm inline không viền, tóm tắt tiến độ tối giản.
  - `GrammarLessonModal.tsx`: Chuyển đổi toàn bộ modal học lý thuyết, bảng đối chiếu, bẫy lỗi sai và trắc nghiệm 3 cấp sang phong cách typographic thanh thoát.
  - `Topbar.tsx` & `Footer.tsx`: Cắt gọt tối đa, chỉ giữ lại typographic brand và liên kết mỏng nhẹ.
- [x] Đã hoàn thành xử lý song ngữ EN / VI toàn diện cho tất cả các màn hình:
  - `Topbar.tsx`: Navigation, banner tri thức, XP, streak (`ngày` / `days`), đổi theme & ngôn ngữ.
  - `Footer.tsx`: Chuyển đổi tab lộ trình, từ vựng, flashcard, luyện nói, sổ từ.
  - `BottomDock.tsx`: Tra từ điển, luyện nói 1-1, sổ từ, chế độ Zen.
  - `RoadmapView.tsx`: Banner CEFR, thanh tìm kiếm, bộ lọc chuyên đề, các tab A1-C2, tiêu đề bài học ưu tiên tiếng Anh khi chọn EN, nút CTA học/ôn tập.
  - `GrammarLessonModal.tsx`: 3 tab (Cấu trúc & Bản chất, Lỗi sai kinh điển, Trắc nghiệm 3 cấp độ), tiêu đề bảng đối chiếu, các bước tư duy, checklist, thông báo đúng/sai và kết quả chấm điểm.
  - `PlantGrowthWidget.tsx`: Tên cây, các giai đoạn sinh trưởng, số ngày streak, mốc mục tiêu.
  - `FlashcardStudy.tsx`: Số thứ tự từ, cấp bậc, tốc độ đọc, tự động phát âm, chỉ dẫn lật thẻ, collocations, 4 nút đánh giá SRS (*Again, Hard, Good, Easy*).
  - `CustomDeckManager.tsx`: Tiêu đề sổ từ cá nhân, modal thêm từ, form nhập liệu và nút xuất JSON.
  - `SpeakingChatbot.tsx`: Gia sư bản ngữ Emma Crawford, trạng thái cuộc gọi, chọn chủ đề, gợi ý phát âm tự nhiên, khung gõ/nói micro.

### Nhóm 1: Lộ Trình Ngữ Pháp 6 Bậc CEFR (101 Bài học) — 🟢 HOÀN THÀNH
- [x] Crawl và giải mã toàn bộ 101 bài học ngữ pháp (A1: 19, A2: 16, B1: 21, B2: 16, C1: 21, C2: 8).
- [x] Lưu trữ cấu trúc JSONB đầy đủ vào bảng `grammar_lessons` trong PostgreSQL.
- [x] API Backend: `GET /api/grammar/levels` & `GET /api/grammar/lesson?id={id}`.
- [x] API Backend: `POST /api/grammar/submit` chấm điểm, ghi nhận số sao, cộng XP và cập nhật cấp độ cây tri thức vào PostgreSQL.
- [x] Hoàn thiện giao diện Modal học tập ngữ pháp (`GrammarLessonModal.tsx`):
  - [x] Tab 1: Cấu trúc & Bản chất (Purpose, Formula, Contrast Table, Use Cases, Formation Steps, Checklist, Examples with audio).
  - [x] Tab 2: Lỗi sai kinh điển & Bẫy ngữ pháp (Wrong vs Correct đối chiếu có giải thích).
  - [x] Tab 3: Bộ câu hỏi trắc nghiệm 3 cấp độ (Căn bản, Ngữ cảnh, Nâng cao) kèm giải thích tức thời và nộp bài lưu vào PostgreSQL.
- [x] Cập nhật `RoadmapView.tsx` kết nối động đến Go server để tải toàn bộ 101 bài học từ PostgreSQL theo từng bậc CEFR.
- [x] Hỗ trợ song ngữ EN/VI hoàn chỉnh trong giao diện bài học và kết quả trắc nghiệm.

### Nhóm 2: Hệ Thống Từ Vựng Chuyên Sâu (25 IELTS + 6 Oxford) — 🟢 HOÀN THÀNH TÁCH BIỆT ĐỘC LẬP
- [x] Crawl toàn bộ 31 bộ từ vựng (9.922 từ vựng học thuật, collocations, idioms).
- [x] Crawl toàn bộ bài tập ngữ cảnh điền từ (`vocabulary_exercises`).
- [x] Lưu trữ vào bảng `vocabulary_topics` trong PostgreSQL.
- [x] API Backend: `GET /api/vocabulary/topics`, `GET /api/vocabulary/cards`, `GET /api/vocabulary/exercises`.
- [x] **Xây dựng Trung Tâm Từ Vựng Độc Lập Hoàn Toàn (`VocabularyView.tsx`)**:
  - Tách riêng hoàn toàn khỏi Flashcard tổng quát (không còn bị nhảy tab sang Flashcard).
  - **Chế độ Thư Mục Chuyên Đề (Topic Hub)**:
    - 31 chuyên đề: 6 Bậc CEFR (A1–C2) + 25 Chủ đề IELTS chuyên sâu (Môi trường, Công nghệ, Y học, Giáo dục, Kinh tế...).
    - Thiết kế theo phong cách Editorial Tracklist: Đánh số thứ tự mono, tiêu đề serif, số lượng từ, lọc danh mục nhanh và tìm kiếm trực tiếp.
  - **Chế độ Chi Tiết Chuyên Đề (Topic Detail Workspace)**:
    - 📖 **1. Danh mục từ vựng (Word Directory)**: Danh sách toàn bộ 200–1.300 từ của chuyên đề, phát âm IPA, nút loa phát âm âm thanh bản ngữ trực tiếp (Supabase CDN), nghĩa tiếng Việt, cấu trúc collocations và câu ví dụ văn cảnh. Hỗ trợ nút `+ Lưu sổ từ` lưu ngay vào từ điển cá nhân.
    - ✍️ **2. Bài tập ngữ cảnh (Context Fill-in-the-Blank Exercises)**: Luyện tập điền từ trực tiếp vào các đoạn văn học thuật thực tế với 4 lựa chọn, chấm điểm tức thì, giải thích đáp án và cộng XP thưởng.
    - 🃏 **3. Luyện Thẻ Flashcard Chuyên Đề**: Ôn tập thẻ ghi nhớ xoay vòng lật 2 mặt dành riêng cho từ vựng của đúng chuyên đề đó với 4 nút đánh giá SRS (*Chưa nhớ, Còn khó, Đã nhớ, Thuần thục*).
- [x] Giao diện Thẻ từ vựng Spaced Repetition độc lập (`FlashcardStudy.tsx`): Dành riêng cho ôn tập hàng ngày tổng thể.

### Nhóm 3: Bộ Phát Âm Audio Bản Ngữ (FNV-1a)
- [x] Giải mã thuật toán băm FNV-1a 32-bit từ mã nguồn ForumFlash.
- [x] Tích hợp hàm sinh URL audio FNV-1a vào Go Backend (`/api/audio/url`).
- [x] Tích hợp hàm sinh URL audio FNV-1a vào Client TypeScript (`client/src/lib/api.ts`).
- [ ] Gắn phím tắt `Space` để phát âm thanh trên màn hình Flashcard và bài học.
- [ ] Nút điều chỉnh tốc độ đọc (0.8x / 1.0x).

### Nhóm 4: Thuật Toán Spaced Repetition (SRS SM-2)
- [x] Thiết kế bảng `user_srs_cards` trong PostgreSQL với chỉ mục `(user_id, due_at)`.
- [x] API Backend: `GET /api/srs/due` lấy các thẻ cần ôn hôm nay.
- [ ] API Backend: `POST /api/srs/review` tính toán các tham số SM-2 (`easeFactor`, `interval`, `reps`, `lapses`, `due_at`).
- [ ] Giao diện Ôn tập Flashcard SRS với 4 nút: *Again (10m) • Hard (1d) • Good (3d) • Easy (7d)*.

### Nhóm 5: Cây Tri Thức & Hệ Sinh Thái Game Hóa
- [x] Định nghĩa 6 giai đoạn sinh trưởng cây tri thức (Hạt giống $\rightarrow$ Kết trái).
- [x] Lưu trữ `xp`, `streak`, `tree_stage` trong bảng `users` PostgreSQL.
- [x] API Backend: `GET /api/user/progress` & `POST /api/user/progress`.
- [ ] Cập nhật widget `PlantGrowthWidget.tsx` lấy dữ liệu thực tế từ API.
- [ ] Hiệu ứng confetti khi lên cấp giai đoạn cây mới.

### Nhóm 6: Từ Điển Ngữ Cảnh Tức Thời (Bôi Đen Tra Từ)
- [x] API Backend: `GET /api/dictionary/lookup?word={word}`.
- [x] Component Pop-up tra từ `DictionaryPopup.tsx`.
- [ ] Bắt sự kiện bôi đen từ (`selection`) tự động hiển thị pop-up tra từ kèm nút "Lưu vào Sổ từ vựng".
- [ ] Đồng bộ lưu từ vựng vào bảng `user_wordbook`.

### Nhóm 7: Đối Tác Luyện Nói 1-1 (Emma Crawford)
- [x] Thay thế giao diện robot AI bằng hình mẫu gia sư bản ngữ Oxford (Emma Crawford).
- [x] Thay thế sóng âm cyber neon bằng vòng thở âm thanh (breathing ring).
- [ ] Tích hợp Web Speech API (nhận diện giọng nói) trong trình duyệt.
- [ ] Hệ thống gợi ý chỉnh sửa câu giao tiếp theo phong cách tự nhiên của người bản ngữ.

### Nhóm 8: Quản Lý Hồ Sơ & Backup JSON
- [x] Đã nạp tài khoản cá nhân của bạn vào PostgreSQL.
- [ ] API Backend & Frontend: Nút "Tải dữ liệu của tôi (.JSON)" xuất toàn bộ tiến độ cá nhân từ PostgreSQL.

---

## 3. Thứ Tự Triển Khai Tiếp Theo (Action Plan)

1. **Bước 1 (Ưu tiên số 1):** Hoàn thiện **Giao diện & Logic Bài học Ngữ pháp (`GrammarLessonModal.tsx`)** với đầy đủ 3 tab: Lý thuyết $\rightarrow$ Lỗi sai kinh điển $\rightarrow$ Trắc nghiệm 3 cấp độ lấy trực tiếp từ PostgreSQL và ghi nhận điểm.
2. **Bước 2 (Ưu tiên số 2):** Hoàn thiện **Thẻ Flashcard Từ vựng & Luyện tập ngữ cảnh (`FlashcardStudy.tsx`)** lấy dữ liệu từ 31 chủ đề trong PostgreSQL, tích hợp âm thanh audio FNV-1a.
3. **Bước 3:** Tích hợp **Thuật toán Spaced Repetition (SRS SM-2)** với 4 mức độ đánh giá.
4. **Bước 4:** Hoàn thiện tính năng **Bôi đen tra từ điển tức thì** và lưu vào Sổ từ vựng cá nhân (`user_wordbook`).
5. **Bước 5:** Tích hợp tính năng **Xuất dữ liệu Backup JSON** và kiểm thử toàn bộ hệ thống.

