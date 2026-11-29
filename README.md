# VividEnglish — Bilingual English Learning Platform & Voice AI Studio

Nền tảng tự học tiếng Anh chuẩn Cambridge & CEFR (`A1`–`C2`) song ngữ Anh–Việt, gồm lộ trình ngữ pháp 101 bài, kho ~9.922 từ vựng Oxford & IELTS, thẻ ghi nhớ SM-2, kho chẩn đoán lỗ hổng & bài ôn 2 phút, từ điển tra nhanh (`Ctrl+K` / bôi đen từ), và phòng luyện nói Voice AI kiểu ChatGPT Voice (`Emma`).

---

## 1. Tech Stack & Directory Layout

- **Frontend (`client/`)**: Next.js 14 (`14.2.18`), React 18, TypeScript (`5.6.3`), Tailwind CSS (`3.4.15`), Lucide Icons.
- **Backend (`server/`)**: Go (`cmd/api` gồm `main.go`, `helpers.go`, `llm.go`), `github.com/lib/pq`, PostgreSQL (`vivid_english`).
- **AI / Voice**:
  - Conversation & grammar diagnosis (`server/cmd/api/llm.go`): hỗ trợ `GEMINI_API_KEY` (mặc định `gemini-3-flash-preview`), `GROQ_API_KEY`, `OPENAI_API_KEY`, `OPENROUTER_API_KEY`, `LLM_API_KEY` (`LLM_BASE_URL`), `OLLAMA_URL`, hoặc fallback built-in ESL engine (`smart-rules`).
  - Neural TTS (`POST /api/ai/tts`): sử dụng `gemini-2.5-flash-preview-tts` (trả audio WAV `RIFF`) với fallback Web Speech API.

```text
LearningEnglish/
├── client/
│   ├── src/
│   │   ├── app/                  # layout.tsx, globals.css, page.tsx
│   │   ├── components/
│   │   │   ├── ai/               # SpeakingChatbot.tsx (GPT Voice Orb & Chat Studio)
│   │   │   ├── analytics/        # WeeklyRecoveryChart.tsx
│   │   │   ├── auth/             # AuthModal.tsx
│   │   │   ├── diagnostic/       # ErrorVaultModal.tsx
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
    ├── cmd/api/                  # main.go, helpers.go, llm.go (MUST run/build package `./cmd/api`)
    ├── data/crawled/             # grammar/a1..c2.json (101 units), vocabulary_cards/, vocabulary_exercises/
    ├── db/schema.sql             # PostgreSQL tables
    ├── .env.example              # AI provider & model template
    └── go.mod
```

---

## 2. Prerequisites

- **Node.js** >= 18 & **npm**
- **Go** >= 1.22 (tested with `go.mod` `1.27.0`)
- **PostgreSQL** running locally with empty database `vivid_english` created (`CREATE DATABASE vivid_english;`).
  - On first startup, `server/cmd/api` (`bootstrap.go`) **automatically creates all tables** and seeds the **101 CEFR grammar lessons**, **31 Oxford/IELTS vocabulary topics**, and **demo student account** (`student@vividenglish.edu.vn` / `123456`) from `server/data/crawled/`.

---

## 3. Environment Variables

### Backend (`server/.env` or shell environment)
Copy `server/.env.example` to `server/.env` if needed (`loadDotEnv()` checks `.env`, `server/.env`, `../.env` without overwriting existing env vars):

| Variable | Default / Notes |
| --- | --- |
| `PORT` | `8080` |
| `DATABASE_URL` | `postgres://postgres:123456@localhost:5432/vivid_english?sslmode=disable` |
| `GEMINI_API_KEY` | Recommended (`GEMINI_MODEL` defaults to `gemini-3-flash-preview`) |
| `GROQ_API_KEY` | Optional (`GROQ_MODEL` defaults to `llama-3.3-70b-versatile`) |
| `OPENAI_API_KEY` | Optional (`OPENAI_MODEL` defaults to `gpt-4o-mini`) |
| `OPENROUTER_API_KEY` | Optional (`OPENROUTER_MODEL` defaults to `google/gemini-2.0-flash-001`) |
| `OLLAMA_URL` | Optional local LLM (e.g. `http://localhost:11434/v1`) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | Optional email nudge delivery |

### Frontend (`client/`)
- `NEXT_PUBLIC_API_URL` (optional, defaults to `http://localhost:8080/api`).

---

## 4. Quick Start (For Agents & Developers)

> **Important Go Rule**: Do **NOT** run `go run cmd/api/main.go` alone — `main.go` depends on `helpers.go` and `llm.go` in the same package. Always target `./cmd/api`.

### Terminal 1 — Start Go Backend (`http://localhost:8080`)
```powershell
cd server
go run ./cmd/api
```
Or build & run the Windows binary:
```powershell
cd server
go build -o api_server.exe ./cmd/api
.\api_server.exe
```

### Terminal 2 — Install & Start Next.js Frontend (`http://localhost:3000`)
```powershell
cd client
npm install   # first time only
npm run dev
```

Open `http://localhost:3000`.
- **Demo student account**: `student@vividenglish.edu.vn` / `123456` (also available as a 1-click sign-in inside the Auth modal).
- **Language toggle (`VI` / `EN`)**: Topbar switches both UI and lesson/vocabulary content cleanly (`#home`, `#roadmap`, `#topics`, `#flashcards`, `#speaking`, `#customDecks`).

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
   go build -o api_server.exe ./cmd/api
   ```
3. **Runtime Health & AI Smoke Checks**:
   - `GET http://localhost:8080/api/ai/status` -> returns JSON with active `provider` and `model`.
   - `GET http://localhost:8080/api/dictionary/lookup?word=resilience` -> returns PostgreSQL lexicon entry + IPA + examples.
   - `GET http://localhost:8080/api/grammar/lesson?id=a1-word-order` -> returns bilingual unit (`title`, `titleVi`, `summaryEn`, `formulaEn`, `pool`).
   - `GET http://localhost:3000` -> returns `HTTP 200`.
4. **Windows Tooling Note**: When starting `api_server.exe` after an edit to `server/cmd/api/*.go`, stop any existing process bound to port `8080` before rebuilding and restarting.
