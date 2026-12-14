package api

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"errors"
	"fmt"
	"os"
	"strconv"
	"strings"
	"time"
)

const authTokenPrefix = "eel_tk_"

// authSecret is intentionally environment-backed. A development fallback keeps
// the local demo easy to run, while production refuses to issue tokens without
// an explicitly configured secret.
func authSecret() ([]byte, error) {
	secret := strings.TrimSpace(os.Getenv("AUTH_SECRET"))
	if secret == "" {
		if isProductionEnvironment() {
			return nil, errors.New("AUTH_SECRET must be configured in production")
		}
		secret = "eel-development-secret-change-me"
	}
	return []byte(secret), nil
}

func isProductionEnvironment() bool {
	value := strings.ToLower(strings.TrimSpace(os.Getenv("APP_ENV")))
	if value == "" {
		value = strings.ToLower(strings.TrimSpace(os.Getenv("ENV")))
	}
	return value == "production" || value == "prod"
}

func issueAuthToken(userID string) (string, error) {
	userID = strings.TrimSpace(userID)
	if userID == "" {
		return "", errors.New("user id is required")
	}
	secret, err := authSecret()
	if err != nil {
		return "", err
	}

	expiresAt := time.Now().Add(30 * 24 * time.Hour).Unix()
	payload := base64.RawURLEncoding.EncodeToString([]byte(fmt.Sprintf("%s|%d", userID, expiresAt)))
	signature := signAuthPayload(payload, secret)
	return authTokenPrefix + payload + "." + signature, nil
}

func signAuthPayload(payload string, secret []byte) string {
	mac := hmac.New(sha256.New, secret)
	_, _ = mac.Write([]byte(payload))
	return base64.RawURLEncoding.EncodeToString(mac.Sum(nil))
}

func parseAuthToken(authHeader string) (string, error) {
	header := strings.TrimSpace(authHeader)
	if !strings.HasPrefix(header, "Bearer ") {
		return "", errors.New("missing bearer token")
	}
	raw := strings.TrimSpace(strings.TrimPrefix(header, "Bearer "))
	if !strings.HasPrefix(raw, authTokenPrefix) {
		// Legacy tokens are accepted only for local development so an existing
		// local session can be migrated by logging in again. They are never
		// accepted when APP_ENV=production.
		if !isProductionEnvironment() && strings.HasPrefix(raw, "vivid_tk_") {
			body := strings.TrimPrefix(raw, "vivid_tk_")
			lastUnderscore := strings.LastIndex(body, "_")
			if lastUnderscore > 0 {
				body = body[:lastUnderscore]
			}
			if strings.TrimSpace(body) != "" {
				return body, nil
			}
		}
		return "", errors.New("unsupported bearer token")
	}

	secret, err := authSecret()
	if err != nil {
		return "", err
	}
	parts := strings.Split(strings.TrimPrefix(raw, authTokenPrefix), ".")
	if len(parts) != 2 || parts[0] == "" || parts[1] == "" {
		return "", errors.New("malformed bearer token")
	}
	expected := signAuthPayload(parts[0], secret)
	if !hmac.Equal([]byte(expected), []byte(parts[1])) {
		return "", errors.New("invalid bearer token signature")
	}

	decoded, err := base64.RawURLEncoding.DecodeString(parts[0])
	if err != nil {
		return "", errors.New("invalid bearer token payload")
	}
	claims := strings.Split(string(decoded), "|")
	if len(claims) != 2 || strings.TrimSpace(claims[0]) == "" {
		return "", errors.New("invalid bearer token claims")
	}
	expiresAt, err := strconv.ParseInt(claims[1], 10, 64)
	if err != nil || expiresAt <= time.Now().Unix() {
		return "", errors.New("expired bearer token")
	}
	return strings.TrimSpace(claims[0]), nil
}

func authenticatedUserID(authHeader string) (string, error) {
	return parseAuthToken(authHeader)
}
