# PROJECT LOG

## [2026-03-29] INITIAL REBOOT BY AI ARCHITECT

### ACTION:
- **Rule set confirmed**: Role as Senior AI Developer/Architect in "vibe coding" partner mode.
- **Rules file created**: `start/rules.md`.
- **Context file created**: `start/context.md`.
- **Project Initial State**: Rebuilding an old invoice generator.

### DECISIONS:
1. **PNPM only**: All future package operations will use PNPM.
2. **Remove Bloat**: Confirmed removal of Google Sheets synchronization, Client management, and AI recognition logic.
3. **Core Task**: Refitting the software to generate 3 commercial offers (CP) from Word templates.
4. **Logic update**: Quantities must be multiples of 1 pallet. Added toggle for "round up/down" per position.
5. **Numbered CP**: Automatic numbering format: `YYMMDD[/index]`.

### TASKS COMPLETED:
- Renamed `Ñ�Ñ‚Ð°Ñ€Ñ‚Ð¾Ð²Ñ‹Ð¹ Ð¿Ñ€Ð¾Ð¼Ñ‚.md` to `start_prompt.md`.
- Created `rules.md` (mandatory context).
- Created `context.md` (mandatory context).
22. - Initialized `LOG.md` (mandatory context).
23. 
24. ## [2026-03-29] UI REFINEMENT
25. ### ACTION:
26. - **Header Fix**: Moved CP Number and Date to a second row below the Template selection. Improved visual contrast.
27. - **UI Simplification**: Removed the "Comment" (ÐšÐ¾Ð¼Ð¼ÐµÐ½Ñ‚Ð°Ñ€Ð¸Ð¹) textarea entirely.
28. - **Item Table**: Added zebra-row styling (alternating light-gray backgrounds) for better readability.
29. - **UX Improvement**: Increased product dropdown height to 400px (from 200px approx).
30. 
31. ## [2026-03-29] DOCX FIX & LOGIC REFINEMENT
32. ### ACTION:
33. - **Database Fix**: Resolved `FOREIGN KEY constraint failed (787)` by ensuring a valid `my_company_id` is passed from the list of existing companies.
34. - **UI labels**: Replaced "Ð¡Ñ‡Ñ‘Ñ‚" references with "ÐšÐŸ" to match the reboot goal.
35. - **Smart Calculation**: Quantitative logic now forces Ceil-rounding for pallets automatically.
36. - **Contextual Defaults**: Added auto-detection for units based on product names (Ð¼2 for tiles, ÑˆÑ‚ for borders).
37. - **Monetary Logic**: Discount shifted from absolute RUB to percentage (%).
38. - **Word Generator Crash**: Fixed a silent panic in `internal/docx/docx.go` caused by unsupported regex lookahead assertions `(?!)` which crashed the Go backend.
39. - **Word File Corruption Fix**: Removed `cleanupKnownTags` function in `internal/docx/docx.go` because its regex replacement was naively injecting `<w:r><w:t>` tags in arbitrary locations, creating invalid nested elements (`<w:t>` containing `<w:r>`) that caused Microsoft Word to crash upon opening. Also rewrote row duplication to use exact string indexing instead of greedy regex.

### NEXT TASKS:
25. [x] Reorganize top layout: Template on top, CP/Date on 2nd row.
26. [x] Remove "Comment" field from UI.
27. [x] Implement Zebra styling for invoice rows.
28. [x] Increase product dropdown height.
29. [x] Fix DOCX Save Error: Resolved FOREIGN KEY constraint by using valid MyCompany ID.
30. [x] Refine UI: Changed "Ð’Ñ‹Ñ�Ñ‚Ð°Ð²Ð¸Ñ‚ÑŒ Ñ�Ñ‡Ñ‘Ñ‚" to "Ð’Ñ‹Ñ�Ñ‚Ð°Ð²Ð¸Ñ‚ÑŒ ÐšÐŸ", removed "Ð’Ð²ÐµÐ´Ð¸Ñ‚Ðµ ÐºÐ¾Ð¼Ð°Ð½Ð´Ñƒ" text.
31. [x] Logic: Auto-detect units (Tile -> Ð¼2, Border -> ÑˆÑ‚).
32. [x] Logic: Auto-round quantity up (ceil) to match full pallets.
33. [x] Logic: Convert Discount to percentage (%).
34. [x] Discovered `store.csv` is already fully parsed by `seed.go` including pallet logic.
35. [x] Map Word template fields for automatic filling: documented in `start/tags_mapping.md`.

## [2026-03-29] TEMPLATE DOCUMENTATION
### ACTION:
- **Tags Mapping**: Created `start/tags_mapping.md` detailing all supported `{{TAG}}` placements and strictly documenting Word Formatting caveats.

## [2026-03-29] UI REFINEMENT - REGISTRY & NUMBERING
### ACTION:
- **Registry**: Removed the "ÐžÑ‚ÐºÑ€Ñ‹Ñ‚ÑŒ Ñ€ÐµÐµÑ�Ñ‚Ñ€" (Open Registry) action button from the success notification.
- **Auto-numbering**: Removed the `/COUNT` auto-increment suffix logic. The CP number now perfectly syncs to `YYMMDD` based on the chosen document date, automatically updating when the date changes.

## [2026-03-29] MAPPING AND SETTINGS LOGIC UPDATE
### ACTION:
- **Date Formatting**: `{{Ð”Ð�Ð¢Ð�}}` now formats as `DD.MM.YYYY Ð³.` when compiling the document instead of `YYYY-MM-DD`.
- **Cleaned obsolete tags**: Removed `{{ÐšÐžÐœÐŸÐ�Ð�Ð˜Ð¯}}` and `{{Ð¢Ð˜ÐŸ}}` tracking from `docx.go`, `tags_mapping.md`, and the frontend UI.
- **Modular Border Tag**: Replaced the dynamic warehouse text string with a strictly modular `{{Ð‘ÐžÐ Ð”Ð®Ð }}` tag so the template table headers and non-conditional text correctly keep the warehouse name. `{{Ð‘ÐžÐ Ð”Ð®Ð }}` string injects only when "Ð±Ð¾Ñ€Ð´ÑŽÑ€" is detected.
- **New Location Text Mappings**: Created `{{Ð“ÐžÐ ÐžÐ”_Ð˜Ðœ}}` and `{{Ð¢Ð•ÐšÐ¡Ð¢_Ð”ÐžÐ¡Ð¢Ð�Ð’ÐšÐ˜}}` mappings, fetching user-defined text straight from Settings. Update `SettingsPage.tsx` interface to reflect the fields.

## [2026-03-30] VAT & FORMAT LOGIC
### ACTION:
- **VAT Modes Simplified**: Removed "Ð‘ÐµÐ· Ð�Ð”Ð¡" and "Ð‘ÐµÐ· Ð¾Ð³Ñ€Ð°Ð½Ð¸Ñ‡ÐµÐ½Ð¸Ñ�" modes across the UI, leaving strictly "Ð�Ð”Ð¡ Ð²ÐºÐ»ÑŽÑ‡Ñ‘Ð½" and "Ð�Ð”Ð¡ Ñ�Ð²ÐµÑ€Ñ…Ñƒ".
- **Dynamic VAT Calculation**: `vatRate` (e.g. 22%) is now editable in Settings (`default_vat_rate`). When "Ð�Ð”Ð¡ Ñ�Ð²ÐµÑ€Ñ…Ñƒ" is selected, item unit prices automatically exclude the dynamic VAT to achieve correct subtotal totals.
- **Added VAT mapping elements**: Introduced tags `{{Ð�Ð”Ð¡_ÐŸÐ ÐžÐ¦Ð•Ð�Ð¢}}`, `{{Ð�Ð”Ð¡_Ð¡Ð£ÐœÐœÐ�}}`, and `{{Ð˜Ð¢ÐžÐ“Ðž_Ð‘Ð•Ð—_Ð�Ð”Ð¡}}` in docx template generator.

## [2026-03-31] UI POLISH & MANUAL OVERRIDES
### ACTION:
- **Dynamic Condition List**: Removed checkboxes. Implemented a dynamic array `activeConditions` in `AppContext.invoiceDraft`, allowing the user to construct the "Additional Conditions" accordion as a customized list via "Add Condition" dropdown, or remove them with a "x" button.
- **Default Reset**: Added a single "Ð¡Ð±Ñ€Ð¾Ñ�Ð¸Ñ‚ÑŒ Ðº Ñ�Ñ‚Ð°Ð½Ð´Ð°Ñ€Ñ‚Ð½Ñ‹Ð¼" button for "Ð”Ð¾Ð¿Ð¾Ð»Ð½Ð¸Ñ‚ÐµÐ»ÑŒÐ½Ñ‹Ðµ ÑƒÑ�Ð»Ð¾Ð²Ð¸Ñ�", re-fetching parameters (`GetSetting`) and setting default fields.
- **Typography Overhaul**: Standardized fonts, weights, and casing across the entire application for a "premium" consistent look.
  - **Labels**: Standardized to `text-[10px] font-bold text-slate-400 uppercase tracking-widest`.
  - **Section Titles**: Standardized to `text-sm font-black text-slate-800 uppercase tracking-widest`.
  - **Inputs**: Unified `bg-slate-50/50` background, `border-slate-200`, and `rounded-xl` for all primary fields.
- **UX Refinement**: 
  - Fixed manual entry lock in Pallet input (`InvoiceItemsTable`), creating internal component state `localPallets` to allow temporary empty values (like Backspace) while typing, converting to fallback logic on validation (`blur`).
  - Added `.select()` on focus for numeric inputs to speed up editing.
  - Enhanced accordion with smooth `animate-in` transitions and cleaner grid layout.
- **BugFix**: Restored `selectedTemplate` and other missing variables during the refactoring process.
## [2026-03-31] DYNAMIC CONDITIONS & INPUT SAFETY
### ACTION:
- **Full Conditions List**: `conditionOptions` expanded to include ALL settings fields (Ð¡ÐºÐ»Ð°Ð´, Ð¢ÐµÐºÑ�Ñ‚ Ð±Ð¾Ñ€Ð´ÑŽÑ€Ð°, Ð¢ÐµÐºÑ�Ñ‚ Ð´Ð¾Ñ�Ñ‚Ð°Ð²ÐºÐ¸, Ð“Ð¾Ñ€Ð¾Ð´ Ð¸Ð¼ÐµÐ½Ð¸Ñ‚ÐµÐ»ÑŒÐ½Ñ‹Ð¹). Each is now addable/removable from the accordion.
- **Per-KP Text Overrides**: Added `conditionOverrides: Record<string, string>` to `InvoiceDraft`. Text fields (Ð¡ÐºÐ»Ð°Ð´, etc.) are loaded from Settings on startup but can be overridden per KP without changing global settings.
- **Default fill on load**: On mount, all text settings are loaded into `conditionOverrides` as baseline; user edits to `conditionOverrides` are preserved (user override wins).
- **DeliveryDays as text**: Changed `deliveryDays: number` to `deliveryDays: string` to allow free-form input like "10-12". The field is passed to `delivery_city` in the invoice model.
- **Input Safety - No "06000"**: Numeric accordion inputs (manufacturing, deliveryCost, discount) switched to `type="text" inputMode="numeric"` with `rawInputs` local state. Values commit on blur. Price, delivery cost per pallet, pallet capacity in InvoiceItemsTable also switched.
- **Drag-and-Drop Blocked**: All inputs now have `onDragStart={e => e.preventDefault()}` to prevent accidental value copying between fields.
### RESULT:
- Users can now add any settings field to the accordion for per-KP customization without changing global defaults.

## [2026-03-31] STABILITY & UX FIXES II
### ACTION:
- **`settingsLoaded` in AppContext**: Added `settingsLoaded: boolean` to `InvoiceDraft` (persists in AppContext across tab switches). Mount effect now checks `invoiceDraft.settingsLoaded` instead of local state. On subsequent tab visits, only templates/companies are reloaded; user-edited values like `deliveryDays` are NEVER overwritten.
- **Form not cleared after save**: Removed `clearForm()` from `handleFinalize()`. After DOCX save, the form stays intact. User sees a success banner for 5 seconds and can immediately make another version.
- **`resetConditions` corrected**: Button now restores only VALUES from settings â€” numeric fields (Ð´Ð½Ð¸, Ñ†ÐµÐ½Ð°, Ñ�ÐºÐ¸Ð´ÐºÐ°) and text overrides (Ñ�ÐºÐ»Ð°Ð´, Ð±Ð¾Ñ€Ð´ÑŽÑ€ Ð¸ Ñ‚.Ð´.). The set of active conditions (which inputs are visible) is NOT changed â€” user's added fields remain. Toast changed to "Ð—Ð½Ð°Ñ‡ÐµÐ½Ð¸Ñ� Ð²Ð¾Ñ�Ñ�Ñ‚Ð°Ð½Ð¾Ð²Ð»ÐµÐ½Ñ‹ Ð¸Ð· Ð½Ð°Ñ�Ñ‚Ñ€Ð¾ÐµÐº".
- **`{{Ð”Ð�Ð˜_Ð”ÐžÐ¡Ð¢Ð�Ð’ÐšÐ˜}}` fix (Go backend)**: `docx.go` was using `strconv.Itoa(inv.DeliveryDays)` (an integer field always = 0). Fixed to use `inv.DeliveryCity` which now stores the free-text delivery days string (e.g. "10-12"). `{{Ð“ÐžÐ ÐžÐ”_Ð”ÐžÐ¡Ð¢Ð�Ð’ÐšÐ˜}}` removed from replacements map (unused tag).
- **Added conditions pre-filled**: Text override conditions added by user will display their settings-loaded value since `conditionOverrides` is pre-populated from backend on first mount.
- **Removed "Ð“Ð¾Ñ€Ð¾Ð´ / ÑƒÑ�Ð»Ð¾Ð²Ð¸Ðµ Ð´Ð¾Ñ�Ñ‚Ð°Ð²ÐºÐ¸"**: Deleted `default_delivery_city` from `SETTING_FIELDS` in `SettingsPage.tsx`. Field is now gone from both Settings UI and app logic.

## [2026-03-31] PERSISTENCE: activeConditions & conditionOverrides â†’ DB
### PROBLEM:
On app restart, all React state (AppContext) is lost. `activeConditions` and `conditionOverrides` reset to DEFAULT_DRAFT values (4 default conditions, empty overrides). Also `deliveryDays` always reset to "10" hardcode instead of "10-12" from settings.
### CAUSE:
- `activeConditions` and `conditionOverrides` only lived in React memory â€” never written to DB.
- `DEFAULT_DRAFT.deliveryDays = '10'` hardcoded. On restart `settingsLoaded=false` â†’ mount effect runs â†’ `GetSetting('default_delivery_days')` returns whatever is in DB (which may be old "10" if user never re-saved settings after type change).
### FIX (v3 â€” localStorage):
- **Root cause confirmed**: All previous attempts used async `SetSetting`/`GetSetting` via IPC calls to Go. Timing issues (async before settingsLoaded, React dep tracking unreliable) caused them to silently fail.
- **Solution**: Replaced ALL condition persistence with synchronous `localStorage`:
  - `addCondition()` â†’ `localStorage.setItem('bill_ai_active_conditions', JSON.stringify(next))`
  - `removeCondition()` â†’ same, with filtered array
  - `conditionOverrides` â†’ `localStorage.setItem('bill_ai_condition_overrides', ...)` via `useEffect`
  - On mount: `localStorage.getItem(...)` reads synchronously, no IPC needed
- **Why localStorage works in Wails**: WebView2 persists localStorage in `%AppData%\bill ai commercial\WebView2Data\` between app restarts.
- Fixed broken `Promise.all` block caused by bad multi-replace that injected `try{}` inside the array literal.
### RESULT:
- After restart: added conditions (Ð¡ÐºÐ»Ð°Ð´, Ð‘Ð¾Ñ€Ð´ÑŽÑ€ Ð¸ Ñ‚.Ð´.) reappear exactly as user left them.
- `conditionOverrides` (per-KP text values) also persist through restarts.
- For `deliveryDays`: user must re-save Settings page once to write "10-12" to DB.

## [2026-04-01] DISCOUNT FIX, SUMMARY REDESIGN, PDF EXPORT

### BUGS FIXED:

**1. `default_discount` Ð½Ðµ Ð·Ð°Ð³Ñ€ÑƒÐ¶Ð°Ð»Ð°Ñ�ÑŒ Ð¿Ñ€Ð¸ Ñ�Ñ‚Ð°Ñ€Ñ‚Ðµ**
- ÐŸÑ€Ð¸Ñ‡Ð¸Ð½Ð°: `GetSetting('default_discount')` Ð½Ðµ Ð±Ñ‹Ð» Ð² `Promise.all` Ð² `AppContext`.
- Ð¤Ð¸ÐºÑ�: Ð´Ð¾Ð±Ð°Ð²Ð»ÐµÐ½ Ð² Ð¼Ð°Ñ�Ñ�Ð¸Ð²; `disc !== '' ? Number(disc) : 0`.

**2. Â«Ð¡Ð±Ñ€Ð¾Ñ�Ð¸Ñ‚ÑŒ Ðº Ñ�Ñ‚Ð°Ð½Ð´Ð°Ñ€Ñ‚Ð½Ñ‹Ð¼Â» Ð½Ðµ Ð²Ð¾Ñ�Ñ�Ñ‚Ð°Ð½Ð°Ð²Ð»Ð¸Ð²Ð°Ð»Ð° Ñ�ÐºÐ¸Ð´ÐºÑƒ**
- ÐŸÑ€Ð¸Ñ‡Ð¸Ð½Ð°: `resetConditions()` â€” Ð¶Ñ‘Ñ�Ñ‚ÐºÐ¾ `discount: 0`.
- Ð¤Ð¸ÐºÑ�: Ð´Ð¾Ð±Ð°Ð²Ð»ÐµÐ½ `GetSetting('default_discount')` Ð¸ Ð¿Ñ€Ð¸Ð¼ÐµÐ½Ñ�ÐµÑ‚Ñ�Ñ� Ðº `discount`.

**3. Ð¡Ð²Ð¾Ð´ÐºÐ° Ð¿Ð¾ ÐšÐŸ Ð¿Ð¾ÐºÐ°Ð·Ñ‹Ð²Ð°Ð»Ð° Â«Ð¡ÐšÐ˜Ð”ÐšÐ� 0%Â»**
- ÐŸÑ€Ð¸Ñ‡Ð¸Ð½Ð°: `discount=7` (Ð¿Ñ€Ð¾Ñ†ÐµÐ½Ñ‚) Ð¿ÐµÑ€ÐµÐ´Ð°Ð²Ð°Ð»Ñ�Ñ� ÐºÐ°Ðº Ñ€ÑƒÐ±Ð»Ð¸, ÐºÐ¾Ð¼Ð¿Ð¾Ð½ÐµÐ½Ñ‚ Ñ�Ñ‡Ð¸Ñ‚Ð°Ð» `7/subtotal*100 â‰ˆ 0%`.
- Ð¤Ð¸ÐºÑ�: prop Ð¿ÐµÑ€ÐµÐ¸Ð¼ÐµÐ½Ð¾Ð²Ð°Ð½ Ð² `discountPct`. Ð ÑƒÐ±Ð»Ð¸ = `itemsTotal * discountPct / 100` Ð²Ð½ÑƒÑ‚Ñ€Ð¸ ÐºÐ¾Ð¼Ð¿Ð¾Ð½ÐµÐ½Ñ‚Ð°.

**4. Ð’ Word-ÑˆÐ°Ð±Ð»Ð¾Ð½Ðµ `{{Ð¡ÐšÐ˜Ð”ÐšÐ�_ÐŸÐ ÐžÐ¦Ð•Ð�Ð¢}}` = "0"**
- ÐŸÑ€Ð¸Ñ‡Ð¸Ð½Ð°: Ð² Go Ð¾Ñ‚Ð¿Ñ€Ð°Ð²Ð»Ñ�Ð»Ð¾Ñ�ÑŒ `discount=7` (ÐºÐ°Ðº Ñ€ÑƒÐ±Ð»Ð¸), Go Ñ�Ñ‡Ð¸Ñ‚Ð°Ð» `7/181248*100 â‰ˆ 0%`.
- Ð¤Ð¸ÐºÑ�: Ð² `handleFinalize` ÐºÐ¾Ð½Ð²ÐµÑ€Ñ‚Ð°Ñ†Ð¸Ñ�: `discount = Math.round(itemsTotal * pct / 100 * 100) / 100`.

**5. Ð”Ð²Ð¾Ð¹Ð½Ð°Ñ� Ð´Ð¾Ñ�Ñ‚Ð°Ð²ÐºÐ° Ð² `{{Ð˜Ð¢ÐžÐ“Ðž_ÐŸÐžÐ—}}`**
- ÐŸÑ€Ð¸Ñ‡Ð¸Ð½Ð°: `item.Sum` ÑƒÐ¶Ðµ Ð²ÐºÐ»ÑŽÑ‡Ð°Ð» Ð´Ð¾Ñ�Ñ‚Ð°Ð²ÐºÑƒ Ð¸Ð· Ñ„Ñ€Ð¾Ð½Ñ‚ÐµÐ½Ð´Ð° (`calculateRowAmount`), Ð° Ð² `docx.go` Ð¿Ñ€Ð¸Ð±Ð°Ð²Ð»Ñ�Ð»Ñ�Ñ� `rowDelivery` ÐµÑ‰Ñ‘ Ñ€Ð°Ð·.
- Ð¤Ð¸ÐºÑ�: `rowTotal = item.Sum` (Ð±ÐµÐ· `+ rowDelivery`).

### FEATURES ADDED:

**Â«Ð¡Ð²Ð¾Ð´ÐºÐ° Ð¿Ð¾ ÐšÐŸÂ» â€” Ð¿Ð¾Ð»Ð½Ñ‹Ð¹ Ñ€ÐµÐ´Ð¸Ð·Ð°Ð¹Ð½**
- ÐŸÐµÑ€ÐµÐ¸Ð¼ÐµÐ½Ð¾Ð²Ð°Ð½Ð° Ñ� Â«Ð¡Ð²Ð¾Ð´ÐºÐ° Ð¿Ð¾ Ñ�Ñ‡Ñ‘Ñ‚ÑƒÂ» â†’ Â«Ð¡Ð²Ð¾Ð´ÐºÐ° Ð¿Ð¾ ÐšÐŸÂ».
- ÐŸÐ¾ÐºÐ°Ð·Ñ‹Ð²Ð°ÐµÑ‚: Ð¡Ñ‚Ð¾Ð¸Ð¼Ð¾Ñ�Ñ‚ÑŒ Ð¿Ñ€Ð¾Ð´ÑƒÐºÑ†Ð¸Ð¸ / Ð’ Ñ‚.Ñ‡. Ð�Ð”Ð¡ / Ð¡Ñ‚Ð¾Ð¸Ð¼Ð¾Ñ�Ñ‚ÑŒ Ð´Ð¾Ñ�Ñ‚Ð°Ð²ÐºÐ¸ / Ð˜Ñ‚Ð¾Ð³Ð¾ Ð²ÐºÐ». Ð�Ð”Ð¡ / Ð¡ÐºÐ¸Ð´ÐºÐ° N% / Ð˜Ð¢ÐžÐ“Ðž.
- ÐŸÑ€Ð¸ Ñ�ÐºÐ¸Ð´ÐºÐ°+Ð´Ð¾Ñ�Ñ‚Ð°Ð²ÐºÐ°: Ð¼Ð¸Ð½Ð¸-Ñ€Ð°Ñ�ÑˆÐ¸Ñ„Ñ€Ð¾Ð²ÐºÐ° Ð¿Ð¾Ð´ Ð¸Ñ‚Ð¾Ð³Ð¾Ð¼.

**Ð¢Ñ€Ð¸ ÐºÐ½Ð¾Ð¿ÐºÐ¸ Ñ�Ð¾Ñ…Ñ€Ð°Ð½ÐµÐ½Ð¸Ñ�**
- ðŸ”µ Ð¡Ð¾Ñ…Ñ€Ð°Ð½Ð¸Ñ‚ÑŒ DOCX
- ðŸ”´ Ð¡Ð¾Ñ…Ñ€Ð°Ð½Ð¸Ñ‚ÑŒ PDF (PowerShell Word COM `ExportAsFixedFormat`)
- ðŸŸ¢ DOCX + PDF (Ð¾Ð´Ð¸Ð½ Ð´Ð¸Ð°Ð»Ð¾Ð³ DOCX, PDF Ñ�Ð¾Ð·Ð´Ð°Ñ‘Ñ‚Ñ�Ñ� Ñ€Ñ�Ð´Ð¾Ð¼ Ð°Ð²Ñ‚Ð¾Ð¼Ð°Ñ‚Ð¸Ñ‡ÐµÑ�ÐºÐ¸)
- Go-Ð¼ÐµÑ‚Ð¾Ð´Ñ‹: `GenerateInvoicePDF`, `GenerateInvoiceBoth`, `generateDocxBytes`.

**Ð�Ð¾Ð²Ñ‹Ð¹ Ñ‚ÐµÐ³ `{{ÐŸÐ ÐžÐ”Ð£ÐšÐ¦Ð˜Ð¯_ÐŸÐžÐ—}}`**
- = `item.Sum - rowDelivery` = Ñ‚Ð¾Ð»ÑŒÐºÐ¾ Ð¿Ñ€Ð¾Ð´ÑƒÐºÑ†Ð¸Ñ� Ð¿Ð¾ Ñ�Ñ‚Ñ€Ð¾ÐºÐµ (Ð±ÐµÐ· Ð´Ð¾Ñ�Ñ‚Ð°Ð²ÐºÐ¸).
- Ð”Ð»Ñ� ÑˆÐ°Ð±Ð»Ð¾Ð½Ð° 3, ÐºÐ¾Ð»Ð¾Ð½ÐºÐ° Â«Ð¡Ñ‚Ð¾Ð¸Ð¼Ð¾Ñ�Ñ‚ÑŒ Ð¿Ñ€Ð¾Ð´ÑƒÐºÑ†Ð¸Ð¸Â».
- `{{Ð¡Ð£ÐœÐœÐ�_ÐŸÐžÐ—}}` â€” Ñ�Ð¾Ñ…Ñ€Ð°Ð½Ñ‘Ð½ ÐºÐ°Ðº `item.Sum` Ð´Ð»Ñ� Ð¾Ð±Ñ€Ð°Ñ‚Ð½Ð¾Ð¹ Ñ�Ð¾Ð²Ð¼ÐµÑ�Ñ‚Ð¸Ð¼Ð¾Ñ�Ñ‚Ð¸.
- `{{Ð˜Ð¢ÐžÐ“Ðž_ÐŸÐžÐ—}}` â€” Ð¸Ñ�Ð¿Ñ€Ð°Ð²Ð»ÐµÐ½: = `item.Sum` (Ð¿Ñ€Ð¾Ð´ÑƒÐºÑ†Ð¸Ñ� + Ð´Ð¾Ñ�Ñ‚Ð°Ð²ÐºÐ°, Ð±ÐµÐ· Ð´ÑƒÐ±Ð»Ð¸Ñ€Ð¾Ð²Ð°Ð½Ð¸Ñ�).

### ARCHITECTURAL CHANGES:
- `savingInvoice`: Ñ‚Ð¸Ð¿ `boolean` â†’ `false | 'docx' | 'pdf' | 'both'`.
- PDF ÐºÐ¾Ð½Ð²ÐµÑ€Ñ‚Ð°Ñ†Ð¸Ñ� Ñ‡ÐµÑ€ÐµÐ· PowerShell Word COM â€” Ñ€Ð°Ð±Ð¾Ñ‚Ð°ÐµÑ‚ Ð½Ð° Ð»ÑŽÐ±Ð¾Ð¹ Windows Ñ� MS Word.
- Ð¨Ð°Ð±Ð»Ð¾Ð½ 3: Ð½ÑƒÐ¶Ð½Ð¾ Ð·Ð°Ð¼ÐµÐ½Ð¸Ñ‚ÑŒ `{{Ð¡Ð£ÐœÐœÐ�_ÐŸÐžÐ—}}` â†’ `{{ÐŸÐ ÐžÐ”Ð£ÐšÐ¦Ð˜Ð¯_ÐŸÐžÐ—}}` Ð² ÐºÐ¾Ð»Ð¾Ð½ÐºÐµ Â«Ð¡Ñ‚Ð¾Ð¸Ð¼Ð¾Ñ�Ñ‚ÑŒ Ð¿Ñ€Ð¾Ð´ÑƒÐºÑ†Ð¸Ð¸Â».


## [2026-04-01] SPLIT-TAG FIX + ????_?????

**???? ????_????? ? ????? ?? ????????????? ? Word (??? ?????? ?? XML-???? Word-??)**
- ???????: Word ?????? ??????? ????????? ???? ?? ????????? <w:t> ?????. strings.ReplaceAll ?? ??????? ??????????? ???.
- ????: ????????? ??????? stitchTemplateTags() ? docx.go. ?????????? ?? ???? ?????. ?????????? ????????? {{ ??? }} ? ???? <w:t> ????.
- ????????: ????????? cleanupKnownTags.

**{{?????}} ?????? ????? ?????:** ??? ???????? 1/2 ??? ?????? ?????? ???????????? {{?????}} ?????? {{?????}}.

**????? ??? {{????_?????}} = item.Sum/item.Quantity — ???? ?? ??. ? ?????????, ????_????? x ??? = ?????_???.**

## [2026-04-08] DECIMAL PALLET QUANTITIES &  SYMBOL CLEANUP

### BUGS FIXED:

**1. ÐŸÐ¾Ð»Ðµ "Ð�Ð� ÐŸÐ�Ð›Ð›Ð•Ð¢Ð•" Ð½Ðµ Ð¿Ñ€Ð¸Ð½Ð¸Ð¼Ð°Ð»Ð¾ Ð´Ñ€Ð¾Ð±Ð½Ñ‹Ðµ Ð·Ð½Ð°Ñ‡ÐµÐ½Ð¸Ñ�**
- **ÐŸÑ€Ð¸Ñ‡Ð¸Ð½Ð°**: Ð’ `InvoiceItemsTable.tsx` Ð¸Ñ�Ð¿Ð¾Ð»ÑŒÐ·Ð¾Ð²Ð°Ð»Ñ�Ñ� `parseInt()`, ÐºÐ¾Ñ‚Ð¾Ñ€Ñ‹Ð¹ Ð¾Ð±Ñ€ÐµÐ·Ð°Ð» Ð´Ñ€Ð¾Ð±Ð½ÑƒÑŽ Ñ‡Ð°Ñ�Ñ‚ÑŒ (11.28  11).
- **Ð¤Ð¸ÐºÑ�**: Ð—Ð°Ð¼ÐµÐ½Ñ‘Ð½ `parseInt` Ð½Ð° `parseFloat` Ð² Ð¾Ð±Ñ€Ð°Ð±Ð¾Ñ‚Ñ‡Ð¸ÐºÐ°Ñ… `onChange` Ð¸ `onBlur` Ð´Ð»Ñ� Ð¿Ð¾Ð»Ñ� ÐºÐ¾Ð»Ð¸Ñ‡ÐµÑ�Ñ‚Ð²Ð° Ð¿Ð°Ð»Ð»ÐµÑ‚.
- **Ð’Ð°Ð»Ð¸Ð´Ð°Ñ†Ð¸Ñ�**: Ð˜Ð·Ð¼ÐµÐ½ÐµÐ½Ð° Ñ� `val >= 1` Ð½Ð° `val > 0` Ð¸ `val < 1` Ð½Ð° `val <= 0` Ð´Ð»Ñ� ÐºÐ¾Ñ€Ñ€ÐµÐºÑ‚Ð½Ð¾Ð¹ Ñ€Ð°Ð±Ð¾Ñ‚Ñ‹ Ñ� Ð´Ñ€Ð¾Ð±Ð½Ñ‹Ð¼Ð¸ Ð·Ð½Ð°Ñ‡ÐµÐ½Ð¸Ñ�Ð¼Ð¸.
- **Ð ÐµÐ·ÑƒÐ»ÑŒÑ‚Ð°Ñ‚**: Ð¢ÐµÐ¿ÐµÑ€ÑŒ Ð¼Ð¾Ð¶Ð½Ð¾ Ð²Ð²Ð¾Ð´Ð¸Ñ‚ÑŒ Ð´Ñ€Ð¾Ð±Ð½Ñ‹Ðµ Ð·Ð½Ð°Ñ‡ÐµÐ½Ð¸Ñ� Ð¿Ð°Ð»Ð»ÐµÑ‚ (Ð½Ð°Ð¿Ñ€Ð¸Ð¼ÐµÑ€, 11.28), Ñ‡Ñ‚Ð¾ ÐºÐ¾Ñ€Ñ€ÐµÐºÑ‚Ð½Ð¾ Ð¿ÐµÑ€ÐµÑ�Ñ‡Ð¸Ñ‚Ñ‹Ð²Ð°ÐµÑ‚ ÐºÐ¾Ð»Ð¸Ñ‡ÐµÑ�Ñ‚Ð²Ð¾ Ñ‚Ð¾Ð²Ð°Ñ€Ð°.

**2. Ð¡Ð¸Ð¼Ð²Ð¾Ð»  Ð² Ð½Ð°Ð·Ð²Ð°Ð½Ð¸Ñ�Ñ… Ñ‚Ð¾Ð²Ð°Ñ€Ð¾Ð² Ð¸Ð· CSV**
- **ÐŸÑ€Ð¸Ñ‡Ð¸Ð½Ð°**: ÐŸÑ€Ð¸ Ð¸Ð¼Ð¿Ð¾Ñ€Ñ‚Ðµ Ð¸Ð· `store.csv` Ñ‚Ð¾Ð²Ð°Ñ€Ñ‹ Ñ�Ð¾Ð´ÐµÑ€Ð¶Ð°Ð»Ð¸ Ñ�Ð¸Ð¼Ð²Ð¾Ð»  (Ð½Ð°Ð¿Ñ€Ð¸Ð¼ÐµÑ€, "Ð›Ð¸Ñ�Ñ‚Ð¾Ð¿Ð°Ð´ Ð³Ð»Ð°Ð´ÐºÐ¸Ð¹"), ÐºÐ¾Ñ‚Ð¾Ñ€Ñ‹Ð¹ Ð¿Ð¾Ð¿Ð°Ð´Ð°Ð» Ð² Ð¸Ñ‚Ð¾Ð³Ð¾Ð²Ð¾Ðµ Ð½Ð°Ð·Ð²Ð°Ð½Ð¸Ðµ.
- **Ð¤Ð¸ÐºÑ�**: Ð”Ð¾Ð±Ð°Ð²Ð»ÐµÐ½Ð° Ð¾Ñ‡Ð¸Ñ�Ñ‚ÐºÐ° Ñ�Ð¸Ð¼Ð²Ð¾Ð»Ð°  Ð² Ñ„ÑƒÐ½ÐºÑ†Ð¸Ð¸ `buildProductFullTitle()` Ð² `seed.go` Ð´Ð»Ñ� Ð²Ñ�ÐµÑ… ÐºÐ¾Ð¼Ð¿Ð¾Ð½ÐµÐ½Ñ‚Ð¾Ð² Ð½Ð°Ð·Ð²Ð°Ð½Ð¸Ñ� (name, code, collection, color).
- **Ð ÐµÐ·ÑƒÐ»ÑŒÑ‚Ð°Ñ‚**: Ð�Ð°Ð·Ð²Ð°Ð½Ð¸Ñ� Ñ‚Ð¾Ð²Ð°Ñ€Ð¾Ð² Ñ‚ÐµÐ¿ÐµÑ€ÑŒ Ð¸Ð¼Ð¿Ð¾Ñ€Ñ‚Ð¸Ñ€ÑƒÑŽÑ‚Ñ�Ñ� Ð±ÐµÐ· Ñ�Ð¸Ð¼Ð²Ð¾Ð»Ð°  ("Ð›Ð¸Ñ�Ñ‚Ð¾Ð¿Ð°Ð´ Ð³Ð»Ð°Ð´ÐºÐ¸Ð¹" Ð²Ð¼ÐµÑ�Ñ‚Ð¾ "Ð›Ð¸Ñ�Ñ‚Ð¾Ð¿Ð°Ð´ Ð³Ð»Ð°Ð´ÐºÐ¸Ð¹").

### FILES MODIFIED:
- `frontend/src/components/invoice/InvoiceItemsTable.tsx`: Ñ�Ñ‚Ñ€Ð¾ÐºÐ¸ 315-333 (parseInt  parseFloat)
- `internal/database/seed.go`: Ñ�Ñ‚Ñ€Ð¾ÐºÐ¸ 316-359 (Ð´Ð¾Ð±Ð°Ð²Ð»ÐµÐ½Ð° Ð¾Ñ‡Ð¸Ñ�Ñ‚ÐºÐ° Ñ�Ð¸Ð¼Ð²Ð¾Ð»Ð° )
- `start/context.md`: Ð´Ð¾Ð±Ð°Ð²Ð»ÐµÐ½Ñ‹ Ð·Ð°Ð¿Ð¸Ñ�Ð¸ Ð¾ Ð½Ð¾Ð²Ñ‹Ñ… Ð²Ð¾Ð·Ð¼Ð¾Ð¶Ð½Ð¾Ñ�Ñ‚Ñ�Ñ…
- `start/LOG.md`: Ñ‚ÐµÐºÑƒÑ‰Ð°Ñ� Ð·Ð°Ð¿Ð¸Ñ�ÑŒ

**[HOTFIX 2026-04-08 16:55]** Ð˜Ñ�Ð¿Ñ€Ð°Ð²Ð»ÐµÐ½Ð° Ð²Ð°Ð»Ð¸Ð´Ð°Ñ†Ð¸Ñ� Ð¿Ð¾Ð»Ñ� Ð¿Ð°Ð»Ð»ÐµÑ‚: ÑƒÐ±Ñ€Ð°Ð½Ð° Ð¿Ñ€Ð¾Ð²ÐµÑ€ÐºÐ° `val > 0` Ð¸Ð· `onChange`, Ñ‡Ñ‚Ð¾Ð±Ñ‹ Ñ€Ð°Ð·Ñ€ÐµÑˆÐ¸Ñ‚ÑŒ Ð²Ð²Ð¾Ð´ Ð´Ñ€Ð¾Ð±Ð½Ñ‹Ñ… Ð·Ð½Ð°Ñ‡ÐµÐ½Ð¸Ð¹ Ð½Ð°Ñ‡Ð¸Ð½Ð°ÑŽÑ‰Ð¸Ñ…Ñ�Ñ� Ñ� Ð½ÑƒÐ»Ñ� (Ð½Ð°Ð¿Ñ€Ð¸Ð¼ÐµÑ€, 0.2). Ð’Ð°Ð»Ð¸Ð´Ð°Ñ†Ð¸Ñ� `val <= 0` Ð¾Ñ�Ñ‚Ð°Ð»Ð°Ñ�ÑŒ Ñ‚Ð¾Ð»ÑŒÐºÐ¾ Ð² `onBlur` Ð´Ð»Ñ� Ñ„Ð¸Ð½Ð°Ð»ÑŒÐ½Ð¾Ð³Ð¾ Ð·Ð½Ð°Ñ‡ÐµÐ½Ð¸Ñ�.

## [2026-04-20] CSV NAME FORMAT + INTEGER MONEY FORMATTING

### CHANGES:

**1. Ð£Ð±Ñ€Ð°Ð½Ñ‹ Ñ�Ð»ÐµÑˆÐ¸ Ð² Ð½Ð°Ð¸Ð¼ÐµÐ½Ð¾Ð²Ð°Ð½Ð¸Ñ�Ñ… Ñ‚Ð¾Ð²Ð°Ñ€Ð¾Ð² Ð¸Ð· CSV**
- **Ð¤Ð°Ð¹Ð»**: `internal/database/seed.go`, Ñ„ÑƒÐ½ÐºÑ†Ð¸Ñ� `buildProductFullTitle()`
- **Ð‘Ñ‹Ð»Ð¾**: `Ð¢Ñ€Ð¾Ñ‚ÑƒÐ°Ñ€Ð½Ð°Ñ� Ð¿Ð»Ð¸Ñ‚ÐºÐ° "Ð�Ð½Ñ‚Ð°Ñ€Ð°" Ð‘.1.Ð�Ð�.6, / Ð˜Ñ�ÐºÑƒÑ�Ñ�Ñ‚Ð²ÐµÐ½Ð½Ñ‹Ð¹ ÐºÐ°Ð¼ÐµÐ½ÑŒ / Ð¨ÑƒÐ½Ð³Ð¸Ñ‚`
- **Ð¡Ñ‚Ð°Ð»Ð¾**: `Ð¢Ñ€Ð¾Ñ‚ÑƒÐ°Ñ€Ð½Ð°Ñ� Ð¿Ð»Ð¸Ñ‚ÐºÐ° "Ð�Ð½Ñ‚Ð°Ñ€Ð°" Ð‘.1.Ð�Ð�.6, Ð˜Ñ�ÐºÑƒÑ�Ñ�Ñ‚Ð²ÐµÐ½Ð½Ñ‹Ð¹ ÐºÐ°Ð¼ÐµÐ½ÑŒ, Ð¨ÑƒÐ½Ð³Ð¸Ñ‚`
- **Ð˜Ð·Ð¼ÐµÐ½ÐµÐ½Ð¸Ðµ**: Ð Ð°Ð·Ð´ÐµÐ»Ð¸Ñ‚ÐµÐ»ÑŒ ` / ` Ð·Ð°Ð¼ÐµÐ½Ñ‘Ð½ Ð½Ð° `, ` Ð²Ð¾ Ð²Ñ�ÐµÑ… ÐºÐ¾Ð¼Ð¿Ð¾Ð½ÐµÐ½Ñ‚Ð°Ñ… (collection, color, Ð±Ð¾Ñ€Ð´ÑŽÑ€).

**2. ÐžÐºÑ€ÑƒÐ³Ð»ÐµÐ½Ð¸Ðµ Ñ†ÐµÐ½ Ð´Ð¾ Ñ†ÐµÐ»Ñ‹Ñ… + Ð¿Ñ€Ð¾Ð±ÐµÐ»Ñ‹ Ð¼ÐµÐ¶Ð´Ñƒ Ñ€Ð°Ð·Ñ€Ñ�Ð´Ð°Ð¼Ð¸**
- **Ð¤Ð°Ð¹Ð»**: `frontend/src/utils/num2words.ts`  Ð´Ð¾Ð±Ð°Ð²Ð»ÐµÐ½Ð° Ñ„ÑƒÐ½ÐºÑ†Ð¸Ñ� `formatMoneyInt()`.
- Ð˜Ñ�Ð¿Ð¾Ð»ÑŒÐ·ÑƒÐµÑ‚ `Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 })` + `Math.round()`.
- Ð§Ð¸Ñ�Ð»Ð° Ñ„Ð¾Ñ€Ð¼Ð°Ñ‚Ð¸Ñ€ÑƒÑŽÑ‚Ñ�Ñ� Ñ� Ð¿Ñ€Ð¾Ð±ÐµÐ»Ð°Ð¼Ð¸ Ð¼ÐµÐ¶Ð´Ñƒ Ñ€Ð°Ð·Ñ€Ñ�Ð´Ð°Ð¼Ð¸: `44 148 Ñ€` Ð²Ð¼ÐµÑ�Ñ‚Ð¾ `44148,00 Ñ€`.
- **ÐŸÑ€Ð¸Ð¼ÐµÐ½ÐµÐ½Ð¾ Ð²**:
  - `InvoiceItemsTable.tsx`: Ñ�Ñ‚Ð¾Ð»Ð±ÐµÑ† Ð¡Ð£ÐœÐœÐ� + Ð”ÐžÐ¡Ð¢. Ð¸ Ñ†ÐµÐ½Ð° Ð² dropdown Ð²Ñ‹Ð±Ð¾Ñ€Ð° Ñ‚Ð¾Ð²Ð°Ñ€Ð°.
  - `ProductsPage.tsx`: Ñ�Ñ‚Ð¾Ð»Ð±ÐµÑ† Ð¦ÐµÐ½Ð° Ð² Ñ‚Ð°Ð±Ð»Ð¸Ñ†Ðµ Ñ‚Ð¾Ð²Ð°Ñ€Ð¾Ð².

### FILES MODIFIED:
- `internal/database/seed.go`
- `frontend/src/utils/num2words.ts`
- `frontend/src/components/invoice/InvoiceItemsTable.tsx`
- `frontend/src/components/ProductsPage.tsx`
- `start/context.md`
- `start/LOG.md`

**[HOTFIX 2026-04-20 15:01]** ÐŸÐ¾Ð»Ðµ Ð¿Ð°Ð»Ð»ÐµÑ‚ Ñ�Ð½Ð¾Ð²Ð° Ð½Ðµ Ð¿Ñ€Ð¸Ð½Ð¸Ð¼Ð°Ð»Ð¾ Ð´Ñ€Ð¾Ð±Ð½Ñ‹Ðµ Ñ‡Ð¸Ñ�Ð»Ð°.
- **ÐŸÑ€Ð¸Ñ‡Ð¸Ð½Ð°**: `value={Math.round(pallets)}`  Ð¾Ñ‚Ð¾Ð±Ñ€Ð°Ð¶Ð°Ð»Ð¾Ñ�ÑŒ Ð¾ÐºÑ€ÑƒÐ³Ð»Ñ‘Ð½Ð½Ð¾Ðµ Ñ†ÐµÐ»Ð¾Ðµ, Ñ‡Ñ‚Ð¾ Ñ�Ð±Ñ€Ð°Ñ�Ñ‹Ð²Ð°Ð»Ð¾ Ð´Ñ€Ð¾Ð±ÑŒ Ð¿Ñ€Ð¸ Ñ€ÐµÐ½Ð´ÐµÑ€Ðµ Ð´Ð¾ Ð½Ð°Ñ‡Ð°Ð»Ð° Ñ€ÐµÐ´Ð°ÐºÑ‚Ð¸Ñ€Ð¾Ð²Ð°Ð½Ð¸Ñ�.
- **Ð¤Ð¸ÐºÑ�**: Ð£Ð±Ñ€Ð°Ð½ `Math.round`, Ñ‚ÐµÐ¿ÐµÑ€ÑŒ `value={pallets}`  Ð¾Ñ‚Ð¾Ð±Ñ€Ð°Ð¶Ð°ÐµÑ‚Ñ�Ñ� Ñ€ÐµÐ°Ð»ÑŒÐ½Ð¾Ðµ Ð´Ñ€Ð¾Ð±Ð½Ð¾Ðµ Ð·Ð½Ð°Ñ‡ÐµÐ½Ð¸Ðµ Ð¸Ð· Ñ�Ð¾Ñ�Ñ‚Ð¾Ñ�Ð½Ð¸Ñ�.
- **Ð¤Ð°Ð¹Ð»**: `frontend/src/components/invoice/InvoiceItemsTable.tsx`, Ñ�Ñ‚Ñ€Ð¾ÐºÐ° 313.

**[HOTFIX 2026-04-20 15:06]** ÐŸÐ¾Ð»Ðµ Ð¿Ð°Ð»Ð»ÐµÑ‚ Ð½Ðµ Ð¿Ñ€Ð¸Ð½Ð¸Ð¼Ð°Ð»Ð¾ Ñ‚Ð¾Ñ‡ÐºÑƒ/Ð·Ð°Ð¿Ñ�Ñ‚ÑƒÑŽ Ð´Ð»Ñ� Ð´Ñ€Ð¾Ð±Ð½Ñ‹Ñ… Ñ‡Ð¸Ñ�ÐµÐ».
- **ÐŸÑ€Ð¸Ñ‡Ð¸Ð½Ð°**: `inputMode="numeric"` Ð² WebView2 (Wails) Ð½Ðµ Ð¿Ð¾ÐºÐ°Ð·Ñ‹Ð²Ð°ÐµÑ‚ ÐºÐ»Ð°Ð²Ð¸ÑˆÑƒ Ñ€Ð°Ð·Ð´ÐµÐ»Ð¸Ñ‚ÐµÐ»Ñ� Ð´Ñ€Ð¾Ð±Ð¸.
- **Ð¤Ð¸ÐºÑ�**: Ð˜Ð·Ð¼ÐµÐ½ÐµÐ½Ð¾ Ð½Ð° `inputMode="decimal"`  Ñ€Ð°Ð·Ñ€ÐµÑˆÐ°ÐµÑ‚ Ð²Ð²Ð¾Ð´ `.` Ð¸ `,`.
- **Ð¤Ð°Ð¹Ð»**: `frontend/src/components/invoice/InvoiceItemsTable.tsx`, Ñ�Ñ‚Ñ€Ð¾ÐºÐ° 312.

**[HOTFIX 2026-04-20 15:28] Ð¤Ð£Ð�Ð”Ð�ÐœÐ•Ð�Ð¢Ð�Ð›Ð¬Ð�Ð«Ð™ Ð¤Ð˜ÐšÐ¡a Ð¿Ð¾Ð»Ñ� Ð¿Ð°Ð»Ð»ÐµÑ‚**
- **ÐšÐ¾Ñ€ÐµÐ½ÑŒ Ð¿Ñ€Ð¾Ð±Ð»ÐµÐ¼Ñ‹**: `onChange` Ð²Ñ‹Ð·Ñ‹Ð²Ð°Ð» `onUpdatePalletQuantity`  Ñ�Ñ‚Ð¾Ñ€ Ð¾Ð±Ð½Ð¾Ð²Ð»Ñ�Ð»Ñ�Ñ�  React Ñ€Ðµ-Ñ€ÐµÐ½Ð´ÐµÑ€Ð¸Ð» Ñ� Ð½Ð¾Ð²Ñ‹Ð¼ `pallets`  `String(pallets)` Ð¿ÐµÑ€ÐµÐ·Ð°Ð¿Ð¸Ñ�Ñ‹Ð²Ð°Ð» `"14."` Ð² `"14"`  Ñ‚Ð¾Ñ‡ÐºÐ° Ð¿Ñ€Ð¾Ð¿Ð°Ð´Ð°Ð»Ð°.
- **Ð ÐµÑˆÐµÐ½Ð¸Ðµ**: `onChange` Ð¾Ð±Ð½Ð¾Ð²Ð»Ñ�ÐµÑ‚ **Ñ‚Ð¾Ð»ÑŒÐºÐ¾** `localPallets` (raw-Ñ�Ñ‚Ñ€Ð¾ÐºÐ°). Ð¡Ñ‚Ð¾Ñ€ (`onUpdatePalletQuantity`) Ð²Ñ‹Ð·Ñ‹Ð²Ð°ÐµÑ‚Ñ�Ñ� **Ð¸Ñ�ÐºÐ»ÑŽÑ‡Ð¸Ñ‚ÐµÐ»ÑŒÐ½Ð¾ Ð² `onBlur`**.
- **Ð‘Ð¾Ð½ÑƒÑ�**: `replace(',', '.')` Ð² `onBlur`  Ð·Ð°Ð¿Ñ�Ñ‚Ð°Ñ� Ñ‚Ð¾Ð¶Ðµ Ñ€Ð°Ð±Ð¾Ñ‚Ð°ÐµÑ‚ ÐºÐ°Ðº Ð´ÐµÑ�Ñ�Ñ‚Ð¸Ñ‡Ð½Ñ‹Ð¹ Ñ€Ð°Ð·Ð´ÐµÐ»Ð¸Ñ‚ÐµÐ»ÑŒ.
- **Ð¤Ð°Ð¹Ð»**: `frontend/src/components/invoice/InvoiceItemsTable.tsx`, Ñ�Ñ‚Ñ€Ð¾ÐºÐ¸ 318-330.

**[HOTFIX 2026-04-20 15:41] WebView-safe Ð²Ð²Ð¾Ð´ Ð´Ñ€Ð¾Ð±ÐµÐ¹ Ð² "Ð�Ð� ÐŸÐ�Ð›Ð›Ð•Ð¢Ð•"**
- **ÐŸÑ€Ð¾Ð±Ð»ÐµÐ¼Ð°**: Ð² Wails/WebView2 Ð¿Ñ€Ð¸ Ð¿ÑƒÑ�Ñ‚Ð¾Ð¼ Ð¿Ð¾Ð»Ðµ Ð½ÐµÑ�Ñ‚Ð°Ð±Ð¸Ð»ÑŒÐ½Ð¾ Ð²Ð²Ð¾Ð´Ð¸Ð»Ð¸Ñ�ÑŒ `0`, `.` Ð¸ `,`.
- **Ð¤Ð¸ÐºÑ�**:
  - `inputMode` Ð¿ÐµÑ€ÐµÐ²ÐµÐ´Ñ‘Ð½ Ð² `text` (Ð±ÐµÐ· Ð·Ð°Ð²Ð¸Ñ�Ð¸Ð¼Ð¾Ñ�Ñ‚Ð¸ Ð¾Ñ‚ Ð¾Ð³Ñ€Ð°Ð½Ð¸Ñ‡ÐµÐ½Ð¸Ð¹ decimal-keyboard Ð² WebView).
  - Ð’ `onChange` Ð´Ð¾Ð±Ð°Ð²Ð»ÐµÐ½ raw-Ñ�Ð°Ð½Ð¸Ñ‚Ð°Ð¹Ð·ÐµÑ€: `e.target.value.replace(/[^0-9.,]/g, '')`.
  - ÐœÐ°Ñ‚ÐµÐ¼Ð°Ñ‚Ð¸ÐºÐ° Ð¿Ð¾-Ð¿Ñ€ÐµÐ¶Ð½ÐµÐ¼Ñƒ Ñ‚Ð¾Ð»ÑŒÐºÐ¾ Ð² `onBlur` (Ñ‡ÐµÑ€ÐµÐ· `parseFloat` + fallback Ð½Ð° 1).
- **Ð ÐµÐ·ÑƒÐ»ÑŒÑ‚Ð°Ñ‚**: Ð¼Ð¾Ð¶Ð½Ð¾ Ñ�Ñ‚Ð°Ð±Ð¸Ð»ÑŒÐ½Ð¾ Ð²Ð²Ð¾Ð´Ð¸Ñ‚ÑŒ `0`, `0.2`, `0,2`, `14.` Ð¸ Ð¿Ð¾Ñ‚Ð¾Ð¼ Ð´Ð¾Ð²Ð¾Ð´Ð¸Ñ‚ÑŒ Ð´Ð¾ ÐºÐ¾Ñ€Ñ€ÐµÐºÑ‚Ð½Ð¾Ð³Ð¾ Ð·Ð½Ð°Ñ‡ÐµÐ½Ð¸Ñ�.
- **Ð¤Ð°Ð¹Ð»**: `frontend/src/components/invoice/InvoiceItemsTable.tsx`, Ñ�Ñ‚Ñ€Ð¾ÐºÐ¸ 311-324.

**[DOC UPDATE 2026-04-20 15:41] start/ synchronization**
- rules.md: added explicit WebView2 pallet decimal input rule (raw string + blur commit).
- context.md: added recent fix note for stable pallet input in "НА ПАЛЛЕТЕ".
- LOG.md: synchronized after latest pallet-input hotfix cycle.

**[HOTFIX 2026-04-20 16:05] Root-cause fix: wrong field was being debugged**
- **Root cause**: repeated decimal input failures were in the pallet capacity input (НА ПАЛЛЕТЕ), not only in the pallet counter input.
- **Bug mechanism**: pallet capacity used direct numeric commit on each onChange (parseLocaleNumber), so intermediate values like  ,  ,,  . were immediately collapsed/re-rendered.
- **Fix** (InvoiceItemsTable.tsx):
  - Added local raw state: localPalletCaps.
  - onChange: keep raw string, allow only  -9, ,, ..
  - onBlur: parse once via parseLocaleNumber and commit to store.
- **Result**: stable typing for fractional values in НА ПАЛЛЕТЕ including  ,  ,2,  .2, and temporary 14..

**[HOTFIX 2026-04-20 16:20] DOCX/PDF: integer money format for requested columns**
- Scope: only generated documents (DOCX/PDF), UI values unchanged.
- File: internal/docx/docx.go.
- Added mtMoneyInt() helper: rounds value to integer (math.Round) and formats with spaces between thousands.
- Applied to table replacements:
  - {{ЦЕНА_СКЛАД}} -> integer + thousand spaces.
  - {{ИТОГО_ПОЗ}} -> integer + thousand spaces.
- Other money tags keep original xx,yy format.

**[HOTFIX 2026-04-20 16:33] DOCX tags mismatch fixed for thousand separators**
- Report: generated document still showed 3556,69 and 101721,31 without spaced thousands.
- Root cause: active template used alternate tags not covered by previous patch.
- Updated internal/docx/docx.go:
  - Global totals now integer+spaces for {{ИТОГО_ДО_СКИДКИ}}, {{ИТОГО}}, {{ИТОГО_БЕЗ_НДС}}, {{СУММА_С_ДОСТАВКОЙ}}.
  - Row values now integer+spaces for {{СУММА_ПОЗ}}, {{ЦЕНА_СКЛАД}}, {{ЦЕНА_СКЛАД_БЕЗ_НДС}}, {{СУММА_БЕЗ_НДС}}, {{ИТОГО_ПОЗ}}.
- Scope remains: generated DOCX/PDF only; UI unchanged.

**[HOTFIX 2026-04-20 16:38] Uniform thousand separators for all document money values**
- Report: some amounts in generated document had grouped thousands, while others stayed without spaces.
- Root cause: mixed formatters were used (mtMoneyInt for part of tags, plain mtMoney for others).
- Fix in internal/docx/docx.go:
  - mtMoney now formats with spaces between thousands and keeps ,00 style decimals.
  - Existing integer-tag replacements remain on mtMoneyInt where required by spec.
- Result: all money values in DOCX/PDF now have consistent grouped thousands formatting.

**[HOTFIX 2026-04-28 22:30] Template 3 product-only total + suppress trailing ,00**
- Client requests:
  1. Separate product total in template 3 totals row (discount logic isolates product vs delivery).
  2. Remove `,00` from whole-ruble amounts in generated documents.
- File: internal/docx/docx.go.
- Changes:
  - Added `{{СУММА_ПРОДУКЦИИ}}` tag: accumulates `productOnly` across all rows and formats via fmtMoneyInt.
  - Updated `fmtMoney` to omit fractional part when frac == 0 (no more `,00` on whole numbers).
- Template 3 update: in the `Итого вкл. НДС` row, replace `{{СУММА}}` with `{{СУММА_ПРОДУКЦИИ}}` in the `Стоимость продукции` column so product and delivery columns sum correctly.
- Documentation updated: tags_mapping.md, rules.md, context.md.

**[HOTFIX 2026-04-28 22:55] Fix {{СУММА_ПРОДУКЦИИ}} = 0 and UI delivery cost sync**
- Report: template 3 generated "0 руб." in product-only column; UI delivery total does not update when per-row delivery cost changes.
- Root cause 1 (DOCX): `totalProductOnly` was accumulated inside the XML row loop, but `replacements` map (containing `fmtMoneyInt(totalProductOnly)`) was built BEFORE the loop, so it always captured 0.
- Fix 1 (internal/docx/docx.go): added pre-calculation loop over `items` before `replacements` map to compute `totalProductOnly`.
- Root cause 2 (UI): `deliveryCostTotal` was computed as `totalPallets * deliveryCostPerPallet` using the GLOBAL per-pallet cost. When a user changed per-row `delivery_cost_per_pallet`, the global value stayed unchanged, so the summary total did not reflect the actual row costs.
- Fix 2 (frontend): 
  - `useInvoiceForm.ts`: added `totalDeliveryCost` memo — sums `ceil(qty/cap) * row.delivery_cost_per_pallet` across all rows.
  - `InvoicePage.tsx`: replaced `totalPallets * deliveryCostPerPallet` with `totalDeliveryCost` for both `deliveryCostTotal` prop and `delivery_cost` sent to Go backend.
- Result: DOCX product-only total is now correct; UI delivery total always matches the sum of individual row deliveries.

**[HOTFIX 2026-04-28 23:17] Fix floating-point pallet display — pallet count is ALWAYS integer**
- Clarification from user: pallet count must always be a whole number (partial pallets cannot be shipped); only `pallet_capacity` (units per pallet) may be fractional.
- Report: some pallet counts show JavaScript float artifacts like `12.000000000000002`.
- Root cause: `row.quantity / row.pallet_capacity` produces IEEE-754 noise; `String(pallets)` renders hidden digits.
- Fix (`InvoiceItemsTable.tsx`):
  - Display: `Math.round(rawPallets + 1e-9)` guarantees integer display.
  - Input blur: `Math.round(val)` ensures user-entered pallet count is also an integer.

**[FIX 2026-05-06] Invoice totals: double delivery + discount applied to delivery**
- Report (client): "Итого вкл. НДС" in last column = 239 850 (should be 200 175). Discount applied to delivery too. Grand total wrong.
- Root cause (3 issues):
  1. Backend: `subtotalWithDelivery = inv.Subtotal + inv.DeliveryCost` but `inv.Subtotal` already includes delivery (row.amount = product+delivery) → delivery double-counted.
  2. Frontend: discount applied to `itemsTotal` (product+delivery) instead of product-only portion.
  3. UI: "Стоимость продукции" showed `subtotal` (incl. delivery); "Итого вкл. НДС" = `subtotal + delivery` (triple!).
- Fix:
  - `docx.go`: `subtotalWithDelivery = inv.Subtotal` (no `+DeliveryCost`); `{{ИТОГО}} = productAfterDiscount` (product only after discount); `{{СУММА_С_ДОСТАВКОЙ}} = productAfterDiscount + delivery`; `discountPct` from `totalProductOnly`.
  - `useInvoiceForm.ts`: `finalTotal` discount applies to `(itemsTotal - totalDeliveryCost)` only.
  - `InvoicePage.tsx`: `inv.discount` = `(subtotal - totalDeliveryCost) * pct / 100`.
  - `InvoiceTotalsSummary.tsx`: "Стоимость продукции" = `subtotal - delivery`; "Итого вкл. НДС" = `subtotal` (already includes delivery).
- Correct result (client's example: product=160 500, delivery=39 675, discount=5%):
  - СУММА_ПРОДУКЦИИ = 160 500; ИТОГО_ДО_СКИДКИ = 200 175; Скидка = 8 025; ИТОГО = 152 475; СУММА_С_ДОСТАВКОЙ = 192 150.

**[FIX 2026-05-06] CSV parsing: duplicate collection/color in product names**
- Report: products whose parent Title lacks `(Код)` in parentheses had collection/color duplicated.
  - "Антик Искусственный камень Шунгит", Искусственный камень, Шунгит
  - "Антик Листопад Гранит Хаски", Листопад гранит, Хаски
  - "Треугольник Красный", Красный; "Треугольник Черный",, Чёрный (е/ё mismatch)
  - "Соты Серый", Серый; "Соты Искусственный камень",, Доломит (double comma)
- Root cause (3 issues):
  1. `parseNameAndCode` returns entire Title as `name` when no `()` present → `buildProductFullTitle` appends collection/color again.
  2. Formatting produced double comma `,,` when collection was empty but color was present.
  3. Suffix-match missed `е` vs `ё` mismatch ("Черный" ≠ "Чёрный").
- Fix (`internal/database/seed.go`):
  - `buildProductFullTitle`: strip trailing `color` and `collection` from `name` via case-insensitive suffix matching.
  - Added `normalizeYo()` helper (ё→е) for correct suffix comparison.
  - Rewrote collection/color concatenation: each gets independent `", "` prefix — no double comma.
- Result after fix:
  - `Тротуарная плитка "Антик", Искусственный камень, Шунгит`
  - `Тротуарная плитка "Антик", Листопад гранит, Хаски`
  - `Тротуарная плитка "Треугольник", Чёрный`
  - `Тротуарная плитка "Соты Искусственный камень", Доломит`
  - `Тротуарная плитка "Соты", Серый`

**[HOTFIX 2026-05-06] DOCX: remaining global totals still showed kopecks**
- Report: generated document showed "71 163,93 руб." for ИТОГО без НДС and "15 656,07 руб." for НДС — not rounded to integers.
- Root cause: `{{СУММА_НЕТТО}}` and `{{НДС_СУММА}}` still used `fmtMoney` (decimal), while other totals already used `fmtMoneyInt`.
- Fix (`internal/docx/docx.go`): switched ALL remaining global money tags to `fmtMoneyInt`:
  - `{{СУММА}}`, `{{СУММА_НЕТТО}}`, `{{НДС_СУММА}}`, `{{СКИДКА}}`, `{{СТОИМОСТЬ_ДОСТАВКИ}}`.
- Result: every money value in generated DOCX/PDF is now integer-rounded with spaced thousands. No kopecks anywhere.
- Documentation: updated `rules.md` (Document Money Formatting Rule) and `context.md` (RECENT FIXES).
