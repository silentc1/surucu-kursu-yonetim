package main

import (
	"fmt"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"

	"github.com/silentc1/kurs-backend/internal/config"
	"github.com/silentc1/kurs-backend/internal/database"
	"github.com/silentc1/kurs-backend/internal/gateway"
	"github.com/silentc1/kurs-backend/internal/middleware"
)

func main() {
	// Load config
	cfg, err := config.Load()
	if err != nil {
		log.Fatalf("Failed to load config: %v", err)
	}

	// Set JWT secret
	middleware.SetJWTSecret(cfg.JWTSecret)

	// Connect to database
	log.Println("Connecting to database...")
	if err := database.Connect(cfg.DatabaseURL); err != nil {
		log.Fatalf("Failed to connect to database: %v", err)
	}
	defer database.Close()
	log.Println("Database connected successfully")

	// Run migrations
	log.Println("Running migrations...")
	if err := database.MigrateStudentTables(); err != nil {
		log.Printf("Warning: Migration error (may already exist): %v", err)
	}
	log.Println("Migrations completed")

	// Setup router
	handler := gateway.SetupRouter(cfg.CORSOrigins)

	// Start server
	server := &http.Server{
		Addr:    ":" + cfg.Port,
		Handler: handler,
	}

	// Graceful shutdown
	go func() {
		sigCh := make(chan os.Signal, 1)
		signal.Notify(sigCh, syscall.SIGINT, syscall.SIGTERM)
		<-sigCh
		log.Println("Shutting down server...")
		server.Close()
	}()

	fmt.Printf(`
╔══════════════════════════════════════════╗
║         KURS BACKEND API SERVER          ║
╠══════════════════════════════════════════╣
║  Port:     %s                          ║
║  Admin:    /api/admin/*                  ║
║  Student:  /api/student/*                ║
║  Health:   /api/health                   ║
╚══════════════════════════════════════════╝
`, cfg.Port)

	log.Printf("Server starting on port %s", cfg.Port)
	if err := server.ListenAndServe(); err != http.ErrServerClosed {
		log.Fatalf("Server error: %v", err)
	}
}
