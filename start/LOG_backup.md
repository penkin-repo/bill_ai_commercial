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
- Renamed `ÑÑ‚Ð°Ñ€Ñ‚Ð¾Ð²Ñ‹Ð¹ Ð¿Ñ€Ð¾Ð¼Ñ‚.md` to `start_prompt.md`.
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
30. [x] Refine UI: Changed "Ð’Ñ‹ÑÑ‚Ð°Ð²Ð¸Ñ‚ÑŒ ÑÑ‡Ñ‘Ñ‚" to "Ð’Ñ‹ÑÑ‚Ð°Ð²Ð¸Ñ‚ÑŒ ÐšÐŸ", removed "Ð’Ð²ÐµÐ´Ð¸Ñ‚Ðµ ÐºÐ¾Ð¼Ð°Ð½Ð´Ñƒ" text.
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
- **Registry**: Removed the "ÐžÑ‚ÐºÑ€Ñ‹Ñ‚ÑŒ Ñ€ÐµÐµÑÑ‚Ñ€" (Open Registry) action button from the success notification.
- **Auto-numbering**: Removed the `/COUNT` auto-increment suffix logic. The CP number now perfectly syncs to `YYMMDD` based on the chosen document date, automatically updating when the date changes.

## [2026-03-29] MAPPING AND SETTINGS LOGIC UPDATE
### ACTION:
- **Date Formatting**: `{{Ð”ÐÐ¢Ð}}` now formats as `DD.MM.YYYY Ð³.` when compiling the document instead of `YYYY-MM-DD`.
- **Cleaned obsolete tags**: Removed `{{ÐšÐžÐœÐŸÐÐÐ˜Ð¯}}` and `{{Ð¢Ð˜ÐŸ}}` tracking from `docx.go`, `tags_mapping.md`, and the frontend UI.
- **Modular Border Tag**: Replaced the dynamic warehouse text string with a strictly modular `{{Ð‘ÐžÐ Ð”Ð®Ð }}` tag so the template table headers and non-conditional text correctly keep the warehouse name. `{{Ð‘ÐžÐ Ð”Ð®Ð }}` string injects only when "Ð±Ð¾Ñ€Ð´ÑŽÑ€" is detected.
- **New Location Text Mappings**: Created `{{Ð“ÐžÐ ÐžÐ”_Ð˜Ðœ}}` and `{{Ð¢Ð•ÐšÐ¡Ð¢_Ð”ÐžÐ¡Ð¢ÐÐ’ÐšÐ˜}}` mappings, fetching user-defined text straight from Settings. Update `SettingsPage.tsx` interface to reflect the fields.

## [2026-03-30] VAT & FORMAT LOGIC
### ACTION:
- **VAT Modes Simplified**: Removed "Ð‘ÐµÐ· ÐÐ”Ð¡" and "Ð‘ÐµÐ· Ð¾Ð³Ñ€Ð°Ð½Ð¸Ñ‡ÐµÐ½Ð¸Ñ" modes across the UI, leaving strictly "ÐÐ”Ð¡ Ð²ÐºÐ»ÑŽÑ‡Ñ‘Ð½" and "ÐÐ”Ð¡ ÑÐ²ÐµÑ€Ñ…Ñƒ".
- **Dynamic VAT Calculation**: `vatRate` (e.g. 22%) is now editable in Settings (`default_vat_rate`). When "ÐÐ”Ð¡ ÑÐ²ÐµÑ€Ñ…Ñƒ" is selected, item unit prices automatically exclude the dynamic VAT to achieve correct subtotal totals.
- **Added VAT mapping elements**: Introduced tags `{{ÐÐ”Ð¡_ÐŸÐ ÐžÐ¦Ð•ÐÐ¢}}`, `{{ÐÐ”Ð¡_Ð¡Ð£ÐœÐœÐ}}`, and `{{Ð˜Ð¢ÐžÐ“Ðž_Ð‘Ð•Ð—_ÐÐ”Ð¡}}` in docx template generator.

## [2026-03-31] UI POLISH & MANUAL OVERRIDES
### ACTION:
- **Dynamic Condition List**: Removed checkboxes. Implemented a dynamic array `activeConditions` in `AppContext.invoiceDraft`, allowing the user to construct the "Additional Conditions" accordion as a customized list via "Add Condition" dropdown, or remove them with a "x" button.
- **Default Reset**: Added a single "Ð¡Ð±Ñ€Ð¾ÑÐ¸Ñ‚ÑŒ Ðº ÑÑ‚Ð°Ð½Ð´Ð°Ñ€Ñ‚Ð½Ñ‹Ð¼" button for "Ð”Ð¾Ð¿Ð¾Ð»Ð½Ð¸Ñ‚ÐµÐ»ÑŒÐ½Ñ‹Ðµ ÑƒÑÐ»Ð¾Ð²Ð¸Ñ", re-fetching parameters (`GetSetting`) and setting default fields.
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
- **Full Conditions List**: `conditionOptions` expanded to include ALL settings fields (Ð¡ÐºÐ»Ð°Ð´, Ð¢ÐµÐºÑÑ‚ Ð±Ð¾Ñ€Ð´ÑŽÑ€Ð°, Ð¢ÐµÐºÑÑ‚ Ð´Ð¾ÑÑ‚Ð°Ð²ÐºÐ¸, Ð“Ð¾Ñ€Ð¾Ð´ Ð¸Ð¼ÐµÐ½Ð¸Ñ‚ÐµÐ»ÑŒÐ½Ñ‹Ð¹). Each is now addable/removable from the accordion.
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
- **`resetConditions` corrected**: Button now restores only VALUES from settings â€” numeric fields (Ð´Ð½Ð¸, Ñ†ÐµÐ½Ð°, ÑÐºÐ¸Ð´ÐºÐ°) and text overrides (ÑÐºÐ»Ð°Ð´, Ð±Ð¾Ñ€Ð´ÑŽÑ€ Ð¸ Ñ‚.Ð´.). The set of active conditions (which inputs are visible) is NOT changed â€” user's added fields remain. Toast changed to "Ð—Ð½Ð°Ñ‡ÐµÐ½Ð¸Ñ Ð²Ð¾ÑÑÑ‚Ð°Ð½Ð¾Ð²Ð»ÐµÐ½Ñ‹ Ð¸Ð· Ð½Ð°ÑÑ‚Ñ€Ð¾ÐµÐº".
- **`{{Ð”ÐÐ˜_Ð”ÐžÐ¡Ð¢ÐÐ’ÐšÐ˜}}` fix (Go backend)**: `docx.go` was using `strconv.Itoa(inv.DeliveryDays)` (an integer field always = 0). Fixed to use `inv.DeliveryCity` which now stores the free-text delivery days string (e.g. "10-12"). `{{Ð“ÐžÐ ÐžÐ”_Ð”ÐžÐ¡Ð¢ÐÐ’ÐšÐ˜}}` removed from replacements map (unused tag).
- **Added conditions pre-filled**: Text override conditions added by user will display their settings-loaded value since `conditionOverrides` is pre-populated from backend on first mount.
- **Removed "Ð“Ð¾Ñ€Ð¾Ð´ / ÑƒÑÐ»Ð¾Ð²Ð¸Ðµ Ð´Ð¾ÑÑ‚Ð°Ð²ÐºÐ¸"**: Deleted `default_delivery_city` from `SETTING_FIELDS` in `SettingsPage.tsx`. Field is now gone from both Settings UI and app logic.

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

**1. `default_discount` Ð½Ðµ Ð·Ð°Ð³Ñ€ÑƒÐ¶Ð°Ð»Ð°ÑÑŒ Ð¿Ñ€Ð¸ ÑÑ‚Ð°Ñ€Ñ‚Ðµ**
- ÐŸÑ€Ð¸Ñ‡Ð¸Ð½Ð°: `GetSetting('default_discount')` Ð½Ðµ Ð±Ñ‹Ð» Ð² `Promise.all` Ð² `AppContext`.
- Ð¤Ð¸ÐºÑ: Ð´Ð¾Ð±Ð°Ð²Ð»ÐµÐ½ Ð² Ð¼Ð°ÑÑÐ¸Ð²; `disc !== '' ? Number(disc) : 0`.

**2. Â«Ð¡Ð±Ñ€Ð¾ÑÐ¸Ñ‚ÑŒ Ðº ÑÑ‚Ð°Ð½Ð´Ð°Ñ€Ñ‚Ð½Ñ‹Ð¼Â» Ð½Ðµ Ð²Ð¾ÑÑÑ‚Ð°Ð½Ð°Ð²Ð»Ð¸Ð²Ð°Ð»Ð° ÑÐºÐ¸Ð´ÐºÑƒ**
- ÐŸÑ€Ð¸Ñ‡Ð¸Ð½Ð°: `resetConditions()` â€” Ð¶Ñ‘ÑÑ‚ÐºÐ¾ `discount: 0`.
- Ð¤Ð¸ÐºÑ: Ð´Ð¾Ð±Ð°Ð²Ð»ÐµÐ½ `GetSetting('default_discount')` Ð¸ Ð¿Ñ€Ð¸Ð¼ÐµÐ½ÑÐµÑ‚ÑÑ Ðº `discount`.

**3. Ð¡Ð²Ð¾Ð´ÐºÐ° Ð¿Ð¾ ÐšÐŸ Ð¿Ð¾ÐºÐ°Ð·Ñ‹Ð²Ð°Ð»Ð° Â«Ð¡ÐšÐ˜Ð”ÐšÐ 0%Â»**
- ÐŸÑ€Ð¸Ñ‡Ð¸Ð½Ð°: `discount=7` (Ð¿Ñ€Ð¾Ñ†ÐµÐ½Ñ‚) Ð¿ÐµÑ€ÐµÐ´Ð°Ð²Ð°Ð»ÑÑ ÐºÐ°Ðº Ñ€ÑƒÐ±Ð»Ð¸, ÐºÐ¾Ð¼Ð¿Ð¾Ð½ÐµÐ½Ñ‚ ÑÑ‡Ð¸Ñ‚Ð°Ð» `7/subtotal*100 â‰ˆ 0%`.
- Ð¤Ð¸ÐºÑ: prop Ð¿ÐµÑ€ÐµÐ¸Ð¼ÐµÐ½Ð¾Ð²Ð°Ð½ Ð² `discountPct`. Ð ÑƒÐ±Ð»Ð¸ = `itemsTotal * discountPct / 100` Ð²Ð½ÑƒÑ‚Ñ€Ð¸ ÐºÐ¾Ð¼Ð¿Ð¾Ð½ÐµÐ½Ñ‚Ð°.

**4. Ð’ Word-ÑˆÐ°Ð±Ð»Ð¾Ð½Ðµ `{{Ð¡ÐšÐ˜Ð”ÐšÐ_ÐŸÐ ÐžÐ¦Ð•ÐÐ¢}}` = "0"**
- ÐŸÑ€Ð¸Ñ‡Ð¸Ð½Ð°: Ð² Go Ð¾Ñ‚Ð¿Ñ€Ð°Ð²Ð»ÑÐ»Ð¾ÑÑŒ `discount=7` (ÐºÐ°Ðº Ñ€ÑƒÐ±Ð»Ð¸), Go ÑÑ‡Ð¸Ñ‚Ð°Ð» `7/181248*100 â‰ˆ 0%`.
- Ð¤Ð¸ÐºÑ: Ð² `handleFinalize` ÐºÐ¾Ð½Ð²ÐµÑ€Ñ‚Ð°Ñ†Ð¸Ñ: `discount = Math.round(itemsTotal * pct / 100 * 100) / 100`.

**5. Ð”Ð²Ð¾Ð¹Ð½Ð°Ñ Ð´Ð¾ÑÑ‚Ð°Ð²ÐºÐ° Ð² `{{Ð˜Ð¢ÐžÐ“Ðž_ÐŸÐžÐ—}}`**
- ÐŸÑ€Ð¸Ñ‡Ð¸Ð½Ð°: `item.Sum` ÑƒÐ¶Ðµ Ð²ÐºÐ»ÑŽÑ‡Ð°Ð» Ð´Ð¾ÑÑ‚Ð°Ð²ÐºÑƒ Ð¸Ð· Ñ„Ñ€Ð¾Ð½Ñ‚ÐµÐ½Ð´Ð° (`calculateRowAmount`), Ð° Ð² `docx.go` Ð¿Ñ€Ð¸Ð±Ð°Ð²Ð»ÑÐ»ÑÑ `rowDelivery` ÐµÑ‰Ñ‘ Ñ€Ð°Ð·.
- Ð¤Ð¸ÐºÑ: `rowTotal = item.Sum` (Ð±ÐµÐ· `+ rowDelivery`).

### FEATURES ADDED:

**Â«Ð¡Ð²Ð¾Ð´ÐºÐ° Ð¿Ð¾ ÐšÐŸÂ» â€” Ð¿Ð¾Ð»Ð½Ñ‹Ð¹ Ñ€ÐµÐ´Ð¸Ð·Ð°Ð¹Ð½**
- ÐŸÐµÑ€ÐµÐ¸Ð¼ÐµÐ½Ð¾Ð²Ð°Ð½Ð° Ñ Â«Ð¡Ð²Ð¾Ð´ÐºÐ° Ð¿Ð¾ ÑÑ‡Ñ‘Ñ‚ÑƒÂ» â†’ Â«Ð¡Ð²Ð¾Ð´ÐºÐ° Ð¿Ð¾ ÐšÐŸÂ».
- ÐŸÐ¾ÐºÐ°Ð·Ñ‹Ð²Ð°ÐµÑ‚: Ð¡Ñ‚Ð¾Ð¸Ð¼Ð¾ÑÑ‚ÑŒ Ð¿Ñ€Ð¾Ð´ÑƒÐºÑ†Ð¸Ð¸ / Ð’ Ñ‚.Ñ‡. ÐÐ”Ð¡ / Ð¡Ñ‚Ð¾Ð¸Ð¼Ð¾ÑÑ‚ÑŒ Ð´Ð¾ÑÑ‚Ð°Ð²ÐºÐ¸ / Ð˜Ñ‚Ð¾Ð³Ð¾ Ð²ÐºÐ». ÐÐ”Ð¡ / Ð¡ÐºÐ¸Ð´ÐºÐ° N% / Ð˜Ð¢ÐžÐ“Ðž.
- ÐŸÑ€Ð¸ ÑÐºÐ¸Ð´ÐºÐ°+Ð´Ð¾ÑÑ‚Ð°Ð²ÐºÐ°: Ð¼Ð¸Ð½Ð¸-Ñ€Ð°ÑÑˆÐ¸Ñ„Ñ€Ð¾Ð²ÐºÐ° Ð¿Ð¾Ð´ Ð¸Ñ‚Ð¾Ð³Ð¾Ð¼.

**Ð¢Ñ€Ð¸ ÐºÐ½Ð¾Ð¿ÐºÐ¸ ÑÐ¾Ñ…Ñ€Ð°Ð½ÐµÐ½Ð¸Ñ**
- ðŸ”µ Ð¡Ð¾Ñ…Ñ€Ð°Ð½Ð¸Ñ‚ÑŒ DOCX
- ðŸ”´ Ð¡Ð¾Ñ…Ñ€Ð°Ð½Ð¸Ñ‚ÑŒ PDF (PowerShell Word COM `ExportAsFixedFormat`)
- ðŸŸ¢ DOCX + PDF (Ð¾Ð´Ð¸Ð½ Ð´Ð¸Ð°Ð»Ð¾Ð³ DOCX, PDF ÑÐ¾Ð·Ð´Ð°Ñ‘Ñ‚ÑÑ Ñ€ÑÐ´Ð¾Ð¼ Ð°Ð²Ñ‚Ð¾Ð¼Ð°Ñ‚Ð¸Ñ‡ÐµÑÐºÐ¸)
- Go-Ð¼ÐµÑ‚Ð¾Ð´Ñ‹: `GenerateInvoicePDF`, `GenerateInvoiceBoth`, `generateDocxBytes`.

**ÐÐ¾Ð²Ñ‹Ð¹ Ñ‚ÐµÐ³ `{{ÐŸÐ ÐžÐ”Ð£ÐšÐ¦Ð˜Ð¯_ÐŸÐžÐ—}}`**
- = `item.Sum - rowDelivery` = Ñ‚Ð¾Ð»ÑŒÐºÐ¾ Ð¿Ñ€Ð¾Ð´ÑƒÐºÑ†Ð¸Ñ Ð¿Ð¾ ÑÑ‚Ñ€Ð¾ÐºÐµ (Ð±ÐµÐ· Ð´Ð¾ÑÑ‚Ð°Ð²ÐºÐ¸).
- Ð”Ð»Ñ ÑˆÐ°Ð±Ð»Ð¾Ð½Ð° 3, ÐºÐ¾Ð»Ð¾Ð½ÐºÐ° Â«Ð¡Ñ‚Ð¾Ð¸Ð¼Ð¾ÑÑ‚ÑŒ Ð¿Ñ€Ð¾Ð´ÑƒÐºÑ†Ð¸Ð¸Â».
- `{{Ð¡Ð£ÐœÐœÐ_ÐŸÐžÐ—}}` â€” ÑÐ¾Ñ…Ñ€Ð°Ð½Ñ‘Ð½ ÐºÐ°Ðº `item.Sum` Ð´Ð»Ñ Ð¾Ð±Ñ€Ð°Ñ‚Ð½Ð¾Ð¹ ÑÐ¾Ð²Ð¼ÐµÑÑ‚Ð¸Ð¼Ð¾ÑÑ‚Ð¸.
- `{{Ð˜Ð¢ÐžÐ“Ðž_ÐŸÐžÐ—}}` â€” Ð¸ÑÐ¿Ñ€Ð°Ð²Ð»ÐµÐ½: = `item.Sum` (Ð¿Ñ€Ð¾Ð´ÑƒÐºÑ†Ð¸Ñ + Ð´Ð¾ÑÑ‚Ð°Ð²ÐºÐ°, Ð±ÐµÐ· Ð´ÑƒÐ±Ð»Ð¸Ñ€Ð¾Ð²Ð°Ð½Ð¸Ñ).

### ARCHITECTURAL CHANGES:
- `savingInvoice`: Ñ‚Ð¸Ð¿ `boolean` â†’ `false | 'docx' | 'pdf' | 'both'`.
- PDF ÐºÐ¾Ð½Ð²ÐµÑ€Ñ‚Ð°Ñ†Ð¸Ñ Ñ‡ÐµÑ€ÐµÐ· PowerShell Word COM â€” Ñ€Ð°Ð±Ð¾Ñ‚Ð°ÐµÑ‚ Ð½Ð° Ð»ÑŽÐ±Ð¾Ð¹ Windows Ñ MS Word.
- Ð¨Ð°Ð±Ð»Ð¾Ð½ 3: Ð½ÑƒÐ¶Ð½Ð¾ Ð·Ð°Ð¼ÐµÐ½Ð¸Ñ‚ÑŒ `{{Ð¡Ð£ÐœÐœÐ_ÐŸÐžÐ—}}` â†’ `{{ÐŸÐ ÐžÐ”Ð£ÐšÐ¦Ð˜Ð¯_ÐŸÐžÐ—}}` Ð² ÐºÐ¾Ð»Ð¾Ð½ÐºÐµ Â«Ð¡Ñ‚Ð¾Ð¸Ð¼Ð¾ÑÑ‚ÑŒ Ð¿Ñ€Ð¾Ð´ÑƒÐºÑ†Ð¸Ð¸Â».


## [2026-04-01] SPLIT-TAG FIX + ????_?????

**???? ????_????? ? ????? ?? ????????????? ? Word (??? ?????? ?? XML-???? Word-??)**
- ???????: Word ?????? ??????? ????????? ???? ?? ????????? <w:t> ?????. strings.ReplaceAll ?? ??????? ??????????? ???.
- ????: ????????? ??????? stitchTemplateTags() ? docx.go. ?????????? ?? ???? ?????. ?????????? ????????? {{ ??? }} ? ???? <w:t> ????.
- ????????: ????????? cleanupKnownTags.

**{{?????}} ?????? ????? ?????:** ??? ???????? 1/2 ??? ?????? ?????? ???????????? {{?????}} ?????? {{?????}}.

**????? ??? {{????_?????}} = item.Sum/item.Quantity — ???? ?? ??. ? ?????????, ????_????? x ??? = ?????_???.**

