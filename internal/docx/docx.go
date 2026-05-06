package docx

import (
	"archive/zip"
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"math"
	"regexp"
	"strconv"
	"strings"
	"time"

	"bill.ai/internal/models"
)

// stripXmlTags removes <...> tags
var xmlTagsRegex = regexp.MustCompile(`<[^>]+>`)

// stitchTemplateTags merges adjacent <w:t> XML text runs that together form a {{TAG}} placeholder.
// Word's spell-checker and autocorrect can split {{ TAG }} across multiple runs, breaking string replacement.
// This function repeatedly merges runs until all {{ ... }} tags are contained within a single <w:t> node.
func stitchTemplateTags(xmlStr string) string {
	for {
		changed := false
		pos := 0
		for {
			// Find next {{ anywhere in the string
			openBrace := strings.Index(xmlStr[pos:], "{{")
			if openBrace == -1 {
				break
			}
			openBrace += pos

			// Find the </w:t> that closes the current text run containing {{
			endText := strings.Index(xmlStr[openBrace:], "</w:t>")
			if endText == -1 {
				break
			}
			endText += openBrace

			// If }} is already present before </w:t>, this tag is intact — advance and continue
			if strings.Contains(xmlStr[openBrace:endText], "}}") {
				pos = endText + len("</w:t>")
				continue
			}

			// {{ without matching }} before </w:t>: find the NEXT <w:t> node and merge its text in
			nextTagOpen := strings.Index(xmlStr[endText:], "<w:t")
			if nextTagOpen == -1 {
				break
			}
			nextTagOpen += endText

			// Skip past the closing > of <w:t ...> to reach the text content
			nextContentStart := strings.Index(xmlStr[nextTagOpen:], ">")
			if nextContentStart == -1 {
				break
			}
			nextContentStart += nextTagOpen + 1

			// Merge: drop everything from </w:t> of run1 up to start of content of run2.
			// Result: run1's <w:t> now contains both texts; run2's <w:t> and its parent <w:r> are removed.
			xmlStr = xmlStr[:endText] + xmlStr[nextContentStart:]
			changed = true
			// Don't advance pos — retry from same position (tag may still be incomplete)
		}
		if !changed {
			break
		}
	}
	return xmlStr
}

func GenerateProposal(inv models.Invoice, company models.MyCompany, templatePath string, settings map[string]string) ([]byte, string, error) {
	r, err := zip.OpenReader(templatePath)
	if err != nil {
		return nil, "", fmt.Errorf("ошибка открытия шаблона: %w", err)
	}
	defer r.Close()

	var outBuf bytes.Buffer
	w := zip.NewWriter(&outBuf)

	var items []models.InvoiceItem
	_ = json.Unmarshal([]byte(inv.ItemsJSON), &items)

	// Format the date to DD.MM.YYYY г.
	parsedDate, err := time.Parse("2006-01-02", inv.InvoiceDate)
	docDate := inv.InvoiceDate
	if err == nil {
		docDate = parsedDate.Format("02.01.2006 г.")
	}

	// Detect if any item has "бордюр" in its name
	hasBorder := false
	for _, item := range items {
		if strings.Contains(strings.ToLower(item.Name), "бордюр") {
			hasBorder = true
			break
		}
	}

	// Select the dynamic warehouse text
	borderText := ""
	if hasBorder && settings["default_border_text"] != "" {
		borderText = settings["default_border_text"]
	}

	// Helper: format money with comma decimal separator
	fmtMoney := func(v float64) string {
		neg := v < 0
		absV := math.Abs(v)
		rounded := math.Round(absV*100) / 100
		whole := int64(math.Floor(rounded))
		frac := int64(math.Round((rounded - float64(whole)) * 100))
		if frac == 100 {
			whole++
			frac = 0
		}

		s := strconv.FormatInt(whole, 10)
		if len(s) > 3 {
			var b strings.Builder
			for i, r := range s {
				if i > 0 && (len(s)-i)%3 == 0 {
					b.WriteByte(' ')
				}
				b.WriteRune(r)
			}
			s = b.String()
		}

		res := s
		if frac > 0 {
			res = fmt.Sprintf("%s,%02d", s, frac)
		}
		if neg {
			return "-" + res
		}
		return res
	}
	fmtMoneyInt := func(v float64) string {
		n := int64(math.Round(v))
		neg := n < 0
		if neg {
			n = -n
		}

		s := strconv.FormatInt(n, 10)
		if len(s) > 3 {
			var b strings.Builder
			for i, r := range s {
				if i > 0 && (len(s)-i)%3 == 0 {
					b.WriteByte(' ')
				}
				b.WriteRune(r)
			}
			s = b.String()
		}
		if neg {
			return "-" + s
		}
		return s
	}

	// VAT breakdown helpers.
	// 'included': gross price already contains VAT, net = gross / (1 + rate)
	// 'on_top':   gross price is net, VAT = gross * rate (added on top)
	// 'none':     no VAT, net = gross, VAT = 0
	vatRate := inv.VatRate // e.g. 0.22
	netPrice := func(gross float64) float64 {
		if inv.VatMode == "included" && vatRate > 0 {
			return math.Round(gross/(1+vatRate)*100) / 100
		}
		return math.Round(gross*100) / 100
	}
	vatOnPrice := func(gross float64) float64 {
		if inv.VatMode == "on_top" && vatRate > 0 {
			return math.Round(gross*vatRate*100) / 100
		}
		if inv.VatMode == "included" && vatRate > 0 {
			return math.Round((gross-netPrice(gross))*100) / 100
		}
		return 0
	}

	// Discount as a percentage (e.g. 7 for 7%) — calculated from product-only total
	var discountPct float64
	// NOTE: discountPct calculated after totalProductOnly loop below

	// Pre-calculate product-only total (excludes delivery) for template 3
	var totalProductOnly float64
	for _, item := range items {
		var rowDelivery float64
		if item.PalletCapacity > 0 {
			pallets := math.Ceil(item.Quantity / item.PalletCapacity)
			rowDelivery = math.Round(pallets*item.DeliveryCostPerPallet*100) / 100
		}
		productOnly := math.Round((item.Sum-rowDelivery)*100) / 100
		totalProductOnly += productOnly
	}

	// Discount percentage from product-only total (not from subtotal which includes delivery)
	if totalProductOnly > 0 {
		discountPct = math.Round(inv.Discount/totalProductOnly*100*100) / 100
	}

	// inv.Subtotal already includes delivery (each row.amount = product + delivery)
	// so DO NOT add inv.DeliveryCost again
	subtotalWithDelivery := inv.Subtotal                         // before discount, product + delivery
	productAfterDiscount := totalProductOnly - inv.Discount      // product only, after discount
	totalWithDelivery := productAfterDiscount + inv.DeliveryCost // after discount, product + delivery
	totalWithoutVat := inv.Total - inv.VatAmount

	// subtotalNet = Subtotal without VAT (pre-discount)
	// Use in templates 1/2 where НДС is shown but discount is NOT: СУММА_НЕТТО+НДС_СУММА=СУММА
	var subtotalNet float64
	if inv.VatMode == "included" && vatRate > 0 {
		subtotalNet = math.Round(inv.Subtotal/(1+vatRate)*100) / 100
	} else {
		subtotalNet = inv.Subtotal
	}

	replacements := map[string]string{
		"{{ОФЕРТА}}":             inv.InvoiceNumber,
		"{{ДАТА}}":               docDate,
		"{{ДНИ_ИЗГОТОВЛЕНИЯ}}":   strconv.Itoa(inv.ManufacturingDays),
		"{{ДНИ_ДОСТАВКИ}}":       inv.DeliveryCity, // free-text field: "10" or "10-12"
		"{{ГОРОД_ИМ}}":           settings["default_delivery_city_nom"],
		"{{СТОИМОСТЬ_ДОСТАВКИ}}": fmtMoneyInt(inv.DeliveryCost),
		"{{ТЕКСТ_ДОСТАВКИ}}":     settings["default_delivery_text"],
		"{{БОРДЮР}}":             borderText,
		"{{СКЛАД}}":              settings["default_warehouse"],
		// === PRE-DISCOUNT totals (templates 1/2 without discount row) ===
		"{{СУММА}}":           fmtMoneyInt(inv.Subtotal),     // total incl.VAT, BEFORE discount (product + delivery)
		"{{СУММА_ПРОДУКЦИИ}}": fmtMoneyInt(totalProductOnly), // total product ONLY, BEFORE discount (template 3)
		"{{СУММА_НЕТТО}}":     fmtMoneyInt(subtotalNet),      // total excl.VAT, BEFORE discount — СУММА_НЕТТО+НДС_СУММА=СУММА
		"{{НДС_СУММА}}":       fmtMoneyInt(inv.VatAmount),    // VAT from Subtotal (pre-discount)
		"{{НДС_ПРОЦЕНТ}}":     strconv.Itoa(int(math.Round(vatRate * 100))),
		"{{ИТОГО_ДО_СКИДКИ}}": fmtMoneyInt(subtotalWithDelivery),
		// === POST-DISCOUNT totals (template 3 with discount row) ===
		"{{ИТОГО}}":             fmtMoneyInt(productAfterDiscount), // product ONLY after discount (template 3 product column)
		"{{ИТОГО_БЕЗ_НДС}}":     fmtMoneyInt(totalWithoutVat),      // total excl.VAT, AFTER discount
		"{{ИТОГО_ПРОПИСЬЮ}}":    inv.TotalWords,
		"{{СКИДКА}}":            fmtMoneyInt(inv.Discount),
		"{{СКИДКА_ПРОЦЕНТ}}":    strings.TrimRight(strings.TrimRight(fmt.Sprintf("%.2f", discountPct), "0"), "."),
		"{{СУММА_С_ДОСТАВКОЙ}}": fmtMoneyInt(totalWithDelivery), // product after discount + delivery (grand total)
	}

	for _, f := range r.File {
		rc, err := f.Open()
		if err != nil {
			return nil, "", err
		}

		content, err := io.ReadAll(rc)
		rc.Close()
		if err != nil {
			return nil, "", err
		}

		if f.Name == "word/document.xml" {
			xmlStr := string(content)

			// Merge split {{TAG}} across XML runs FIRST — Word may fragment tags to separate <w:t> nodes
			xmlStr = stitchTemplateTags(xmlStr)

			// Simple global replacements
			for k, v := range replacements {
				xmlStr = strings.ReplaceAll(xmlStr, k, v)
			}

			// Table row duplication. Find the <w:tr> that contains {{РЯД}} or {{НАИМЕНОВАНИЕ}}
			idx := strings.Index(xmlStr, "{{РЯД}}")
			if idx == -1 {
				idx = strings.Index(xmlStr, "{{НАИМЕНОВАНИЕ}}")
			}
			if idx != -1 {
				// Find start of the row
				startIdx := strings.LastIndex(xmlStr[:idx], "<w:tr ")
				if altStartIdx := strings.LastIndex(xmlStr[:idx], "<w:tr>"); altStartIdx > startIdx {
					startIdx = altStartIdx
				}

				if startIdx != -1 {
					// Find end of the row
					endIdx := strings.Index(xmlStr[startIdx:], "</w:tr>")
					if endIdx != -1 {
						endIdx += startIdx + len("</w:tr>")

						rowXml := xmlStr[startIdx:endIdx]

						var rowsOut []string
						for i, item := range items {
							tr := rowXml
							net := netPrice(item.Price)
							vat := vatOnPrice(item.Price)
							netSum := netPrice(item.Sum)
							vatSum := vatOnPrice(item.Sum)

							// item.Sum = price*qty + delivery (from frontend row calculation)
							// Per-row delivery: ceil(quantity / palletCapacity) * costPerPallet
							var rowDelivery float64
							if item.PalletCapacity > 0 {
								pallets := math.Ceil(item.Quantity / item.PalletCapacity)
								rowDelivery = math.Round(pallets*item.DeliveryCostPerPallet*100) / 100
							}
							// productOnly = item.Sum excluding delivery
							productOnly := math.Round((item.Sum-rowDelivery)*100) / 100
							// rowTotal = item.Sum (already includes delivery — do NOT add rowDelivery again)
							rowTotal := item.Sum

							tr = strings.ReplaceAll(tr, "{{РЯД}}", strconv.Itoa(i+1))
							tr = strings.ReplaceAll(tr, "{{НАИМЕНОВАНИЕ}}", item.Name)
							tr = strings.ReplaceAll(tr, "{{ЕД}}", item.Unit)
							tr = strings.ReplaceAll(tr, "{{КОЛ}}", strings.ReplaceAll(fmt.Sprintf("%.2f", item.Quantity), ".", ","))
							tr = strings.ReplaceAll(tr, "{{ЦЕНА}}", fmtMoney(item.Price))
							tr = strings.ReplaceAll(tr, "{{ЦЕНА_БЕЗ_НДС}}", fmtMoney(net))
							tr = strings.ReplaceAll(tr, "{{НДС_ПОЗ}}", fmtMoney(vat))
							tr = strings.ReplaceAll(tr, "{{СУММА_ПОЗ}}", fmtMoneyInt(item.Sum))     // product+delivery (rounded int)
							tr = strings.ReplaceAll(tr, "{{ПРОДУКЦИЯ_ПОЗ}}", fmtMoney(productOnly)) // product only
							// {{ЦЕНА_СКЛАД}} = цена за единицу С доставкой, чтобы ЦЕНА_СКЛАД × КОЛ = СУММА_ПОЗ
							var priceAtWarehouse float64
							if item.Quantity > 0 {
								priceAtWarehouse = math.Round(item.Sum/item.Quantity*100) / 100
							}
							tr = strings.ReplaceAll(tr, "{{ЦЕНА_СКЛАД}}", fmtMoneyInt(priceAtWarehouse)) // rounded int with thousand spaces
							// {{ЦЕНА_СКЛАД_БЕЗ_НДС}} = per-unit price at warehouse WITHOUT VAT
							// Guarantee: ЦЕНА_СКЛАД_БЕЗ_НДС × КОЛ ≈ СУММА_БЕЗ_НДС (±1 kop due to rounding)
							var priceAtWarehouseNet float64
							if item.Quantity > 0 {
								priceAtWarehouseNet = math.Round(netPrice(item.Sum)/item.Quantity*100) / 100
							}
							tr = strings.ReplaceAll(tr, "{{ЦЕНА_СКЛАД_БЕЗ_НДС}}", fmtMoneyInt(priceAtWarehouseNet))
							tr = strings.ReplaceAll(tr, "{{СУММА_БЕЗ_НДС}}", fmtMoneyInt(netSum))
							tr = strings.ReplaceAll(tr, "{{НДС_СУММА_ПОЗ}}", fmtMoney(vatSum))
							tr = strings.ReplaceAll(tr, "{{ДОСТАВКА_ПОЗ}}", fmtMoney(rowDelivery)) // delivery only
							tr = strings.ReplaceAll(tr, "{{ИТОГО_ПОЗ}}", fmtMoneyInt(rowTotal))    // rounded int with thousand spaces
							rowsOut = append(rowsOut, tr)
						}

						replacement := strings.Join(rowsOut, "")
						xmlStr = xmlStr[:startIdx] + replacement + xmlStr[endIdx:]
					}
				}
			}

			content = []byte(xmlStr)
		}

		fOut, err := w.Create(f.Name)
		if err != nil {
			return nil, "", err
		}
		if _, err := fOut.Write(content); err != nil {
			return nil, "", err
		}
	}

	if err := w.Close(); err != nil {
		return nil, "", err
	}

	rawName := fmt.Sprintf("КП_%s_от_%s.docx", inv.InvoiceNumber, inv.InvoiceDate)
	fileName := strings.ReplaceAll(rawName, "/", "_")

	return outBuf.Bytes(), fileName, nil
}
