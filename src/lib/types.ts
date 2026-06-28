export type QuoteSource = "live" | "fallback";

export type Holding = {
  id: string;
  sector: string;
  name: string;
  purchasePrice: number;
  quantity: number;
  investment: number;
  portfolioWeight: number;
  exchangeCode: string;
  yahooSymbol: string;
  googleSymbol: string;
  cmp: number;
  presentValue: number;
  gainLoss: number;
  gainLossPct: number;
  peRatio: number | null;
  latestEarnings: number | null;
  quoteSource: QuoteSource;
  fundamentalsSource: QuoteSource;
};

export type SectorSummary = {
  sector: string;
  holdings: number;
  investment: number;
  presentValue: number;
  gainLoss: number;
  gainLossPct: number;
  portfolioWeight: number;
};

export type PortfolioTotals = {
  holdings: number;
  investment: number;
  presentValue: number;
  gainLoss: number;
  gainLossPct: number;
  liveQuotes: number;
  fallbackQuotes: number;
};

export type PortfolioSnapshot = {
  asOf: string;
  nextRefreshSeconds: number;
  totals: PortfolioTotals;
  sectors: SectorSummary[];
  holdings: Holding[];
  sold: {
    count: number;
    realizedGainLoss: number;
  };
  notices: string[];
};
