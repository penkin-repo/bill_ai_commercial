package database

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"strconv"
	"strings"
	"time"

	"bill.ai/internal/models"
)

type invoiceSearchRow struct {
	inv         models.Invoice
	companyName string
}

type invoiceSearchFilter struct {
	Text    string `json:"text"`
	Company string `json:"company"`
	Number  string `json:"number"`
}

func parseInvoiceSearchFilter(query string) invoiceSearchFilter {
	trimmed := strings.TrimSpace(query)
	if trimmed == "" {
		return invoiceSearchFilter{}
	}

	if strings.HasPrefix(trimmed, "{") {
		var payload invoiceSearchFilter
		if err := json.Unmarshal([]byte(trimmed), &payload); err == nil {
			payload.Text = strings.TrimSpace(payload.Text)
			payload.Company = strings.TrimSpace(payload.Company)
			payload.Number = strings.TrimSpace(payload.Number)
			return payload
		}
	}

	return invoiceSearchFilter{Text: trimmed}
}

func buildInvoiceSearchWords(text string) []string {
	words := strings.Fields(strings.TrimSpace(text))
	if len(words) == 0 {
		return nil
	}
	out := make([]string, 0, len(words))
	for _, w := range words {
		lw := strings.ToLower(strings.TrimSpace(w))
		if lw != "" {
			out = append(out, lw)
		}
	}
	return out
}

func invoiceMatchesQuery(row invoiceSearchRow, filter invoiceSearchFilter, lowerWords []string) bool {
	if filter.Number != "" {
		if !strings.Contains(strings.ToLower(row.inv.InvoiceNumber), strings.ToLower(filter.Number)) {
			return false
		}
	}

	if filter.Company != "" {
		if !strings.Contains(strings.ToLower(row.companyName), strings.ToLower(filter.Company)) {
			return false
		}
	}

	if len(lowerWords) == 0 {
		return filter.Number != "" || filter.Company != "" || strings.TrimSpace(filter.Text) == ""
	}

	hay := strings.ToLower(strings.Join([]string{
		row.inv.InvoiceNumber,
		row.inv.InvoiceDate,
		row.inv.MyCompanyID,
		row.inv.DeliveryCity,
		row.inv.Comment,
		row.companyName,
	}, " "))
	for _, lw := range lowerWords {
		if !strings.Contains(hay, lw) {
			return false
		}
	}
	return true
}

func (d *DB) getInvoiceSearchRows() ([]invoiceSearchRow, error) {
	rows, err := d.sql.Query(`
		SELECT i.id, i.invoice_number, i.invoice_date, i.my_company_id, 
			i.manufacturing_days, i.delivery_days, i.delivery_city, i.delivery_cost, i.header_type,
			i.vat_mode, i.vat_rate, i.items_json, i.subtotal, i.vat_amount, i.total,
			i.total_words, i.discount, i.comment, i.created_at, i.updated_at,
			COALESCE(i.last_modified_at, '') as last_modified_at,
			TRIM(COALESCE(mc.short_name, '') || ' ' || COALESCE(mc.name, ''))
		FROM invoices i
		LEFT JOIN my_companies mc ON mc.id = i.my_company_id
		ORDER BY i.created_at DESC
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := make([]invoiceSearchRow, 0, 128)
	for rows.Next() {
		var inv models.Invoice
		var companyName sql.NullString
		if err := rows.Scan(
			&inv.ID,
			&inv.InvoiceNumber,
			&inv.InvoiceDate,
			&inv.MyCompanyID,
			&inv.ManufacturingDays,
			&inv.DeliveryDays,
			&inv.DeliveryCity,
			&inv.DeliveryCost,
			&inv.HeaderType,
			&inv.VatMode,
			&inv.VatRate,
			&inv.ItemsJSON,
			&inv.Subtotal,
			&inv.VatAmount,
			&inv.Total,
			&inv.TotalWords,
			&inv.Discount,
			&inv.Comment,
			&inv.CreatedAt,
			&inv.UpdatedAt,
			&inv.LastModifiedAt,
			&companyName,
		); err != nil {
			return nil, err
		}
		out = append(out, invoiceSearchRow{
			inv:         inv,
			companyName: companyName.String,
		})
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	return out, nil
}

func scanInvoiceRow(rows interface{ Scan(dest ...any) error }) (models.Invoice, error) {
	var inv models.Invoice
	err := rows.Scan(
		&inv.ID,
		&inv.InvoiceNumber,
		&inv.InvoiceDate,
		&inv.MyCompanyID,
		&inv.ManufacturingDays,
		&inv.DeliveryDays,
		&inv.DeliveryCity,
		&inv.DeliveryCost,
		&inv.HeaderType,
		&inv.VatMode,
		&inv.VatRate,
		&inv.ItemsJSON,
		&inv.Subtotal,
		&inv.VatAmount,
		&inv.Total,
		&inv.TotalWords,
		&inv.Discount,
		&inv.Comment,
		&inv.CreatedAt,
		&inv.UpdatedAt,
		&inv.LastModifiedAt,
	)
	return inv, err
}

func (d *DB) GetAllInvoices() ([]models.Invoice, error) {
	if d == nil || d.sql == nil {
		return nil, fmt.Errorf("db is nil")
	}

	rows, err := d.sql.Query(`
		SELECT id, invoice_number, invoice_date, my_company_id,
			manufacturing_days, delivery_days, delivery_city, delivery_cost, header_type,
			vat_mode, vat_rate, items_json, subtotal, vat_amount, total,
			total_words, discount, comment, created_at, updated_at,
			COALESCE(last_modified_at, '') as last_modified_at
		FROM invoices
		ORDER BY created_at DESC
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var out []models.Invoice
	for rows.Next() {
		inv, err := scanInvoiceRow(rows)
		if err != nil {
			return nil, err
		}
		out = append(out, inv)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return out, nil
}

func (d *DB) CountInvoices(query string) (int, error) {
	if d == nil || d.sql == nil {
		return 0, fmt.Errorf("db is nil")
	}

	filter := parseInvoiceSearchFilter(query)
	lowerWords := buildInvoiceSearchWords(filter.Text)
	rows, err := d.getInvoiceSearchRows()
	if err != nil {
		return 0, err
	}

	count := 0
	for _, row := range rows {
		if invoiceMatchesQuery(row, filter, lowerWords) {
			count++
		}
	}
	return count, nil
}

func (d *DB) SearchInvoices(query string, limit, offset int) ([]models.Invoice, error) {
	if d == nil || d.sql == nil {
		return nil, fmt.Errorf("db is nil")
	}

	filter := parseInvoiceSearchFilter(query)
	lowerWords := buildInvoiceSearchWords(filter.Text)
	rows, err := d.getInvoiceSearchRows()
	if err != nil {
		return nil, err
	}

	if limit <= 0 {
		limit = 50
	}
	if offset < 0 {
		offset = 0
	}

	out := make([]models.Invoice, 0, limit)
	matched := 0
	for _, row := range rows {
		if !invoiceMatchesQuery(row, filter, lowerWords) {
			continue
		}
		if matched < offset {
			matched++
			continue
		}
		if len(out) >= limit {
			break
		}
		out = append(out, row.inv)
		matched++
	}

	return out, nil
}



// ReassignCompanyInvoices updates all invoices referencing oldCompanyID to point to newCompanyID.
func (d *DB) ReassignCompanyInvoices(oldCompanyID, newCompanyID string) error {
	if d == nil || d.sql == nil {
		return fmt.Errorf("db is nil")
	}
	_, err := d.sql.Exec(`UPDATE invoices SET my_company_id = ? WHERE my_company_id = ?`, newCompanyID, oldCompanyID)
	return err
}

func (d *DB) ClientExists(id string) (bool, error) {
	if d == nil || d.sql == nil {
		return false, fmt.Errorf("db is nil")
	}
	var count int
	err := d.sql.QueryRow(`SELECT COUNT(*) FROM clients WHERE id = ?`, id).Scan(&count)
	return count > 0, err
}

// GetClientIDByINN returns the existing client id for a given INN, or "" if not found.
func (d *DB) GetClientIDByINN(inn string) (string, error) {
	if d == nil || d.sql == nil {
		return "", fmt.Errorf("db is nil")
	}
	inn = strings.TrimSpace(inn)
	if inn == "" {
		return "", nil
	}
	var id string
	err := d.sql.QueryRow(`SELECT id FROM clients WHERE inn = ? LIMIT 1`, inn).Scan(&id)
	if err != nil {
		return "", nil // not found is OK
	}
	return id, nil
}

func (d *DB) MyCompanyExists(id string) (bool, error) {
	if d == nil || d.sql == nil {
		return false, fmt.Errorf("db is nil")
	}
	var count int
	err := d.sql.QueryRow(`SELECT COUNT(*) FROM my_companies WHERE id = ?`, id).Scan(&count)
	return count > 0, err
}

// GetMyCompanyIDByINN returns the existing my_company id for a given INN, or "" if not found.
func (d *DB) GetMyCompanyIDByINN(inn string) (string, error) {
	if d == nil || d.sql == nil {
		return "", fmt.Errorf("db is nil")
	}
	inn = strings.TrimSpace(inn)
	if inn == "" {
		return "", nil
	}
	var id string
	err := d.sql.QueryRow(`SELECT id FROM my_companies WHERE inn = ? LIMIT 1`, inn).Scan(&id)
	if err != nil {
		return "", nil // not found is OK
	}
	return id, nil
}

func (d *DB) InvoiceExists(id string) (bool, error) {
	if d == nil || d.sql == nil {
		return false, fmt.Errorf("db is nil")
	}
	var count int
	err := d.sql.QueryRow(`SELECT COUNT(*) FROM invoices WHERE id = ?`, id).Scan(&count)
	return count > 0, err
}

func (d *DB) ClearClients() error {
	if d == nil || d.sql == nil {
		return fmt.Errorf("db is nil")
	}
	_, err := d.sql.Exec(`DELETE FROM clients`)
	return err
}

func (d *DB) ClearMyCompanies() error {
	if d == nil || d.sql == nil {
		return fmt.Errorf("db is nil")
	}
	_, err := d.sql.Exec(`DELETE FROM my_companies`)
	return err
}

func (d *DB) ClearInvoices() error {
	if d == nil || d.sql == nil {
		return fmt.Errorf("db is nil")
	}
	_, err := d.sql.Exec(`DELETE FROM invoices`)
	return err
}

// ClearAllForForceDownload atomically clears invoices, template bindings, clients and companies
// in a single transaction so the local database is never left half-empty if something fails.
func (d *DB) ClearAllForForceDownload() error {
	return d.WithTransaction(func(tx *sql.Tx) error {
		for _, stmt := range []string{
			`DELETE FROM invoices`,
			`DELETE FROM client_invoice_templates`,
			`DELETE FROM my_company_invoice_templates`,
			`DELETE FROM clients`,
			`DELETE FROM my_companies`,
		} {
			if _, err := tx.Exec(stmt); err != nil {
				return err
			}
		}
		return nil
	})
}

func (d *DB) DeleteInvoice(id string) error {
	if d == nil || d.sql == nil {
		return fmt.Errorf("db is nil")
	}
	_, err := d.sql.Exec(`DELETE FROM invoices WHERE id = ?`, strings.TrimSpace(id))
	return err
}

func (d *DB) DeleteInvoicesByClientID(clientID string) error {
	if d == nil || d.sql == nil {
		return fmt.Errorf("db is nil")
	}
	_, err := d.sql.Exec(`DELETE FROM invoices WHERE client_id = ?`, strings.TrimSpace(clientID))
	return err
}

func (d *DB) DeleteInvoicesByCompanyID(companyID string) error {
	if d == nil || d.sql == nil {
		return fmt.Errorf("db is nil")
	}
	_, err := d.sql.Exec(`DELETE FROM invoices WHERE my_company_id = ?`, strings.TrimSpace(companyID))
	return err
}

func parseInvoiceNumber(raw string) (int, bool) {
	n := strings.TrimSpace(raw)
	if n == "" {
		return 0, false
	}
	v, err := strconv.Atoi(n)
	if err != nil {
		return 0, false
	}
	return v, true
}

// GetNextInvoiceNumberForCompany generates the next KP number.
// Format: YYMMDD (date reversed), e.g. 2026-03-24 → "260324"
// If there's already a KP with that base today, append /N suffix: "260324/2", "260324/3", etc.
func (d *DB) GetNextInvoiceNumberForCompany(companyID string) (string, error) {
	if d == nil || d.sql == nil {
		return "", fmt.Errorf("db is nil")
	}
	d.invoiceNumMu.Lock()
	defer d.invoiceNumMu.Unlock()

	now := time.Now()
	// Format: YYMMDD
	base := fmt.Sprintf("%02d%02d%02d", now.Year()%100, now.Month(), now.Day())

	// Count existing invoices with this base prefix today
	todayStr := now.Format("2006-01-02")
	var count int
	err := d.sql.QueryRow(`
		SELECT COUNT(*) FROM invoices
		WHERE invoice_date = ? AND (invoice_number = ? OR invoice_number LIKE ?)
	`, todayStr, base, base+"/%").Scan(&count)
	if err != nil {
		return base, nil // fallback to base
	}

	if count == 0 {
		return base, nil
	}
	return fmt.Sprintf("%s/%d", base, count+1), nil
}

type invoiceRange struct{ lo, hi int }

// parseInvoiceNumberRanges reads the "invoice_number_ranges" setting and parses
// a comma-separated list of ranges like "1-50,100-200".
func (d *DB) parseInvoiceNumberRanges() []invoiceRange {
	raw, err := d.GetSetting("invoice_number_ranges")
	if err != nil || strings.TrimSpace(raw) == "" {
		return nil
	}
	var result []invoiceRange
	for _, part := range strings.Split(raw, ",") {
		part = strings.TrimSpace(part)
		if part == "" {
			continue
		}
		dash := strings.Index(part, "-")
		if dash <= 0 {
			// single number
			v, err := strconv.Atoi(part)
			if err == nil && v > 0 {
				result = append(result, invoiceRange{v, v})
			}
			continue
		}
		lo, err1 := strconv.Atoi(strings.TrimSpace(part[:dash]))
		hi, err2 := strconv.Atoi(strings.TrimSpace(part[dash+1:]))
		if err1 == nil && err2 == nil && lo > 0 && hi >= lo {
			result = append(result, invoiceRange{lo, hi})
		}
	}
	return result
}

// nextInRange returns the smallest available number that fits within one of
// the provided ranges and is >= candidate within that range.
// If candidate exceeds a range entirely, the range's lo is still tried
// (so a manually-created out-of-range number doesn't push autonumber outside).
// Returns 0 if all ranges are exhausted.
func nextInRange(candidate int, ranges []invoiceRange) int {
	best := 0
	for _, r := range ranges {
		// Start from max(r.lo, candidate) — stay within this range
		n := candidate
		if n < r.lo {
			n = r.lo
		}
		if n > r.hi {
			// candidate is past this range; try from the beginning of the range
			n = r.lo
			if n > r.hi {
				continue
			}
		}
		if best == 0 || n < best {
			best = n
		}
	}
	return best
}
