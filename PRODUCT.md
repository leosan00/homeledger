# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

A single household's people (e.g. Felipe, Ana) tracking shared and individual finances. No login, no accounts — the household is fixed and every record belongs to one person. Each person can view their own expenses solo or see the household's combined view.

Secondary audience: the project doubles as an engineering portfolio piece (see README.md). Recruiters and developers may see screenshots or a demo, so the UI should hold up to outside eyes — but the household's daily use always wins over showcase concerns.

## Product Purpose

HomeLedger gives a household one place to track people, incomes, expenses, categories, recurring transactions, credit card purchases and installments, loyalty/miles programs, and monthly/annual financial views. Success looks like: at a glance, know what's been spent, what's still owed (installments), and how the month/year is trending — per person and combined.

## Positioning

What generic budgeting apps can't truthfully claim:

- **Built for Brazilian credit cards:** installments ("parcelado") from purchases made months ago land in the right month; the bill month (fatura) follows each card's closing day; installment rounding is stated, never hidden.
- **Household and individual, both first-class:** "my expenses" and "the household" are the same app, not two modes, with no login.
- **Automatic capture with human review:** Apple Pay purchases arrive via an iOS Shortcuts webhook, card statements are imported (CSV/PDF), and categories are suggested (merchant rules → history → local LLM) — everything waits in the "Caixa de entrada" (inbox) until a person confirms.
- **Private and self-hosted:** runs on a home server reached over Tailscale; financial data never leaves the household's infrastructure.

## Operating Context

Phone and desktop are equally important, each for different jobs:

- **Phone (installed PWA, over Tailscale):** quick check-ins, logging an expense on the spot, confirming Apple Pay purchases in the "Caixa de entrada".
- **Desktop:** closing and reconciling card bills, importing statements, bulk entry, categories/people management, monthly and annual analysis.

Usage is check-in style rather than all-day: log, review, check what's owed, look at the trend.

## Capabilities and Constraints

- Business rules live in SPEC.md; capabilities are listed in README.md ("How it works").
- UI language is Brazilian Portuguese (pt-BR); currency is BRL.
- Payment methods: cash, debit, credit, PIX, bank transfer, boleto.
- Expenses must use a leaf category (hierarchical category tree).
- Privacy mode can hide amounts on screen.
- Light and dark themes are both supported.
- Stack: Next.js 14 (App Router), React 18, Tailwind, shadcn/ui on Base UI, Recharts, cmdk, PostgreSQL/Prisma.

## Brand Commitments

Name: HomeLedger. Personality: calm, trustworthy, precise. This is a finance tool, not a game — no gamification, no forced cheerfulness. Numbers read cleanly, states are unambiguous, nothing distracts from understanding the household's money.

Anti-references: no hero-metric SaaS dashboard clichés, no gradient text, no confetti/celebration UI for spending. It must not feel like a marketing product — this is a private household tool, not something being sold.

Existing assets: app icons in `public/icons/` (including `house_graph_512x512.png`), PWA manifest in `public/manifest.json`.

## Evidence on Hand

- Real household data exists in the production database but is private: never use it in screenshots, demos, or portfolio material.
- No seed/demo dataset exists yet; portfolio screenshots need clearly fictional sample data.
- No testimonials, users beyond the household, or usage metrics — do not invent any.

## Product Principles

- Numbers first: amounts, dates, and totals must be the most legible thing on any screen.
- Unambiguous state: income vs. expense, paid vs. unpaid, reviewed vs. pending must never rely on color alone.
- Solo and shared views are equally first-class — switching between "my expenses" and "household" should feel like the same app.
- Capture is automatic, confirmation is human: anything the system infers waits for a person to approve it.
- Calm over flashy: motion and color are used to clarify, not to decorate.

## Accessibility & Inclusion

WCAG AA: body text ≥4.5:1 contrast, large text ≥3:1. Respect `prefers-reduced-motion`. Income/expense and paid/unpaid states must be distinguishable without color (icon, sign, or label), not hue alone.
