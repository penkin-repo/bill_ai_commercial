package database

import (
	"database/sql"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"sync"

	"github.com/google/uuid"
	_ "modernc.org/sqlite"
)

type DB struct {
	sql          *sql.DB
	invoiceNumMu sync.Mutex
}

// WithTransaction runs fn inside a SQLite transaction.
// If fn returns an error the transaction is rolled back; otherwise committed.
func (d *DB) WithTransaction(fn func(tx *sql.Tx) error) error {
	if d == nil || d.sql == nil {
		return fmt.Errorf("db is nil")
	}
	tx, err := d.sql.Begin()
	if err != nil {
		return err
	}
	if err := fn(tx); err != nil {
		_ = tx.Rollback()
		return err
	}
	return tx.Commit()
}

func New(dbPath string) *DB {
	db, err := sql.Open("sqlite", dbPath)
	if err != nil {
		panic(err)
	}

	// SQLite works more reliably in desktop apps with a single writer connection.
	db.SetMaxOpenConns(1)
	db.SetMaxIdleConns(1)

	// Best-effort pragmas to reduce "database is locked/busy" under concurrent UI calls.
	_, _ = db.Exec(`PRAGMA journal_mode = WAL;`)
	_, _ = db.Exec(`PRAGMA synchronous = NORMAL;`)
	_, _ = db.Exec(`PRAGMA busy_timeout = 5000;`)
	_, _ = db.Exec(`PRAGMA foreign_keys = ON;`)

	return &DB{sql: db}
}

func (d *DB) Close() error {
	if d == nil || d.sql == nil {
		return nil
	}
	return d.sql.Close()
}

func (d *DB) BackupToSQLite(targetPath string) error {
	if d == nil || d.sql == nil {
		return fmt.Errorf("db is nil")
	}

	targetPath = strings.TrimSpace(targetPath)
	if targetPath == "" {
		return fmt.Errorf("backup path is empty")
	}
	targetPath = filepath.Clean(targetPath)

	if err := os.MkdirAll(filepath.Dir(targetPath), 0o755); err != nil {
		return err
	}
	if err := os.Remove(targetPath); err != nil && !os.IsNotExist(err) {
		return err
	}

	escapedPath := strings.ReplaceAll(targetPath, "'", "''")
	_, err := d.sql.Exec(fmt.Sprintf("VACUUM INTO '%s';", escapedPath))
	return err
}

func (d *DB) Migrate() error {
	if d == nil || d.sql == nil {
		return fmt.Errorf("db is nil")
	}

	stmts := []string{
		`CREATE TABLE IF NOT EXISTS products (
			id TEXT PRIMARY KEY,
			name TEXT NOT NULL,
			category TEXT,
			unit TEXT DEFAULT 'шт',
			price REAL DEFAULT 0,
			description TEXT,
			pallet_capacity REAL DEFAULT 0,
			created_at TEXT DEFAULT (datetime('now')),
			updated_at TEXT DEFAULT (datetime('now'))
		);`,
		`CREATE TABLE IF NOT EXISTS my_companies (
			id TEXT PRIMARY KEY,
			name TEXT NOT NULL,
			short_name TEXT,
			inn TEXT,
			kpp TEXT,
			ogrn TEXT,
			address TEXT,
			bank_name TEXT,
			bank_bik TEXT,
			bank_account TEXT,
			bank_corr_account TEXT,
			director_name TEXT,
			director_title TEXT,
			phone TEXT,
			email TEXT,
			comment TEXT,
			stamp_image_path TEXT,
			signature_image_path TEXT
		);`,
		`CREATE TABLE IF NOT EXISTS invoices (
			id TEXT PRIMARY KEY,
			invoice_number TEXT NOT NULL,
			invoice_date TEXT NOT NULL,
			my_company_id TEXT,
			manufacturing_days INTEGER DEFAULT 25,
			delivery_days INTEGER DEFAULT 10,
			delivery_city TEXT DEFAULT 'цена на складе в Архангельске',
			delivery_cost REAL DEFAULT 0,
			header_type TEXT DEFAULT 'плитка',
			vat_mode TEXT DEFAULT 'no_vat',
			vat_rate REAL DEFAULT 0,
			items_json TEXT DEFAULT '[]',
			subtotal REAL DEFAULT 0,
			vat_amount REAL DEFAULT 0,
			total REAL DEFAULT 0,
			total_words TEXT,
			discount REAL DEFAULT 0,
			comment TEXT,
			created_at TEXT DEFAULT (datetime('now')),
			updated_at TEXT DEFAULT (datetime('now')),
			last_modified_at TEXT,
			FOREIGN KEY (my_company_id) REFERENCES my_companies(id)
		);`,
		`CREATE TABLE IF NOT EXISTS settings (
			key TEXT PRIMARY KEY,
			value TEXT
		);`,
		`CREATE TABLE IF NOT EXISTS invoice_templates (
			id TEXT PRIMARY KEY,
			name TEXT NOT NULL,
			description TEXT DEFAULT '',
			file_path TEXT NOT NULL,
			vat_mode TEXT NOT NULL DEFAULT 'none',
			show_delivery INTEGER DEFAULT 0,
			show_discount INTEGER DEFAULT 0,
			is_active INTEGER DEFAULT 1,
			created_at TEXT DEFAULT (datetime('now')),
			updated_at TEXT DEFAULT (datetime('now'))
		);`,
		`CREATE TABLE IF NOT EXISTS my_company_invoice_templates (
			my_company_id TEXT NOT NULL,
			template_id TEXT NOT NULL,
			is_default INTEGER DEFAULT 0,
			created_at TEXT DEFAULT (datetime('now')),
			PRIMARY KEY (my_company_id, template_id),
			FOREIGN KEY (my_company_id) REFERENCES my_companies(id),
			FOREIGN KEY (template_id) REFERENCES invoice_templates(id)
		);`,
		`CREATE INDEX IF NOT EXISTS idx_products_name ON products(name);`,
		`CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);`,
		`CREATE INDEX IF NOT EXISTS idx_invoices_number ON invoices(invoice_number);`,
		`CREATE INDEX IF NOT EXISTS idx_invoices_date ON invoices(invoice_date);`,
		`CREATE INDEX IF NOT EXISTS idx_invoice_templates_vat_mode ON invoice_templates(vat_mode);`,
		`CREATE INDEX IF NOT EXISTS idx_my_company_invoice_templates_company ON my_company_invoice_templates(my_company_id);`,
	}

	for _, stmt := range stmts {
		if _, err := d.sql.Exec(stmt); err != nil {
			return err
		}
	}

	alterStmts := []string{
		`ALTER TABLE my_companies ADD COLUMN comment TEXT`,
		`ALTER TABLE my_companies ADD COLUMN last_modified_at TEXT`,
		`ALTER TABLE invoices ADD COLUMN last_modified_at TEXT`,
		`ALTER TABLE invoices ADD COLUMN discount REAL DEFAULT 0`,
		`ALTER TABLE invoices ADD COLUMN header_type TEXT DEFAULT ''`,
		`ALTER TABLE invoice_templates ADD COLUMN description TEXT DEFAULT ''`,
		`ALTER TABLE invoice_templates ADD COLUMN show_delivery INTEGER DEFAULT 0`,
		`ALTER TABLE invoice_templates ADD COLUMN show_discount INTEGER DEFAULT 0`,
	}
	for _, stmt := range alterStmts {
		if _, err := d.sql.Exec(stmt); err != nil {
			if !strings.Contains(err.Error(), "duplicate column") {
				return err
			}
		}
	}

	// Guarantee a fallback company exists so that saving an invoice with 'DEFAULT' won't trigger a FOREIGN KEY constraint failure.
	_, _ = d.sql.Exec(`INSERT OR IGNORE INTO my_companies (id, name, short_name) VALUES ('DEFAULT', 'Основная компания', 'Основ')`)

	return nil
}

func (d *DB) SeedTestData() error {
	if d == nil || d.sql == nil {
		return fmt.Errorf("db is nil")
	}

	var companiesCount int
	if err := d.sql.QueryRow(`SELECT COUNT(*) FROM my_companies`).Scan(&companiesCount); err != nil {
		return err
	}
	if companiesCount > 0 {
		return nil
	}

	tx, err := d.sql.Begin()
	if err != nil {
		return err
	}
	defer func() {
		_ = tx.Rollback()
	}()

	now := "2026-02-16 00:00:00"

	company1ID := uuid.NewString()
	company2ID := uuid.NewString()

	_, err = tx.Exec(`
		INSERT INTO my_companies (
			id, name, short_name, inn, kpp, ogrn, address,
			bank_name, bank_bik, bank_account, bank_corr_account,
			director_name, director_title, phone, email,
			comment,
			stamp_image_path, signature_image_path
		) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
	`,
		company1ID,
		"ИП Ковальчук Андрей Сергеевич",
		"ИП Ковальчук",
		"667801234567",
		"",
		"",
		"Екатеринбург",
		"Сбербанк",
		"",
		"",
		"",
		"Ковальчук Андрей Сергеевич",
		"Индивидуальный предприниматель",
		"",
		"",
		"",
		"",
		"",
	)
	if err != nil {
		return err
	}

	_, err = tx.Exec(`
		INSERT INTO my_companies (
			id, name, short_name, inn, kpp, ogrn, address,
			bank_name, bank_bik, bank_account, bank_corr_account,
			director_name, director_title, phone, email,
			comment,
			stamp_image_path, signature_image_path
		) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
	`,
		company2ID,
		"ООО \"Завод Тротуарной Плитки\"",
		"Завод Плитки",
		"6678054321",
		"667801001",
		"",
		"Екатеринбург",
		"Альфа-Банк",
		"",
		"",
		"",
		"",
		"Директор",
		"",
		"",
		"",
		"",
		"",
	)
	if err != nil {
		return err
	}

	// Products are loaded separately via CSV import flow.
	// Clients are added manually or via Google Sheets sync — no test data.

	if _, err := tx.Exec(`INSERT OR REPLACE INTO settings (key, value) VALUES ('last_sync_all', ?)`, now); err != nil {
		return err
	}

	if err := tx.Commit(); err != nil {
		return err
	}

	return nil
}
