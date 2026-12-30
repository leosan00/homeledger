---
name: HomeLedger
description: Calm, precise household finance tracker for a single family.
colors:
  primary: "#0b6544"
  primary-dark: "#29a376"
  background: "#f6f9f7"
  background-dark: "#0f131a"
  card: "#ffffff"
  card-dark: "#151b23"
  foreground: "#151d28"
  foreground-dark: "#f5f5f5"
  secondary: "#edeff3"
  muted-foreground: "#566273"
  accent: "#cdf4e6"
  accent-foreground: "#084932"
  accent-dark: "#1c4033"
  border: "#d7dde4"
  ring: "#147b55"
  destructive: "#ef4444"
  income: "#147b55"
  expense: "#151d28"
  surface-2: "#ecf1ee"
  warning: "#7a4f00"
  warning-bg: "#fbf0d9"
  chart-muted: "#c9ddd3"
  person-1: "#0b6544"
  person-2: "#319b74"
  person-3: "#67c1a3"
  person-4: "#a2cdc4"
  chart-expense: "#dc2828"
  chart-investment: "#245edb"
  chart-unassigned: "#c0c6ce"
typography:
  display:
    fontFamily: "Geist Sans, system-ui, sans-serif"
    fontSize: "1.5rem–2.25rem"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Geist Sans, system-ui, sans-serif"
    fontSize: "0.875rem–1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Geist Sans, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
  mono:
    fontFamily: "Geist Mono, monospace"
rounded:
  sm: "calc(0.5rem - 4px)"
  md: "calc(0.5rem - 2px)"
  lg: "0.5rem"
  xl: "0.75rem"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "#fafafa"
    rounded: "{rounded.md}"
    padding: "0.5rem 1rem"
  button-primary-hover:
    backgroundColor: "{colors.primary}"
  button-secondary:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.md}"
  button-outline:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.md}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.foreground}"
    rounded: "{rounded.md}"
  card-default:
    backgroundColor: "{colors.card}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.xl}"
    padding: "1.5rem"
  input-default:
    backgroundColor: "transparent"
    textColor: "{colors.foreground}"
    rounded: "{rounded.md}"
    padding: "0.25rem 0.75rem"
    height: "2.25rem"
---

# Design System: HomeLedger

## 1. Overview

**Creative North Star: "The Ledger's Calm"**

HomeLedger reads like a well-kept household ledger: quiet, precise, and legible at a glance. The palette is a single deep emerald green (#0b6544) carried through primary actions, income figures, and focus states, set against a near-white sage background with soft, barely-there radial gradients that keep the surface from feeling clinical. Numbers get the spotlight — amounts are set in semibold Geist Sans with tight tracking and tabular numerals, so the eye lands on money first and controls second without a second typeface competing for attention.

This is a private household tool, not a product being sold. It explicitly rejects hero-metric SaaS dashboard clichés, gradient text, confetti or celebratory gamification around spending, and any visual noise that competes with the numbers. Motion is present but restrained: micro-interactions (button press scale, row hover, card lift) confirm interaction without ever choreographing attention away from the data.

**Key Characteristics:**
- Single-hue emerald system: one green (#0b6544 light / #29a376 dark) carries primary, ring, and income meaning
- One typeface, Geist, throughout — money figures step up to semibold weight and tight tracking rather than switching to a second face
- Flat cards with barely-visible borders and shadow-sm, lifting only on hover
- Full light/dark theme parity via HSL CSS custom properties
- Income/expense color-coded but never color-only (see Do's and Don'ts)

## 2. Colors

A single-hue committed palette: one emerald green does double duty as brand primary and "money is fine" signal, kept to a small footprint against a quiet sage-tinted neutral base.

### Primary
- **Ledger Green** (#0b6544 light / #29a376 dark): primary buttons, links, focus rings, active nav state, and the semantic "income" color. Used deliberately, not washed across large surfaces.

### Neutral
- **Sage Mist** (#f6f9f7): app background, layered with two soft radial gradients (emerald top-left, cool gray bottom-right) at low opacity — never a flat, dead surface.
- **Paper White** (#ffffff): card and surface background in light mode.
- **Ink** (#151d28): primary text color, light mode.
- **Slate Mist** (#627084): muted/secondary text — captions, helper text, table secondary columns.
- **Hairline** (#d7dde4): borders, dividers, input strokes.
- **Deep Slate** (#0f131a / card #151b23): background/card surfaces in dark mode, paired with #f5f5f5 foreground text.

### Semantic
- **Income Green** (#147b55): positive amounts (`.amount-positive`).
- **Expense Ink** (ink, #151d28 / #f5f5f5 dark): expense amounts (`.amount-negative`, `text-expense`) read in the text color and always carry a "−" sign; income keeps Income Green with "+". Red (#ef4444, `destructive`) is reserved for errors and destructive actions.
- **Pending Amber** (#7a4f00 on #fbf0d9 light / #f0c46a on #2b2312 dark): needs-attention states only (Caixa de entrada count and banner, open bills). Never decorative.
- **Surface 2** (#ecf1ee light / #0b0f13 dark): second neutral layer for the sidebar, segmented controls and inset strips.
- **Chart Muted** (#c9ddd3 / #2a463b): quiet fill for secondary chart elements (currently unused by the dashboard charts).
- **Person 1–4** (#0b6544 #319b74 #67c1a3 #a2cdc4 light / #2eb885 #70cdae #2d765b #b6d8d1 dark): income shades per person in the household ("Casa") charts.
- **Chart Expense / Chart Investment** (#dc2828 / #245edb light; #e25050 / #5f8df2 dark): expense and investment bars in charts. Per person, `person-expense-1…4` and `person-invest-1…4` are the matching red and blue ramps; a person's index is the same step in every ramp.
- **Chart Unassigned** (#c0c6ce / #4c5561): neutral "Sem pessoa" segment in per-person stacks.
- **Mint Accent** (#cdf4e6 light / #1c4033 dark): selected/active chip and highlight backgrounds, paired with a deep-green foreground (#084932) for contrast.

### Named Rules
**The One Hue Rule.** Emerald is the only saturated color in the system. It marks primary action, focus, and income — nothing else earns saturated color. Red is reserved strictly for errors and destructive actions (expenses read in ink with a "−"). Amber is the one exception to the rule, limited to pending/needs-attention states. **Charts are the other exception:** in dashboard charts each metric keeps its own hue so bars read at a glance: income emerald, expenses red (`chart-expense`), investments blue (`chart-investment`). Outside charts, amounts keep the rule above.

## 3. Typography

**Display Font:** Geist Sans (with system-ui fallback)
**Body Font:** Geist Sans (with system-ui fallback)
**Label/Mono Font:** Geist Mono

**Character:** One rounded, humanist sans throughout. Money figures don't switch typeface — they step up in weight (semibold) and tighten tracking, which reads as confident and rounded without a serif competing for the reader's attention.

### Hierarchy
- **Display / Amount** (600, 1.5rem–2.25rem, tight line-height, -0.02em tracking, tabular numerals): large monetary figures — dashboard totals, monthly summary cards.
- **Title** (600, 1rem–1.125rem, tight tracking): card titles, section headers (`CardTitle`).
- **Body** (400, 0.875rem–1rem, 1.5 line-height): table cells, descriptions, form labels. Cap prose at 65–75ch where it appears.
- **Label** (500, 0.75rem): form field labels, badges, table headers.
- **Tabular numerals**: `font-feature-settings: "tnum" 1` is set globally on `body` — all numeric columns align on a fixed grid. Never disable this for money.

### Named Rules
**The Weight-For-Money Rule.** Monetary amounts are marked by semibold weight + tight tracking + tabular numerals (`font-semibold tracking-tight tabular-nums`), never by a second typeface. One face, one voice — money is louder, not different.

## 4. Elevation

Flat by default, soft on interaction. Cards sit nearly flush with the background (`shadow-sm shadow-black/[0.04]` in light mode, no shadow at all in dark mode — depth there comes from the border and the lighter card fill against the deep slate background). Depth appears only as a response to state: `.card-hover` lifts 1px and gains a soft ambient shadow on hover; buttons scale down 3% on press.

### Shadow Vocabulary
- **Card rest** (`shadow-sm` + `shadow-black/[0.04]`, light only): barely-there separation from background.
- **Card hover** (`box-shadow: 0 4px 16px rgba(0,0,0,0.08)` + `translateY(-1px)`): the only elevated state in the system.

### Named Rules
**The Flat-By-Default Rule.** Nothing floats at rest. Shadows exist solely as hover/interaction feedback, never as a static decorative layer.

## 5. Components

### Buttons
- **Shape:** rounded-md (6px, `calc(var(--radius) - 2px)`)
- **Primary:** Ledger Green background, `#fafafa` text, `h-9 px-4 py-2` default size; `hover:bg-primary/90`
- **Secondary:** Sage-neutral background (#edeff3), ink text, `hover:bg-secondary/80`
- **Outline / Ghost:** transparent or bordered, fill with accent mint on hover
- **Hover / Focus:** color-only hover states (no shadow lift); `focus-visible:ring-2 ring-ring` (emerald ring); active press scales to 97%

### Cards / Containers
- **Corner Style:** rounded-xl (12px)
- **Background:** Paper White (light) / Deep Card Slate (dark)
- **Shadow Strategy:** see Elevation — flat at rest, soft lift on `.card-hover`
- **Border:** 1px hairline, `black/[0.06]` light / `white/[0.08]` dark — nearly invisible, present for definition not decoration
- **Internal Padding:** 1.5rem (`p-6`) header/content blocks

### Inputs / Fields
- **Style:** transparent background, 1px hairline border, rounded-md, `h-9`, `px-3 py-1`
- **Focus:** `ring-1 ring-ring` (emerald), no border color shift
- **Disabled:** 50% opacity, pointer-events none
- **Currency input:** monetary fields use tabular numerals to stay aligned in tables

### Tables (signature component)
- Row hover uses a fast (0.1s) `bg-muted/50` fill, no shadow — built for scanning transaction lists quickly, not for card-like emphasis.
- **Transações summary** (`MonthSummary`): right under the header, before the filters. Desktop: three cards (Receitas, Despesas, Saldo) with full signed amounts; phones: one card with three columns, amounts without "R$" so they fit. A negative Saldo uses `text-destructive` (the one place red marks an amount: spending exceeded income). Plain figures, no hero-metric styling.
- **Transações list** (`src/components/transactions/ledger/`): transactions and card installments are one list (`ledgerRows.ts` normalizes both). Desktop (lg and up) is one card with a sort caption ("Ordenado por data · mais recentes primeiro"), columns Data · Descrição (kind tile `LedgerKindIcon`: card, repeat, or an arrow for one-off income/expense; second line for "parcela 3 de 10 · total …" or "recorrente") · Categoria pill · Pessoa · Pagamento · Valor · ⋯; Data and Valor headers sort, with `aria-sort`; clicking a row runs its first action (edit). Phones: "Ordenar por" chips and a card of 60px rows (kind tile, description, "Categoria · Pessoa · dia" meta, amount); tapping a row opens its action menu.
- **Filters** follow the shadcn/ui faceted filter (`ui/faceted-filter.tsx`, Popover + Command): a dashed "⊕ Categoria" button that opens a searchable list (accents ignored) with a checkbox and a row count per value. Several values can be picked; the button turns solid and names up to two of them, then "N selecionados". "Limpar filtro" empties it. Values within one filter combine with OR, different filters with AND. The person filter only appears in the "Casa" view.

- **Lançar vários** (`src/components/transactions/bulk-add/`): a "Valores padrão" card (Data, Pagamento, Pessoa), then one table card. From lg the rows are a grid with column headers (# · Data · Descrição · Categoria · Pagamento / Fonte · Pessoa · Valor (R$) · copy/remove), scrolling sideways when narrower than 60rem; below lg each row stacks as "Lançamento N" with labels above the fields. Pagamento / Fonte (`PaymentSelect`) groups payment methods, cards and income sources; picking a source makes the row an income, so there is no type control. Categoria (`RowCategory`) reads "subcategory · group", so truncation cuts the group. A card row adds lines under Descrição with Parcelas, the installment amount and Fatura (starting on the bill suggested by the card's closing day, "Selecione a fatura" when the card has none), then "Dividir" with one share per person; while split, Pessoa reads "N pessoas". The footer is a sticky card (above the mobile tab bar) with the count, "−" expenses and "+" incomes, Cancelar and "Salvar N lançamentos". Enter in a row's inputs moves to the next row (creating one at the end).

- **Categorias** (`src/components/categories/`): groups with the month's spending against their optional budget. Desktop (lg and up, `CategoryBudgetTable`): a table card with columns Categoria · Gasto · Orçamento · Uso; the chevron expands a group, its name opens the edit sheet. Phones (`CategoryBudgetListMobile`): a card of rows at least 60px tall (name and amount, then the usage bar with "de R$ …" and the percentage, or "N subcategorias · sem orçamento"); tapping a group expands it to 44px subcategory rows (tap to edit) ending in "Editar grupo". The amount, bar and percentage are shared in `CategoryUsage.tsx`.

- **Cartões** (`src/components/credit-cards/CreditCardList.tsx`, `CreditCardTile.tsx`): a wrapping grid of tiles (`flex: 1 1 300px`). Each tile has a face in the card's own color (white name and the ⋯ menu), then a Fecha · Vence · Milhas list showing only the rows the card has (closing and due days are optional and informational) and a "Fatura atual" footer; cards are added from "+ Novo cartão" in the header, and a dashed "Adicionar cartão" tile appears only as the empty state, when there is no card yet. Card colors come from a fixed set of deep tones (`CARD_COLORS` in `creditCard.types.ts`) that keep white text readable in both themes; like loyalty program colors they identify a thing the household owns, the one exception to the One Hue Rule outside charts, and they never mark an amount.

### Sheets and segmented controls
- `Sheet` (`ui/sheet.tsx`, on Base UI's Dialog) is the container for entry and edit forms: a 460px panel from the right on desktop, full screen on phones, title and ✕ on top, scrolling body. Focus stays inside while it is open and returns to the control that opened it; Escape, ✕ and the backdrop close it. Every entry form in a sheet shares one layout: `SegmentedControl` "Tipo" on top, Pessoa, the large `AmountField`, then the other fields, and a `SheetFooter` with Cancelar and Salvar (Nova transação, Nova transação recorrente, Investimento).
- `DropdownMenu` (`ui/dropdown-menu.tsx`, on Base UI's Menu) is every row's ⋯ menu: items are `menuitem`s, arrow keys and typeahead move between them, Escape closes and returns focus to the trigger. `SheetFooter` pins the actions to the bottom: Cancelar on the left (desktop only; the ✕ covers phones), the main action on the right and full width on phones. The footer and the sheet header keep clear of the iPhone safe areas (home indicator, notch); phone buttons in the footer are 48px tall.
- `Dialog` (`ui/dialog.tsx`) is for short content: a centred card on desktop, a bottom sheet on phones, with the sheet's header and its pinned footer as `DialogFooter`.
- Toasts (`ui/sonner.tsx`, styled under `.hl-toast` in `globals.css`): card surface, a 3px stripe and a tinted icon chip in the type's colour (`--income` success, `--destructive` error, `--warning` warning, `--primary` info). Bottom-right on desktop; top-centre under the notch below lg, where the tab bar owns the bottom.
- `SegmentedControl` (`ui/segmented-control.tsx`): options in a `surface-2` inset strip; the selected one is a card-colored pill with semibold text. Used for the transaction type (Despesa · Receita · Cartão · Investimento).

### Navigation
- `AppShell`: sidebar (`Sidebar`, lg and up; collapses to a 68px icon rail from the footer button or ⌘B / Ctrl+B, saved in localStorage by `useSidebarCollapsed`, and starts collapsed from 1024 to 1279px when nothing is saved; collapsed, labels stay as accessible names and `title` tooltips, group headings become dividers, and the person switcher becomes a menu) with grouped sections, the "Casa / person" `PersonSwitcher`, ⌘K search (`CommandPalette`), privacy and theme toggles; active item uses the mint accent fill. The brand mark (`BrandMark`) is the app icon itself, `public/icons/icon.svg`; every icon file is generated from it by `scripts/icons/generate-icons.mjs`. Below lg: `MobileTopBar` (brand, person switcher, privacy) and `MobileTabBar` (Início, Transações, "+", Entrada (Caixa de entrada), Mais → `MoreSheet`). Sections are defined once in `src/components/layout/navigation.ts`.

## 6. Do's and Don'ts

### Do:
- **Do** set every monetary amount in semibold Geist with tight tracking and tabular numerals — this is the one typographic signal that a number is money.
- **Do** keep emerald green as the only saturated color; income, primary actions, and focus rings all share it deliberately.
- **Do** pair every income/expense color cue with a sign (+/-) or icon — color alone must never carry the meaning (WCAG AA, PRODUCT.md accessibility requirement).
- **Do** keep cards and surfaces flat at rest; reserve shadow and lift for hover/interaction only.
- **Do** respect `prefers-reduced-motion` for all transitions (button press, card hover, row hover).

### Don't:
- **Don't** use hero-metric SaaS dashboard patterns (giant stat + small label + gradient accent) — PRODUCT.md names this explicitly as an anti-reference.
- **Don't** use gradient text (`background-clip: text`) anywhere — PRODUCT.md anti-reference.
- **Don't** add confetti, celebration animations, or gamified feedback around spending or saving — this is a sober finance tool, not a rewards app.
- **Don't** introduce a second saturated accent color; expand the emerald family (tints/shades) instead of adding new hues.
- **Don't** introduce a second typeface for money or anything else — one sans family, varied by weight, is the whole system.
- **Don't** apply shadow or elevation to a card that isn't hovered/active — flat is the resting state.
