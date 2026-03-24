package handlers

import (
	"context"
	"encoding/json"
	"net/http"

	"github.com/silentc1/kurs-backend/internal/database"
	"github.com/silentc1/kurs-backend/internal/middleware"
	"github.com/silentc1/kurs-backend/internal/models"
	"golang.org/x/crypto/bcrypt"
)

// AdminLogin handles admin login via Supabase auth (email/password verified against user_roles)
func AdminLogin(w http.ResponseWriter, r *http.Request) {
	var req models.LoginRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, models.APIResponse{Success: false, Error: "Invalid request body"})
		return
	}

	// Query Supabase auth.users + user_roles
	var userID, role string
	err := database.Pool.QueryRow(context.Background(), `
		SELECT au.id, ur.role
		FROM auth.users au
		JOIN user_roles ur ON ur.user_id = au.id
		WHERE au.email = $1
	`, req.Email).Scan(&userID, &role)

	if err != nil {
		writeJSON(w, http.StatusUnauthorized, models.APIResponse{Success: false, Error: "Invalid credentials"})
		return
	}

	// Verify password against Supabase's encrypted_password
	var encryptedPassword string
	err = database.Pool.QueryRow(context.Background(),
		`SELECT encrypted_password FROM auth.users WHERE id = $1`, userID).Scan(&encryptedPassword)
	if err != nil {
		writeJSON(w, http.StatusUnauthorized, models.APIResponse{Success: false, Error: "Invalid credentials"})
		return
	}

	if err := bcrypt.CompareHashAndPassword([]byte(encryptedPassword), []byte(req.Password)); err != nil {
		writeJSON(w, http.StatusUnauthorized, models.APIResponse{Success: false, Error: "Invalid credentials"})
		return
	}

	token, err := middleware.GenerateToken(userID, role, "admin")
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, models.APIResponse{Success: false, Error: "Failed to generate token"})
		return
	}

	writeJSON(w, http.StatusOK, models.APIResponse{
		Success: true,
		Data: models.AuthResponse{
			Token: token,
			User: models.User{
				ID:    userID,
				Email: req.Email,
				Role:  role,
			},
		},
	})
}

// StudentLogin handles student login with username/password
func StudentLogin(w http.ResponseWriter, r *http.Request) {
	var req models.LoginRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, models.APIResponse{Success: false, Error: "Invalid request body"})
		return
	}

	var studentID, customerID, passwordHash, fullName string
	err := database.Pool.QueryRow(context.Background(), `
		SELECT sc.id, sc.customer_id, sc.password_hash, c.full_name
		FROM student_credentials sc
		JOIN customers c ON c.id = sc.customer_id
		WHERE sc.username = $1
	`, req.Email).Scan(&studentID, &customerID, &passwordHash, &fullName)

	if err != nil {
		writeJSON(w, http.StatusUnauthorized, models.APIResponse{Success: false, Error: "Geçersiz kullanıcı adı veya şifre"})
		return
	}

	if err := bcrypt.CompareHashAndPassword([]byte(passwordHash), []byte(req.Password)); err != nil {
		writeJSON(w, http.StatusUnauthorized, models.APIResponse{Success: false, Error: "Geçersiz kullanıcı adı veya şifre"})
		return
	}

	token, err := middleware.GenerateToken(customerID, "student", "student")
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, models.APIResponse{Success: false, Error: "Token oluşturulamadı"})
		return
	}

	writeJSON(w, http.StatusOK, models.APIResponse{
		Success: true,
		Data: models.AuthResponse{
			Token: token,
			User: models.User{
				ID:       customerID,
				Username: req.Email,
				FullName: fullName,
				Role:     "student",
			},
		},
	})
}

// CreateStudentCredentials creates username/password for a student (admin only)
func CreateStudentCredentials(w http.ResponseWriter, r *http.Request) {
	var req struct {
		CustomerID string `json:"customer_id"`
		Username   string `json:"username"`
		Password   string `json:"password"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, models.APIResponse{Success: false, Error: "Invalid request body"})
		return
	}

	if req.CustomerID == "" || req.Username == "" || req.Password == "" {
		writeJSON(w, http.StatusBadRequest, models.APIResponse{Success: false, Error: "customer_id, username ve password zorunludur"})
		return
	}

	hash, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, models.APIResponse{Success: false, Error: "Şifre hash'lenemedi"})
		return
	}

	_, err = database.Pool.Exec(context.Background(), `
		INSERT INTO student_credentials (customer_id, username, password_hash)
		VALUES ($1, $2, $3)
		ON CONFLICT (customer_id) DO UPDATE SET username = $2, password_hash = $3
	`, req.CustomerID, req.Username, string(hash))

	if err != nil {
		writeJSON(w, http.StatusInternalServerError, models.APIResponse{Success: false, Error: "Kayıt oluşturulamadı: " + err.Error()})
		return
	}

	writeJSON(w, http.StatusCreated, models.APIResponse{
		Success: true,
		Message: "Öğrenci hesabı başarıyla oluşturuldu",
		Data: map[string]string{
			"username": req.Username,
		},
	})
}
