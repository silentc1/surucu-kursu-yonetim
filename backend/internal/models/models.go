package models

import "time"

// Auth
type LoginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

type RegisterStudentRequest struct {
	Username string `json:"username"`
	Password string `json:"password"`
	FullName string `json:"full_name"`
}

type AuthResponse struct {
	Token string `json:"token"`
	User  User   `json:"user"`
}

type User struct {
	ID       string `json:"id"`
	Email    string `json:"email,omitempty"`
	Username string `json:"username,omitempty"`
	FullName string `json:"full_name"`
	Role     string `json:"role"`
}

// Customer
type Customer struct {
	ID                 string   `json:"id" db:"id"`
	FullName           string   `json:"full_name" db:"full_name"`
	PhoneNumber        string   `json:"phone_number" db:"phone_number"`
	Nationality        string   `json:"nationality" db:"nationality"`
	LicenseType        string   `json:"license_type" db:"license_type"`
	RegistrationDate   string   `json:"registration_date" db:"registration_date"`
	TotalPrice         float64  `json:"total_price" db:"total_price"`
	AdvancePayment     float64  `json:"advance_payment" db:"advance_payment"`
	RemainingBalance   *float64 `json:"remaining_balance" db:"remaining_balance"`
	Address            *string  `json:"address" db:"address"`
	PassportNumber     *string  `json:"passport_number" db:"passport_number"`
	AdditionalDocument *string  `json:"additional_document" db:"additional_document"`
	AdditionalNotes    *string  `json:"additional_notes" db:"additional_notes"`
	IsActive           *bool    `json:"is_active" db:"is_active"`
	CreatedBy          *string  `json:"created_by" db:"created_by"`
	CreatedAt          *string  `json:"created_at" db:"created_at"`
	UpdatedAt          *string  `json:"updated_at" db:"updated_at"`
}

type CreateCustomerRequest struct {
	FullName           string  `json:"full_name"`
	PhoneNumber        string  `json:"phone_number"`
	Nationality        string  `json:"nationality"`
	LicenseType        string  `json:"license_type"`
	TotalPrice         float64 `json:"total_price"`
	AdvancePayment     float64 `json:"advance_payment"`
	Address            *string `json:"address"`
	PassportNumber     *string `json:"passport_number"`
	AdditionalDocument *string `json:"additional_document"`
	AdditionalNotes    *string `json:"additional_notes"`
}

// Payment
type CustomerPayment struct {
	ID          string  `json:"id" db:"id"`
	CustomerID  string  `json:"customer_id" db:"customer_id"`
	Amount      float64 `json:"amount" db:"amount"`
	PaymentDate string  `json:"payment_date" db:"payment_date"`
	Notes       *string `json:"notes" db:"notes"`
	CreatedBy   *string `json:"created_by" db:"created_by"`
	CreatedAt   *string `json:"created_at" db:"created_at"`
}

type CreatePaymentRequest struct {
	CustomerID  string  `json:"customer_id"`
	Amount      float64 `json:"amount"`
	PaymentDate string  `json:"payment_date"`
	Notes       *string `json:"notes"`
}

// Transaction
type Transaction struct {
	ID              string  `json:"id" db:"id"`
	Type            string  `json:"type" db:"type"`
	Amount          float64 `json:"amount" db:"amount"`
	Description     string  `json:"description" db:"description"`
	TransactionDate string  `json:"transaction_date" db:"transaction_date"`
	Category        *string `json:"category" db:"category"`
	CreatedBy       *string `json:"created_by" db:"created_by"`
	CreatedAt       *string `json:"created_at" db:"created_at"`
}

type CreateTransactionRequest struct {
	Type            string  `json:"type"`
	Amount          float64 `json:"amount"`
	Description     string  `json:"description"`
	TransactionDate string  `json:"transaction_date"`
	Category        *string `json:"category"`
}

// Driving Lesson
type DrivingLesson struct {
	ID              string  `json:"id" db:"id"`
	CustomerID      string  `json:"customer_id" db:"customer_id"`
	CustomerName    string  `json:"customer_name,omitempty"`
	LessonDate      string  `json:"lesson_date" db:"lesson_date"`
	LessonTime      string  `json:"lesson_time" db:"lesson_time"`
	DurationMinutes int     `json:"duration_minutes" db:"duration_minutes"`
	InstructorName  *string `json:"instructor_name" db:"instructor_name"`
	LessonType      string  `json:"lesson_type" db:"lesson_type"`
	Status          string  `json:"status" db:"status"`
	Notes           *string `json:"notes" db:"notes"`
	CreatedBy       *string `json:"created_by" db:"created_by"`
	CreatedAt       *string `json:"created_at" db:"created_at"`
}

type CreateLessonRequest struct {
	CustomerID      string  `json:"customer_id"`
	LessonDate      string  `json:"lesson_date"`
	LessonTime      string  `json:"lesson_time"`
	DurationMinutes int     `json:"duration_minutes"`
	InstructorName  *string `json:"instructor_name"`
	LessonType      string  `json:"lesson_type"`
	Notes           *string `json:"notes"`
}

type UpdateLessonRequest struct {
	LessonDate      *string `json:"lesson_date"`
	LessonTime      *string `json:"lesson_time"`
	DurationMinutes *int    `json:"duration_minutes"`
	InstructorName  *string `json:"instructor_name"`
	LessonType      *string `json:"lesson_type"`
	Status          *string `json:"status"`
	Notes           *string `json:"notes"`
}

// Student Portal
type StudentCredentials struct {
	ID         string `json:"id" db:"id"`
	CustomerID string `json:"customer_id" db:"customer_id"`
	Username   string `json:"username" db:"username"`
	Password   string `json:"password" db:"password"`
	CreatedAt  string `json:"created_at" db:"created_at"`
}

type StudentDashboard struct {
	FullName         string  `json:"full_name"`
	TotalLessons     int     `json:"total_lessons"`
	CompletedLessons int     `json:"completed_lessons"`
	RemainingLessons int     `json:"remaining_lessons"`
	RemainingBalance float64 `json:"remaining_balance"`
	TotalPrice       float64 `json:"total_price"`
	TotalPaid        float64 `json:"total_paid"`
}

type StudentLessonBooking struct {
	InstructorName string `json:"instructor_name"`
	LessonDate     string `json:"lesson_date"`
	LessonTime     string `json:"lesson_time"`
	LessonType     string `json:"lesson_type"`
}

// SMS
type SMSSettings struct {
	ID              string `json:"id" db:"id"`
	Usercode        string `json:"usercode" db:"usercode"`
	Password        string `json:"password" db:"password"`
	Msgheader       string `json:"msgheader" db:"msgheader"`
	MessageTemplate string `json:"message_template" db:"message_template"`
	IsActive        *bool  `json:"is_active" db:"is_active"`
	UpdatedBy       *string `json:"updated_by" db:"updated_by"`
	UpdatedAt       *string `json:"updated_at" db:"updated_at"`
}

type SMSLog struct {
	ID               string  `json:"id" db:"id"`
	LessonID         *string `json:"lesson_id" db:"lesson_id"`
	CustomerID       *string `json:"customer_id" db:"customer_id"`
	PhoneNumber      string  `json:"phone_number" db:"phone_number"`
	Message          string  `json:"message" db:"message"`
	Status           string  `json:"status" db:"status"`
	ProviderResponse *string `json:"provider_response" db:"provider_response"`
	SentAt           *string `json:"sent_at" db:"sent_at"`
	CreatedBy        *string `json:"created_by" db:"created_by"`
	CreatedAt        *string `json:"created_at" db:"created_at"`
}

// Instructor
type Instructor struct {
	ID   string `json:"id"`
	Name string `json:"name"`
}

// API Response
type APIResponse struct {
	Success bool        `json:"success"`
	Data    interface{} `json:"data,omitempty"`
	Error   string      `json:"error,omitempty"`
	Message string      `json:"message,omitempty"`
}

// Filter params
type ListParams struct {
	Year     int    `json:"year"`
	Month    int    `json:"month"`
	SortBy   string `json:"sort_by"`
	Page     int    `json:"page"`
	PageSize int    `json:"page_size"`
	Search   string `json:"search"`
}

// User Role
type UserRole struct {
	ID        string     `json:"id" db:"id"`
	UserID    string     `json:"user_id" db:"user_id"`
	Role      string     `json:"role" db:"role"`
	CreatedAt *time.Time `json:"created_at" db:"created_at"`
}
