package api

import "net/http"

func (s *Server) RegisterRoutes(mux *http.ServeMux) {
	s.registerCoachV2Routes(mux)
	s.registerReminderRoutes(mux)
	s.registerLearnerPreferenceRoutes(mux)
	s.registerAuthRoutes(mux)
	s.registerCurriculumRoutes(mux)
	s.registerLearningRoutes(mux)
	s.registerAIRoutes(mux)
	s.registerSpeakingRoutes(mux)
	s.registerDiagnosticRoutes(mux)
	s.registerAnalyticsRoutes(mux)
	s.registerWorkoutRoutes(mux)
}
