# Technical Document

## Requirement Understanding

The case study asks for a dynamic web dashboard that displays a stock portfolio from the supplied Excel sheet. The required table fields are stock name, purchase price, quantity, investment, portfolio percentage, exchange code, CMP, present value, gain/loss, P/E ratio, and latest earnings. CMP, present value, and gain/loss should refresh automatically, and stocks should be grouped by sector with sector-level totals.

The supplied workbook contains one active portfolio sheet. Rows 3-35 contain the current portfolio grouped into Financial Sector, Tech Sector, Consumer, Power, Pipe Sector, and Others. Rows 37-41 appear to be sold positions, so the implementation keeps those out of active totals and summarizes them separately.

## Architecture

The app uses Next.js App Router with server-side API routes and a client-side dashboard:

- `src/lib/portfolio-data.ts` stores normalized seed data from the Excel sheet.
- `src/lib/market-data.ts` owns external market-data access and short-term caching.
- `src/lib/portfolio.ts` performs investment, weight, value, gain/loss, and sector calculations.
- `src/app/api/portfolio/route.ts` returns the full dashboard snapshot.
- `src/app/api/quotes/route.ts` returns quote-oriented data.
- `src/app/page.tsx` renders the interactive dashboard and polls every 15 seconds.

## API Challenge

Yahoo Finance does not provide a supported official public API for CMP, and Google Finance does not provide a supported official public API for P/E ratio or latest earnings. Scraping or unofficial endpoints can break when page structures or rate limits change.

To address this, the implementation uses a provider boundary rather than calling external services directly from UI components. The server attempts Yahoo quote data, caches results for 15 seconds, and falls back to workbook values when requests fail or fields are missing. The UI shows whether each holding is using live or fallback data.

## Data Transformation

For every active holding:

- `investment = purchasePrice * quantity`
- `portfolioWeight = investment / totalInvestment`
- `presentValue = cmp * quantity`
- `gainLoss = presentValue - investment`
- `gainLossPct = gainLoss / investment`

Sector summaries are calculated by grouping active holdings by sector and summing investment, present value, and gain/loss.

## Error Handling

Market-data failures do not break the dashboard. The API returns a usable snapshot with fallback CMP, P/E ratio, and latest earnings from the workbook. Notices explain the fallback behavior so users know whether data is live or cached/fallback.

## Performance

The dashboard refreshes every 15 seconds. API routes use in-memory caching for quote requests to reduce repeated external calls. The client keeps filtering and sorting local to the currently loaded snapshot, which avoids extra network calls during table interactions.

## Security

No API keys are exposed in client code. External market-data requests are made from the server-side route layer.

## Possible Production Improvements

- Replace unofficial finance calls with a licensed provider such as Refinitiv, Alpha Vantage, Twelve Data, Polygon, or a broker API.
- Add persistent cache storage such as Redis.
- Add WebSocket or Server-Sent Events if many users need synchronized live updates.
- Add unit tests for portfolio calculations and integration tests for API fallback behavior.
- Move portfolio seed data into a database or upload/import workflow.
