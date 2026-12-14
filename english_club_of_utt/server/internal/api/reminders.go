package api

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"html"
	"log"
	"net/http"
	"net/smtp"
	"os"
	"strings"
	"time"
)

const (
	defaultReminderTime     = "20:00"
	defaultReminderTimezone = "Asia/Bangkok"
)

type reminderPreferencesResponse struct {
	Enabled        bool   `json:"enabled"`
	LocalTime      string `json:"localTime"`
	Timezone       string `json:"timezone"`
	Email          string `json:"email"`
	SMTPConfigured bool   `json:"smtpConfigured"`
}

type reminderNudgeItem struct {
	ID            int      `json:"id"`
	TopicTitle    string   `json:"topicTitle"`
	QuestionText  string   `json:"questionText"`
	WrongAnswer   string   `json:"wrongAnswer"`
	CorrectAnswer string   `json:"correctAnswer"`
	Options       []string `json:"options"`
	QuickRule     string   `json:"quickRule"`
}

func reminderSMTPConfigured() bool {
	return strings.TrimSpace(os.Getenv("SMTP_HOST")) != "" &&
		strings.TrimSpace(os.Getenv("SMTP_PORT")) != "" &&
		strings.TrimSpace(os.Getenv("SMTP_USER")) != "" &&
		strings.TrimSpace(os.Getenv("SMTP_PASS")) != ""
}

func validateReminderPreferences(localTime, timezone string) error {
	if _, err := time.Parse("15:04", localTime); err != nil || len(localTime) != 5 {
		return fmt.Errorf("localTime must use HH:MM format")
	}
	if _, err := time.LoadLocation(timezone); err != nil {
		return fmt.Errorf("timezone is not supported")
	}
	return nil
}

func (s *Server) registerReminderRoutes(mux *http.ServeMux) {
	mux.HandleFunc("GET /api/reminders/preferences", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		userID, err := requestedUserID(r.Header.Get("Authorization"), "")
		if err != nil {
			http.Error(w, `{"error":"Authenticated user is required"}`, http.StatusUnauthorized)
			return
		}

		var response reminderPreferencesResponse
		err = s.db.QueryRow(`
			SELECT COALESCE(p.enabled, false),
			       COALESCE(p.local_time, $2),
			       COALESCE(p.timezone, $3),
			       COALESCE(u.email, '')
			FROM users u
			LEFT JOIN user_reminder_preferences p ON p.user_id = u.id
			WHERE u.id = $1
		`, userID, defaultReminderTime, defaultReminderTimezone).Scan(
			&response.Enabled,
			&response.LocalTime,
			&response.Timezone,
			&response.Email,
		)
		if err == sql.ErrNoRows {
			http.Error(w, `{"error":"User account was not found"}`, http.StatusNotFound)
			return
		}
		if err != nil {
			http.Error(w, `{"error":"Could not load reminder preferences"}`, http.StatusInternalServerError)
			return
		}
		response.SMTPConfigured = reminderSMTPConfigured()
		_ = json.NewEncoder(w).Encode(response)
	})

	mux.HandleFunc("PUT /api/reminders/preferences", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		userID, err := requestedUserID(r.Header.Get("Authorization"), "")
		if err != nil {
			http.Error(w, `{"error":"Authenticated user is required"}`, http.StatusUnauthorized)
			return
		}

		var request struct {
			Enabled   bool   `json:"enabled"`
			LocalTime string `json:"localTime"`
			Timezone  string `json:"timezone"`
		}
		if err := json.NewDecoder(r.Body).Decode(&request); err != nil {
			http.Error(w, `{"error":"Invalid reminder preference payload"}`, http.StatusBadRequest)
			return
		}
		request.LocalTime = strings.TrimSpace(request.LocalTime)
		request.Timezone = strings.TrimSpace(request.Timezone)
		if err := validateReminderPreferences(request.LocalTime, request.Timezone); err != nil {
			http.Error(w, fmt.Sprintf(`{"error":%q}`, err.Error()), http.StatusBadRequest)
			return
		}

		var email string
		if err := s.db.QueryRow(`SELECT COALESCE(email, '') FROM users WHERE id = $1`, userID).Scan(&email); err != nil {
			if err == sql.ErrNoRows {
				http.Error(w, `{"error":"User account was not found"}`, http.StatusNotFound)
				return
			}
			http.Error(w, `{"error":"Could not load user email"}`, http.StatusInternalServerError)
			return
		}
		if request.Enabled && strings.TrimSpace(email) == "" {
			http.Error(w, `{"error":"Add an email address before enabling reminders"}`, http.StatusBadRequest)
			return
		}

		_, err = s.db.Exec(`
			INSERT INTO user_reminder_preferences (user_id, enabled, local_time, timezone, updated_at)
			VALUES ($1, $2, $3, $4, NOW())
			ON CONFLICT (user_id) DO UPDATE SET
				enabled = EXCLUDED.enabled,
				local_time = EXCLUDED.local_time,
				timezone = EXCLUDED.timezone,
				updated_at = NOW()
		`, userID, request.Enabled, request.LocalTime, request.Timezone)
		if err != nil {
			http.Error(w, `{"error":"Could not save reminder preferences"}`, http.StatusInternalServerError)
			return
		}

		_ = json.NewEncoder(w).Encode(reminderPreferencesResponse{
			Enabled:        request.Enabled,
			LocalTime:      request.LocalTime,
			Timezone:       request.Timezone,
			Email:          email,
			SMTPConfigured: reminderSMTPConfigured(),
		})
	})
}

func (s *Server) startReminderScheduler() {
	if strings.EqualFold(strings.TrimSpace(os.Getenv("REMINDER_SCHEDULER_ENABLED")), "false") {
		log.Println("Reminder scheduler disabled by REMINDER_SCHEDULER_ENABLED=false")
		return
	}

	go func() {
		ticker := time.NewTicker(30 * time.Second)
		defer ticker.Stop()
		if reminderSMTPConfigured() {
			s.dispatchDueReminders()
		}
		for range ticker.C {
			if reminderSMTPConfigured() {
				s.dispatchDueReminders()
			}
		}
	}()
}

func (s *Server) dispatchDueReminders() {
	rows, err := s.db.Query(`
		SELECT p.user_id, p.local_time, p.timezone, COALESCE(u.email, '')
		FROM user_reminder_preferences p
		JOIN users u ON u.id = p.user_id
		WHERE p.enabled = true AND COALESCE(u.email, '') <> ''
	`)
	if err != nil {
		log.Printf("Reminder scheduler query failed: %v", err)
		return
	}
	defer rows.Close()

	for rows.Next() {
		var userID, localTime, timezone, email string
		if err := rows.Scan(&userID, &localTime, &timezone, &email); err != nil {
			log.Printf("Reminder scheduler row failed: %v", err)
			continue
		}
		location, err := time.LoadLocation(timezone)
		if err != nil {
			log.Printf("Reminder scheduler skipped %s: invalid timezone %q", userID, timezone)
			continue
		}
		now := time.Now().In(location)
		if now.Format("15:04") != localTime {
			continue
		}
		today := now.Format("2006-01-02")
		claimed, err := s.claimReminderDelivery(userID, today)
		if err != nil || !claimed {
			continue
		}

		items, err := s.loadReminderItems(userID)
		if err != nil {
			log.Printf("Reminder scheduler could not load deficits for %s: %v", userID, err)
			continue
		}
		if len(items) == 0 {
			_ = s.markReminderSent(userID, today)
			continue
		}

		token, directLink, err := s.createReminderWorkout(userID, items)
		if err != nil {
			log.Printf("Reminder scheduler could not create workout for %s: %v", userID, err)
			continue
		}
		_ = token
		body := renderReminderEmail(items, directLink)
		subject := fmt.Sprintf("ECU — English Club of UTT: %d lỗi cần ôn hôm nay", len(items))
		if err := sendReminderEmail(email, subject, body); err != nil {
			log.Printf("Reminder scheduler SMTP error for %s: %v", userID, err)
			continue
		}
		if err := s.markReminderSent(userID, today); err != nil {
			log.Printf("Reminder scheduler could not mark delivery for %s: %v", userID, err)
		}
	}
	if err := rows.Err(); err != nil {
		log.Printf("Reminder scheduler rows failed: %v", err)
	}
}

func (s *Server) claimReminderDelivery(userID, today string) (bool, error) {
	var claimed bool
	err := s.db.QueryRow(`
		UPDATE user_reminder_preferences
		SET last_attempt_at = NOW(), updated_at = NOW()
		WHERE user_id = $1
		  AND enabled = true
		  AND (last_sent_on IS NULL OR last_sent_on <> $2::date)
		  AND (last_attempt_at IS NULL OR last_attempt_at < NOW() - INTERVAL '20 minutes')
		RETURNING true
	`, userID, today).Scan(&claimed)
	if err == sql.ErrNoRows {
		return false, nil
	}
	return claimed, err
}

func (s *Server) markReminderSent(userID, today string) error {
	_, err := s.db.Exec(`
		UPDATE user_reminder_preferences
		SET last_sent_on = $1::date, updated_at = NOW()
		WHERE user_id = $2
	`, today, userID)
	return err
}

func (s *Server) loadReminderItems(userID string) ([]reminderNudgeItem, error) {
	rows, err := s.db.Query(`
		SELECT id, COALESCE(topic_title, ''), COALESCE(question_text, ''),
		       COALESCE(wrong_answer, ''), COALESCE(correct_answer, ''), COALESCE(quick_rule, '')
		FROM user_mistakes
		WHERE user_id = $1 AND is_resolved = false
		ORDER BY COALESCE(last_seen_at, created_at) ASC, occurrence_count DESC, created_at ASC
		LIMIT 5
	`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := make([]reminderNudgeItem, 0, 5)
	for rows.Next() {
		var item reminderNudgeItem
		if err := rows.Scan(&item.ID, &item.TopicTitle, &item.QuestionText, &item.WrongAnswer, &item.CorrectAnswer, &item.QuickRule); err != nil {
			return nil, err
		}
		options := []string{item.CorrectAnswer}
		if item.WrongAnswer != "" && item.WrongAnswer != item.CorrectAnswer {
			options = append(options, item.WrongAnswer)
		}
		for _, filler := range []string{"is", "were", "has been", "make"} {
			if len(options) >= 4 {
				break
			}
			if filler != item.CorrectAnswer && filler != item.WrongAnswer {
				options = append(options, filler)
			}
		}
		if item.ID%2 == 0 && len(options) >= 2 {
			options[0], options[1] = options[1], options[0]
		}
		item.Options = options
		items = append(items, item)
	}
	return items, rows.Err()
}

func (s *Server) createReminderWorkout(userID string, items []reminderNudgeItem) (string, string, error) {
	uidPart := userID
	if len(uidPart) > 8 {
		uidPart = uidPart[:8]
	}
	token := fmt.Sprintf("workout-%d-%s", time.Now().UnixNano(), uidPart)
	itemsJSON, err := json.Marshal(items)
	if err != nil {
		return "", "", err
	}
	if _, err := s.db.Exec(`
		INSERT INTO user_daily_workouts (id, user_id, token, items, completed, created_at)
		VALUES ($1, $2, $3, $4, false, NOW())
	`, token, userID, token, string(itemsJSON)); err != nil {
		return "", "", err
	}
	appURL := strings.TrimRight(os.Getenv("PUBLIC_APP_URL"), "/")
	if appURL == "" {
		appURL = "http://localhost:3100"
	}
	return token, fmt.Sprintf("%s?workout=daily&token=%s", appURL, token), nil
}

func renderReminderEmail(items []reminderNudgeItem, directLink string) string {
	quotedLink := html.EscapeString(directLink)
	body := fmt.Sprintf(`<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><style>
body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;background:#F7F4EF;color:#1A2332;margin:0;padding:24px}
.container{max-width:560px;margin:0 auto;background:#fff;border:1px solid #E5DED5;border-radius:16px;padding:32px}
.brand{font-size:17px;font-weight:800;color:#1A2332;margin-bottom:20px}.title{font-size:20px;font-weight:800;color:#1A2332;margin-bottom:8px}
.desc{font-size:14px;color:#526071;line-height:1.55;margin-bottom:20px}.card{background:#FAF8F5;border:1px solid #E5DED5;border-radius:12px;padding:14px 16px;margin-bottom:12px;font-size:13px}
.card-topic{font-size:11px;font-weight:700;color:#C86945;text-transform:uppercase;margin-bottom:4px}.card-q{font-weight:600;color:#1A2332}.card-rule{font-size:12px;color:#526071;margin-top:4px}
.btn{display:inline-block;width:100%%;box-sizing:border-box;text-align:center;background:#C86945;color:#fff!important;font-size:14px;font-weight:700;text-decoration:none;padding:14px 24px;border-radius:12px;margin-top:20px}
.footer{text-align:center;font-size:11px;color:#8A94A3;margin-top:24px}
</style></head><body><div class="container">
<div class="brand">ECU <span style="color:#1177C8">English Club of UTT</span></div>
<div class="title">Ôn tập nhanh 2 phút hôm nay</div>
<div class="desc">Bạn có <strong>%d điểm kiến thức</strong> cần củng cố để nhớ lâu hơn. Bấm nút bên dưới để làm bài kiểm tra ngắn ngay:</div>`, len(items))
	for _, item := range items {
		body += fmt.Sprintf(`<div class="card"><div class="card-topic">%s</div><div class="card-q">%s</div><div class="card-rule">Quy tắc: %s</div></div>`,
			html.EscapeString(item.TopicTitle), html.EscapeString(item.QuestionText), html.EscapeString(item.QuickRule))
	}
	body += fmt.Sprintf(`<a href="%s" class="btn">Làm bài ôn tập 2 phút ngay</a><div class="footer">Email nhắc học theo chu kỳ ôn tập · ECU English Club of UTT</div></div></body></html>`, quotedLink)
	return body
}

func sendReminderEmail(recipient, subject, body string) error {
	smtpHost := strings.TrimSpace(os.Getenv("SMTP_HOST"))
	smtpPort := strings.TrimSpace(os.Getenv("SMTP_PORT"))
	smtpUser := strings.ReplaceAll(strings.ReplaceAll(strings.TrimSpace(os.Getenv("SMTP_USER")), "\r", ""), "\n", "")
	smtpPass := os.Getenv("SMTP_PASS")
	if smtpHost == "" || smtpPort == "" || smtpUser == "" || smtpPass == "" {
		return fmt.Errorf("SMTP is not configured")
	}
	recipient = strings.ReplaceAll(strings.ReplaceAll(strings.TrimSpace(recipient), "\r", ""), "\n", "")
	auth := smtp.PlainAuth("", smtpUser, smtpPass, smtpHost)
	message := []byte(fmt.Sprintf("To: %s\r\nSubject: %s\r\nMIME-Version: 1.0\r\nContent-Type: text/html; charset=UTF-8\r\n\r\n%s", recipient, subject, body))
	return smtp.SendMail(fmt.Sprintf("%s:%s", smtpHost, smtpPort), auth, smtpUser, []string{recipient}, message)
}
