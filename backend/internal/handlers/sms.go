package handlers

import (
	"context"
	"encoding/json"
	"net/http"

	"github.com/silentc1/kurs-backend/internal/database"
	"github.com/silentc1/kurs-backend/internal/models"
)

func GetSMSSettings(w http.ResponseWriter, r *http.Request) {
	var s models.SMSSettings
	err := database.Pool.QueryRow(context.Background(), `
		SELECT id, usercode, password, msgheader, message_template, is_active, updated_by, updated_at
		FROM sms_settings LIMIT 1`).Scan(
		&s.ID, &s.Usercode, &s.Password, &s.Msgheader, &s.MessageTemplate, &s.IsActive, &s.UpdatedBy, &s.UpdatedAt)

	if err != nil {
		writeJSON(w, http.StatusOK, models.APIResponse{Success: true, Data: nil})
		return
	}

	writeJSON(w, http.StatusOK, models.APIResponse{Success: true, Data: s})
}

func UpdateSMSSettings(w http.ResponseWriter, r *http.Request) {
	var req models.SMSSettings
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, models.APIResponse{Success: false, Error: "Invalid request body"})
		return
	}

	userID := getUserID(r)

	_, err := database.Pool.Exec(context.Background(), `
		INSERT INTO sms_settings (id, usercode, password, msgheader, message_template, is_active, updated_by, updated_at)
		VALUES (COALESCE($1, gen_random_uuid()), $2, $3, $4, $5, $6, $7, NOW())
		ON CONFLICT (id) DO UPDATE SET
			usercode = $2, password = $3, msgheader = $4,
			message_template = $5, is_active = $6, updated_by = $7, updated_at = NOW()`,
		req.ID, req.Usercode, req.Password, req.Msgheader, req.MessageTemplate, req.IsActive, userID)

	if err != nil {
		writeJSON(w, http.StatusInternalServerError, models.APIResponse{Success: false, Error: err.Error()})
		return
	}

	writeJSON(w, http.StatusOK, models.APIResponse{Success: true, Message: "SMS ayarları güncellendi"})
}

func ListSMSLogs(w http.ResponseWriter, r *http.Request) {
	limit := getQueryInt(r, "limit", 50)

	rows, err := database.Pool.Query(context.Background(), `
		SELECT id, lesson_id, customer_id, phone_number, message, status,
			provider_response, sent_at, created_by, created_at
		FROM sms_logs ORDER BY created_at DESC LIMIT $1`, limit)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, models.APIResponse{Success: false, Error: err.Error()})
		return
	}
	defer rows.Close()

	logs := []models.SMSLog{}
	for rows.Next() {
		var l models.SMSLog
		rows.Scan(&l.ID, &l.LessonID, &l.CustomerID, &l.PhoneNumber, &l.Message,
			&l.Status, &l.ProviderResponse, &l.SentAt, &l.CreatedBy, &l.CreatedAt)
		logs = append(logs, l)
	}

	writeJSON(w, http.StatusOK, models.APIResponse{Success: true, Data: logs})
}
