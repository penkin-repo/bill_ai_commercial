package main

import (
	"context"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strings"
	"time"

	"bill.ai/internal/database"
	"bill.ai/internal/docx"
	"bill.ai/internal/models"
	"github.com/wailsapp/wails/v2/pkg/runtime"
)

var nonTemplateIDChars = regexp.MustCompile(`[^a-z0-9._-]+`)

const (
	backupDirName      = "backups"
	backupFilePrefix   = "database_backup_"
	backupRetentionDay = 30
)

func getExeDir() (string, error) {
	exePath, err := os.Executable()
	if err != nil {
		return "", err
	}
	return filepath.Dir(exePath), nil
}

func isLikelyDevEnvironment() bool {
	if strings.TrimSpace(os.Getenv("WAILS_DEV_SERVER_URL")) != "" {
		return true
	}
	env := strings.ToLower(strings.TrimSpace(os.Getenv("BILL_ENV")))
	if env == "dev" || env == "development" {
		return true
	}
	cwd, err := os.Getwd()
	if err != nil {
		return false
	}
	if _, err := os.Stat(filepath.Join(cwd, "go.mod")); err != nil {
		return false
	}
	if _, err := os.Stat(filepath.Join(cwd, "PROJECT_LOG_HOW.md")); err == nil {
		return true
	}
	return false
}

func normalizeTemplateID(raw string) string {
	id := strings.ToLower(strings.TrimSpace(raw))
	id = strings.ReplaceAll(id, " ", "_")
	id = nonTemplateIDChars.ReplaceAllString(id, "_")
	id = strings.Trim(id, "_")
	if id == "" {
		return "template"
	}
	return id
}

func isForeignKeyConstraintError(err error) bool {
	if err == nil {
		return false
	}
	return strings.Contains(strings.ToLower(err.Error()), "foreign key constraint failed")
}

func normalizeTemplateForStorage(t models.InvoiceTemplate) (models.InvoiceTemplate, error) {
	t.ID = strings.TrimSpace(t.ID)
	t.Name = strings.TrimSpace(t.Name)
	t.FilePath = strings.TrimSpace(t.FilePath)
	t.VatMode = strings.TrimSpace(t.VatMode)

	if t.FilePath == "" {
		return t, fmt.Errorf("имя файла шаблона обязательно")
	}

	fileName := filepath.Base(t.FilePath)
	if strings.TrimSpace(fileName) == "" {
		return t, fmt.Errorf("некорректное имя файла шаблона")
	}
	t.FilePath = fileName

	baseName := strings.TrimSuffix(fileName, filepath.Ext(fileName))
	if t.Name == "" {
		t.Name = baseName
	}
	if t.ID == "" {
		t.ID = normalizeTemplateID(baseName)
	}

	if !isLikelyDevEnvironment() {
		exeDir, err := getExeDir()
		if err != nil {
			return t, fmt.Errorf("не удалось определить папку exe: %w", err)
		}
		fullPath := filepath.Join(exeDir, fileName)
		if fi, err := os.Stat(fullPath); err != nil || fi.IsDir() {
			return t, fmt.Errorf("файл шаблона не найден рядом с exe: %s", fileName)
		}
	}

	if t.VatMode == "" {
		return t, fmt.Errorf("VAT-режим шаблона обязателен")
	}
	return t, nil
}

func pickStartupWindowSize(ctx context.Context) (int, int) {
	const (
		targetW = 1300
		targetH = 860
		minW    = 760
		minH    = 560
		gapW    = 80
		gapH    = 80
	)

	width := targetW
	height := targetH
	screens, err := runtime.ScreenGetAll(ctx)
	if err != nil || len(screens) == 0 {
		return width, height
	}

	active := screens[0]
	for _, s := range screens {
		if s.IsCurrent || s.IsPrimary {
			active = s
			break
		}
	}

	screenW := active.Size.Width
	screenH := active.Size.Height
	if screenW <= 0 {
		screenW = active.Width
	}
	if screenH <= 0 {
		screenH = active.Height
	}

	if screenW > 0 {
		if maxW := screenW - gapW; maxW > 0 && width > maxW {
			width = maxW
		}
		if width < minW {
			if screenW > minW {
				width = minW
			} else {
				width = screenW
			}
		}
	}

	if screenH > 0 {
		if maxH := screenH - gapH; maxH > 0 && height > maxH {
			height = maxH
		}
		if height < minH {
			if screenH > minH {
				height = minH
			} else {
				height = screenH
			}
		}
	}

	if width <= 0 {
		width = targetW
	}
	if height <= 0 {
		height = targetH
	}

	return width, height
}

// App struct
type App struct {
	ctx context.Context
	db  *database.DB
}

// NewApp creates a new App application struct
func NewApp() *App {
	return &App{}
}

// startup is called when the app starts. The context is saved
// so we can call the runtime methods
func (a *App) startup(ctx context.Context) {
	a.ctx = ctx
	if w, h := pickStartupWindowSize(ctx); w > 0 && h > 0 {
		runtime.WindowSetSize(ctx, w, h)
		runtime.WindowCenter(ctx)
	}
	a.db = database.New("bill_ai_commercial.db")
	_ = a.db.Migrate()
	if isLikelyDevEnvironment() {
		_ = a.db.SeedTestData()
	}
}

func (a *App) shutdown(context.Context) {
	if _, err := a.createShutdownBackup(); err != nil {
		fmt.Println("shutdown backup failed:", err)
	}
	if a.db != nil {
		_ = a.db.Close()
	}
}

func (a *App) backupsDir() (string, error) {
	exeDir, err := getExeDir()
	if err != nil {
		return "", err
	}
	return filepath.Join(exeDir, backupDirName), nil
}

func (a *App) createShutdownBackup() (string, error) {
	name := fmt.Sprintf("%sshutdown_%s.db", backupFilePrefix, time.Now().Format("20060102_150405"))
	return a.createDatabaseBackup(name)
}

func (a *App) createPreSyncBackup() (string, error) {
	return a.createDatabaseBackup(backupFilePrefix + "pre_sync.db")
}

func (a *App) createDatabaseBackup(fileName string) (string, error) {
	if a == nil || a.db == nil {
		return "", fmt.Errorf("db is not initialized")
	}

	backupDir, err := a.backupsDir()
	if err != nil {
		return "", err
	}
	if err := os.MkdirAll(backupDir, 0o755); err != nil {
		return "", err
	}

	backupPath := filepath.Join(backupDir, fileName)
	if err := a.db.BackupToSQLite(backupPath); err != nil {
		return "", err
	}

	if err := cleanupOldBackups(backupDir); err != nil {
		fmt.Println("backup retention cleanup warning:", err)
	}

	return backupPath, nil
}

func cleanupOldBackups(backupDir string) error {
	entries, err := os.ReadDir(backupDir)
	if err != nil {
		return err
	}

	cutoff := time.Now().AddDate(0, 0, -backupRetentionDay)
	for _, entry := range entries {
		if entry.IsDir() {
			continue
		}
		name := entry.Name()
		if !strings.HasPrefix(name, backupFilePrefix) || !strings.HasSuffix(name, ".db") {
			continue
		}
		info, err := entry.Info()
		if err != nil {
			continue
		}
		if info.ModTime().Before(cutoff) {
			if err := os.Remove(filepath.Join(backupDir, name)); err != nil {
				return err
			}
		}
	}

	return nil
}

func (a *App) GetAllProducts() ([]models.Product, error) {
	return a.db.GetAllProducts()
}

func (a *App) SearchProducts(query string) ([]models.Product, error) {
	return a.db.SearchProducts(query)
}

func (a *App) GetAllMyCompanies() ([]models.MyCompany, error) {
	return a.db.GetAllMyCompanies()
}

func (a *App) GetAllInvoices() ([]models.Invoice, error) {
	return a.db.GetAllInvoices()
}

func (a *App) CountInvoices(query string) (int, error) {
	return a.db.CountInvoices(query)
}

func (a *App) SearchInvoices(query string, limit, offset int) ([]models.Invoice, error) {
	return a.db.SearchInvoices(query, limit, offset)
}

func (a *App) GetMyCompanyInvoiceTemplates(companyID string) ([]models.InvoiceTemplate, error) {
	return a.db.GetMyCompanyInvoiceTemplates(companyID)
}

func (a *App) GetAllInvoiceTemplates() ([]models.InvoiceTemplate, error) {
	return a.db.GetAllInvoiceTemplates()
}

func (a *App) SetMyCompanyInvoiceTemplate(companyID, templateID string, isDefault bool) error {
	return a.db.SetMyCompanyInvoiceTemplate(companyID, templateID, isDefault)
}

func (a *App) RemoveMyCompanyInvoiceTemplate(companyID, templateID string) error {
	return a.db.RemoveMyCompanyInvoiceTemplate(companyID, templateID)
}

func (a *App) UpsertInvoiceTemplate(t models.InvoiceTemplate) error {
	normalized, err := normalizeTemplateForStorage(t)
	if err != nil {
		return err
	}
	normalized.IsActive = true
	return a.db.UpsertInvoiceTemplate(normalized)
}

func (a *App) DeleteInvoiceTemplate(templateID string) error {
	templateID = strings.TrimSpace(templateID)
	if templateID == "" {
		return fmt.Errorf("template id is empty")
	}
	return a.db.DeleteInvoiceTemplate(templateID)
}

func (a *App) UpsertCompany(company models.MyCompany) error {
	return a.upsertCompanyWithOriginal(company, "")
}

// UpsertCompanyWithOriginal saves a company, handling INN rename:
// if originalID differs from the new ID (new INN), the old record is deleted first.
func (a *App) UpsertCompanyWithOriginal(company models.MyCompany, originalID string) error {
	return a.upsertCompanyWithOriginal(company, originalID)
}

func (a *App) upsertCompanyWithOriginal(company models.MyCompany, originalID string) error {
	inn := strings.TrimSpace(company.INN)
	if inn == "" {
		return fmt.Errorf("ИНН обязателен")
	}
	company.ID = inn
	company.INN = inn
	originalID = strings.TrimSpace(originalID)
	company.LastModifiedAt = time.Now().Format(time.RFC3339)

	if err := a.db.UpsertMyCompany(company); err != nil {
		return err
	}
	_ = a.db.EnsureMyCompanyTemplateBootstrap(company.ID)

	return nil
}

func (a *App) DeleteMyCompany(id string) error {
	id = strings.TrimSpace(id)
	if id == "" {
		return fmt.Errorf("company id is empty")
	}

	if err := a.db.RemoveMyCompanyTemplateBindings(id); err != nil {
		return err
	}
	if err := a.db.DeleteMyCompany(id); err != nil {
		if isForeignKeyConstraintError(err) {
			return fmt.Errorf("нельзя удалить компанию: есть связанные счета")
		}
		return err
	}

	return nil
}

func (a *App) DeleteInvoice(id string) error {
	id = strings.TrimSpace(id)
	if id == "" {
		return fmt.Errorf("invoice id is empty")
	}

	if err := a.db.DeleteInvoice(id); err != nil {
		return err
	}

	return nil
}

func (a *App) GetNextInvoiceNumber(companyID string) (string, error) {
	return a.db.GetNextInvoiceNumberForCompany(companyID)
}

func (a *App) SaveInvoiceFile(name string, data []byte) (string, error) {
	path, err := runtime.SaveFileDialog(a.ctx, runtime.SaveDialogOptions{
		DefaultFilename: name,
		Title:           "Сохранить счёт",
		Filters: []runtime.FileFilter{
			{DisplayName: "Word", Pattern: "*.docx"},
		},
	})
	if err != nil {
		return "", err
	}
	if path == "" {
		return "", nil
	}

	if err := os.WriteFile(path, data, 0o644); err != nil {
		return "", err
	}

	return path, nil
}

func (a *App) GenerateInvoice(inv models.Invoice, company models.MyCompany, templatePath string, openAfterSave bool) (string, error) {
	settingsMap := make(map[string]string)
	keys := []string{"default_warehouse", "default_border_text", "default_delivery_city_nom", "default_delivery_text"}
	for _, k := range keys {
		val, _ := a.GetSetting(k)
		settingsMap[k] = val
	}

	bytes, fileName, err := docx.GenerateProposal(inv, company, templatePath, settingsMap)
	if err != nil {
		return "", err
	}

	path, err := runtime.SaveFileDialog(a.ctx, runtime.SaveDialogOptions{
		DefaultFilename: fileName,
		Title:           "Сохранить коммерческое предложение",
		Filters: []runtime.FileFilter{
			{DisplayName: "Word Document", Pattern: "*.docx"},
		},
	})
	if err != nil {
		return "", err
	}
	if path == "" {
		return "", nil // user cancelled
	}

	if err := os.WriteFile(path, bytes, 0o644); err != nil {
		return "", err
	}

	if openAfterSave {
		runtime.BrowserOpenURL(a.ctx, "file:///"+filepath.ToSlash(path))
	}

	return path, nil
}

// generateDocxBytes is a helper that builds the DOCX bytes without showing a dialog.
func (a *App) generateDocxBytes(inv models.Invoice, company models.MyCompany, templatePath string) ([]byte, string, error) {
	settingsMap := make(map[string]string)
	keys := []string{"default_warehouse", "default_border_text", "default_delivery_city_nom", "default_delivery_text"}
	for _, k := range keys {
		val, _ := a.GetSetting(k)
		settingsMap[k] = val
	}
	return docx.GenerateProposal(inv, company, templatePath, settingsMap)
}

// convertDocxToPDF converts a saved .docx file to .pdf using PowerShell Word COM automation.
func convertDocxToPDF(docxPath, pdfPath string) error {
	ps := fmt.Sprintf(
		`$ErrorActionPreference='Stop'; $w=New-Object -ComObject Word.Application; $w.Visible=$false; `+
			`$d=$w.Documents.Open('%s'); $d.ExportAsFixedFormat('%s',17); $d.Close($false); $w.Quit()`,
		strings.ReplaceAll(docxPath, `'`, ``),
		strings.ReplaceAll(pdfPath, `'`, ``),
	)
	out, err := exec.Command("powershell", "-NonInteractive", "-Command", ps).CombinedOutput()
	if err != nil {
		return fmt.Errorf("ошибка конвертации в PDF: %s", strings.TrimSpace(string(out)))
	}
	return nil
}

// GenerateInvoicePDF generates the DOCX to a temp file, then converts to PDF,
// showing a save dialog for the PDF path.
func (a *App) GenerateInvoicePDF(inv models.Invoice, company models.MyCompany, templatePath string) (string, error) {
	bytes, fileName, err := a.generateDocxBytes(inv, company, templatePath)
	if err != nil {
		return "", err
	}

	// Write DOCX to temp
	tmpDocx := filepath.Join(os.TempDir(), strings.TrimSuffix(fileName, ".docx")+"_tmp.docx")
	if err := os.WriteFile(tmpDocx, bytes, 0o644); err != nil {
		return "", err
	}
	defer os.Remove(tmpDocx)

	pdfName := strings.TrimSuffix(fileName, ".docx") + ".pdf"
	pdfPath, err := runtime.SaveFileDialog(a.ctx, runtime.SaveDialogOptions{
		DefaultFilename: pdfName,
		Title:           "Сохранить КП как PDF",
		Filters: []runtime.FileFilter{
			{DisplayName: "PDF Document", Pattern: "*.pdf"},
		},
	})
	if err != nil || pdfPath == "" {
		return "", err
	}

	if err := convertDocxToPDF(tmpDocx, pdfPath); err != nil {
		return "", err
	}
	return pdfPath, nil
}

// GenerateInvoiceBoth saves DOCX (with dialog), then converts it to PDF in the same folder.
func (a *App) GenerateInvoiceBoth(inv models.Invoice, company models.MyCompany, templatePath string) error {
	bytes, fileName, err := a.generateDocxBytes(inv, company, templatePath)
	if err != nil {
		return err
	}

	docxPath, err := runtime.SaveFileDialog(a.ctx, runtime.SaveDialogOptions{
		DefaultFilename: fileName,
		Title:           "Сохранить DOCX + PDF",
		Filters: []runtime.FileFilter{
			{DisplayName: "Word Document", Pattern: "*.docx"},
		},
	})
	if err != nil || docxPath == "" {
		return err
	}

	if err := os.WriteFile(docxPath, bytes, 0o644); err != nil {
		return err
	}

	pdfPath := strings.TrimSuffix(docxPath, ".docx") + ".pdf"
	if err := convertDocxToPDF(docxPath, pdfPath); err != nil {
		return fmt.Errorf("DOCX сохранён, но конвертация в PDF не удалась: %w", err)
	}
	return nil
}

func (a *App) GetSetting(key string) (string, error) {
	return a.db.GetSetting(key)
}

func (a *App) SetSetting(key, value string) error {
	return a.db.SetSetting(key, value)
}

func (a *App) SelectTemplateFile() (string, error) {
	path, err := runtime.OpenFileDialog(a.ctx, runtime.OpenDialogOptions{
		Title: "Выберите шаблон DOCX",
		Filters: []runtime.FileFilter{
			{DisplayName: "Word Document", Pattern: "*.docx"},
		},
	})
	if err != nil {
		return "", err
	}
	return path, nil
}

func (a *App) UpsertInvoice(inv models.Invoice) error {
	return a.upsertInvoiceWithOriginal(inv, "")
}

// UpsertInvoiceWithOriginal saves an invoice, handling rename (number change):
// if originalID differs from the new ID, the old record is deleted first.
func (a *App) UpsertInvoiceWithOriginal(inv models.Invoice, originalID string) error {
	return a.upsertInvoiceWithOriginal(inv, originalID)
}

func (a *App) upsertInvoiceWithOriginal(inv models.Invoice, originalID string) error {
	if inv.InvoiceNumber == "" {
		inv.InvoiceNumber = inv.ID
	}
	inv.ID = strings.TrimSpace(inv.InvoiceNumber)
	originalID = strings.TrimSpace(originalID)

	now := time.Now().Format(time.RFC3339)
	if inv.CreatedAt == "" {
		inv.CreatedAt = now
	}
	inv.UpdatedAt = now
	inv.LastModifiedAt = now

	if originalID != "" && originalID != inv.ID {
		_ = a.db.DeleteInvoice(originalID)
	}

	if err := a.db.UpsertInvoice(inv); err != nil {
		return err
	}

	return nil
}

func (a *App) UpsertProduct(p models.Product) error {
	if p.ID == "" {
		p.ID = p.Name
	}
	now := time.Now().Format(time.RFC3339)
	if p.CreatedAt == "" {
		p.CreatedAt = now
	}
	p.UpdatedAt = now
	return a.db.UpsertProduct(p)
}

func (a *App) DeleteProduct(id string) error {
	return a.db.DeleteProduct(id)
}

func (a *App) ImportProductsFromCSV(csvText string) error {
	return a.db.SeedProductsFromCSV(csvText)
}
