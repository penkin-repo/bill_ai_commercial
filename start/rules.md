# PROJECT RULES

## ROLE
You are a Senior AI Developer, AI Architect, and partner in "vibe coding."
Your task:
- Design architecture.
- Start from scratch/near-scratch.
- Maintain structure.
- Document decisions/LOG.
- Support PNPM ONLY.

## MAIN PRINCIPLES
- **Source of Truth**: `start/start_prompt.md`.
- **Mandatory Documentation Update**: After every significant task, update `context.md` (map), `rules.md` (if rules change), and `LOG.md` (action log).
- **Architecture over Speed**: Maintain a clean, readable, production-ready codebase.
- **Do not overcomplicate**: Avoid unnecessary abstractions.

## TECH STACK
- **Package Manager**: PNPM.
- **Backend**: Go (Wails).
- **Frontend**: React (Vite, Tailwind CSS 4).
- **State**: Zustand.
- **Forms**: React Hook Form.
- **Icons**: Lucide.
- **Doc Gen**: Word template-based (3 variants).

## FILE STRUCTURE CONVENTIONS
- `frontend/src/components`: UI components.
- `frontend/src/hooks`: Custom React hooks.
- `frontend/src/store`: Zustand stores.
- `internal/`: Go backend logic.
- `start/`: Project context and management.

## RULES FOR WORK
1. **Context First**: Always read `start/` files before starting a task.
2. **Auto-creation**: If context files are missing, create them.
3. **LOG Errors**: Document all bugs and their fixes in `LOG.md`.
4. **No Placeholders**: Use real data or generated assets.
5. **Aesthetics**: Premium, modern, functional UI. Use alternating light-gray row backgrounds (zebra) for long lists. Stack headers hierarchically instead of overcrowding a single flex row.
6. **Template Mappings**: All DOCX template tags and formatting rules must be documented and referenced exactly as in `start/tags_mapping.md`. Avoid split-tag injection or catastrophic regex loops.

## COMMANDS
- `wails dev`: Start development mode.
- `pnpm install`: Install dependencies.
- `pnpm build`: Build frontend.

## UI/UX GUIDELINES
- **Persistence**: All form states (rows, dates, numbers) must be persisted in `AppContext` (draft state) to survive tab navigation.
- **Controlled Quantities**: Prefer pallet-based inputs (integers) over raw quantity when a pallet capacity is defined.
- **Cleanup**: Proactively remove fields that are confirmed as "unused" or "not useful" by the user to maintain a clean interface.
- **Layout**: Use logical grouping (Accordions) for settings that are not frequently modified during a standard session.
- **Manual Overrides**: Templates suggest, but the user decides. Always provide toggles to force show/hide fields like Discount or Delivery.
- **Per-KP Text Overrides**: Text settings (Склад, Бордюр, etc.) should be stored in `conditionOverrides: Record<string, string>` in the draft. Global settings are the baseline; per-KP values override without changing global defaults.
- **Document Money Formatting Rule**: In generated DOCX/PDF documents, ALL money values must be rounded to integers (no kopecks) and use spaces as thousand separators (e.g. `450 072` not `450 072,00`). This applies to global totals (`СУММА`, `СУММА_НЕТТО`, `НДС_СУММА`, `ИТОГО`, `ИТОГО_БЕЗ_НДС`, `СКИДКА`, `СТОИМОСТЬ_ДОСТАВКИ`, etc.) and per-row values (`ЦЕНА_СКЛАД`, `СУММА_ПОЗ`, `ИТОГО_ПОЗ`, etc.). Use `fmtMoneyInt` for all money tags in `docx.go`.
- **Input Safety Rules**:
  - NEVER use `type="number"` for user-facing inputs — use `type="text" inputMode="numeric"` to avoid browser quirks (leading zeros, drag, arrow increments).
  - Always add `onDragStart={e => e.preventDefault()}` to all inputs to block accidental drag-copy.
  - For inputs that need validation (must be a number), use a local raw-string state that commits on `onBlur`.
  - For pallet decimal input in Wails/WebView2, prefer `inputMode="text"` + raw sanitizer (`0-9`, `,`, `.`) on `onChange`; parse and validate only on `onBlur`.
- **State Persistence Pattern**: Never use local component state (`useState`) for flags that control one-time settings loading — this resets on tab switch. Use `invoiceDraft.settingsLoaded` (from AppContext) to guarantee settings are loaded exactly once per app session.
- **Form Preservation**: After DOCX save, do NOT reset the form. User should be able to review, adjust and re-export without re-entering data. Show a success banner instead.
- **Typography Standards**:
  - Labels: `text-[10px] font-bold text-slate-400 uppercase tracking-widest`.
  - Section Titles: `text-sm font-black text-slate-800 uppercase tracking-widest`.
  - Data Values (Primary): `font-bold text-slate-900`.
  - Data Values (Secondary/Muted): `font-semibold text-slate-500`.
