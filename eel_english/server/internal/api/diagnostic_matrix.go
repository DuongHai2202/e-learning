package api

import (
	"encoding/json"
	"net/http"
	"sort"
	"strings"
	"time"
)

var diagnosticSkillKeys = []string{"grammar", "vocabulary", "pronunciation", "fluency"}

type diagnosticMatrixItem struct {
	ID              int    `json:"id"`
	QuestionText    string `json:"questionText"`
	WrongAnswer     string `json:"wrongAnswer"`
	CorrectAnswer   string `json:"correctAnswer"`
	QuickRule       string `json:"quickRule"`
	ConceptID       string `json:"conceptId"`
	OccurrenceCount int    `json:"occurrenceCount"`
	Severity        string `json:"severity"`
}

type diagnosticMatrixCell struct {
	Active      int                    `json:"active"`
	Occurrences int                    `json:"occurrences"`
	Severity    string                 `json:"severity"`
	Impact      int                    `json:"impact"`
	Items       []diagnosticMatrixItem `json:"items"`
}

type diagnosticMatrixRow struct {
	Key    string                           `json:"key"`
	Label  string                           `json:"label"`
	Active int                              `json:"active"`
	Impact int                              `json:"impact"`
	Cells  map[string]*diagnosticMatrixCell `json:"cells"`
}

type diagnosticMatrixPayload struct {
	GeneratedAt   time.Time             `json:"generatedAt"`
	DataSource    string                `json:"dataSource"`
	ActiveCount   int                   `json:"activeCount"`
	TopicCount    int                   `json:"topicCount"`
	PriorityCells int                   `json:"priorityCells"`
	Rows          []diagnosticMatrixRow `json:"rows"`
}

func normalizeDiagnosticSkill(raw string) string {
	value := strings.ToLower(strings.TrimSpace(raw))
	switch {
	case strings.Contains(value, "pronunciation"), strings.Contains(value, "phát âm"):
		return "pronunciation"
	case strings.Contains(value, "fluency"), strings.Contains(value, "trôi chảy"):
		return "fluency"
	case strings.Contains(value, "vocabulary"), strings.Contains(value, "vocab"), strings.Contains(value, "từ vựng"):
		return "vocabulary"
	default:
		return "grammar"
	}
}

func diagnosticSeverityWeight(raw string) (string, int) {
	switch strings.ToLower(strings.TrimSpace(raw)) {
	case "low":
		return "low", 1
	case "high":
		return "high", 3
	case "critical":
		return "critical", 4
	default:
		return "medium", 2
	}
}

func (s *Server) handleDiagnosticMatrix(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	userID, authErr := requestedUserID(r.Header.Get("Authorization"), r.URL.Query().Get("user_id"))
	if authErr != nil {
		http.Error(w, `{"error":"Authenticated user does not match requested user"}`, http.StatusForbidden)
		return
	}

	rows, err := s.db.Query(`
		SELECT id,
			COALESCE(NULLIF(topic_id, ''), 'unclassified'),
			COALESCE(NULLIF(topic_title, ''), 'Unclassified'),
			COALESCE(question_text, ''), COALESCE(wrong_answer, ''),
			COALESCE(correct_answer, ''), COALESCE(quick_rule, ''),
			COALESCE(occurrence_count, 1), COALESCE(skill, ''),
			COALESCE(category, ''), COALESCE(severity, 'medium'),
			COALESCE(concept_id, '')
		FROM user_mistakes
		WHERE user_id = $1
			AND COALESCE(is_resolved, FALSE) = FALSE
			AND COALESCE(mastery_status, 'open') <> 'resolved'
		ORDER BY COALESCE(last_seen_at, created_at) DESC NULLS LAST, created_at DESC
	`, userID)
	if err != nil {
		http.Error(w, `{"error":"Could not load diagnostic matrix"}`, http.StatusInternalServerError)
		return
	}
	defer rows.Close()

	rowMap := make(map[string]*diagnosticMatrixRow)
	activeCount := 0

	for rows.Next() {
		var (
			item                         diagnosticMatrixItem
			topicID, topicTitle          string
			skill, category, rawSeverity string
		)
		if err := rows.Scan(
			&item.ID, &topicID, &topicTitle, &item.QuestionText, &item.WrongAnswer,
			&item.CorrectAnswer, &item.QuickRule, &item.OccurrenceCount,
			&skill, &category, &rawSeverity, &item.ConceptID,
		); err != nil {
			http.Error(w, `{"error":"Could not read diagnostic matrix"}`, http.StatusInternalServerError)
			return
		}

		if item.OccurrenceCount < 1 {
			item.OccurrenceCount = 1
		}
		normalizedSeverity, severityWeight := diagnosticSeverityWeight(rawSeverity)
		item.Severity = normalizedSeverity
		skillKey := normalizeDiagnosticSkill(skill + " " + category)
		impact := severityWeight*3 + item.OccurrenceCount
		activeCount++

		row, ok := rowMap[topicID]
		if !ok {
			row = &diagnosticMatrixRow{
				Key:   topicID,
				Label: topicTitle,
				Cells: make(map[string]*diagnosticMatrixCell, len(diagnosticSkillKeys)),
			}
			rowMap[topicID] = row
		}
		cell := row.Cells[skillKey]
		if cell == nil {
			cell = &diagnosticMatrixCell{Severity: "low", Items: make([]diagnosticMatrixItem, 0, 5)}
			row.Cells[skillKey] = cell
		}
		cell.Active++
		cell.Occurrences += item.OccurrenceCount
		cell.Impact += impact
		_, existingSeverityWeight := diagnosticSeverityWeight(cell.Severity)
		if severityWeight > existingSeverityWeight {
			cell.Severity = item.Severity
		}
		if len(cell.Items) < 5 {
			cell.Items = append(cell.Items, item)
		}
		row.Active++
		row.Impact += impact
	}
	if err := rows.Err(); err != nil {
		http.Error(w, `{"error":"Could not finish diagnostic matrix"}`, http.StatusInternalServerError)
		return
	}

	resultRows := make([]diagnosticMatrixRow, 0, len(rowMap))
	priorityCells := 0
	for _, row := range rowMap {
		cells := make(map[string]*diagnosticMatrixCell, len(diagnosticSkillKeys))
		for _, key := range diagnosticSkillKeys {
			cells[key] = row.Cells[key]
			if row.Cells[key] != nil && row.Cells[key].Impact >= 6 {
				priorityCells++
			}
		}
		row.Cells = cells
		resultRows = append(resultRows, *row)
	}
	sort.Slice(resultRows, func(i, j int) bool {
		if resultRows[i].Impact == resultRows[j].Impact {
			return resultRows[i].Label < resultRows[j].Label
		}
		return resultRows[i].Impact > resultRows[j].Impact
	})

	_ = json.NewEncoder(w).Encode(diagnosticMatrixPayload{
		GeneratedAt:   time.Now().UTC(),
		DataSource:    "server",
		ActiveCount:   activeCount,
		TopicCount:    len(resultRows),
		PriorityCells: priorityCells,
		Rows:          resultRows,
	})
}
