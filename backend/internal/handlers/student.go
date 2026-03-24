package handlers

import (
	"context"
	"encoding/json"
	"net/http"
	"time"

	"github.com/silentc1/kurs-backend/internal/database"
	"github.com/silentc1/kurs-backend/internal/models"
)

// StudentDashboard returns the student's overview: lessons, balance, progress
func StudentDashboardHandler(w http.ResponseWriter, r *http.Request) {
	customerID := getUserID(r) // student's customer_id is stored as user_id in JWT

	var dashboard models.StudentDashboard

	// Get customer info
	err := database.Pool.QueryRow(context.Background(), `
		SELECT full_name, total_price, advance_payment, COALESCE(remaining_balance, 0)
		FROM customers WHERE id = $1`, customerID).Scan(
		&dashboard.FullName, &dashboard.TotalPrice, &dashboard.TotalPaid, &dashboard.RemainingBalance)
	if err != nil {
		writeJSON(w, http.StatusNotFound, models.APIResponse{Success: false, Error: "Öğrenci bulunamadı"})
		return
	}

	// Calculate total paid from payments
	database.Pool.QueryRow(context.Background(), `
		SELECT COALESCE(SUM(amount), 0) FROM customer_payments WHERE customer_id = $1`, customerID).Scan(&dashboard.TotalPaid)
	dashboard.TotalPaid += dashboard.TotalPrice - dashboard.RemainingBalance - dashboard.TotalPaid // include advance

	// Get lesson counts
	database.Pool.QueryRow(context.Background(), `
		SELECT COUNT(*) FROM driving_lessons WHERE customer_id = $1`, customerID).Scan(&dashboard.TotalLessons)
	database.Pool.QueryRow(context.Background(), `
		SELECT COUNT(*) FROM driving_lessons WHERE customer_id = $1 AND status = 'completed'`, customerID).Scan(&dashboard.CompletedLessons)
	dashboard.RemainingLessons = dashboard.TotalLessons - dashboard.CompletedLessons

	writeJSON(w, http.StatusOK, models.APIResponse{Success: true, Data: dashboard})
}

// StudentListLessons returns the student's lessons
func StudentListLessons(w http.ResponseWriter, r *http.Request) {
	customerID := getUserID(r)

	rows, err := database.Pool.Query(context.Background(), `
		SELECT id, customer_id, lesson_date, lesson_time, duration_minutes,
			instructor_name, lesson_type, status, notes, created_at
		FROM driving_lessons
		WHERE customer_id = $1
		ORDER BY lesson_date DESC, lesson_time DESC`, customerID)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, models.APIResponse{Success: false, Error: err.Error()})
		return
	}
	defer rows.Close()

	lessons := []models.DrivingLesson{}
	for rows.Next() {
		var l models.DrivingLesson
		rows.Scan(&l.ID, &l.CustomerID, &l.LessonDate, &l.LessonTime,
			&l.DurationMinutes, &l.InstructorName, &l.LessonType, &l.Status, &l.Notes, &l.CreatedAt)
		lessons = append(lessons, l)
	}

	writeJSON(w, http.StatusOK, models.APIResponse{Success: true, Data: lessons})
}

// StudentBookLesson allows student to book a lesson (max 1 per week)
func StudentBookLesson(w http.ResponseWriter, r *http.Request) {
	customerID := getUserID(r)

	var req models.StudentLessonBooking
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, models.APIResponse{Success: false, Error: "Geçersiz istek"})
		return
	}

	if req.InstructorName == "" || req.LessonDate == "" || req.LessonTime == "" {
		writeJSON(w, http.StatusBadRequest, models.APIResponse{Success: false, Error: "Eğitmen, tarih ve saat zorunludur"})
		return
	}

	// Parse requested date to find week boundaries
	requestedDate, err := time.Parse("2006-01-02", req.LessonDate)
	if err != nil {
		writeJSON(w, http.StatusBadRequest, models.APIResponse{Success: false, Error: "Geçersiz tarih formatı"})
		return
	}

	// Don't allow booking in the past
	if requestedDate.Before(time.Now().Truncate(24 * time.Hour)) {
		writeJSON(w, http.StatusBadRequest, models.APIResponse{Success: false, Error: "Geçmiş tarihe ders seçilemez"})
		return
	}

	// Check weekly limit: find start of ISO week
	weekday := requestedDate.Weekday()
	if weekday == 0 {
		weekday = 7
	}
	weekStart := requestedDate.AddDate(0, 0, -int(weekday-1))
	weekEnd := weekStart.AddDate(0, 0, 7)

	var count int
	database.Pool.QueryRow(context.Background(), `
		SELECT COUNT(*) FROM driving_lessons
		WHERE customer_id = $1 AND lesson_date >= $2 AND lesson_date < $3
		AND status != 'cancelled'`,
		customerID, weekStart.Format("2006-01-02"), weekEnd.Format("2006-01-02")).Scan(&count)

	if count >= 1 {
		writeJSON(w, http.StatusBadRequest, models.APIResponse{
			Success: false,
			Error:   "Bu hafta zaten bir ders seçtiniz. Haftada en fazla 1 ders seçebilirsiniz.",
		})
		return
	}

	// Check instructor availability (no double booking same time slot)
	var conflict int
	database.Pool.QueryRow(context.Background(), `
		SELECT COUNT(*) FROM driving_lessons
		WHERE instructor_name = $1 AND lesson_date = $2 AND lesson_time = $3
		AND status != 'cancelled'`,
		req.InstructorName, req.LessonDate, req.LessonTime).Scan(&conflict)

	if conflict > 0 {
		writeJSON(w, http.StatusBadRequest, models.APIResponse{
			Success: false,
			Error:   "Bu eğitmen seçilen tarih ve saatte müsait değil. Lütfen başka bir zaman seçin.",
		})
		return
	}

	lessonType := req.LessonType
	if lessonType == "" {
		lessonType = "practical"
	}

	var id string
	err = database.Pool.QueryRow(context.Background(), `
		INSERT INTO driving_lessons (customer_id, lesson_date, lesson_time, duration_minutes,
			instructor_name, lesson_type, status, notes)
		VALUES ($1, $2, $3, 60, $4, $5, 'scheduled', 'Öğrenci tarafından seçildi')
		RETURNING id`,
		customerID, req.LessonDate, req.LessonTime, req.InstructorName, lessonType).Scan(&id)

	if err != nil {
		writeJSON(w, http.StatusInternalServerError, models.APIResponse{Success: false, Error: err.Error()})
		return
	}

	writeJSON(w, http.StatusCreated, models.APIResponse{
		Success: true,
		Message: "Ders başarıyla seçildi",
		Data:    map[string]string{"id": id},
	})
}

// StudentGetBalance returns the student's financial status
func StudentGetBalance(w http.ResponseWriter, r *http.Request) {
	customerID := getUserID(r)

	var totalPrice, advancePayment float64
	var remainingBalance *float64
	err := database.Pool.QueryRow(context.Background(), `
		SELECT total_price, advance_payment, remaining_balance
		FROM customers WHERE id = $1`, customerID).Scan(&totalPrice, &advancePayment, &remainingBalance)
	if err != nil {
		writeJSON(w, http.StatusNotFound, models.APIResponse{Success: false, Error: "Öğrenci bulunamadı"})
		return
	}

	// Get all payments
	rows, err := database.Pool.Query(context.Background(), `
		SELECT amount, payment_date, notes FROM customer_payments
		WHERE customer_id = $1 ORDER BY payment_date DESC`, customerID)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, models.APIResponse{Success: false, Error: err.Error()})
		return
	}
	defer rows.Close()

	type PaymentInfo struct {
		Amount      float64 `json:"amount"`
		PaymentDate string  `json:"payment_date"`
		Notes       *string `json:"notes"`
	}

	payments := []PaymentInfo{}
	var totalPaid float64
	for rows.Next() {
		var p PaymentInfo
		rows.Scan(&p.Amount, &p.PaymentDate, &p.Notes)
		totalPaid += p.Amount
		payments = append(payments, p)
	}

	rb := float64(0)
	if remainingBalance != nil {
		rb = *remainingBalance
	}

	writeJSON(w, http.StatusOK, models.APIResponse{
		Success: true,
		Data: map[string]interface{}{
			"total_price":       totalPrice,
			"advance_payment":   advancePayment,
			"total_paid":        advancePayment + totalPaid,
			"remaining_balance": rb,
			"payments":          payments,
		},
	})
}
