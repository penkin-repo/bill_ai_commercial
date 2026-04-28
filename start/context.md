# PROJECT CONTEXT

## PRODUCT: BILL AI COMMERCIAL (REBOOT)
A tool to generate 3 types of commercial offers (KP) based on Word templates, with pallet-based quantity logic and automatic numbering.

### KEY FOCUS
- Removal: no Google Sheets, no user/client management, no AI recognition.
- Addition: product import from store.csv, pallet capacity usage, 3 DOCX templates.
- Logic: automatic KP numbering, delivery cost per pallet, VAT modes, discount as percent.

## CURRENT ARCHITECTURE
### OVERVIEW
- System: Wails (Go backend + React frontend).
- Frontend: React 19 (Vite, Tailwind 4).
- State: AppContext draft state for persistence between tabs.

### MODULES
- internal/database: product import and normalization.
- internal/word: DOCX generation + tag replacement.
- frontend/src/components/invoice: core KP editor UI.
- frontend/src/store: app state and persistence helpers.

### CORE DATA NOTES
- InvoiceDraft.discount is stored as percent (e.g. 7 = 7%).
- item.Sum is product + delivery.
- Quantity is derived from pallet logic when pallet capacity is provided.

## ENV / SETTINGS
- DeliveryCostPerPallet: default 6000 RUB.
- ManufacturingLeadTime: default 25 days.
- DeliveryLeadTime: default 10 days.

## RECENT FIXES
- Decimal pallet quantities support (parseFloat flow).
- Cleanup of trademark symbol in imported product names.
- CSV product title separator changed from ` / ` to `, `.
- Added `formatMoneyInt()` for integer money display with thousand separators.
- Pallet input stability in Wails/WebView2:
  - keep raw input string on `onChange`;
  - allow only digits/comma/dot while typing;
  - parse and validate only on `onBlur`;
  - supports `0`, `0.2`, `0,2`, `14.` without losing separators while typing.
- Root-cause fix for repeated decimal bug: the problematic field was pallet capacity (`НА ПАЛЛЕТЕ`) using direct numeric commit on each keystroke. It now uses local raw string state and commits parsed value only on blur.
- Generated document formatting: table columns `ЦЕНА_СКЛАД` and `ИТОГО_ПОЗ` now use integer rounding and thousands separators (spaces) for final DOCX/PDF output.
- Final doc-format root cause: the active template used alternate tags (`ЦЕНА_СКЛАД_БЕЗ_НДС`, `СУММА_ПОЗ`, and right-side totals), so integer+thousands formatting was extended to those replacements as well.
- Final normalization for generated docs: all money values now include spaced thousands formatting; stock-price and row-total columns still use integer rounding by requirement.
- Added global tag `{{СУММА_ПРОДУКЦИИ}}` for template 3: total product-only amount (excluding delivery) before discount.
- Suppressed trailing `,00` in generated DOCX/PDF money values: whole-ruble amounts now render without decimal part (e.g. `450 072` instead of `450 072,00`).
- Fixed `{{СУММА_ПРОДУКЦИИ}}` rendering as 0: pre-calculate `totalProductOnly` before building the replacements map (it was previously accumulated inside the XML loop, after the map was already built).
- Fixed UI delivery total not updating: replaced `totalPallets * globalDeliveryCost` with `sum(rowDelivery)` in `useInvoiceForm` so per-row delivery cost changes immediately reflect in the summary.
- Fixed floating-point artifact in pallet counter display: pallet count is always an integer (Math.round) because partial pallets cannot be shipped; only pallet_capacity (units per pallet) may be fractional.
