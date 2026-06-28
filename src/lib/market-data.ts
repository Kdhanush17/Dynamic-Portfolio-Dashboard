import { portfolioSeeds } from "@/lib/portfolio-data";

type YahooQuoteResult = {
  symbol: string;
  regularMarketPrice?: number;
  trailingPE?: number;
  epsTrailingTwelveMonths?: number;
};

export type MarketPoint = {
  cmp?: number;
  peRatio?: number | null;
  latestEarnings?: number | null;
};

const CACHE_TTL_MS = 15_000;
const QUOTE_TIMEOUT_MS = 3_000;

let cachedAt = 0;
let cachedMarketData = new Map<string, MarketPoint>();
let cachedError: string | null = null;

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

async function fetchYahooQuotes(symbols: string[]): Promise<Map<string, MarketPoint>> {
  const url = new URL("https://query1.finance.yahoo.com/v7/finance/quote");
  url.searchParams.set("symbols", symbols.join(","));
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), QUOTE_TIMEOUT_MS);

  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      "User-Agent": "dynamic-portfolio-dashboard/1.0",
    },
    next: { revalidate: 15 },
    signal: controller.signal,
  }).finally(() => clearTimeout(timeout));

  if (!response.ok) {
    throw new Error(`Yahoo Finance returned ${response.status}`);
  }

  const payload = (await response.json()) as {
    quoteResponse?: { result?: YahooQuoteResult[] };
  };

  const result = new Map<string, MarketPoint>();
  for (const quote of payload.quoteResponse?.result ?? []) {
    result.set(quote.symbol, {
      cmp: isFiniteNumber(quote.regularMarketPrice)
        ? quote.regularMarketPrice
        : undefined,
      peRatio: isFiniteNumber(quote.trailingPE) ? quote.trailingPE : null,
      latestEarnings: isFiniteNumber(quote.epsTrailingTwelveMonths)
        ? quote.epsTrailingTwelveMonths
        : null,
    });
  }

  return result;
}

export async function getMarketData() {
  const now = Date.now();
  if (cachedMarketData.size > 0 && now - cachedAt < CACHE_TTL_MS) {
    return {
      data: cachedMarketData,
      error: cachedError,
      fetchedAt: new Date(cachedAt).toISOString(),
    };
  }

  try {
    const symbols = portfolioSeeds.map((holding) => holding.yahooSymbol);
    cachedMarketData = await fetchYahooQuotes(symbols);
    cachedError = null;
    cachedAt = now;
  } catch (error) {
    cachedMarketData = new Map();
    cachedError =
      error instanceof Error ? error.message : "Unable to fetch market data";
    cachedAt = now;
  }

  return {
    data: cachedMarketData,
    error: cachedError,
    fetchedAt: new Date(cachedAt).toISOString(),
  };
}
