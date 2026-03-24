package handlers

import (
	"context"
	"encoding/json"
	"net/http"
	"strconv"

	"github.com/silentc1/kurs-backend/internal/database"
	"github.com/silentc1/kurs-backend/internal/models"
)

func ListCustomers(w http.ResponseWriter, r *http.Request) {
	year := getQueryInt(r, "year", 0)
	month := getQueryInt(r, "month", 0)
	search := getQueryString(r, "search", "")
	sortBy := getQueryString(r, "sort_by", "date_desc")
	page := getQueryInt(r, "page", 1)
	pageSize := getQueryInt(r, "page_size", 15)

	offset := (page - 1) * pageSize

	query := `SELECT id, full_name, phone_number, nationality, license_type,
		registration_date, total_price, advance_payment, remaining_balance,
		address, passport_number, additional_document, additional_notes,
		is_active, created_by, created_at, updated_at
		FROM customers WHERE 1=1`
	args := []interface{}{}
	argIdx := 1

	if search != "" {
		query += ` AND full_name ILIKE $` + itoa(argIdx)
		args = append(args, "%"+search+"%")
		argIdx++
	}
	if year > 0 {
		query += ` AND EXTRACT(YEAR FROM registration_date) = $` + itoa(argIdx)
		args = append(args, year)
		argIdx++
	}
	if month > 0 {
		query += ` AND EXTRACT(MONTH FROM registration_date) = $` + itoa(argIdx)
		args = append(args, month)
		argIdx++
	}

	switch sortBy {
	case "name_asc":
		query += ` ORDER BY full_name ASC`
	case "name_desc":
		query += ` ORDER BY full_name DESC`
	case "date_asc":
		query += ` ORDER BY registration_date ASC`
	default:
		query += ` ORDER BY registration_date DESC`
	}

	query += ` LIMIT $` + itoa(argIdx) + ` OFFSET $` + itoa(argIdx+1)
	args = append(args, pageSize, offset)

	rows, err := database.Pool.Query(context.Background(), query, args...)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, models.APIResponse{Success: false, Error: err.Error()})
		return
	}
	defer rows.Close()

	customers := []models.Customer{}
	for rows.Next() {
		var c models.Customer
		err := rows.Scan(&c.ID, &c.FullName, &c.PhoneNumber, &c.Nationality, &c.LicenseType,
			&c.RegistrationDate, &c.TotalPrice, &c.AdvancePayment, &c.RemainingBalance,
			&c.Address, &c.PassportNumber, &c.AdditionalDocument, &c.AdditionalNotes,
			&c.IsActive, &c.CreatedBy, &c.CreatedAt, &c.UpdatedAt)
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, models.APIResponse{Success: false, Error: err.Error()})
			return
		}
		customers = append(customers, c)
	}

	// Get total count
	countQuery := `SELECT COUNT(*) FROM customers WHERE 1=1`
	countArgs := []interface{}{}
	countIdx := 1
	if search != "" {
		countQuery += ` AND full_name ILIKE $` + itoa(countIdx)
		countArgs = append(countArgs, "%"+search+"%")
		countIdx++
	}
	if year > 0 {
		countQuery += ` AND EXTRACT(YEAR FROM registration_date) = $` + itoa(countIdx)
		countArgs = append(countArgs, year)
		countIdx++
	}
	if month > 0 {
		countQuery += ` AND EXTRACT(MONTH FROM registration_date) = $` + itoa(countIdx)
		countArgs = append(countArgs, month)
		countIdx++
	}

	var total int
	database.Pool.QueryRow(context.Background(), countQuery, countArgs...).Scan(&total)

	writeJSON(w, http.StatusOK, models.APIResponse{
		Success: true,
		Data: map[string]interface{}{
			"customers":  customers,
			"total":      total,
			"page":       page,
			"page_size":  pageSize,
			"total_pages": (total + pageSize - 1) / pageSize,
		},
	})
}

func GetCustomer(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")

	var c models.Customer
	err := database.Pool.QueryRow(context.Background(), `
		SELECT id, full_name, phone_number, nationality, license_type,
			registration_date, total_price, advance_payment, remaining_balance,
			address, passport_number, additional_document, additional_notes,
			is_active, created_by, created_at, updated_at
		FROM customers WHERE id = $1`, id).Scan(
		&c.ID, &c.FullName, &c.PhoneNumber, &c.Nationality, &c.LicenseType,
		&c.RegistrationDate, &c.TotalPrice, &c.AdvancePayment, &c.RemainingBalance,
		&c.Address, &c.PassportNumber, &c.AdditionalDocument, &c.AdditionalNotes,
		&c.IsActive, &c.CreatedBy, &c.CreatedAt, &c.UpdatedAt)

	if err != nil {
		writeJSON(w, http.StatusNotFound, models.APIResponse{Success: false, Error: "Müşteri bulunamadı"})
		return
	}

	writeJSON(w, http.StatusOK, models.APIResponse{Success: true, Data: c})
}

func CreateCustomer(w http.ResponseWriter, r *http.Request) {
	var req models.CreateCustomerRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, models.APIResponse{Success: false, Error: "Invalid request body"})
		return
	}

	userID := getUserID(r)
	var id string
	err := database.Pool.QueryRow(context.Background(), `
		INSERT INTO customers (full_name, phone_number, nationality, license_type,
			total_price, advance_payment, remaining_balance, address, passport_number,
			additional_document, additional_notes, created_by)
		VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
		RETURNING id`,
		req.FullName, req.PhoneNumber, req.Nationality, req.LicenseType,
		req.TotalPrice, req.AdvancePayment, req.TotalPrice-req.AdvancePayment,
		req.Address, req.PassportNumber, req.AdditionalDocument, req.AdditionalNotes,
		userID).Scan(&id)

	if err != nil {
		writeJSON(w, http.StatusInternalServerError, models.APIResponse{Success: false, Error: err.Error()})
		return
	}

	writeJSON(w, http.StatusCreated, models.APIResponse{Success: true, Data: map[string]string{"id": id}, Message: "Müşteri başarıyla oluşturuldu"})
}

func UpdateCustomer(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")

	var req map[string]interface{}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, models.APIResponse{Success: false, Error: "Invalid request body"})
		return
	}

	// Build dynamic update query
	setClauses := ""
	args := []interface{}{}
	argIdx := 1

	fields := map[string]string{
		"full_name": "full_name", "phone_number": "phone_number", "nationality": "nationality",
		"license_type": "license_type", "total_price": "total_price", "advance_payment": "advance_payment",
		"address": "address", "passport_number": "passport_number",
		"additional_document": "additional_document", "additional_notes": "additional_notes",
		"is_active": "is_active",
	}

	for jsonField, dbField := range fields {
		if val, ok := req[jsonField]; ok {
			if setClauses != "" {
				setClauses += ", "
			}
			setClauses += dbField + " = $" + itoa(argIdx)
			args = append(args, val)
			argIdx++
		}
	}

	if setClauses == "" {
		writeJSON(w, http.StatusBadRequest, models.APIResponse{Success: false, Error: "No fields to update"})
		return
	}

	args = append(args, id)
	query := `UPDATE customers SET ` + setClauses + `, updated_at = NOW() WHERE id = $` + itoa(argIdx)

	_, err := database.Pool.Exec(context.Background(), query, args...)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, models.APIResponse{Success: false, Error: err.Error()})
		return
	}

	writeJSON(w, http.StatusOK, models.APIResponse{Success: true, Message: "Müşteri güncellendi"})
}

func DeleteCustomer(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")

	_, err := database.Pool.Exec(context.Background(), `DELETE FROM customers WHERE id = $1`, id)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, models.APIResponse{Success: false, Error: err.Error()})
		return
	}

	writeJSON(w, http.StatusOK, models.APIResponse{Success: true, Message: "Müşteri silindi"})
}

// Payments
func ListPayments(w http.ResponseWriter, r *http.Request) {
	customerID := r.PathValue("id")

	rows, err := database.Pool.Query(context.Background(), `
		SELECT id, customer_id, amount, payment_date, notes, created_by, created_at
		FROM customer_payments WHERE customer_id = $1 ORDER BY payment_date DESC`, customerID)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, models.APIResponse{Success: false, Error: err.Error()})
		return
	}
	defer rows.Close()

	payments := []models.CustomerPayment{}
	for rows.Next() {
		var p models.CustomerPayment
		rows.Scan(&p.ID, &p.CustomerID, &p.Amount, &p.PaymentDate, &p.Notes, &p.CreatedBy, &p.CreatedAt)
		payments = append(payments, p)
	}

	writeJSON(w, http.StatusOK, models.APIResponse{Success: true, Data: payments})
}

func CreatePayment(w http.ResponseWriter, r *http.Request) {
	var req models.CreatePaymentRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, models.APIResponse{Success: false, Error: "Invalid request body"})
		return
	}

	userID := getUserID(r)
	var id string
	err := database.Pool.QueryRow(context.Background(), `
		INSERT INTO customer_payments (customer_id, amount, payment_date, notes, created_by)
		VALUES ($1, $2, $3, $4, $5) RETURNING id`,
		req.CustomerID, req.Amount, req.PaymentDate, req.Notes, userID).Scan(&id)

	if err != nil {
		writeJSON(w, http.StatusInternalServerError, models.APIResponse{Success: false, Error: err.Error()})
		return
	}

	writeJSON(w, http.StatusCreated, models.APIResponse{Success: true, Data: map[string]string{"id": id}})
}

func itoa(i int) string {
	return strconv.Itoa(i)
}
