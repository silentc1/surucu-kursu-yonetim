package config

import (
	"fmt"
	"os"

	"github.com/joho/godotenv"
)

type Config struct {
	Port        string
	DatabaseURL string
	JWTSecret   string
	CORSOrigins []string
}

func Load() (*Config, error) {
	_ = godotenv.Load() // .env dosyasını oku (yoksa skip)

	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		return nil, fmt.Errorf("DATABASE_URL environment variable is required")
	}

	jwtSecret := os.Getenv("JWT_SECRET")
	if jwtSecret == "" {
		jwtSecret = "kurs-backend-secret-change-in-production"
	}

	port := os.Getenv("PORT")
	if port == "" {
		port = "8081"
	}

	origins := []string{"http://localhost:8080", "http://localhost:5173", "http://localhost:3000"}

	return &Config{
		Port:        port,
		DatabaseURL: dbURL,
		JWTSecret:   jwtSecret,
		CORSOrigins: origins,
	}, nil
}
