# ECU — English Club of UTT — Trạng Thái Dự Án (Status Tracker)

> Cập nhật lần cuối: **2026-12-08**
> Trạng thái tổng quan: **Các luồng cốt lõi đã chạy thật; Coach V2 đã nối mission → session → turn → evaluation → repair, XP dùng Learning Event server-side, auth/progress đã được harden và giao diện Coach đã chuyển sang luồng text-first không icon**

### Cổng nghiệm thu gần nhất — 2026-12-07

- 🟢 `npx tsc --noEmit --incremental false`
- 🟢 `npm run build` (Next.js production build; chỉ bỏ qua tối ưu Google Fonts khi môi trường không có mạng)
- 🟢 `go test ./...` và `go build ./cmd/api`
- 🟢 `/api/health` kết nối PostgreSQL thật
- 🟢 `/api/user/export` xuất profile, lesson progress, wordbook, SRS, speaking history/turns và diagnostic mistakes; không xuất password hash
- 🟢 `/api/ai/speaking` trả `engineMode`, `evaluationStatus`, `fallbackReason`, điểm, CEFR, lỗi sai, sửa câu và câu hỏi tiếp theo
- 🟢 Coach V2: mission adaptive theo Error Vault/SRS, session owner-scoped, turn history server-owned, idempotency, repair drill, session completion và overview
- 🟢 XP server-authoritative: grammar, SRS, Coach và micro-workout đều ghi `learning_events`; progress sync không còn ghi đè XP/streak/tree stage từ browser
- 🟢 Auth production hardening: bearer token HMAC có hạn dùng; mật khẩu mới dùng bcrypt, legacy hash tự nâng cấp sau lần đăng nhập thành công
- 🟢 Export JSON schema `2.0`: thêm Coach missions/sessions/turns, learning events, learner skill states và metadata Error Vault
- 🟢 UI chatbot đã kiểm tra bằng một lượt nói/gõ thật: `I am agree → I agree`, CEFR B1, điểm 83/100, tab sửa lỗi và luyện đọc hoạt động
- 🟢 UI/UX text-first: bỏ emoji và icon trang trí khỏi navigation, dock, tiến trình cây tri thức và Coach; thay bằng nhãn rõ ràng, số bước và trạng thái có nghĩa
- 🟢 Coach mission card V2: hiển thị mục tiêu cá nhân, lỗi đang mở, thẻ đến hạn, luồng 4 bước và nút mở Error Vault/điều chỉnh mục tiêu
- 🟢 Gemini runtime đã trả evaluation thật trong smoke test Coach V2; nếu provider timeout, giao diện vẫn hiển thị fallback/rationale minh bạch thay vì giả mạo điểm AI
- 🟢 Learner preferences đã chuyển sang PostgreSQL theo tài khoản; `targetLevel`, mục tiêu XP, giọng đọc, tốc độ, ngôn ngữ và cỡ chữ không còn chỉ nằm ở localStorage
- 🟢 `/api/user/progress` trả `todayXp` từ `learning_events`, giúp trung tâm tiến bộ đọc số liệu server-side thay vì tin dữ liệu trình duyệt

---

## 1. Trạng Thái Hệ Thống (Infrastructure & Services)

| Thành phần | Công nghệ / Địa chỉ | Trạng thái | Ghi chú |
| :--- | :--- | :--- | :--- |
| **Frontend Client** | Next.js 14 (App Router) • `http://localhost:3100` | 🟢 **READY** | Bản ECU dùng nhận diện ECU navy/blue/cyan và logo English Club of UTT |
| **Backend API** | Golang 1.27 • `http://localhost:8081` | 🟡 **READY TO START** | Tách port khỏi EEL để hai dự án chạy song song |
| **Database** | PostgreSQL 18 • `localhost:5432/ecu_english` | 🟡 **READY TO SEED** | Dùng schema và dữ liệu học tập tương tự, demo account ECU riêng |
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
- [x] **Bảng màu Sea-glass tinh tế (Deep Ink on Mist)**:
  - Nền xanh sương `#F4F8F7` và bề mặt sáng `#FBFCFC`, đi cùng dark mode `#0F1C20`/`#17282B`.
  - Màu mực xanh đậm `#183033`, chữ phụ `#5D7073`, đường viền `#DCE8E5` để tăng độ đọc mà không gây chói.
  - Teal `#3A8075` là accent hành động duy nhất; xanh growth, vàng streak và rose cảnh báo chỉ dùng làm màu trạng thái.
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
  - `SpeakingChatbot.tsx`: Phòng luyện nói 1:1, trạng thái cuộc gọi, chọn chủ đề, gợi ý phát âm tự nhiên, khung gõ/nói micro.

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
- [x] Gắn phím tắt `Space` để lật thẻ/điều khiển phiên ôn tập và phát âm qua nút loa trên màn hình Flashcard.
- [x] Nút điều chỉnh tốc độ đọc (0.75x / 0.95x / 1.1x), đồng bộ với tùy chỉnh người học.

### Nhóm 4: Thuật Toán Spaced Repetition (SRS SM-2)
- [x] Thiết kế bảng `user_srs_cards` trong PostgreSQL với chỉ mục `(user_id, due_at)`.
- [x] API Backend: `GET /api/srs/due` lấy các thẻ cần ôn hôm nay.
- [x] API Backend: `POST /api/srs/review` tính toán các tham số SM-2 (`easeFactor`, `interval`, `reps`, `lapses`, `due_at`).
- [x] Giao diện Ôn tập Flashcard SRS với 4 nút đánh giá và đưa thẻ `Again` quay lại trong cùng phiên.

### Nhóm 5: Cây Tri Thức & Hệ Sinh Thái Game Hóa
- [x] Định nghĩa 6 giai đoạn sinh trưởng cây tri thức (Hạt giống $\rightarrow$ Kết trái).
- [x] Lưu trữ `xp`, `streak`, `tree_stage` trong bảng `users` PostgreSQL.
- [x] API Backend: `GET /api/user/progress` & `POST /api/user/progress`.
- [x] Cập nhật widget `PlantGrowthWidget.tsx` lấy dữ liệu thực tế từ API.
- [x] Hiệu ứng confetti khi lên cấp giai đoạn cây mới.

### Nhóm 6: Từ Điển Ngữ Cảnh Tức Thời (Bôi Đen Tra Từ)
- [x] API Backend: `GET /api/dictionary/lookup?word={word}`.
- [x] Component Pop-up tra từ `DictionaryPopup.tsx`.
- [x] Bắt sự kiện bôi đen từ (`selection`) tự động hiển thị pop-up tra từ kèm nút "Lưu vào Sổ từ vựng".
- [x] Đồng bộ lưu từ vựng vào bảng `user_wordbook` theo tài khoản.

### Nhóm 7: Phòng Luyện Nói 1-1 (EEL Speaking Practice)
- [x] Thay thế giao diện robot AI bằng một không gian luyện nói trung tính, tập trung vào buổi học và tiêu chí đánh giá.
- [x] Thay thế sóng âm cyber neon bằng vòng thở âm thanh (breathing ring).
- [x] Tích hợp Web Speech API (nhận diện giọng nói) trong trình duyệt.
- [x] Hệ thống gợi ý chỉnh sửa câu giao tiếp, CEFR, 4 trụ cột, câu nâng trình và luyện đọc theo lượt.
- [x] Coach V2 production foundation: nhiệm vụ thích ứng từ lỗi chưa vững/SRS, session và lịch sử do server sở hữu, đánh giá raw có thể replay, idempotency chống gửi trùng.
- [x] Repair loop: shadowing đạt chuẩn được ghi thành `coach_repairs`, chấm điểm, cộng XP idempotent và có thể đóng lỗi theo tài khoản.
- [x] Coach overview: số lỗi mở, thẻ đến hạn, lượt nói 7 ngày, repair pass, XP và learner skill state dùng chung cho dashboard.

### Nhóm 8: Quản Lý Hồ Sơ & Backup JSON
- [x] Đã nạp tài khoản cá nhân của bạn vào PostgreSQL.
- [x] API Backend & Frontend: Nút "Tải dữ liệu của tôi (.JSON)" xuất toàn bộ tiến độ cá nhân từ PostgreSQL (schema 2.0, gồm cả Coach V2 và Learning Events).

---

## 3. Thứ Tự Triển Khai Tiếp Theo (Action Plan)

### Batch 1 — Data safety & progress authority (đã thực hiện)

- Token đăng nhập ký HMAC, có hạn dùng; route private lấy user từ token.
- Hydration tiến độ theo tài khoản; bỏ progress localStorage dùng chung.
- XP/streak/tree stage server-authoritative, không nhận giá trị giả từ browser.

### Batch 2 — Learning data foundation (đã thực hiện)

- Migration versioned `learning_events`, `learner_skill_states`, Error Vault metadata và Coach V2 tables.
- Grammar, SRS, Coach và micro-workout ghi event idempotent dùng chung.

### Batch 3 — Coach V2 (đã thực hiện)

- Adaptive mission từ lỗi chưa vững/SRS/chủ đề người học chọn.
- Server-owned session/turn, Gemini hoặc fallback rule engine minh bạch, lưu raw evaluation để replay.
- Repair/shadowing loop, session completion, overview và export schema 2.0.

### Batch 4 — Production acceptance (đang tiếp tục)

1. Kiểm thử browser thật desktop/mobile cho login → mission → turn → repair → summary, bao phủ loading/error/empty/accessibility.
2. Thêm rate limit auth/AI, request tracing, provider timeout/circuit breaker và cảnh báo fallback.
3. Hoàn thiện lịch nhắc SRS/email theo `learner_skill_states` và kiểm tra token workout một chạm.
4. Chạy regression toàn bộ Grammar, Vocabulary, SRS, Error Vault, Analytics, Export và chốt checklist nghiệm thu.

### Batch 6 — Professional learning language (đã thực hiện)

- [x] Loại bỏ cách gọi Voice AI, ChatGPT Voice, nhân vật và AI Coach khỏi các điểm chạm chính; thay bằng Phòng luyện nói, Trợ giảng, Đánh giá và Phản hồi theo tiêu chí.
- [x] Đồng bộ copy trang chủ, footer, cài đặt giọng đọc, biểu đồ tiến bộ, thành tích và workspace luyện nói.
- [x] Chuẩn hoá nhiệm vụ Coach V2 cũ trong backend để phiên đang lưu không tiếp tục hiển thị tiêu đề/mô tả mang tính demo AI.
- [x] Xác nhận giao diện chạy thật trên localhost: tiêu đề phòng học, trạng thái đánh giá, lộ trình 4 bước, bảng phản hồi và CTA đều hiển thị theo ngôn ngữ sản phẩm mới.

### Batch 7 — Visual workspace redesign (đã thực hiện)

- [x] Trang chủ chuyển từ các card rời sang hierarchy workspace: hero có mục tiêu hôm nay, tiến độ ngày, số thẻ đến hạn và lỗi đang mở.
- [x] Hiển thị mục tiêu hôm nay trên mobile, không ẩn thông tin quan trọng ở breakpoint nhỏ.
- [x] Thay launchpad chung bằng “Ba điểm chạm chính”, mỗi tuyến học có mục đích, hành động và copy ngắn rõ ràng.
- [x] Phòng luyện nói có studio header, trạng thái phiên, kết quả gần nhất và điểm tập trung trong một dải thông tin gọn, tương thích mobile.
- [x] Thu gọn cụm công cụ trên thanh điều hướng mobile để không bị tràn ngang; giữ các luồng tra từ, kho lỗi và tiến độ qua các điểm chạm trong sản phẩm.
- [x] Browser smoke test sau redesign đạt; `npm run build`, TypeScript, `go test ./...`, health frontend/backend và `git diff --check` đều đạt.

### Batch 8 — Progress command center (đã thực hiện)

- [x] Thêm tab `Tiến bộ` riêng, có hash route, điều hướng desktop/mobile và liên kết từ “Nhịp học hôm nay”.
- [x] Gom XP, streak, bài Grammar đã hoàn thành, thẻ SRS đã thuộc/đến hạn, lượt ôn hôm nay và tỷ lệ phục hồi lỗi sai vào một màn hình.
- [x] Thêm nhóm “Bước tiếp theo” với CTA thật tới Kho lỗi, SRS và bài ôn 2 phút; không để người học rơi vào màn hình số liệu thụ động.
- [x] Thêm trạng thái tải, lỗi một phần, empty state và lời mời đăng nhập để đồng bộ dữ liệu tài khoản.
- [x] Nếu có dữ liệu Coach V2, hiển thị thêm lượt nói 7 ngày, lần sửa đạt, XP 7 ngày và sổ từ cá nhân.
- [x] Kiểm tra browser route `Trang chủ → Xem tiến bộ`, production build, TypeScript, backend tests và health checks đều đạt.

### Batch 9 — Email reminders & workout resilience (đã thực hiện)

- [x] Thêm migration `0003_reminder_preferences.sql` và bảng cài đặt nhắc học theo tài khoản, giờ địa phương, múi giờ, lần gửi cuối và lần thử gần nhất.
- [x] Thêm API `GET/PUT /api/reminders/preferences`, kiểm tra auth, định dạng `HH:MM`, múi giờ IANA và email tài khoản trước khi bật lịch.
- [x] Thêm scheduler backend chạy theo chu kỳ 30 giây; chọn tối đa 5 lỗi mở theo thời điểm cũ/độ lặp lại, tạo workout token riêng và gửi HTML email khi SMTP đã cấu hình.
- [x] Có cơ chế claim theo ngày và retry sau 20 phút nếu lần gửi SMTP thất bại, tránh gửi trùng trong một tiến trình.
- [x] Thêm khu vực “Nhắc học qua email” trong Settings: bật/tắt, chọn giờ, múi giờ, hiển thị email nhận và trạng thái SMTP.
- [x] Micro-workout có bộ câu hỏi fallback cho guest/API outage; chỉ cộng XP và gọi complete server khi session thật tồn tại, không tạo XP giả.
- [x] Error Vault chỉ hiển thị thành công khi quick-card/resolve thật sự trả về; preview email phân biệt rõ “đã gửi SMTP” và “chỉ xem trước”.
- [x] Nghiệm thu API preferences, browser settings, fallback workout 3/3, browser console, production build, TypeScript, `go test ./...` và health checks.

### Batch 10 — Account-scoped learner preferences & authoritative daily progress (đã thực hiện)

- [x] Thêm migration `0004_learner_preferences.sql`, bootstrap DDL và schema documentation.
- [x] Thêm `GET/PUT /api/user/preferences` với auth, validation enum/range và upsert an toàn theo user.
- [x] Context hydrate preferences sau login/restore session và debounce lưu thay đổi Settings về PostgreSQL; guest vẫn dùng cấu hình cục bộ.
- [x] Export JSON bổ sung `learnerPreferences`, không làm lộ dữ liệu nhạy cảm.
- [x] Progress API tính `todayXp` từ tổng learning events trong ngày; không còn phụ thuộc localStorage khi khôi phục tài khoản.
- [x] Thêm unit tests cho default/validation/normalization preferences; nghiệm thu API demo, build, TypeScript, backend tests và browser console.

### Batch 11 — Activity integrity, retry safety & speaking recovery (đã thực hiện)

- [x] Tính lại streak từ các ngày có `learning_events`, tự reset sau khoảng trống và cập nhật cache `users.streak` khi ghi event hoặc đọc progress/export.
- [x] Chuyển idempotency của `learning_events` sang khóa theo `(user_id, idempotency_key)` để retry của tài khoản này không chặn tài khoản khác.
- [x] SRS retry được kiểm tra theo đúng tài khoản; nghiệm thu trực tiếp lần đầu nhận XP và lần gửi lại trả `duplicate: true`, `xpEarned: 0`.
- [x] Phòng luyện nói không còn cộng XP trước khi chấm; lượt lỗi giữ nguyên câu nói, hiển thị trạng thái có thể thử lại và không cộng XP cho lần lỗi.
- [x] Sửa luồng “Nói / sửa lại lượt này” để đồng bộ cả `messagesRef`, tránh lịch sử cũ quay lại khi gửi lại câu.
- [x] Nghiệm thu migration startup, backend tests, TypeScript, production build, frontend/backend health và `git diff --check`.

### Batch 12 — Closed-loop speaking actions & server-authoritative SRS (đã thực hiện)

- [x] Luồng lưu lỗi/cụm từ từ bảng phản hồi Speaking có trạng thái đang lưu, báo lỗi thật và chỉ đánh dấu thành công sau khi API xác nhận.
- [x] Khách được đưa về đăng nhập trước khi lưu SRS; người dùng đã đăng nhập nhận XP từ response server, không còn cộng XP cứng ở client.
- [x] Endpoint `POST /api/srs/quick-card` gộp ghi thẻ, wordbook và `learning_event` vào cùng transaction; retry theo tài khoản/word trả `duplicate: true`, `xpEarned: 0`.
- [x] Bản tổng kết Speaking có kế hoạch hành động nối thẳng sang Kho lỗi, bài luyện ngắn, Flashcards và bài ngữ pháp liên quan.
- [x] Sau khi kết thúc phiên, overview Coach V2 được tải lại để số liệu dashboard không bị trễ so với buổi vừa hoàn thành.
- [x] Nghiệm thu: TypeScript, `go test ./...`, production build, health runtime và smoke test endpoint SRS (`5 XP` lần đầu, `0 XP` lần retry, một event/một card, dữ liệu demo được khôi phục).

### Batch 13 — Session lifecycle & network resilience (đã thực hiện)

- [x] AI diagnosis, Speaking evaluation và Coach request có timeout chủ động; khi provider/network treo, phòng học tự rơi về bộ tiêu chí tham khảo thay vì giữ loading vô hạn.
- [x] Backend có circuit breaker theo provider: sau 3 lỗi liên tiếp sẽ cooldown 30 giây, health status báo `cooldown` và các lượt mới dùng rule engine trong thời gian đó.
- [x] Chặn gửi chồng lượt khi đang phân tích và chặn bấm Tổng kết/Buổi mới lặp; hiển thị cảnh báo rõ nếu bản ghi chưa đồng bộ được.
- [x] Sửa luồng bắt đầu buổi mới để không hoàn tất phiên Coach cũ hai lần và giữ nguyên chủ đề hiện tại thay vì tự rơi về Free Talk.
- [x] Lịch sử buổi học có hành động “Luyện lại chủ đề này”, hỗ trợ cả chủ đề đã biết và chủ đề tuỳ chỉnh đã lưu.
- [x] Nghiệm thu TypeScript, production build, backend tests, frontend runtime `200` và backend health/database `connected`.

### Batch 14 — Calm text-first Coach & server-owned session outcome (đang thực hiện)

- [x] Đổi mặc định phòng luyện nói sang workspace hội thoại chữ; micro/voice-call là lựa chọn chủ động, không tự bật microphone hoặc tự đọc phản hồi khi người học đang gõ.
- [x] Giữ nhận diện thương hiệu ở mức trung tính `EEL`, bỏ persona `Emma` khỏi prompt/hội thoại nội bộ và yêu cầu phản hồi không nhắc model, automation hay “AI”.
- [x] Bổ sung outcome report khi chốt phiên: server đọc lại transcript, lỗi đã phát hiện, từ mục tiêu và repair pass để trả về tiêu chí đạt/chưa đạt cùng bước tiếp theo.
- [x] Hiển thị outcome report trong Session Summary để người học biết buổi học đã đạt gì, còn thiếu gì và hành động kế tiếp là gì; hỗ trợ song ngữ.
- [x] Cô lập Next dev build bằng `NEXT_DIST_DIR=.next-dev`, xử lý tình trạng CSS/chunk 404 do build production chạy chung với dev server.
- [ ] Tiếp tục browser acceptance desktop/mobile cho luồng mission → turn → repair → summary với tài khoản thật và kiểm tra console không lỗi.

### Batch 15 — Readable typography & responsive metric cards (đã thực hiện)

- [x] Nâng cỡ chữ nền từ 15.5px lên 16.5px ở mức mặc định, đồng thời tăng line-height và giảm letter-spacing âm để nội dung tiếng Việt dễ đọc hơn.
- [x] Đặt ngưỡng đọc cho các utility label 9–11px và nhãn nút icon-only, tránh chữ phụ bị quá nhỏ trong phòng luyện nói.
- [x] Cho ba thẻ chỉ số Speaking xuống dòng tự nhiên trên màn hình hẹp, không cắt nhãn bằng `truncate`.
- [x] Nghiệm thu TypeScript, production build và kiểm tra trực quan trang `#speaking`; build pass, chỉ còn cảnh báo môi trường không tải được Google Fonts.

### Batch 16 — Coach V3 task-first loop & evidence-based repair (đã thực hiện)

- [x] Màn hình trước nhiệm vụ hiển thị mục tiêu, thời lượng, trọng tâm, số lượt và useful language; người học chủ động bấm bắt đầu.
- [x] UI/API dùng chung state machine `pre_task`, `active`, `support`, `repair`, `summary`, `complete`; không còn coi mọi lượt là một chat tự do.
- [x] Thêm support ladder 4 mức với lựa chọn rõ ràng: nhắc lại, từ khóa, khung câu, mẫu tham khảo.
- [x] Thêm repair loop cho câu có lỗi: câu sửa có bằng chứng, nhập hoặc nói lại, chấm đạt/chưa đạt và lưu trạng thái repair.
- [x] Chặn hiển thị điểm chính thức trước khi đủ bằng chứng; feedback panel phân biệt rõ `reference rubric` và điểm đã có căn cứ.
- [x] Bổ sung migration/schema cho task metadata, support/repair counters, scoring source và bảng `coach_feedback_items`.
- [x] Nghiệm thu `npm run build`, `go test ./...` với `GOCACHE` riêng, `/api/health`, `/api/ai/status` và browser smoke flow trên `http://localhost:3000/#speaking`.
- [ ] Chưa đóng toàn bộ production sign-off: còn cần test tài khoản đăng nhập với provider LLM đã xác thực và browser acceptance mobile thật cho repair server-authoritative.

### Batch 17 — Grounded tutor response planner (đã thực hiện)

- [x] Thêm response planner dùng chung cho LLM/fallback với `dialogueMove`, `responseAnchor`, `followUpType`, `directAnswer` và `microCorrection`.
- [x] Prompt LLM nhận task context đầy đủ: scenario, task type, communication goals, success criteria và support ladder.
- [x] Response guard loại bỏ câu hỏi chung chung/lặp lại, bắt phản hồi nhắc một chi tiết thật từ transcript và chỉ hỏi một follow-up có mục đích.
- [x] Câu hỏi của người học được trả lời trực tiếp trước khi tutor mở rộng hội thoại; câu có lỗi chỉ hiển thị một sửa lỗi ưu tiên.
- [x] Fallback sinh anchor tự nhiên, giữ giới từ trong cụm như `working from home` và chọn nhánh theo ý định câu nói.
- [x] Đã thêm unit tests, build frontend, backend tests và runtime smoke tests qua `/api/ai/speaking`; provider hiện đang `configured_unverified` nên smoke test dùng smart-rules fallback.

### Batch 18 — Context-aware language repair & natural anchors (đã thực hiện)

- [x] Pre-send checker đã phân biệt chính tả với sửa câu/ngữ pháp có độ tin cậy cao; `depend of → depend on` không còn bị ghi nhầm là spelling.
- [x] Loại duplicate diagnosis giữa quick checker và detector giới từ; mỗi lỗi được hiển thị một lần với badge đúng loại.
- [x] Nút sửa nhanh vẫn giữ nguyên, nhưng nhãn chuyển theo ngữ cảnh: `Chính tả` hoặc `Gợi ý sửa câu`.
- [x] Anchor hội thoại được chuẩn hóa thành cụm tự nhiên `communication with my manager`, giúp follow-up bám ý người học mà không tạo collocation gượng.
- [x] `go test ./...` pass với `GOCACHE` riêng, `npm run build` pass, `git diff --check` pass; preview đang mở ở `http://localhost:3000/#speaking`.
- [ ] Production sign-off còn lại: xác thực provider LLM thật và test tài khoản đăng nhập/mobile thật cho repair server-authoritative.

### Batch 19 — Discourse-aware response composer & mission-grounded intelligence (đã thực hiện)

- [x] Response planner nhận diện quan hệ claim–reason, intention–goal, choice–situation và event–result từ transcript; không còn xử lý response như các câu độc lập.
- [x] Evidence được viết lại theo đúng chi tiết người học vừa nói, bao gồm mệnh đề lý do/mục tiêu/kết quả; hệ thống không hỏi lại lý do đã có trong câu.
- [x] Follow-up được chọn theo mission context và anchor tự nhiên cho remote work, communication with my manager, English/speaking; câu hỏi có frame cụ thể để người học trả lời được.
- [x] Direct question và correction request có câu trả lời trước, kèm giải thích sửa lỗi hoặc vòng repair-and-reuse thay vì chỉ trả về lời khen và câu hỏi chung.
- [x] UI truyền task type, scenario, communication goals, success criteria, support policy, input mode và transcript confidence qua endpoint; backend prompt và local fallback dùng cùng context.
- [x] `go test ./...` pass với `GOCACHE` riêng, `npm run build` pass, `git diff --check` pass; build chỉ còn cảnh báo môi trường không tải được Google Fonts.
- [ ] Production sign-off còn lại: xác thực provider LLM thật, kiểm thử tài khoản đăng nhập và kiểm thử mobile thật cho repair/server-authoritative flow.

### Batch 20 — Human tutor language & context-specific practice prompts (đã thực hiện)

- [x] Đổi wording hiển thị từ ngôn ngữ kỹ thuật sang giọng trợ giảng tự nhiên: `That makes your point easy to follow`, `One useful correction` và giải thích trực tiếp `In English, we say ...`.
- [x] Tiered suggestions được sinh theo anchor và transcript; remote work, manager communication và lý do cụ thể có câu luyện tập riêng, không lặp mẫu chung `daily life`.
- [x] Backend planner và local fallback dùng cùng chiến lược wording/context cho response evidence, correction và practice suggestions.
- [x] Browser acceptance sau hot reload xác nhận response có bằng chứng, câu hỏi có frame cụ thể, repair loop có lý do sửa và không phát sinh console error.
- [x] `go test ./...` pass, `npm run build` pass; build chỉ còn cảnh báo không tải được Google Fonts trong môi trường hiện tại.
- [ ] Production sign-off còn lại: xác thực provider LLM thật, kiểm thử tài khoản đăng nhập và kiểm thử mobile thật cho repair/server-authoritative flow.

### Batch 21 — Speaking viewport fit & collision-free controls (đã thực hiện)

- [x] Loại lỗi chữ đè ở voice dock: replay/end-call không còn dùng nút tròn cố định với nhãn pseudo-element tràn ra ngoài.
- [x] Ba thao tác cuối voice được hiển thị thành nút có nhãn rõ ràng, flex-wrap và kích thước phù hợp cả viewport hẹp.
- [x] Voice stage đã gọn hơn: orb giảm kích thước, padding/spacing giảm, max-height bám viewport và scroll nội bộ không làm vỡ bố cục.
- [x] Dock điều khiển sticky ở đáy vùng voice; không che nội dung và vẫn dễ thao tác khi đang nghe/nói.
- [x] Chat workspace tự co theo chiều cao viewport, text dài có `break-words`, suggestion không tràn khỏi bubble.
- [x] `npm run build` pass, browser visual check pass, dock hiển thị đúng `Nghe lại / Nói xong / Dừng`, console không có error/warning.
- [ ] Tiếp tục kiểm tra trên Chrome desktop thật ở nhiều độ phân giải và test account/provider thật trước production sign-off.

### Batch 22 — EEL topic favicon & browser identity (đã thực hiện)

- [x] Thêm `client/public/favicon.svg` với mark EEL, màu teal và hình hội thoại/học tập tối giản.
- [x] Metadata đã trỏ favicon cho icon, shortcut và Apple/mobile bookmark.
- [x] `themeColor` chuyển sang `viewport` API, không còn warning metadata không tương thích.
- [x] Asset `/favicon.svg` trả `200 image/svg+xml`, browser reload thành công và `npm run build` pass; chỉ còn cảnh báo môi trường không tải được Google Fonts.

### Batch 23 — Compact browser title (đã thực hiện)

- [x] Tên hiển thị trên browser tab rút gọn còn `EEL English E-learning`, bỏ phần mô tả dài khỏi tab.
- [x] Description SEO và nội dung nhận diện trong ứng dụng giữ nguyên.
- [x] Đã build và reload preview để kiểm tra lại tiêu đề tab.

### Batch 24 — Language-aware typography (đã thực hiện)

- [x] Tiếng Việt dùng Noto Sans; tiếng Anh dùng DM Sans; có fallback hệ thống nếu Google Fonts chưa tải.
- [x] `font-sans`, `font-heading` và `font-reading` đã đọc CSS variables nên toàn bộ UI chuyển font đồng bộ.
- [x] Chuyển VI/EN tự cập nhật `data-language` và `lang` trên document, kể cả sau khi khôi phục ngôn ngữ đã lưu.
- [x] Giữ JetBrains Mono cho IPA/mã số để nội dung học tập kỹ thuật không bị thay đổi nhịp chữ.
- [x] `npm run build` pass; browser QA đã kiểm tra chuyển VI → EN → VI, nội dung và bố cục vẫn hiển thị ổn định.

### Batch 25 — Header theme control as icon (đã thực hiện)

- [x] Nút `Nền tối/Nền sáng` đã chuyển thành icon Moon/Sun 36×36px, cùng ngôn ngữ bo góc/viền với header.
- [x] Tooltip, `aria-label` và `aria-pressed` vẫn hiển thị đúng theo theme và ngôn ngữ.
- [x] Đã chặn pseudo-label cũ cho theme icon, không còn chữ thừa hoặc nguy cơ đè layout.
- [x] `npm run build` pass; browser QA đã kiểm tra nền sáng, nền tối và khôi phục lại giao diện tiếng Việt.

### Batch 26 — Diagnostic error matrix v1 (đã thực hiện, còn nghiệm thu dữ liệu thật)

- [x] Thêm bảng ma trận chủ đề × kỹ năng gồm Ngữ pháp, Từ vựng, Phát âm và Độ trôi chảy.
- [x] Mức màu được tính từ số lỗi mở, severity và occurrenceCount của dữ liệu thật; không sinh số liệu minh họa.
- [x] Có số tổng lỗi mở, số chủ đề, số ô ưu tiên và panel chi tiết khi bấm vào từng ô.
- [x] Panel chi tiết có câu sai/đúng, số lần lặp và CTA ôn 2 phút.
- [x] Đã thêm endpoint server-side tổng hợp ma trận, kiểm tra bearer token và giới hạn tối đa năm ví dụ/cell.
- [ ] Còn taxonomy concept dùng chung và nghiệm thu trên tài khoản có dữ liệu lỗi thật.

### Batch 27 — Server-authoritative diagnostic matrix (đã thực hiện)

- [x] `GET /api/mistakes/matrix` đọc trực tiếp lỗi mở từ `user_mistakes`, không dùng dữ liệu minh họa và không cho phép đọc chéo user.
- [x] Backend chuẩn hóa kỹ năng, severity, occurrence và impact; trả về rows/cells theo cùng schema mà UI đang dùng.
- [x] Error Vault gọi song song vault + matrix; UI ưu tiên kết quả server và vẫn có fallback client-side khi matrix API chưa sẵn sàng.
- [x] Giới hạn payload detail còn tối đa năm ví dụ mỗi cell nhưng giữ nguyên tổng số lỗi/tác động để heatmap không mất thông tin.
- [x] `go test ./...` pass với `GOCACHE` trong workspace, `npx tsc --noEmit` pass, `npm run build` pass, preview HTTP 200.
- [ ] Cần nghiệm thu tiếp bằng account có lỗi thật và chốt concept taxonomy dùng chung với Exam Engine/Speaking.

### Batch 28 — Adaptive exam practice v1 (đã thực hiện)

- [x] Thêm tab `Luyện đề` vào navigation, route hash `#practice` và màn hình luyện đề riêng.
- [x] Nạp câu Grammar theo target level và câu Vocabulary theo topic; khi Go API offline vẫn tải được local crawled fallback.
- [x] Có chế độ `Cân bằng`/`Ưu tiên lỗi sai`, lựa chọn 8/12/20 câu, timer, progress bar và phản hồi từng câu.
- [x] Kết quả tách theo kỹ năng, hiển thị câu cần ôn, nút mở ma trận lỗi và chuyển sang luyện nói.
- [x] `POST /api/exams/submit` lưu câu sai theo concept, cập nhật `learning_events`/`learner_skill_states`, cộng XP và chống submit trùng bằng idempotency key.
- [x] `go test ./...`, `npx tsc --noEmit`, `npm run build` đạt; backend runtime `/api/health` trả database connected; browser smoke flow pass.
- [ ] Còn cần nghiệm thu submit bằng một tài khoản test có dữ liệu thật trên môi trường staging và bổ sung lịch sử các phiên đề trong Progress.

### Batch 29 — Dedicated auth page & meaningful icon system (đã thực hiện)

- [x] Login/register đã chuyển khỏi popup sang trang riêng `#auth`, có nút quay lại EEL và giữ đúng tab trước đó.
- [x] Trang xác thực responsive, có form đăng nhập/đăng ký, validation, chuyển mode, demo account, đổi ngôn ngữ và đổi theme.
- [x] Icon được thêm lại có chủ đích cho đóng/mở, quay lại, đăng nhập/đăng ký, tra cứu, kho lỗi, cài đặt, streak, đăng xuất và theme.
- [x] Các nút icon-only có `aria-label`; icon trang trí không cần thiết vẫn bị ẩn để tránh giao diện nặng và lỗi đè chữ.
- [x] Browser acceptance pass: `#practice → #auth → đăng ký → quay lại #practice`; `npx tsc --noEmit`, `npm run build` pass.
- [ ] Production sign-off còn lại: kiểm thử provider/auth thật, staging account và mobile thật; các cảnh báo browser hiện tại là fallback do Go API chưa chạy.

### Batch 30 — Repository layout & backend layer boundaries (đã thực hiện)

- [x] Cache `.gocache*`, log `.eel-*`/`.runtime-*`, binary build thử, template `.env.example` và thư mục `scratch` đã được gom vào `run_test/{cache,config,logs,bin,scripts}`.
- [x] `server/cmd/api/main.go` đã trở thành entrypoint mỏng; runtime wiring nằm trong `server/internal/api/runtime.go`.
- [x] API implementation đã chuyển khỏi `cmd/api` sang `server/internal/api`; các file domain giữ nguyên package boundary và endpoint contract.
- [x] `server/internal/api/server.go` đã tách khỏi route registration; `routes.go` chỉ compose các group `routes_auth`, `routes_curriculum`, `routes_learning`, `routes_ai`, `routes_speaking`, `routes_diagnostic`, `routes_analytics` và `routes_workout`.
- [x] Database bootstrap/migration đã tách sang `server/internal/storage`, SQL migration được embed từ package storage.
- [x] `gofmt`, `go test ./...` và `go build ./cmd/api` pass; không còn source API nằm trực tiếp trong `server/cmd/api` ngoài entrypoint.
- [x] `server.go` còn khoảng 4KB; route file lớn trước đây đã được chia theo domain để dễ review và bảo trì.

### Batch 31 — Backend test workspace (đã thực hiện)

- [x] Toàn bộ `*_test.go` đã chuyển vào `server/test/api`; `server/internal/api` chỉ còn source production và adapter test hẹp.
- [x] Test đã đổi sang package ngoài `api_test`, không bỏ các nhóm coverage auth/coach/diagnostic/exam/LLM/tutor.
- [x] Thêm `server/test/README.md` và `internal/api/test_exports.go` để giữ testability mà không thay đổi route/API.
- [x] `gofmt` và `go test ./...` pass; package test hiện hiển thị riêng `learning-english-server/test/api`.


### Batch 32 — Speaking Coach learning loop (đã thực hiện)

- [x] Mỗi lượt nói có `nextLearningAction` deterministic theo lỗi ưu tiên, coverage hội thoại và CEFR mục tiêu; hỗ trợ repair/reuse, example transfer, contrast, next step, question control và synthesis.
- [x] Action có hướng dẫn, câu mẫu, sentence frame, pattern mục tiêu, tiêu chí đạt và support hint song ngữ; đã nối vào LLM post-processing, smart-rules, offline fallback và payload `nextAction` của Coach API.
- [x] Chat bubble và Speaking Coach Panel hiển thị đúng một bước luyện tiếp theo, có nghe mẫu và nói theo mẫu; repair đạt sẽ chuyển sang transfer ở ngữ cảnh mới.
- [x] Speech Recognition truyền confidence trung bình của các final result; low-confidence voice chuyển sang xác nhận transcript, tránh tạo chẩn đoán lỗi giả.
- [x] Thêm test backend cho repair-and-reuse, transfer sau lý do và low-confidence; `go test ./...` và `npx tsc --noEmit` pass.

### Batch 33 — Conversational tutor response v1 (đã thực hiện)

- [x] Phản hồi fallback/backend không còn ghép cứng các câu kiểu báo cáo như `One useful correction` hoặc `That makes your point easy to follow`.
- [x] Reply mới ưu tiên một câu bắt nhịp tự nhiên, một micro-correction duy nhất và đúng một follow-up có ngữ cảnh; metadata chẩn đoán vẫn được giữ nguyên.
- [x] Frontend offline fallback dùng cùng composer với backend để không bị tụt chất lượng khi API không sẵn sàng.
- [x] LLM prompt có ràng buộc không đưa ngôn ngữ đánh giá hệ thống vào lời thoại hiển thị.
- [x] `go test ./...` pass, `npx tsc --noEmit` pass, `npm run build` pass; build chỉ còn cảnh báo môi trường không tải được Google Fonts nên dùng fallback font đã cấu hình.
