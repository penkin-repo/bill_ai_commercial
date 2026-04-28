package database

import (
	"fmt"

	"bill.ai/internal/models"
)

func (d *DB) UpsertProduct(p models.Product) error {
	if d == nil || d.sql == nil {
		return fmt.Errorf("db is nil")
	}

	_, err := d.sql.Exec(`
		INSERT INTO products (
			id, name, category, unit, price, description, created_at, updated_at
		) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
		ON CONFLICT(id) DO UPDATE SET
			name=excluded.name,
			category=excluded.category,
			unit=excluded.unit,
			price=excluded.price,
			description=excluded.description,
			created_at=excluded.created_at,
			updated_at=excluded.updated_at
	`,
		p.ID,
		p.Name,
		p.Category,
		p.Unit,
		p.Price,
		p.Description,
		p.CreatedAt,
		p.UpdatedAt,
	)
	return err
}

func (d *DB) UpsertMyCompany(c models.MyCompany) error {
	if d == nil || d.sql == nil {
		return fmt.Errorf("db is nil")
	}

	_, err := d.sql.Exec(`
		INSERT INTO my_companies (
			id, name, short_name, inn, kpp, ogrn, address,
			bank_name, bank_bik, bank_account, bank_corr_account,
			director_name, director_title, phone, email,
			comment, last_modified_at
		) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
		ON CONFLICT(id) DO UPDATE SET
			name=excluded.name,
			short_name=excluded.short_name,
			inn=excluded.inn,
			kpp=excluded.kpp,
			ogrn=excluded.ogrn,
			address=excluded.address,
			bank_name=excluded.bank_name,
			bank_bik=excluded.bank_bik,
			bank_account=excluded.bank_account,
			bank_corr_account=excluded.bank_corr_account,
			director_name=excluded.director_name,
			director_title=excluded.director_title,
			phone=excluded.phone,
			email=excluded.email,
			comment=excluded.comment,
			last_modified_at=excluded.last_modified_at
		WHERE excluded.last_modified_at > COALESCE(my_companies.last_modified_at, '')
		   OR my_companies.last_modified_at IS NULL
		   OR my_companies.last_modified_at = ''
	`,
		c.ID,
		c.Name,
		c.ShortName,
		c.INN,
		c.KPP,
		c.OGRN,
		c.Address,
		c.BankName,
		c.BankBIK,
		c.BankAccount,
		c.BankCorrAccount,
		c.DirectorName,
		c.DirectorTitle,
		c.Phone,
		c.Email,
		c.Comment,
		c.LastModifiedAt,
	)
	return err
}

func (d *DB) UpsertInvoice(inv models.Invoice) error {
	if d == nil || d.sql == nil {
		return fmt.Errorf("db is nil")
	}

	_, err := d.sql.Exec(`
		INSERT INTO invoices (
			id, invoice_number, invoice_date, my_company_id,
			manufacturing_days, delivery_days, delivery_city, delivery_cost, header_type,
			vat_mode, vat_rate, items_json, subtotal, vat_amount, total,
			total_words, discount, comment, created_at, updated_at, last_modified_at
		) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
		ON CONFLICT(id) DO UPDATE SET
			invoice_number=excluded.invoice_number,
			invoice_date=excluded.invoice_date,
			my_company_id=excluded.my_company_id,
			manufacturing_days=excluded.manufacturing_days,
			delivery_days=excluded.delivery_days,
			delivery_city=excluded.delivery_city,
			delivery_cost=excluded.delivery_cost,
			header_type=excluded.header_type,
			vat_mode=excluded.vat_mode,
			vat_rate=excluded.vat_rate,
			items_json=excluded.items_json,
			subtotal=excluded.subtotal,
			vat_amount=excluded.vat_amount,
			total=excluded.total,
			total_words=excluded.total_words,
			discount=excluded.discount,
			comment=excluded.comment,
			created_at=excluded.created_at,
			updated_at=excluded.updated_at,
			last_modified_at=excluded.last_modified_at
		WHERE excluded.last_modified_at > COALESCE(invoices.last_modified_at, '')
		   OR invoices.last_modified_at IS NULL
		   OR invoices.last_modified_at = ''
	`,
		inv.ID,
		inv.InvoiceNumber,
		inv.InvoiceDate,
		inv.MyCompanyID,
		inv.ManufacturingDays,
		inv.DeliveryDays,
		inv.DeliveryCity,
		inv.DeliveryCost,
		inv.HeaderType,
		inv.VatMode,
		inv.VatRate,
		inv.ItemsJSON,
		inv.Subtotal,
		inv.VatAmount,
		inv.Total,
		inv.TotalWords,
		inv.Discount,
		inv.Comment,
		inv.CreatedAt,
		inv.UpdatedAt,
		inv.LastModifiedAt,
	)
	return err
}
