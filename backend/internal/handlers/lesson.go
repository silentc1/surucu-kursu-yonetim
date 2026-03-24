package handlers

import (
	"context"
	"encoding/json"
	"net/http"

	"github.com/silentc1/kurs-backend/internal/database"
	"github.com/silentc1/kurs-backend/internal/models"
)

func ListLessons(w http.ResponseWriter, r *http.Request) {
	startDate := getQueryString(r, "start_date", "")
	endDate := getQueryString(r, "end_date", "")
	customerID := getQueryString(r, "customer_id", "")
	status := getQueryString(r, "status", "")

	query := `SELECT dl.id, dl.customer_id, c.full_name, dl.lesson_date, dl.lesson_time,
		dl.duration_minutes, dl.instructor_name, dl.lesson_type, dl.status, dl.notes,
		dl.created_by, dl.created_at
		FROM driving_lessons dl
		JOIN customers c ON c.id = dl.customer_id
		WHERE 1=1`
	args := []interface{}{}
	argIdx := 1

	if startDate != "" {
		query += ` AND dl.lesson_date >= $` + itoa(argIdx)
		args = append(args, startDate)
		argIdx++
	}
	if endDate != "" {
		query += ` AND dl.lesson_date <= $` + itoa(argIdx)
		args = append(args, endDate)
		argIdx++
	}
	if customerID != "" {
		query += ` AND dl.customer_id = $` + itoa(argIdx)
		args = append(args, customerID)
		argIdx++
	}
	if status != "" {
		query += ` AND dl.status = $` + itoa(argIdx)
		args = append(args, status)
		argIdx++
	}

	query += ` ORDER BY dl.lesson_date ASC, dl.lesson_time ASC`

	rows, err := database.Pool.Query(context.Background(), query, args...)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, models.APIResponse{Success: false, Error: err.Error()})
		return
	}
	defer rows.Close()

	lessons := []models.DrivingLesson{}
	for rows.Next() {
		var l models.DrivingLesson
		rows.Scan(&l.ID, &l.CustomerID, &l.CustomerName, &l.LessonDate, &l.LessonTime,
			&l.DurationMinutes, &l.InstructorName, &l.LessonType, &l.Status, &l.Notes,
			&l.CreatedBy, &l.CreatedAt)
		lessons = append(lessons, l)
	}

	writeJSON(w, http.StatusOK, models.APIResponse{Success: true, Data: lessons})
}

func CreateLesson(w http.ResponseWriter, r *http.Request) {
	var req models.CreateLessonRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, models.APIResponse{Success: false, Error: "Invalid request body"})
		return
	}

	userID := getUserID(r)
	var id string
	err := database.Pool.QueryRow(context.Background(), `
		INSERT INTO driving_lessons (customer_id, lesson_date, lesson_time, duration_minutes,
			instructor_name, lesson_type, notes, created_by)
		VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
		req.CustomerID, req.LessonDate, req.LessonTime, req.DurationMinutes,
		req.InstructorName, req.LessonType, req.Notes, userID).Scan(&id)

	if err != nil {
		writeJSON(w, http.StatusInternalServerError, models.APIResponse{Success: false, Error: err.Error()})
		return
	}

	writeJSON(w, http.StatusCreated, models.APIResponse{Success: true, Data: map[string]string{"id": id}})
}

func UpdateLesson(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")

	var req models.UpdateLessonRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, models.APIResponse{Success: false, Error: "Invalid request body"})
		return
	}

	setClauses := ""
	args := []interface{}{}
	argIdx := 1

	if req.LessonDate != nil {
		setClauses += "lesson_date = $" + itoa(argIdx) + ", "
		args = append(args, *req.LessonDate)
		argIdx++
	}
	if req.LessonTime != nil {
		setClauses += "lesson_time = $" + itoa(argIdx) + ", "
		args = append(args, *req.LessonTime)
		argIdx++
	}
	if req.DurationMinutes != nil {
		setClauses += "duration_minutes = $" + itoa(argIdx) + ", "
		args = append(args, *req.DurationMinutes)
		argIdx++
	}
	if req.InstructorName != nil {
		setClauses += "instructor_name = $" + itoa(argIdx) + ", "
		args = append(args, *req.InstructorName)
		argIdx++
	}
	if req.LessonType != nil {
		setClauses += "lesson_type = $" + itoa(argIdx) + ", "
		args = append(args, *req.LessonType)
		argIdx++
	}
	if req.Status != nil {
		setClauses += "status = $" + itoa(argIdx) + ", "
		args = append(args, *req.Status)
		argIdx++
	}
	if req.Notes != nil {
		setClauses += "notes = $" + itoa(argIdx) + ", "
		args = append(args, *req.Notes)
		argIdx++
	}

	if setClauses == "" {
		writeJSON(w, http.StatusBadRequest, models.APIResponse{Success: false, Error: "No fields to update"})
		return
	}

	// Remove trailing comma+space
	setClauses = setClauses[:len(setClauses)-2]

	args = append(args, id)
	query := `UPDATE driving_lessons SET ` + setClauses + ` WHERE id = $` + itoa(argIdx)

	_, err := database.Pool.Exec(context.Background(), query, args...)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, models.APIResponse{Success: false, Error: err.Error()})
		return
	}

	writeJSON(w, http.StatusOK, models.APIResponse{Success: true, Message: "Ders güncellendi"})
}

func DeleteLesson(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")

	_, err := database.Pool.Exec(context.Background(), `DELETE FROM driving_lessons WHERE id = $1`, id)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, models.APIResponse{Success: false, Error: err.Error()})
		return
	}

	writeJSON(w, http.StatusOK, models.APIResponse{Success: true, Message: "Ders silindi"})
}

func ListInstructors(w http.ResponseWriter, r *http.Request) {
	rows, err := database.Pool.Query(context.Background(),
		`SELECT id, name FROM instructors WHERE is_active = true ORDER BY name`)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, models.APIResponse{Success: false, Error: err.Error()})
		return
	}
	defer rows.Close()

	instructors := []models.Instructor{}
	for rows.Next() {
		var i models.Instructor
		rows.Scan(&i.ID, &i.Name)
		instructors = append(instructors, i)
	}

	writeJSON(w, http.StatusOK, models.APIResponse{Success: true, Data: instructors})
}
