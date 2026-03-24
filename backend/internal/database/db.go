package database

import (
	"context"
	"fmt"

	"github.com/jackc/pgx/v5/pgxpool"
)

var Pool *pgxpool.Pool

func Connect(databaseURL string) error {
	config, err := pgxpool.ParseConfig(databaseURL)
	if err != nil {
		return fmt.Errorf("unable to parse database URL: %w", err)
	}

	config.MaxConns = 20
	config.MinConns = 2

	pool, err := pgxpool.NewWithConfig(context.Background(), config)
	if err != nil {
		return fmt.Errorf("unable to create connection pool: %w", err)
	}

	if err := pool.Ping(context.Background()); err != nil {
		return fmt.Errorf("unable to ping database: %w", err)
	}

	Pool = pool
	return nil
}

func Close() {
	if Pool != nil {
		Pool.Close()
	}
}

// MigrateStudentTables creates student-specific tables if they don't exist
func MigrateStudentTables() error {
	ctx := context.Background()

	query := `
	CREATE TABLE IF NOT EXISTS student_credentials (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
		username VARCHAR(100) UNIQUE NOT NULL,
		password_hash VARCHAR(255) NOT NULL,
		created_at TIMESTAMPTZ DEFAULT NOW(),
		UNIQUE(customer_id)
	);

	CREATE TABLE IF NOT EXISTS instructors (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		name VARCHAR(200) NOT NULL,
		is_active BOOLEAN DEFAULT true,
		created_at TIMESTAMPTZ DEFAULT NOW()
	);

	-- Insert default instructors if none exist
	INSERT INTO instructors (name)
	SELECT name FROM (VALUES ('Eğitmen 1'), ('Eğitmen 2'), ('Eğitmen 3')) AS v(name)
	WHERE NOT EXISTS (SELECT 1 FROM instructors LIMIT 1);
	`

	_, err := Pool.Exec(ctx, query)
	if err != nil {
		return fmt.Errorf("failed to run student migrations: %w", err)
	}

	return nil
}
