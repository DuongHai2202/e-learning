# EEL English E-learning — Bilingual English Learning Platform & Speaking Practice Studio

Nền tảng tự học tiếng Anh chuẩn Cambridge & CEFR (`A1`–`C2`) song ngữ Anh–Việt, gồm lộ trình ngữ pháp 101 bài, kho ~9.922 từ vựng Oxford & IELTS, luyện đề thích ứng 8/12/20 câu, thẻ ghi nhớ SM-2, kho chẩn đoán lỗ hổng & bài ôn 2 phút, từ điển tra nhanh (`Ctrl+K` / bôi đen từ), và phòng luyện nói phản xạ theo tiêu chí.

---

## 1. Tech Stack & Directory Layout

- **Frontend (`client/`)**: Next.js 14 (`14.2.18`), React 18, TypeScript (`5.6.3`), Tailwind CSS (`3.4.15`), Lucide Icons.
- **Backend (`server/`)**: Go với entrypoint mỏng ở `cmd/api`, API/domain module ở `internal/api`, persistence/bootstrap ở `internal/storage`, `github.com/lib/pq`, PostgreSQL (`vivid_english`).
- **AI / Voice**:
  - Conversation & grammar diagnosis (`server/internal/api/llm.go`): hỗ trợ `GEMINI_API_KEY` (mặc định `gemini-3-flash-preview`), `GROQ_API_KEY`, `OPENAI_API_KEY`, `OPENROUTER_API_KEY`, `LLM_API_KEY` (`LLM_BASE_URL`), `OLLAMA_URL`, hoặc fallback built-in ESL engine (`smart-rules`).
  - Neural TTS (`POST /api/ai/tts`): sử dụng `gemini-2.5-flash-preview-tts` (trả audio WAV `RIFF`) với fallback Web Speech API.

```text
LearningEnglish/
├── run_test/                    # cache, log, binary và script kiểm thử local (đã ignore)
│   ├── bin/
│   ├── cache/
│   ├── config/.env.example       # template biến môi trường local
│   ├── logs/
│   ├── scripts/
│   └── README.md
├── client/
│   ├── src/
│   │   ├── app/                  # layout.tsx, globals.css, page.tsx
│   │   ├── components/
│   │   │   ├── ai/               # SpeakingChatbot.tsx (Speaking Practice Studio)
│   │   │   ├── analytics/        # WeeklyRecoveryChart.tsx
│   │   │   ├── auth/             # AuthPage.tsx, AuthModal.tsx
│   │   │   ├── diagnostic/       # ErrorVaultModal.tsx, DiagnosticMatrix.tsx
│   │   │   ├── exam/             # ExamPracticeView.tsx (adaptive exam practice)
│   │   │   ├── dictionary/       # SmartDictionaryModal.tsx, SelectionLookupTooltip.tsx
│   │   │   ├── flashcards/       # FlashcardStudy.tsx, CustomDeckManager.tsx
│   │   │   ├── home/             # HomeOverview.tsx (Live Learning Cockpit)
│   │   │   ├── layout/           # Topbar.tsx, Footer.tsx
│   │   │   ├── roadmap/          # RoadmapView.tsx, GrammarLessonModal.tsx
│   │   │   ├── settings/         # LearnerSettingsModal.tsx
│   │   │   ├── vocabulary/       # VocabularyView.tsx
│   │   │   └── workout/          # DailyMicroWorkoutModal.tsx
│   │   ├── context/              # LearningContext.tsx (progress, prefs, toasts, hash sync)
│   │   ├── lib/                  # api.ts, aiService.ts
│   │   └── utils/                # speech.ts, i18nData.ts
│   └── package.json
└── server/
    ├── cmd/
    │   ├── api/main.go           # executable entrypoint; delegates to internal/api.Run()
    │   └── seed/main.go          # explicit data seeder
    ├── internal/
    │   ├── api/                  # HTTP server, route assembly and domain modules
    │   │   ├── runtime.go        # process wiring
    │   │   ├── server.go         # Server, DB handle and CORS boundary
    │   │   ├── routes.go         # route composition only
    │   │   ├── routes_*.go       # auth, curriculum, learning, AI, speaking, diagnostic, email, workout
    │   │   ├── auth*.go
    │   │   ├── coach_v2*.go
    │   │   ├── diagnostic_matrix*.go
    │   │   ├── exam_practice*.go
    │   │   ├── learning_*.go
    │   │   ├── speaking_coach.go
    │   │   └── tutor_response*.go
    │   └── storage/               # database bootstrap and embedded migrations
    │       ├── bootstrap.go
    │       ├── migrations.go
    │       └── migrations/*.sql
    ├── test/
    │   ├── api/                   # external API/unit tests (api_test)
    │   └── README.md
    ├── data/crawled/             # grammar/a1..c2.json (101 units), vocabulary_cards/, vocabulary_exercises/
    ├── db/schema.sql             # PostgreSQL tables
    └── go.mod
```

---

## 2. Prerequisites

- **Node.js** >= 18 & **npm**
- **Go** >= 1.22 (tested with `go.mod` `1.27.0`)
- **PostgreSQL** running locally with empty database `vivid_english` created (`CREATE DATABASE vivid_english;`).
  - On first startup, `server/internal/storage/bootstrap.go` **automatically creates all tables** and seeds the **101 CEFR grammar lessons**, **31 Oxford/IELTS vocabulary topics**, and **demo student account** (`student@vividenglish.edu.vn` / `123456`) from `server/data/crawled/`.

---

## 3. Environment Variables

### Backend (`server/.env` or shell environment)
Copy `run_test/config/.env.example` to `server/.env` if needed (`loadDotEnv()` checks `.env`, `server/.env`, `../.env` without overwriting existing env vars):

| Variable | Default / Notes |
| --- | --- |
| `PORT` | `8080` |
| `DATABASE_URL` | `postgres://postgres:123456@localhost:5432/vivid_english?sslmode=disable` |
| `GEMINI_API_KEY` | Recommended (`GEMINI_MODEL` defaults to `gemini-3-flash-preview`) |
| `GROQ_API_KEY` | Optional (`GROQ_MODEL` defaults to `llama-3.3-70b-versatile`) |
| `OPENAI_API_KEY` | Optional (`OPENAI_MODEL` defaults to `gpt-4o-mini`) |
| `OPENROUTER_API_KEY` | Optional (`OPENROUTER_MODEL` defaults to `google/gemini-2.0-flash-001`) |
| `OLLAMA_URL` | Optional local LLM (e.g. `http://localhost:11434/v1`) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | SMTP credentials for automatic and one-click email reminders; without them the app returns a preview only |
| `PUBLIC_APP_URL` | Public frontend URL used in one-click workout links (defaults to `http://localhost:3000`) |
| `REMINDER_SCHEDULER_ENABLED` | Optional; set to `false` to disable the 30-second reminder worker (enabled by default) |

### Frontend (`client/`)
- `NEXT_PUBLIC_API_URL` (optional, defaults to `http://localhost:8080/api`).

---

## 4. Quick Start (For Agents & Developers)

> **Important Go Rule**: Build/run the backend from the package root with `./cmd/api`; the entrypoint now delegates to `internal/api.Run()` and the API implementation is kept behind Go's `internal/` boundary.

### Terminal 1 — Start Go Backend (`http://localhost:8080`)
```powershell
cd server
go run ./cmd/api
```
Or build & run the Windows binary:
```powershell
cd server
go build -o ..\run_test\bin\eel-api.exe ./cmd/api
..\run_test\bin\eel-api.exe
```

### Terminal 2 — Install & Start Next.js Frontend (`http://localhost:3000`)
```powershell
cd client
npm install   # first time only
npm run dev
```

Open `http://localhost:3000`.
- **Demo student account**: `student@vividenglish.edu.vn` / `123456` (also available as a 1-click sign-in inside the Auth modal).
- **Language toggle (`VI` / `EN`)**: Topbar switches both UI and lesson/vocabulary content cleanly (`#home`, `#roadmap`, `#topics`, `#practice`, `#flashcards`, `#speaking`, `#customDecks`).

---

## 5. Verification Checklist (Run Before Reporting Done)

1. **TypeScript Check**:
   ```powershell
   cd client
   npx tsc --noEmit
   ```
2. **Backend Build Check**:
   ```powershell
   cd server
   go build -o ..\run_test\bin\eel-api.exe ./cmd/api
   ```
3. **Runtime Health & AI Smoke Checks**:
   - `GET http://localhost:8080/api/ai/status` -> returns JSON with active `provider` and `model`.
   - `GET http://localhost:8080/api/dictionary/lookup?word=resilience` -> returns PostgreSQL lexicon entry + IPA + examples.
   - `GET http://localhost:8080/api/grammar/lesson?id=a1-word-order` -> returns bilingual unit (`title`, `titleVi`, `summaryEn`, `formulaEn`, `pool`).
   - `GET http://localhost:3000` -> returns `HTTP 200`.
4. **Windows Tooling Note**: When starting a binary after an edit to `server/internal/api/*.go` or `server/internal/storage/*.go`, stop any existing process bound to port `8080` before rebuilding and restarting. Put local binaries/logs in `run_test/`.
