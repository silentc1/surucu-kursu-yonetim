package handlers

import (
	"context"
	"encoding/json"
	"net/http"

	"github.com/silentc1/kurs-backend/internal/database"
	"github.com/silentc1/kurs-backend/internal/models"
)

func ListTransactions(w http.ResponseWriter, r *http.Request) {
	year := getQueryInt(r, "year", 0)
	month := getQueryInt(r, "month", 0)
	sortBy := getQueryString(r, "sort_by", "date_desc")
	page := getQueryInt(r, "page", 1)
	pageSize := getQueryInt(r, "page_size", 15)
	txType := getQueryString(r, "type", "")

	offset := (page - 1) * pageSize

	query := `SELECT id, type, amount, description, transaction_date, category, created_by, created_at
		FROM transactions WHERE 1=1`
	args := []interface{}{}
	argIdx := 1

	if txType != "" {
		query += ` AND type = $` + itoa(argIdx)
		args = append(args, txType)
		argIdx++
	}
	if year > 0 {
		query += ` AND EXTRACT(YEAR FROM transaction_date) = $` + itoa(argIdx)
		args = append(args, year)
		argIdx++
	}
	if month > 0 {
		query += ` AND EXTRACT(MONTH FROM transaction_date) = $` + itoa(argIdx)
		args = append(args, month)
		argIdx++
	}

	switch sortBy {
	case "date_asc":
		query += ` ORDER BY transaction_date ASC`
	case "amount_desc":
		query += ` ORDER BY amount DESC`
	case "amount_asc":
		query += ` ORDER BY amount ASC`
	default:
		query += ` ORDER BY transaction_date DESC`
	}

	query += ` LIMIT $` + itoa(argIdx) + ` OFFSET $` + itoa(argIdx+1)
	args = append(args, pageSize, offset)

	rows, err := database.Pool.Query(context.Background(), query, args...)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, models.APIResponse{Success: false, Error: err.Error()})
		return
	}
	defer rows.Close()

	transactions := []models.Transaction{}
	for rows.Next() {
		var t models.Transaction
		rows.Scan(&t.ID, &t.Type, &t.Amount, &t.Description, &t.TransactionDate, &t.Category, &t.CreatedBy, &t.CreatedAt)
		transactions = append(transactions, t)
	}

	writeJSON(w, http.StatusOK, models.APIResponse{Success: true, Data: transactions})
}

func GetTransactionTotals(w http.ResponseWriter, r *http.Request) {
	year := getQueryInt(r, "year", 0)
	month := getQueryInt(r, "month", 0)

	query := `SELECT
		COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as total_income,
		COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as total_expense
		FROM transactions WHERE 1=1`
	args := []interface{}{}
	argIdx := 1

	if year > 0 {
		query += ` AND EXTRACT(YEAR FROM transaction_date) = $` + itoa(argIdx)
		args = append(args, year)
		argIdx++
	}
	if month > 0 {
		query += ` AND EXTRACT(MONTH FROM transaction_date) = $` + itoa(argIdx)
		args = append(args, month)
		argIdx++
	}

	var totalIncome, totalExpense float64
	err := database.Pool.QueryRow(context.Background(), query, args...).Scan(&totalIncome, &totalExpense)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, models.APIResponse{Success: false, Error: err.Error()})
		return
	}

	writeJSON(w, http.StatusOK, models.APIResponse{
		Success: true,
		Data: map[string]float64{
			"total_income":  totalIncome,
			"total_expense": totalExpense,
			"net":           totalIncome - totalExpense,
		},
	})
}

func CreateTransaction(w http.ResponseWriter, r *http.Request) {
	var req models.CreateTransactionRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, models.APIResponse{Success: false, Error: "Invalid request body"})
		return
	}

	userID := getUserID(r)
	var id string
	err := database.Pool.QueryRow(context.Background(), `
		INSERT INTO transactions (type, amount, description, transaction_date, category, created_by)
		VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
		req.Type, req.Amount, req.Description, req.TransactionDate, req.Category, userID).Scan(&id)

	if err != nil {
		writeJSON(w, http.StatusInternalServerError, models.APIResponse{Success: false, Error: err.Error()})
		return
	}

	writeJSON(w, http.StatusCreated, models.APIResponse{Success: true, Data: map[string]string{"id": id}})
}

func DeleteTransaction(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")

	_, err := database.Pool.Exec(context.Background(), `DELETE FROM transactions WHERE id = $1`, id)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, models.APIResponse{Success: false, Error: err.Error()})
		return
	}

	writeJSON(w, http.StatusOK, models.APIResponse{Success: true, Message: "İşlem silindi"})
}
