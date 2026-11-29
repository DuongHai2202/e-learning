# VividEnglish — Kế Hoạch Triển Khai Chi Tiết Từng Nhóm Chức Năng (Plan)

> Dự án: **VividEnglish** (Nền tảng Tự học Tiếng Anh Song ngữ Chuẩn Cambridge & CEFR)  
> Kiến trúc: **Monorepo** (`client/` Next.js 14 App Router + `server/` Golang REST API + **PostgreSQL 18**)  
> Phong cách thiết kế: **Oxford Royal Blue & Living Emerald**, giao diện sách giáo khoa hiện đại, trang nhã, **tuyệt đối không dùng tag pills/badge capsules/chips hoặc giao diện robot AI**.

---

## Danh Sách 8 Nhóm Chức Năng Cốt Lõi Từ ForumFlash

```mermaid
flowchart TD
    A["VividEnglish Core Platform"] --> G1["1. Ngữ pháp 6 bậc CEFR (101 bài)"]
    A --> G2["2. Từ vựng Chuyên sâu (10.000 từ)"]
    A --> G3["3. Audio Phát âm Native (FNV-1a)"]
    A --> G4["4. Ôn tập Ngắt quãng (SRS SM-2)"]
    A --> G5["5. Cây Tri thức & Động lực (XP/Streak)"]
    A --> G6["6. Từ điển Ngữ cảnh (Bôi đen tra từ)"]
    A --> G7["7. Gia sư Đàm thoại 1-1 (Emma Crawford)"]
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

### Nhóm 7: Đối Tác Luyện Nói 1-1 (Emma Crawford Speaking Partner)
- **Mục tiêu:** Luyện phản xạ giao tiếp tự nhiên với gia sư bản ngữ Oxford, bỏ hoàn toàn phong cách AI robot.
- **Đặc điểm:**
  - Nhân vật: **Emma Crawford** (Gia sư đàm thoại Oxford, Anh Quốc).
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

