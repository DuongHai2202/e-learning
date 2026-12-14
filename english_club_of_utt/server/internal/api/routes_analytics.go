package api

import (
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"net/smtp"
	"os"
	"strings"
	"time"
)

func (s *Server) registerAnalyticsRoutes(mux *http.ServeMux) {
	// 19. Weekly Error Recovery Analytics (Biểu đồ Tỷ lệ Khắc phục Lỗi Tuần)
	mux.HandleFunc("GET /api/analytics/weekly-recovery", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		userId, authErr := requestedUserID(r.Header.Get("Authorization"), r.URL.Query().Get("user_id"))
		if authErr != nil {
			http.Error(w, `{"error":"Authenticated user does not match requested user"}`, http.StatusForbidden)
			return
		}

		now := time.Now()
		weeks := make([]map[string]any, 4)

		for i := 0; i < 4; i++ {
			weekOffset := 3 - i
			start := now.AddDate(0, 0, -7*(weekOffset+1))
			end := now.AddDate(0, 0, -7*weekOffset)

			label := fmt.Sprintf("Tuần %d", i+1)
			if weekOffset == 0 {
				label = "Tuần này"
			}

			var totalCreated, resolved int
			_ = s.db.QueryRow(`
				SELECT 
					COUNT(*),
					COUNT(*) FILTER (WHERE is_resolved = true)
				FROM user_mistakes
				WHERE user_id = $1 AND created_at >= $2 AND created_at < $3
			`, userId, start, end).Scan(&totalCreated, &resolved)

			rate := 0
			if totalCreated > 0 {
				rate = int(float64(resolved) / float64(totalCreated) * 100.0)
			}
			var coachTurns, repairPasses, eventXP int
			_ = s.db.QueryRow(`
				SELECT COUNT(*) FROM coach_turns t JOIN coach_sessions cs ON cs.id = t.session_id
				WHERE cs.user_id = $1 AND t.created_at >= $2 AND t.created_at < $3
			`, userId, start, end).Scan(&coachTurns)
			_ = s.db.QueryRow(`
				SELECT COUNT(*) FROM coach_repairs cr JOIN coach_sessions cs ON cs.id = cr.session_id
				WHERE cs.user_id = $1 AND cr.passed = TRUE AND cr.created_at >= $2 AND cr.created_at < $3
			`, userId, start, end).Scan(&repairPasses)
			_ = s.db.QueryRow(`
				SELECT COALESCE(SUM(xp_awarded), 0) FROM learning_events
				WHERE user_id = $1 AND created_at >= $2 AND created_at < $3
			`, userId, start, end).Scan(&eventXP)

			weeks[i] = map[string]any{
				"weekLabel":        label,
				"totalMistakes":    totalCreated,
				"resolvedMistakes": resolved,
				"recoveryRate":     rate,
				"targetBenchmark":  85,
				"coachTurns":       coachTurns,
				"repairPasses":     repairPasses,
				"xpAwarded":        eventXP,
			}
		}

		// Overall stats
		var totalAll, resolvedAll int
		_ = s.db.QueryRow(`
			SELECT COUNT(*), COUNT(*) FILTER (WHERE is_resolved = true)
			FROM user_mistakes WHERE user_id = $1
		`, userId).Scan(&totalAll, &resolvedAll)

		json.NewEncoder(w).Encode(map[string]any{
			"weeks":           weeks,
			"overallTotal":    totalAll,
			"overallResolved": resolvedAll,
			"activeDeficits":  totalAll - resolvedAll,
			"currentRate":     weeks[3]["recoveryRate"],
		})
	})

	// 20. Send 1-Click Email Nudge (Hệ thống Nhắc học Một chạm qua Thư điện tử)
	mux.HandleFunc("POST /api/email/send-nudge", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		var req struct {
			UserId    string `json:"userId"`
			UserEmail string `json:"userEmail"`
		}
		_ = json.NewDecoder(r.Body).Decode(&req)
		userId, authErr := requestedUserID(r.Header.Get("Authorization"), req.UserId)
		if authErr != nil {
			http.Error(w, `{"error":"Authenticated user does not match payload user"}`, http.StatusForbidden)
			return
		}
		if strings.TrimSpace(req.UserEmail) == "" {
			_ = s.db.QueryRow(`SELECT COALESCE(email, '') FROM users WHERE id = $1`, userId).Scan(&req.UserEmail)
		}
		if strings.TrimSpace(req.UserEmail) == "" {
			http.Error(w, `{"error":"An email address is required before sending a nudge"}`, http.StatusBadRequest)
			return
		}

		// Gather active deficits to review
		rows, err := s.db.Query(`
			SELECT id, topic_title, question_text, wrong_answer, correct_answer, quick_rule
			FROM user_mistakes
			WHERE user_id = $1 AND is_resolved = false
			ORDER BY created_at DESC
			LIMIT 5
		`, userId)
		if err != nil {
			http.Error(w, fmt.Sprintf(`{"error":"Failed to load active mistakes: %v"}`, err), http.StatusInternalServerError)
			return
		}
		defer rows.Close()

		type NudgeItem struct {
			Id            int      `json:"id"`
			TopicTitle    string   `json:"topicTitle"`
			QuestionText  string   `json:"questionText"`
			WrongAnswer   string   `json:"wrongAnswer"`
			CorrectAnswer string   `json:"correctAnswer"`
			Options       []string `json:"options"`
			QuickRule     string   `json:"quickRule"`
		}

		var items []NudgeItem
		for rows.Next() {
			var it NudgeItem
			if err := rows.Scan(&it.Id, &it.TopicTitle, &it.QuestionText, &it.WrongAnswer, &it.CorrectAnswer, &it.QuickRule); err == nil {
				opts := []string{it.CorrectAnswer}
				if it.WrongAnswer != "" && it.WrongAnswer != it.CorrectAnswer {
					opts = append(opts, it.WrongAnswer)
				}
				fillers := []string{"is", "were", "has been", "make"}
				for _, f := range fillers {
					if len(opts) >= 4 {
						break
					}
					if f != it.CorrectAnswer && f != it.WrongAnswer {
						opts = append(opts, f)
					}
				}
				if it.Id%2 == 0 && len(opts) >= 2 {
					opts[0], opts[1] = opts[1], opts[0]
				}
				it.Options = opts
				items = append(items, it)
			}
		}

		if len(items) == 0 {
			json.NewEncoder(w).Encode(map[string]any{
				"status":     "empty",
				"emailSent":  false,
				"recipient":  req.UserEmail,
				"itemsCount": 0,
				"notice":     "Không có lỗi đang mở để tạo bài ôn tập hôm nay.",
			})
			return
		}

		uidPart := userId
		if len(uidPart) > 8 {
			uidPart = uidPart[:8]
		}
		token := fmt.Sprintf("workout-%d-%s", time.Now().Unix(), uidPart)

		// Save into user_daily_workouts
		itemsJson, _ := json.Marshal(items)
		_, _ = s.db.Exec(`
			INSERT INTO user_daily_workouts (id, user_id, token, items, completed, created_at)
			VALUES ($1, $2, $3, $4, false, NOW())
			ON CONFLICT (id) DO NOTHING
		`, token, userId, token, string(itemsJson))

		appURL := strings.TrimRight(os.Getenv("PUBLIC_APP_URL"), "/")
		if appURL == "" {
			appURL = "http://localhost:3100"
		}
		directLink := fmt.Sprintf("%s?workout=daily&token=%s", appURL, token)

		// Render clean Warm Editorial HTML Email Template
		htmlBody := fmt.Sprintf(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background: #F7F4EF; color: #1A2332; margin: 0; padding: 24px; }
    .container { max-width: 560px; margin: 0 auto; background: #ffffff; border: 1px solid #E5DED5; border-radius: 16px; padding: 32px; }
    .brand { font-size: 17px; font-weight: 800; color: #1A2332; margin-bottom: 20px; }
    .title { font-size: 20px; font-weight: 800; color: #1A2332; margin-bottom: 8px; }
    .desc { font-size: 14px; color: #526071; line-height: 1.55; margin-bottom: 20px; }
    .card { background: #FAF8F5; border: 1px solid #E5DED5; border-radius: 12px; padding: 14px 16px; margin-bottom: 12px; font-size: 13px; }
    .card-topic { font-size: 11px; font-weight: 700; color: #C86945; text-transform: uppercase; margin-bottom: 4px; }
    .card-q { font-weight: 600; color: #1A2332; }
    .card-rule { font-size: 12px; color: #526071; margin-top: 4px; }
    .btn { display: inline-block; width: 100%%; box-sizing: border-box; text-align: center; background: #C86945; color: #ffffff !important; font-size: 14px; font-weight: 700; text-decoration: none; padding: 14px 24px; border-radius: 12px; margin-top: 20px; }
    .footer { text-align: center; font-size: 11px; color: #8A94A3; margin-top: 24px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="brand">ECU <span style="color:#1177C8">English Club of UTT</span></div>
    <div class="title">Ôn tập nhanh 2 phút hôm nay</div>
    <div class="desc">Bạn có <strong>%d điểm kiến thức</strong> cần củng cố để nhớ lâu hơn. Bấm nút bên dưới để làm bài kiểm tra ngắn ngay:</div>
`, len(items))

		for _, it := range items {
			htmlBody += fmt.Sprintf(`
    <div class="card">
      <div class="card-topic">%s</div>
      <div class="card-q">%s</div>
      <div class="card-rule">Quy tắc: %s</div>
    </div>`, it.TopicTitle, it.QuestionText, it.QuickRule)
		}

		htmlBody += fmt.Sprintf(`
    <a href="%s" class="btn">Làm bài ôn tập 2 phút ngay</a>
    <div class="footer">Email nhắc học tự động theo chu kỳ trí nhớ · ECU English Club of UTT</div>
  </div>
</body>
</html>`, directLink)

		// Send email if SMTP is configured
		emailSent := false
		smtpHost := os.Getenv("SMTP_HOST")
		smtpPort := os.Getenv("SMTP_PORT")
		smtpUser := os.Getenv("SMTP_USER")
		smtpPass := os.Getenv("SMTP_PASS")

		if smtpHost != "" && smtpPort != "" && smtpUser != "" && smtpPass != "" {
			auth := smtp.PlainAuth("", smtpUser, smtpPass, smtpHost)
			msg := []byte(fmt.Sprintf("To: %s\r\nSubject: ECU — English Club of UTT: %d lỗ hổng kiến thức bạn sắp quên hôm nay\r\nMIME-Version: 1.0\r\nContent-Type: text/html; charset=UTF-8\r\n\r\n%s", req.UserEmail, len(items), htmlBody))
			err := smtp.SendMail(fmt.Sprintf("%s:%s", smtpHost, smtpPort), auth, smtpUser, []string{req.UserEmail}, msg)
			if err == nil {
				emailSent = true
			} else {
				log.Printf("SMTP send error: %v", err)
			}
		}

		json.NewEncoder(w).Encode(map[string]any{
			"status":      "ok",
			"emailSent":   emailSent,
			"recipient":   req.UserEmail,
			"directLink":  directLink,
			"token":       token,
			"itemsCount":  len(items),
			"previewHtml": htmlBody,
			"notice":      "1-Click Nudge session created. Ready for direct workout or student demo.",
		})
	})
}
