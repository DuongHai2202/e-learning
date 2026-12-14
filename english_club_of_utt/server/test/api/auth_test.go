package api_test

import (
	api "learning-english-server/internal/api"
	"strings"
	"testing"
)

func TestIssueAndParseAuthToken(t *testing.T) {
	t.Setenv("APP_ENV", "test")
	t.Setenv("AUTH_SECRET", "test-secret")

	token, err := api.IssueAuthTokenForTest("user_alpha")
	if err != nil {
		t.Fatalf("api.IssueAuthTokenForTest() error = %v", err)
	}
	if !strings.HasPrefix(token, api.AuthTokenPrefixForTest) {
		t.Fatalf("token prefix = %q, want %q", token, api.AuthTokenPrefixForTest)
	}

	got, err := api.ParseAuthTokenForTest("Bearer " + token)
	if err != nil {
		t.Fatalf("api.ParseAuthTokenForTest() error = %v", err)
	}
	if got != "user_alpha" {
		t.Fatalf("api.ParseAuthTokenForTest() = %q, want user_alpha", got)
	}
}

func TestParseAuthTokenRejectsTamperingAndMissingToken(t *testing.T) {
	t.Setenv("APP_ENV", "test")
	t.Setenv("AUTH_SECRET", "test-secret")

	token, err := api.IssueAuthTokenForTest("user_alpha")
	if err != nil {
		t.Fatal(err)
	}

	if _, err := api.ParseAuthTokenForTest(""); err == nil {
		t.Fatal("api.ParseAuthTokenForTest() accepted a missing token")
	}
	tampered := token[:len(token)-1] + "x"
	if _, err := api.ParseAuthTokenForTest("Bearer " + tampered); err == nil {
		t.Fatal("api.ParseAuthTokenForTest() accepted a tampered token")
	}
}

func TestRequestedUserIDRequiresTokenAndChecksPayload(t *testing.T) {
	t.Setenv("APP_ENV", "test")
	t.Setenv("AUTH_SECRET", "test-secret")

	if _, err := api.RequestedUserIDForTest("", "user_alpha"); err == nil {
		t.Fatal("api.RequestedUserIDForTest() accepted a user id without authentication")
	}

	token, err := api.IssueAuthTokenForTest("user_alpha")
	if err != nil {
		t.Fatal(err)
	}
	if got, err := api.RequestedUserIDForTest("Bearer "+token, "user_alpha"); err != nil || got != "user_alpha" {
		t.Fatalf("api.RequestedUserIDForTest() = %q, %v", got, err)
	}
	if _, err := api.RequestedUserIDForTest("Bearer "+token, "user_beta"); err == nil {
		t.Fatal("api.RequestedUserIDForTest() accepted a mismatched payload user")
	}
}

func TestProductionRequiresConfiguredSecret(t *testing.T) {
	t.Setenv("APP_ENV", "production")
	t.Setenv("AUTH_SECRET", "")

	if _, err := api.IssueAuthTokenForTest("user_alpha"); err == nil {
		t.Fatal("api.IssueAuthTokenForTest() accepted missing production secret")
	}
}

func TestPasswordHashUsesBcryptAndAcceptsLegacyDuringUpgrade(t *testing.T) {
	hashed := api.HashPasswordForTest("correct horse")
	if !strings.HasPrefix(hashed, "bcrypt$") {
		t.Fatalf("api.HashPasswordForTest() = %q, want bcrypt prefix", hashed)
	}
	if !api.CheckPasswordForTest("correct horse", hashed) || api.CheckPasswordForTest("wrong", hashed) {
		t.Fatal("bcrypt password verification failed")
	}
	legacy := api.LegacyHashPasswordForTest("legacy-password")
	if !api.CheckPasswordForTest("legacy-password", legacy) || !api.ShouldUpgradePasswordHashForTest(legacy) {
		t.Fatal("legacy password compatibility or upgrade detection failed")
	}
}
