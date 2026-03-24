package gateway

import (
	"net/http"

	"github.com/silentc1/kurs-backend/internal/handlers"
	"github.com/silentc1/kurs-backend/internal/middleware"
)

func SetupRouter(corsOrigins []string) http.Handler {
	mux := http.NewServeMux()

	// ==================== PUBLIC ROUTES ====================

	// Health check
	mux.HandleFunc("GET /api/health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.Write([]byte(`{"status":"ok","service":"kurs-backend"}`))
	})

	// Auth endpoints (no auth required)
	mux.HandleFunc("POST /api/auth/admin/login", handlers.AdminLogin)
	mux.HandleFunc("POST /api/auth/student/login", handlers.StudentLogin)

	// Instructors (public for student booking)
	mux.HandleFunc("GET /api/instructors", handlers.ListInstructors)

	// ==================== ADMIN ROUTES ====================
	// These require admin authentication

	adminMux := http.NewServeMux()

	// Customers
	adminMux.HandleFunc("GET /api/admin/customers", handlers.ListCustomers)
	adminMux.HandleFunc("GET /api/admin/customers/{id}", handlers.GetCustomer)
	adminMux.HandleFunc("POST /api/admin/customers", handlers.CreateCustomer)
	adminMux.HandleFunc("PUT /api/admin/customers/{id}", handlers.UpdateCustomer)
	adminMux.HandleFunc("DELETE /api/admin/customers/{id}", handlers.DeleteCustomer)

	// Customer Payments
	adminMux.HandleFunc("GET /api/admin/customers/{id}/payments", handlers.ListPayments)
	adminMux.HandleFunc("POST /api/admin/payments", handlers.CreatePayment)

	// Student Credentials (create student account from admin)
	adminMux.HandleFunc("POST /api/admin/student-credentials", handlers.CreateStudentCredentials)

	// Transactions (patron only handled via role middleware in specific handlers if needed)
	adminMux.HandleFunc("GET /api/admin/transactions", handlers.ListTransactions)
	adminMux.HandleFunc("GET /api/admin/transactions/totals", handlers.GetTransactionTotals)
	adminMux.HandleFunc("POST /api/admin/transactions", handlers.CreateTransaction)
	adminMux.HandleFunc("DELETE /api/admin/transactions/{id}", handlers.DeleteTransaction)

	// Lessons
	adminMux.HandleFunc("GET /api/admin/lessons", handlers.ListLessons)
	adminMux.HandleFunc("POST /api/admin/lessons", handlers.CreateLesson)
	adminMux.HandleFunc("PUT /api/admin/lessons/{id}", handlers.UpdateLesson)
	adminMux.HandleFunc("DELETE /api/admin/lessons/{id}", handlers.DeleteLesson)

	// SMS
	adminMux.HandleFunc("GET /api/admin/sms/settings", handlers.GetSMSSettings)
	adminMux.HandleFunc("PUT /api/admin/sms/settings", handlers.UpdateSMSSettings)
	adminMux.HandleFunc("GET /api/admin/sms/logs", handlers.ListSMSLogs)

	// Apply admin auth middleware
	adminHandler := middleware.AuthMiddleware(
		middleware.RequireUserType("admin")(adminMux),
	)
	mux.Handle("/api/admin/", adminHandler)

	// ==================== STUDENT ROUTES ====================

	studentMux := http.NewServeMux()

	studentMux.HandleFunc("GET /api/student/dashboard", handlers.StudentDashboardHandler)
	studentMux.HandleFunc("GET /api/student/lessons", handlers.StudentListLessons)
	studentMux.HandleFunc("POST /api/student/lessons/book", handlers.StudentBookLesson)
	studentMux.HandleFunc("GET /api/student/balance", handlers.StudentGetBalance)
	studentMux.HandleFunc("GET /api/student/instructors", handlers.ListInstructors)

	// Apply student auth middleware
	studentHandler := middleware.AuthMiddleware(
		middleware.RequireUserType("student")(studentMux),
	)
	mux.Handle("/api/student/", studentHandler)

	// ==================== APPLY GLOBAL MIDDLEWARE ====================

	var handler http.Handler = mux
	handler = middleware.CORSMiddleware(corsOrigins)(handler)
	handler = middleware.LoggingMiddleware(handler)

	return handler
}
