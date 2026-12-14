package api

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"net/http"
	"net/url"
	"strings"
	"time"
)

func (s *Server) registerAuthRoutes(mux *http.ServeMux) {
	// 0a. Auth Register
	mux.HandleFunc("POST /api/auth/register", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		var req struct {
			Email    string `json:"email"`
			Password string `json:"password"`
			Name     string `json:"name"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, `{"error":"Dữ liệu yêu cầu không hợp lệ"}`, http.StatusBadRequest)
			return
		}

		email := strings.ToLower(strings.TrimSpace(req.Email))
		name := strings.TrimSpace(req.Name)
		if email == "" || len(req.Password) < 6 {
			http.Error(w, `{"error":"Email hợp lệ và mật khẩu tối thiểu 6 ký tự"}`, http.StatusBadRequest)
			return
		}
		if name == "" {
			name = strings.Split(email, "@")[0]
		}

		// Check if user already exists
		var existingId string
		err := s.db.QueryRow("SELECT id FROM users WHERE LOWER(email) = $1", email).Scan(&existingId)
		if err == nil {
			http.Error(w, `{"error":"Email này đã được đăng ký trên hệ thống. Vui lòng đăng nhập."}`, http.StatusConflict)
			return
		}

		userId := fmt.Sprintf("user_%d", time.Now().UnixNano())
		pwdHash := hashPassword(req.Password)
		avatarUrl := fmt.Sprintf("https://api.dicebear.com/7.x/bottts/svg?seed=%s", url.QueryEscape(name))

		_, err = s.db.Exec(`
			INSERT INTO users (id, email, display_name, password_hash, avatar_url, xp, streak, tree_stage, created_at, updated_at)
			VALUES ($1, $2, $3, $4, $5, 0, 0, 1, NOW(), NOW())
		`, userId, email, name, pwdHash, avatarUrl)
		if err != nil {
			http.Error(w, fmt.Sprintf(`{"error":"Không thể tạo tài khoản: %v"}`, err), http.StatusInternalServerError)
			return
		}

		token, tokenErr := issueAuthToken(userId)
		if tokenErr != nil {
			http.Error(w, `{"error":"Không thể tạo phiên đăng nhập an toàn"}`, http.StatusInternalServerError)
			return
		}

		json.NewEncoder(w).Encode(map[string]any{
			"status":  "ok",
			"token":   token,
			"message": "Đăng ký tài khoản thành công!",
			"user": map[string]any{
				"id":        userId,
				"email":     email,
				"name":      name,
				"avatarUrl": avatarUrl,
				"xp":        0,
				"streak":    0,
				"treeStage": 1,
			},
		})
	})

	// 0b. Auth Login
	mux.HandleFunc("POST /api/auth/login", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		var req struct {
			Email    string `json:"email"`
			Password string `json:"password"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, `{"error":"Dữ liệu yêu cầu không hợp lệ"}`, http.StatusBadRequest)
			return
		}

		email := strings.ToLower(strings.TrimSpace(req.Email))
		if email == "" || req.Password == "" {
			http.Error(w, `{"error":"Vui lòng nhập đầy đủ email và mật khẩu"}`, http.StatusBadRequest)
			return
		}

		var id, displayName, storedHash, avatarUrl string
		var xp, streak, treeStage int
		err := s.db.QueryRow(`
			SELECT id, display_name, COALESCE(password_hash, ''), COALESCE(avatar_url, ''), xp, streak, tree_stage
			FROM users
			WHERE LOWER(email) = $1
		`, email).Scan(&id, &displayName, &storedHash, &avatarUrl, &xp, &streak, &treeStage)

		if err == sql.ErrNoRows || !checkPassword(req.Password, storedHash) {
			http.Error(w, `{"error":"Email hoặc mật khẩu không chính xác"}`, http.StatusUnauthorized)
			return
		} else if err != nil {
			http.Error(w, fmt.Sprintf(`{"error":"Lỗi truy vấn: %v"}`, err), http.StatusInternalServerError)
			return
		}
		if shouldUpgradePasswordHash(storedHash) {
			if upgraded := hashPassword(req.Password); strings.HasPrefix(upgraded, "bcrypt$") {
				_, _ = s.db.Exec(`UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2`, upgraded, id)
			}
		}

		if avatarUrl == "" {
			avatarUrl = fmt.Sprintf("https://api.dicebear.com/7.x/bottts/svg?seed=%s", url.QueryEscape(displayName))
		}

		token, tokenErr := issueAuthToken(id)
		if tokenErr != nil {
			http.Error(w, `{"error":"Không thể tạo phiên đăng nhập an toàn"}`, http.StatusInternalServerError)
			return
		}

		json.NewEncoder(w).Encode(map[string]any{
			"status":  "ok",
			"token":   token,
			"message": "Đăng nhập thành công!",
			"user": map[string]any{
				"id":        id,
				"email":     email,
				"name":      displayName,
				"avatarUrl": avatarUrl,
				"xp":        xp,
				"streak":    streak,
				"treeStage": treeStage,
			},
		})
	})

	// 0c. Auth Me (Current User)
	mux.HandleFunc("GET /api/auth/me", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		userId, authErr := requestedUserID(r.Header.Get("Authorization"), r.URL.Query().Get("user_id"))
		if authErr != nil {
			http.Error(w, `{"error":"Phiên đăng nhập không hợp lệ hoặc đã hết hạn"}`, http.StatusUnauthorized)
			return
		}

		var id, email, displayName, avatarUrl string
		var xp, streak, treeStage int
		err := s.db.QueryRow(`
			SELECT id, email, display_name, COALESCE(avatar_url, ''), xp, streak, tree_stage
			FROM users
			WHERE id = $1
		`, userId).Scan(&id, &email, &displayName, &avatarUrl, &xp, &streak, &treeStage)

		if err != nil {
			http.Error(w, `{"error":"User not found"}`, http.StatusNotFound)
			return
		}

		if avatarUrl == "" {
			avatarUrl = fmt.Sprintf("https://api.dicebear.com/7.x/bottts/svg?seed=%s", url.QueryEscape(displayName))
		}

		json.NewEncoder(w).Encode(map[string]any{
			"status": "ok",
			"user": map[string]any{
				"id":        id,
				"email":     email,
				"name":      displayName,
				"avatarUrl": avatarUrl,
				"xp":        xp,
				"streak":    streak,
				"treeStage": treeStage,
			},
		})
	})
}
