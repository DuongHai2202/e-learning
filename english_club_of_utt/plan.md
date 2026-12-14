# ECU — English Club of UTT — Kế Hoạch Triển Khai Chi Tiết Từng Nhóm Chức Năng (Plan)

> Dự án: **English Club of UTT (ECU)** (Nền tảng Tự học Tiếng Anh Song ngữ Chuẩn Cambridge & CEFR)
> Kiến trúc: **Monorepo** (`client/` Next.js 14 App Router + `server/` Golang REST API + **PostgreSQL 18**)  
> Phong cách thiết kế: **Sea-glass Teal & Deep Ink**, nền xanh sương nhẹ, bề mặt sạch, nhấn teal có kiểm soát và dark mode xanh mực; giao diện sách giáo khoa hiện đại, trang nhã.

---

## Danh Sách 8 Nhóm Chức Năng Cốt Lõi Từ ForumFlash

```mermaid
flowchart TD
    A["EEL English E-learning Core Platform"] --> G1["1. Ngữ pháp 6 bậc CEFR (101 bài)"]
    A --> G2["2. Từ vựng Chuyên sâu (10.000 từ)"]
    A --> G3["3. Audio Phát âm Native (FNV-1a)"]
    A --> G4["4. Ôn tập Ngắt quãng (SRS SM-2)"]
    A --> G5["5. Cây Tri thức & Động lực (XP/Streak)"]
    A --> G6["6. Từ điển Ngữ cảnh (Bôi đen tra từ)"]
    A --> G7["7. Phòng Luyện nói 1-1"]
    A --> G8["8. Tài khoản & Backup JSON Tiến độ"]
```

---

## Chi Tiết Kế Hoạch Triển Khai Từng Nhóm

### Nhóm 1: Lộ Trình Ngữ Pháp 6 Bậc CEFR & Placement Test (101 Bài học)
- **Mục tiêu:** Xây dựng hệ thống học ngữ pháp toàn diện từ A1 đến C2, chia thành các World và Topic rõ ràng.
- **Backend (Go + PostgreSQL):**
  - Bảng `grammar_lessons`: Phục vụ 101 bài học với đầy đủ các trường: `purpose`, `contrast`, `checklist`, `errors` (đối chiếu Đúng/Sai có giải thích), `formation` (các bước chia thì/tạo câu), `examples` (có audio và bản dịch), và `levels` (quiz 3 cấp độ).
  - API `GET /api/grammar/levels?level={a1..c2}`: Trả về danh sách bài học và tiến độ hoàn thành.
  - API `GET /api/grammar/lesson?id={id}`: Trả về chi tiết bài học và bộ câu hỏi trắc nghiệm.
  - API `POST /api/grammar/submit`: Chấm điểm bài quiz, tính tỷ lệ đúng, số sao (1-3 sao) và cộng điểm XP vào PostgreSQL.
- **Frontend (Next.js):**
  - Cập nhật [client/src/components/roadmap/RoadmapView.tsx](file:///d:/WorkSpace/envCode/LearningEnglish/client/src/components/roadmap/RoadmapView.tsx) hiển thị trực quan 6 cấp độ CEFR và 101 bài học có icon trạng thái (đã làm, đang học, điểm số).
  - Hoàn thiện [client/src/components/grammar/GrammarLessonModal.tsx](file:///d:/WorkSpace/envCode/LearningEnglish/client/src/components/grammar/GrammarLessonModal.tsx):
    - Tab 1: **Lý thuyết sư phạm cốt lõi** (Bản chất, công thức, bảng biến cách, mẹo ghi nhớ).
    - Tab 2: **Lỗi sai kinh điển & Đối chiếu** (So sánh trực quan câu sai vs câu đúng).
    - Tab 3: **Luyện tập trắc nghiệm 3 cấp độ** (Căn bản $\rightarrow$ Ngữ cảnh $\rightarrow$ Nâng cao) với cơ chế giải thích tức thời khi chọn đáp án.

---

### Nhóm 2: Hệ Thống Từ Vựng Chuyên Sâu (25 Chủ Đề IELTS + 6 Cấp Độ Oxford)
- **Mục tiêu:** Cung cấp kho từ vựng học thuật chuẩn Cambridge với gần 10.000 từ vựng.
- **Backend (Go + PostgreSQL):**
  - Bảng `vocabulary_topics`: Quản lý 31 chủ đề.
  - API `GET /api/vocabulary/topics`: Danh sách chủ đề kèm số lượng từ, icon và mô tả.
  - API `GET /api/vocabulary/cards?topic={id}`: Trả về danh sách từ vựng, phiên âm IPA, từ loại, collocations/ngữ pháp kết hợp, và 2 câu ví dụ thực tế.
  - API `GET /api/vocabulary/exercises?topic={id}`: Trả về bài tập điền từ theo ngữ cảnh mạch lạc.
- **Frontend (Next.js):**
  - Cập nhật [client/src/components/flashcards/FlashcardStudy.tsx](file:///d:/WorkSpace/envCode/LearningEnglish/client/src/components/flashcards/FlashcardStudy.tsx):
    - Thẻ lật 2 mặt trang nhã (Font serif/sans học thuật, không viền bo màu mè AI).
    - Mặt trước: Từ vựng lớn, phiên âm IPA, nút phát âm, phân loại từ, gợi ý kết hợp từ (`Collocation`).
    - Mặt sau: Định nghĩa tiếng Việt chuẩn xác, giải thích cấu trúc ngữ pháp, 2 ví dụ song ngữ.
  - Bổ sung chế độ bài tập: Luyện tập ngữ cảnh điền từ vào đoạn văn hoàn chỉnh.

---

### Nhóm 3: Bộ Phát Âm Audio Bản Ngữ Tự Động (Deterministic FNV-1a Hash)
- **Mục tiêu:** Tự động phát âm bản ngữ cho mọi từ vựng và câu ví dụ mà không phụ thuộc vào API tra cứu bên thứ ba.
- **Backend & Client Algorithm:**
  - Thuật toán băm FNV-1a 32-bit: `[fnv1a(word)] + [fnv1a(word + "#")].mp3?v=8`
  - Nguồn âm thanh: Supabase Bucket Pronunciation.
  - Tích hợp phím tắt: Nhấn phím `Space` hoặc icon loa để nghe phát âm ngay lập tức.
  - Điều chỉnh tốc độ phát: Hỗ trợ 0.8x (chậm cho người mới) và 1.0x (chuẩn bản ngữ).

---

### Nhóm 4: Thuật Toán Spaced Repetition (SRS SM-2)
- **Mục tiêu:** Ghi nhớ từ vựng vĩnh viễn nhờ lập lịch ôn tập theo đường cong quên lãng Ebbinghaus.
- **Backend (Go + PostgreSQL):**
  - Bảng `user_srs_cards` với chỉ mục `(user_id, due_at)`.
  - Công thức tính toán SM-2:
    - `Again (0)`: `reps = 0, interval = 0, due = now + 10 phút, lapses = lapses + 1`.
    - `Hard (1)`: `interval = max(1, interval * 1.2), due = now + interval ngày`.
    - `Good (2)`: `interval = max(1, interval * easeFactor), due = now + interval ngày`.
    - `Easy (3)`: `easeFactor = easeFactor + 0.15, interval = interval * easeFactor * 1.3`.
  - API `GET /api/srs/due`: Lấy danh sách thẻ đến hạn ôn tập trong ngày.
  - API `POST /api/srs/review`: Ghi nhận đánh giá của người dùng và cập nhật ngày ôn kế tiếp.
- **Frontend (Next.js):**
  - Thêm màn hình ôn tập SRS chuyên dụng với 4 nút hành động: *Quên (Again) • Khó (Hard) • Tốt (Good) • Dễ (Easy)* hiển thị kèm thời gian lặp lại dự kiến (ví dụ: `10m`, `1d`, `3d`, `7d`).

---

### Nhóm 5: Cây Tri Thức & Hệ Sinh Thái Game Hóa Tự Nhiên (Knowledge Tree)
- **Mục tiêu:** Tạo động lực học tập nhẹ nhàng, tập trung vào sự phát triển tri thức thay vì tính năng cạnh tranh ảo.
- **Logic 6 Giai đoạn Sinh trưởng:**
  1. Hạt giống Tri thức (0 - 99 XP)
  2. Mầm xanh Vươn lên (100 - 299 XP)
  3. Cây con Bám rễ (300 - 599 XP)
  4. Vươn cành Tỏa bóng (600 - 999 XP)
  5. Đơm hoa Kết nụ (1000 - 1499 XP)
  6. Kết trái Trí tuệ (1500+ XP)
- **Tích hợp:**
  - Đồng bộ điểm XP và Streak vào PostgreSQL (`users.xp`, `users.streak`).
  - Cập nhật widget [client/src/components/home/PlantGrowthWidget.tsx](file:///d:/WorkSpace/envCode/LearningEnglish/client/src/components/home/PlantGrowthWidget.tsx) hiển thị trạng thái sinh trưởng trang nhã, có thanh tiến độ đến mốc kế tiếp.

---

### Nhóm 6: Từ Điển Ngữ Cảnh Tức Thời (Contextual Bilingual Dictionary)
- **Mục tiêu:** Tra cứu từ vựng ngay khi đang đọc bài học mà không làm gián đoạn mạch tư duy.
- **Backend (Go):**
  - API `GET /api/dictionary/lookup?word={word}`: Tìm kiếm từ điển song ngữ kết hợp dự phòng FNV-1a audio.
- **Frontend (Next.js):**
  - Bắt sự kiện bôi đen từ (`window.getSelection()`) trên toàn bộ văn bản của ứng dụng.
  - Hiển thị pop-up tra từ nhanh với: Từ vựng, phát âm IPA, nút nghe audio, nghĩa tiếng Việt súc tích, và nút "Lưu vào Sổ từ vựng (+)".

---

### Nhóm 7: Phòng Luyện Nói 1-1 (EEL Speaking Practice)
- **Mục tiêu:** Luyện phản xạ giao tiếp tự nhiên trong một không gian học tập trung tính, rõ mục tiêu và tiêu chí đánh giá.
- **Đặc điểm:**
  - Vai trò hiển thị: **EEL Speaking Tutor**; không đặt nhân vật AI làm trung tâm trải nghiệm.
  - Hiệu ứng: Vòng thở âm thanh nhẹ nhàng (breathing ring) thay thế dải sóng âm cyber/neon.
  - Chức năng:
    - Gợi ý chủ đề giao tiếp theo ngày.
    - Nhận diện giọng nói mic qua Web Speech Recognition API.
    - Chỉnh sửa câu nói của học viên theo phong cách tự nhiên của người bản ngữ (*"A native speaker would say..."*).

---

### Nhóm 8: Quản Lý Hồ Sơ & Sao Lưu Dữ Liệu (Backup JSON)
- **Mục tiêu:** Tự chủ dữ liệu học tập cá nhân.
- **Chức năng:**
  - Xem thống kê tiến độ học, số bài hoàn thành, số từ vựng đã nạp vào trí nhớ dài hạn.
  - Nút **"Tải dữ liệu của tôi (.JSON)"**: Xuất toàn bộ tiến độ cá nhân từ PostgreSQL thành file JSON chuẩn ForumFlash để lưu trữ hoặc nhập sang máy khác.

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

### Batch 5 — Text-first UI/UX và Coach workspace (đang thực hiện)

1. Bỏ biểu tượng/emoji trang trí khỏi navigation, bottom dock, thành tích, cây tri thức và các nhãn Coach; giữ văn bản làm tín hiệu chính để dễ đọc và dễ dịch song ngữ.
2. Nâng Coach mission card thành workspace có 4 trạng thái: mục tiêu, luyện nói, phân tích, sửa và ghi nhớ; hiển thị trực tiếp lỗi mở, thẻ đến hạn, kỹ năng trọng tâm và từ mục tiêu.
3. Gắn Coach với Error Vault bằng hành động “Mở kho lỗi sai”, đồng thời cho phép mở nhanh phần điều chỉnh mục tiêu ngay tại nhiệm vụ hiện tại.
4. Kiểm tra lại các breakpoint nhỏ để không còn nút chỉ có icon sau khi loại bỏ icon; chạy lại typecheck, production build và browser smoke test.

### Batch 6 — Professional learning language (đã thực hiện)

1. Đưa ngôn ngữ sản phẩm về hướng nền tảng học tập: Phòng luyện nói, Mục tiêu hôm nay, Đánh giá trình độ, Phản hồi theo tiêu chí và Bản ghi buổi học.
2. Giảm tối đa việc nhắc công nghệ ở trang chủ, header, footer, cài đặt, analytics và các trạng thái trong phòng nói; giữ provider ở lớp kỹ thuật.
3. Chuẩn hoá nhiệm vụ cũ trong `coach_missions` để các phiên đang lưu không làm lộ copy demo cũ; nhiệm vụ mới dùng format `Speaking practice · ...`.
4. Chốt kiểm tra: `npx tsc --noEmit --incremental false`, `npm run build`, `go test ./...`, `go build ./cmd/api`, frontend/backend health và browser smoke test đều đạt.

### Batch 7 — Visual workspace redesign (đã thực hiện)

1. Đổi trang chủ sang bố cục workspace có trọng tâm: hero, mục tiêu hôm nay, tiến độ ngày và điểm cần xử lý tiếp theo.
2. Đưa mục tiêu hôm nay xuống mobile thay vì ẩn hoàn toàn, đồng thời giảm mật độ card bằng tuyến học 3 bước: từ vựng, phản xạ nói, củng cố lỗi sai.
3. Đổi phần đầu phòng luyện nói thành studio header có trạng thái phiên và nhóm điều khiển rõ ràng; dải chỉ số session luôn gọn trên desktop/mobile.
4. Xử lý overflow ở thanh điều hướng nhỏ, kiểm tra lại render thật tại `http://localhost:3000/#speaking` và trang chủ.
5. Nghiệm thu batch bằng production build, typecheck, backend tests, health checks và browser smoke test.

### Batch 8 — Progress command center (đã thực hiện)

1. Tách phần tiến bộ ra thành màn hình điều hành riêng thay vì chỉ đặt biểu đồ ở cuối trang chủ.
2. Gộp dữ liệu XP/streak/Grammar/SRS/Coach và tỷ lệ khắc phục lỗi sai vào các metric có ngữ cảnh.
3. Thêm danh sách hành động tiếp theo có liên kết trực tiếp tới Kho lỗi, Thẻ nhớ và bài ôn 2 phút.
4. Hoàn thiện loading, partial failure, empty state và trạng thái guest để sản phẩm không tạo cảm giác “không có dữ liệu thì không hoạt động”.
5. Nghiệm thu bằng browser smoke test, `npm run build`, TypeScript, `go test ./...`, health frontend/backend và diff check.

### Batch 9 — Email reminders & workout resilience (đã thực hiện)

1. Tạo preferences server-owned cho email reminder với giờ địa phương và timezone IANA; bật reminder chỉ khi tài khoản có email hợp lệ.
2. Chạy scheduler 30 giây, claim một lần theo ngày, retry sau 20 phút khi SMTP lỗi và tạo direct link tới workout đã lưu trong database.
3. Đưa cấu hình lịch nhắc vào Settings, có trạng thái guest, trạng thái SMTP và thông báo lưu thành công/thất bại rõ ràng.
4. Bổ sung fallback workout để guest hoặc lỗi tạm thời vẫn học được; tách rõ local practice và persisted workout để XP không bị ghi nhận sai.
5. Chặn false-positive ở Error Vault khi API tạo thẻ/resolve lỗi; email preview nói rõ đây là preview hay đã gửi thật.
6. Nghiệm thu API, browser interaction, fallback completion, TypeScript, production build, backend tests và health checks.

### Batch 10 — Account-scoped learner preferences & authoritative daily progress (đã thực hiện)

1. Chuyển các thiết lập học tập quan trọng từ localStorage sang bảng `learner_preferences` theo tài khoản.
2. Thêm API đọc/ghi preferences có validation cho trình độ, mục tiêu XP, accent, tốc độ đọc, neural voice, độ chờ, ngôn ngữ và cỡ chữ.
3. Hydrate preferences sau login/restore session và debounce đồng bộ thay đổi từ Settings, giữ fallback local cho guest.
4. Đưa `todayXp` về từ `learning_events` trong `/api/user/progress`, đồng thời đưa preferences vào export JSON.
5. Nghiệm thu migration, API GET/PUT, validation unit tests, TypeScript, production build, backend tests, health và browser runtime.

### Batch 11 — Activity integrity, retry safety & speaking recovery (đã thực hiện)

1. Dùng `learning_events` làm nguồn tính streak, cho phép streak neo ở hôm nay hoặc hôm qua và reset đúng sau ngày bỏ học.
2. Đổi unique idempotency từ toàn hệ thống sang theo tài khoản; cập nhật migration, schema và `ON CONFLICT` của event writer.
3. Kiểm tra retry SRS theo tài khoản, bảo đảm lần gửi lại không cập nhật thẻ hoặc cộng XP lần hai.
4. Đưa XP guest của Speaking sau bước đánh giá thành công; thêm trạng thái lỗi có thể retry và giữ nguyên câu người học vừa gửi.
5. Đồng bộ `messagesRef` khi redo và reset session để retry/đổi tình huống không ghép lịch sử cũ.
6. Chốt bằng backend tests, TypeScript, production build, health checks và diff check.

### Batch 12 — Closed-loop speaking actions & server-authoritative SRS (đã thực hiện)

1. Đưa thao tác “Lưu ôn” trong Speaking vào trạng thái async hoàn chỉnh: disable trong lúc gửi, retry khi lỗi, không false-positive và có phản hồi song ngữ.
2. Đưa quyền cộng XP của quick-card về backend bằng transaction và idempotency theo tài khoản + từ; mọi màn hình Grammar, Vocabulary, Error Vault và Speaking dùng `xpEarned` server trả về.
3. Thêm guard đăng nhập cho các điểm tạo thẻ để guest không rơi vào request lỗi hoặc tưởng đã lưu thành công.
4. Nối Session Summary với bước học kế tiếp: Kho lỗi sai, Micro-workout, Flashcards và bài ngữ pháp được chẩn đoán.
5. Refresh Coach overview sau khi kết thúc phiên, bảo đảm dashboard phản ánh phiên vừa hoàn thành.
6. Nghiệm thu bằng smoke test runtime có kiểm tra lần đầu `5 XP`, retry `0 XP`, một learning event, một SRS card và cleanup/restore dữ liệu demo.

### Batch 13 — Session lifecycle & network resilience (đã thực hiện)

1. Thêm timeout có chủ đích cho AI diagnosis, Speaking evaluation, Coach turn/repair/session để trải nghiệm không bị treo khi provider hoặc mạng không phản hồi.
2. Thêm circuit breaker backend theo provider, cooldown sau lỗi liên tiếp và trạng thái health rõ ràng để tránh retry dồn vào dịch vụ đang lỗi.
3. Chuẩn hoá fallback local thành trạng thái `fallback` có lý do rõ ràng, giữ tính trung thực của điểm tham khảo khi dịch vụ ngoài unavailable.
4. Chặn gửi đồng thời và double-submit ở phòng nói; thêm phản hồi khi hoàn tất phiên hoặc lưu bản ghi không thành công.
5. Giữ chủ đề hiện tại khi bắt đầu phiên mới và tránh hoàn tất Coach session cũ hai lần.
6. Cho phép luyện lại một chủ đề từ Session History, kể cả các phiên custom đã lưu.
7. Chốt bằng typecheck, production build, backend tests và health runtime.

### Batch 14 — Calm text-first Coach & server-owned session outcome (đang thực hiện)

1. Đặt `interactive_chat` làm điểm vào mặc định của phòng luyện nói; chỉ bật voice-call, auto TTS và microphone sau khi người học chọn rõ.
2. Chuẩn hoá ngôn ngữ sản phẩm về `EEL Speaking Tutor`, loại persona/nhãn AI dư thừa khỏi prompt và phần hiển thị để trải nghiệm giống một phòng học có trợ giảng hơn là một chatbot trình diễn.
3. Tạo bộ đánh giá outcome server-owned khi chốt phiên: đọc transcript đã lưu, nhận diện câu hoàn chỉnh, chi tiết hỗ trợ, từ mục tiêu, mẫu sửa và repair đã đạt; trả về `metCount`, `criteria`, `status` và `nextAction` song ngữ.
4. Nối outcome vào Session Summary và giữ live checklist trên mission card, giúp người học thấy rõ mục tiêu trước khi nói và kết quả sau khi chốt.
5. Tách thư mục build dev khỏi `.next` production bằng `NEXT_DIST_DIR=.next-dev`, sau đó kiểm tra lại CSS/chunks và browser runtime trước khi nghiệm thu.
6. Nghiệm thu batch bằng `npx tsc --noEmit --incremental false`, `go test ./...`, `git diff --check`, frontend/backend health và browser acceptance desktop/mobile.

### Batch 15 — Readable typography & responsive metric cards (đã thực hiện)

1. Đưa cỡ chữ mặc định về ngưỡng đọc thoải mái hơn, tăng line-height và nới tracking cho nội dung học tập.
2. Nâng các nhãn compact 9–11px lên mức tối thiểu dễ đọc, đặc biệt trong chatbot và bảng phản hồi.
3. Sửa các thẻ trạng thái/kết quả/trọng tâm của Speaking để không cắt nhãn trên mobile khi typography lớn hơn.
4. Chốt bằng typecheck, production build và browser smoke check sau khi CSS hot reload.

### Batch 16 — Coach V3 task-first loop & evidence-based repair (đã thực hiện)

1. Đổi điểm vào của phòng nói thành nhiệm vụ rõ ràng trước lượt đầu: mục tiêu, thời lượng, trọng tâm, số lượt và ngôn ngữ hữu ích được trình bày trước khi người học bắt đầu.
2. Thêm trạng thái phiên có ngữ nghĩa (`pre_task`, `active`, `support`, `repair`, `summary`, `complete`) để UI, API và dữ liệu lưu trữ dùng cùng một state machine.
3. Bổ sung thang hỗ trợ 4 mức: nhắc lại câu hỏi, từ khóa, khung câu và mẫu tham khảo; người học tự chọn mức hỗ trợ thay vì bị chatbot chen ngang.
4. Bổ sung vòng sửa lỗi khép kín: hiển thị câu sửa có bằng chứng, cho phép gõ hoặc nói lại, chỉ ghi nhận repair khi đạt; guest vẫn có fallback cục bộ, tài khoản thật đi qua endpoint server.
5. Chặn điểm số sớm: trước khi có đủ bằng chứng, giao diện hiển thị trạng thái tham khảo và số lượt cần thêm thay vì điểm chính thức.
6. Mở rộng schema/migration với task metadata, support/repair counters, scoring source và `coach_feedback_items` để phục vụ SRS/weekly recovery ở các batch sau.
7. Nghiệm thu frontend production build, backend tests với cache riêng, health/database runtime và browser smoke flow `pre-task → start → support → turn`.

Ranh giới nghiệm thu còn lại: cần chạy thêm luồng tài khoản đăng nhập với provider LLM đã xác thực để xác nhận repair do server trả về và kiểm tra đầy đủ trên mobile thật.

### Batch 17 — Grounded tutor response planner (đã thực hiện)

1. Tách quyết định hội thoại khỏi câu chữ bằng response planner dùng chung cho LLM và smart-rules: `dialogueMove`, `responseAnchor`, `followUpType`, `directAnswer`, `microCorrection`.
2. Bổ sung task context vào prompt LLM: loại nhiệm vụ, kịch bản, mục tiêu giao tiếp, tiêu chí đạt và thang hỗ trợ; model phải trả lời đúng ngữ cảnh nhiệm vụ thay vì chat tự do.
3. Ép phản hồi bám một chi tiết thật trong transcript, tránh các mẫu chung như “tell me more”, “great example” và câu hỏi đã xuất hiện trước đó.
4. Khi người học hỏi trực tiếp, tutor phải trả lời ngắn gọn trước rồi mới hỏi một câu mở rộng; khi có lỗi, chỉ đưa một micro-correction có tác động cao để không làm quá tải.
5. Nâng fallback thành hội thoại có ngữ nghĩa: trích xuất cụm tự nhiên như “working from home”, “busy day at work”, chọn câu hỏi theo story/opinion/plan/preference/question và sinh suggestions bám câu hỏi.
6. Thêm unit tests và runtime smoke tests cho anchor, câu hỏi không lặp, sửa lỗi “depend of → depend on”, direct answer và bảo toàn phản hồi LLM đã có bằng chứng.

### Batch 18 — Context-aware language repair & natural anchors (đã thực hiện)

1. Tách pre-send checker thành hai lớp: chính tả thật và các sửa câu có độ tin cậy cao như giới từ/collocation; không gắn nhãn `depend of → depend on` là lỗi chính tả.
2. Loại duplicate diagnosis giữa quick checker và bộ phát hiện ngữ pháp; mỗi lỗi chỉ xuất hiện một lần trong bảng sửa và đi đúng nhóm `Giới từ`, `Ngữ pháp` hoặc `Chính tả`.
3. Giữ nút sửa nhanh nhưng đổi nhãn theo loại lỗi (`Chính tả` hoặc `Gợi ý sửa câu`) để người học hiểu hệ thống đang sửa điều gì.
4. Chuẩn hóa anchor quan hệ thành cụm tự nhiên như `communication with my manager`, tránh tạo cụm máy móc kiểu `manager communication` khi sinh câu hỏi tiếp nối.
5. Bổ sung regression test cho anchor quan hệ, chạy backend test với `GOCACHE` riêng, production build và kiểm tra diff whitespace.
6. Browser acceptance cuối: guest flow phải hiển thị phản hồi có bằng chứng, câu hỏi theo bước tiếp theo, một micro-correction ưu tiên và không lặp nhãn chính tả cho lỗi giới từ.

### Batch 19 — Discourse-aware response composer & mission-grounded intelligence (đã thực hiện)

1. Nhận diện quan hệ ý nghĩa trong câu người học (`because`, `so`, `therefore`, mục tiêu, kết quả, tương phản và mốc thời gian), thay vì chỉ đếm từ khóa hoặc sửa từng câu rời rạc.
2. Sinh `responseEvidence` theo cấu trúc thật của phát ngôn: claim → reason, intention → goal, choice → situation, event → result; không hỏi lại “why” khi người học đã nêu lý do.
3. Tạo follow-up theo scenario và anchor cụ thể: làm việc từ xa, trao đổi với quản lý, dùng tiếng Anh trong công việc; mỗi câu hỏi phải có đối tượng, tình huống hoặc kết quả để người học trả lời được ngay.
4. Với câu hỏi trực tiếp hoặc yêu cầu sửa câu, tutor trả lời trước bằng câu tự nhiên/cách sửa có lý do, sau đó mới mở rộng bằng một nhiệm vụ reuse/repair; không dùng phản hồi khen chung chung thay cho hướng dẫn.
5. Đồng bộ mission context từ UI qua API và prompt/fallback: task type, scenario, communication goals, success criteria, support policy, input mode và độ tin cậy transcript cùng tham gia vào quyết định response.
6. Làm parity giữa LLM planner và local smart-rules để khi provider chưa xác thực, trải nghiệm vẫn giữ được cùng chất lượng cấu trúc: bằng chứng cụ thể, một sửa lỗi ưu tiên, direct answer và follow-up có mục đích.
7. Nghiệm thu bằng unit tests cho causal/goal clause, direct question, correction request, remote-work/manager context; production build, backend tests và browser acceptance với transcript thực tế.

### Batch 20 — Human tutor language & context-specific practice prompts (đã thực hiện)

1. Loại các nhãn kỹ thuật lọt vào câu trả lời người học như `claim-and-reason`, `high-impact correction` và `collocation`; thay bằng cách giải thích tự nhiên, dễ hiểu với người học B1–B2.
2. Làm ví dụ luyện nói phụ thuộc vào anchor và lý do thật trong transcript: remote work có focused tasks/check-ins; communication with my manager có clarify priorities/next step; không còn dùng cùng mẫu `daily life` cho mọi chủ đề.
3. Giữ parity giữa backend planner và local fallback cho wording sửa lỗi, evidence, tiered suggestions và direct answer để guest không nhận phiên bản sơ khai hơn tài khoản thật.
4. Regression acceptance: response phải nhắc đúng reason/goal, micro-correction phải giải thích được vì sao sửa, suggestion phải có hành động hoặc tình huống cụ thể, và console không có lỗi.

### Batch 21 — Speaking viewport fit & collision-free controls (đã thực hiện)

1. Sửa lỗi nhãn của nút icon-only bị CSS chèn ra ngoài kích thước nút, gây đè lên nút trung tâm trong voice dock.
2. Đổi replay/end-call thành nút có nhãn thật, kích thước co theo nội dung và tự xuống dòng khi viewport hẹp.
3. Thu nhỏ voice orb, giảm khoảng cách và padding, giới hạn stage theo chiều cao viewport và cho phép scroll nội bộ để không đẩy dock ra ngoài màn hình.
4. Làm dock điều khiển sticky ở đáy vùng voice, giữ ba hành động chính luôn dễ chạm mà không che nội dung.
5. Giảm chiều cao workspace chat theo viewport, thêm `break-words` cho message/suggestion để câu dài không tràn hoặc đè layout.
6. Nghiệm thu production build, browser visual check ở viewport hẹp, kiểm tra dock `Nghe lại / Nói xong / Dừng` và console không lỗi.

### Batch 22 — EEL topic favicon & browser identity (đã thực hiện)

1. Tạo favicon SVG riêng cho EEL với nền teal, dấu hội thoại và chữ `EEL` để nhận diện rõ ở kích thước tab nhỏ.
2. Nối favicon cho browser tab, shortcut và Apple/mobile bookmark qua Next metadata.
3. Đặt theme color teal đồng bộ với nhận diện EEL bằng `viewport` API đúng chuẩn Next hiện tại.
4. Nghiệm thu asset trả `200 image/svg+xml`, production build và reload browser preview.

### Batch 23 — Compact browser title (đã thực hiện)

1. Rút gọn document title dùng trên browser tab thành `EEL English E-learning` để tránh chữ bị cắt và giảm cảm giác chật ở tab.
2. Giữ nguyên description SEO đầy đủ cùng heading và nội dung nhận diện bên trong ứng dụng.
3. Nghiệm thu bằng production build, HTTP preview và reload tab đang mở.

### Batch 24 — Language-aware typography (đã thực hiện)

1. Thay cặp font cũ bằng Noto Sans cho tiếng Việt và DM Sans cho tiếng Anh; cả hai đều có fallback hệ thống để giao diện không vỡ khi font ngoài chưa tải.
2. Đổi Tailwind `font-sans`, `font-heading` và `font-reading` sang CSS variables để toàn bộ màn hình dùng cùng một hệ typography.
3. Đồng bộ `data-language` và thuộc tính `lang` trên thẻ `html` mỗi khi người học chuyển VI/EN, bao gồm cả ngôn ngữ được khôi phục từ localStorage hoặc tài khoản.
4. Giữ JetBrains Mono riêng cho IPA/mã số, không để font giao diện làm sai nhịp đọc các nội dung kỹ thuật.
5. Nghiệm thu bằng build, kiểm tra HTTP title và browser QA ở cả trạng thái VI/EN.

### Batch 25 — Header theme control as icon (đã thực hiện)

1. Thay nút chữ `Nền tối/Nền sáng` bằng icon Moon/Sun kích thước 36×36px để header nhẹ và đồng bộ với nhóm control dạng pill.
2. Giữ trạng thái rõ ràng bằng màu accent khác nhau, hover nhẹ, `title`, `aria-label` và `aria-pressed`; icon chỉ là lớp hiển thị, không làm mất khả năng sử dụng.
3. Vô hiệu pseudo-label của hệ icon legacy riêng cho control này để không lặp chữ hoặc đè layout.
4. Nghiệm thu ở light/dark theme, viewport desktop và production build.

### Batch 26 — Diagnostic error matrix v1 (đã thực hiện, còn nghiệm thu dữ liệu thật)

1. Chuyển khu vực Analytics của Error Vault từ chỉ có biểu đồ tuần thành màn hình ma trận chủ đề × kỹ năng.
2. Tái sử dụng dữ liệu lỗi thật đang có (`topic`, `skill/category`, `severity`, `occurrenceCount`, `masteryStatus`) để không tạo số liệu giả.
3. Hiển thị heatmap theo mức tác động, tổng lỗi mở, số chủ đề và số ô ưu tiên; ô có thể bấm để mở các câu sai thật bên dưới.
4. Từ chi tiết ô ma trận có thể đi thẳng sang bài ôn 2 phút, nối chẩn đoán với hành động sửa lỗi.
5. Đã thêm endpoint tổng hợp server-side có kiểm soát quyền, giới hạn ví dụ trả về theo cell và fallback client-side khi API chưa sẵn sàng.
6. Phần còn lại của batch là taxonomy concept dùng chung cho Exam Engine/Speaking và nghiệm thu trên tài khoản có dữ liệu lỗi thật.

### Batch 27 — Server-authoritative diagnostic matrix (đã thực hiện)

1. Tạo `GET /api/mistakes/matrix` để tổng hợp trực tiếp từ `user_mistakes`, chỉ lấy lỗi chưa khắc phục và không cho phép đọc chéo dữ liệu người học.
2. Chuẩn hóa bốn kỹ năng (`grammar`, `vocabulary`, `pronunciation`, `fluency`) và severity ở backend để dashboard, Exam Engine và Speaking có thể dùng cùng quy tắc ưu tiên.
3. Trả về số lỗi mở, số chủ đề, ô ưu tiên, tác động, số lần lặp và tối đa năm ví dụ/cell; UI ưu tiên dữ liệu server, chỉ fallback sang dữ liệu vault đã tải.
4. Giữ CTA từ cell chẩn đoán sang bài ôn 2 phút để ma trận không dừng ở báo cáo mà tạo hành động khắc phục.
5. Đã nghiệm thu TypeScript, production build, backend tests với `GOCACHE` riêng và preview HTTP 200; còn cần test account thật để xác nhận heatmap có dữ liệu thực tế.

### Batch 28 — Adaptive exam practice v1 (đã thực hiện)

1. Thêm tab `Luyện đề` độc lập, dùng chung ngân hàng Grammar/Vocabulary hiện có và tự fallback về dữ liệu local khi Go API không sẵn sàng.
2. Cung cấp hai chế độ `Cân bằng` và `Ưu tiên lỗi sai`, số câu 8/12/20, mục tiêu CEFR theo cài đặt người học và bộ đếm thời gian theo phiên.
3. Mỗi câu có trạng thái chọn → kiểm tra → giải thích; kết quả cuối tách theo Grammar/Vocabulary và liệt kê các câu cần đưa vào vòng ôn tiếp theo.
4. Thêm `POST /api/exams/submit`: ghi kết quả, cập nhật learner skill states, gom lỗi sai trùng concept và cộng XP trong một transaction có idempotency.
5. Nối kết quả về Error Vault/Diagnostic Matrix và giữ luồng khách có thể làm đề nhưng yêu cầu đăng nhập để đồng bộ.
6. Đã nghiệm thu frontend build/type-check, backend tests, backend health/database runtime, endpoint matrix từ chối truy cập khi thiếu auth và browser smoke flow chọn → kiểm tra → giải thích.

### Batch 29 — Dedicated auth page & meaningful icon system (đã thực hiện)

1. Chuyển login/register từ popup sang trang xác thực riêng tại route hash `#auth`, giữ nguyên luồng quay lại đúng tab trước đó.
2. Thiết kế lại trang xác thực theo bố cục full-page responsive, có chuyển đổi đăng nhập/đăng ký, validation cơ bản, demo account, language switch và theme control.
3. Khôi phục icon cho các thao tác có ý nghĩa: đóng popup/thông báo, quay lại, đăng nhập, đăng ký, tra cứu, kho lỗi, cài đặt, streak, đăng xuất và theme.
4. Duy trì nguyên tắc không dùng icon trang trí tràn lan; icon-only control có `aria-label`, tooltip/trạng thái cần thiết và không còn pseudo-label gây đè chữ.
5. Nghiệm thu: click `Đăng nhập` từ `#practice` mở `#auth`, chuyển `Tạo tài khoản`, quay lại đúng `#practice`; type-check/build pass, còn cảnh báo runtime hiện tại chỉ là API Go chưa chạy nên app dùng fallback local.

### Batch 30 — Repository layout & backend layer boundaries (đã thực hiện)

1. Gom cache Go, log runtime, binary build thử, template `.env.example` và script kiểm tra vào `run_test/`; giữ `.git`, `.gitignore` và cache framework cần thiết ở đúng vị trí vận hành.
2. Giữ `server/cmd/api/main.go` làm entrypoint mỏng, chỉ gọi `internal/api.Run()`, để việc build/run không phụ thuộc vào một file handler khổng lồ trong `cmd`.
3. Chuyển API implementation sang `server/internal/api`, giữ các module theo domain hiện có: auth, coach, diagnostic, exam, learning, LLM, speaking, reminder và tutor.
4. Tách route registration thành các group `routes_auth`, `routes_curriculum`, `routes_learning`, `routes_ai`, `routes_speaking`, `routes_diagnostic`, `routes_analytics` và `routes_workout`; `routes.go` chỉ còn composition.
5. Tách persistence bootstrap và embedded SQL migrations sang `server/internal/storage`, với `EnsureSchemaAndSeed` nhận dependency cần thiết từ API thay vì phụ thuộc ngược vào HTTP layer.
6. Cập nhật README/.gitignore và nghiệm thu `gofmt`, `go test ./...`, `go build ./cmd/api`; chưa đổi contract endpoint hoặc schema dữ liệu người học.

### Batch 31 — Backend test workspace (đã thực hiện)

1. Di chuyển toàn bộ `*_test.go` khỏi `server/internal/api` vào `server/test/api` để source production không bị trộn với test.
2. Chuyển test sang package ngoài `api_test`, vẫn giữ coverage cho auth, coach, diagnostic, exam, rate-limit, LLM circuit, preferences, streak và tutor response.
3. Thêm `internal/api/test_exports.go` với các adapter `ForTest` tối thiểu; không thêm endpoint và không thay đổi API contract.
4. Thêm hướng dẫn chạy test tại `server/test/README.md` và nghiệm thu `go test ./...` pass.


### Batch 32 — Speaking Coach learning loop (đã thực hiện)

1. Thêm `nextLearningAction` cho mỗi lượt nói: hệ thống chọn đúng một việc tiếp theo theo lỗi ưu tiên, mục tiêu hội thoại và mức độ hiện tại (`repair → reuse → transfer` hoặc mở rộng lý do/ví dụ/đối chiếu/tóm tắt).
2. Đồng bộ action này qua LLM, smart-rules server và fallback offline; mỗi action có câu mẫu, sentence frame, mẫu mục tiêu, tiêu chí nghiệm thu và gợi ý hỗ trợ song ngữ.
3. Bổ sung card hành động trong chat và Coach Panel với nút nghe mẫu/nói theo mẫu, để phản hồi biến thành thao tác luyện tập ngay thay vì chỉ đọc phân tích.
4. Sau khi bài sửa đạt, chuyển tự động sang nhiệm vụ transfer trong ngữ cảnh mới để kiểm tra người học đã dùng được mẫu hay mới chỉ lặp lại câu mẫu.
5. Truyền `SpeechRecognitionResult.confidence` từ trình duyệt vào API; khi độ tin cậy thấp, Coach chuyển sang xác nhận transcript và không chẩn đoán lỗi ngôn ngữ sai.
6. Thêm test backend cho repair-and-reuse, transfer sau khi đã có lý do và low-confidence voice; nghiệm thu Go test và TypeScript type-check.

### Batch 33 — Conversational tutor response v1 (đã thực hiện)

1. Thay lớp ghép câu trả lời kiểu báo cáo (`You gave a clear reason...`, `One useful correction...`) bằng composer hội thoại ngắn, có nhịp mở lời tự nhiên → một sửa lỗi trọng tâm → một câu hỏi tiếp nối.
2. Giữ riêng phần chẩn đoán sâu, `responseEvidence` và `nextLearningAction` trong metadata để chatbot nói tự nhiên mà hệ thống vẫn đủ dữ liệu cho Coach Panel, analytics và vòng luyện repair/transfer.
3. Áp dụng cùng một bộ quy tắc cho smart-rules backend và fallback offline frontend, tránh khác trải nghiệm khi API/LLM tạm thời không sẵn sàng.
4. Thêm bộ lọc các mẫu câu nghe như template đánh giá, đồng thời yêu cầu LLM không đưa ngôn ngữ chấm điểm vào `aiReplyText`.
5. Cập nhật câu hỏi follow-up generic theo hướng đời thường hơn, bám vào tình huống thật thay vì hỏi lặp “vì sao” hoặc “kể thêm”.
6. Nghiệm thu bằng test regression tutor, test natural-language mới, Go test, TypeScript check và production build.
