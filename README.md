# Dynamic Portfolio Dashboard

Next.js case-study implementation for an interactive portfolio dashboard using React, TypeScript, Tailwind CSS, and Node-backed API routes.

## What It Does

- Loads the active portfolio holdings from the provided Excel workbook structure.
- Computes investment, portfolio weight, present value, gain/loss, and gain/loss percentage.
- Groups holdings by sector with sector-level summaries.
- Refreshes market-derived data every 15 seconds.
- Color-codes gains and losses.
- Provides API routes for the full portfolio snapshot and quote-level data.
- Uses cached live quote attempts with deterministic fallback values from the workbook.

## Tech Stack

- Next.js App Router
- React
- TypeScript
- Tailwind CSS
- Node.js API routes

## Getting Started

```bash
npm install --no-audit --no-fund
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

```bash
npm run dev
npm run build
npm run start
npm run lint
```

## API Routes

`GET /api/portfolio`

Returns the full dashboard snapshot:

- totals
- sector summaries
- holding rows
- quote source status
- case-study notices

`GET /api/quotes`

Returns a quote-focused projection of each holding with CMP, P/E ratio, latest earnings, and data-source flags.

## Market Data Strategy

Yahoo Finance and Google Finance do not expose stable official public APIs for this assignment use case. The implementation therefore uses a provider boundary:

- Yahoo quote endpoint is attempted server-side for CMP and available fundamentals.
- Results are cached for 15 seconds to avoid unnecessary repeat requests.
- The dashboard falls back to values extracted from the Excel workbook when live data is unavailable.
- API notices make stale or fallback behavior visible to the user.

This approach keeps the demo reliable while still showing how live integrations, caching, and transformation logic would be structured in production.

## Source Data Notes

The active portfolio is modeled from rows 3-35 of `E555815F_58D029050B.xlsx`. Rows 37-41 are treated as sold-position history and are summarized separately so they do not distort active portfolio totals.
