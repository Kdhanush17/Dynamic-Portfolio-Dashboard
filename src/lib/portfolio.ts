import { getMarketData } from "@/lib/market-data";
import { portfolioSeeds, soldHoldingSeeds } from "@/lib/portfolio-data";
import type { Holding, PortfolioSnapshot, SectorSummary } from "@/lib/types";

const round = (value: number, decimals = 2) => {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
};

export async function buildPortfolioSnapshot(): Promise<PortfolioSnapshot> {
  const market = await getMarketData();
  const totalInvestment = portfolioSeeds.reduce(
    (sum, holding) => sum + holding.purchasePrice * holding.quantity,
    0,
  );

  const holdings: Holding[] = portfolioSeeds.map((seed) => {
    const marketPoint = market.data.get(seed.yahooSymbol);
    const hasLiveCmp = typeof marketPoint?.cmp === "number";
    const hasLiveFundamentals =
      typeof marketPoint?.peRatio === "number" ||
      typeof marketPoint?.latestEarnings === "number";
    const cmp = marketPoint?.cmp ?? seed.fallbackCmp;
    const peRatio = marketPoint?.peRatio ?? seed.fallbackPe;
    const latestEarnings =
      marketPoint?.latestEarnings ?? seed.fallbackLatestEarnings;
    const investment = seed.purchasePrice * seed.quantity;
    const presentValue = cmp * seed.quantity;
    const gainLoss = presentValue - investment;

    return {
      id: seed.id,
      sector: seed.sector,
      name: seed.name,
      purchasePrice: seed.purchasePrice,
      quantity: seed.quantity,
      investment: round(investment),
      portfolioWeight: round(investment / totalInvestment, 4),
      exchangeCode: seed.exchangeCode,
      yahooSymbol: seed.yahooSymbol,
      googleSymbol: seed.googleSymbol,
      cmp: round(cmp),
      presentValue: round(presentValue),
      gainLoss: round(gainLoss),
      gainLossPct: round(gainLoss / investment, 4),
      peRatio: peRatio === null ? null : round(peRatio, 2),
      latestEarnings:
        latestEarnings === null ? null : round(latestEarnings, 2),
      quoteSource: hasLiveCmp ? "live" : "fallback",
      fundamentalsSource: hasLiveFundamentals ? "live" : "fallback",
    };
  });

  const totalPresentValue = holdings.reduce(
    (sum, holding) => sum + holding.presentValue,
    0,
  );
  const totalGainLoss = totalPresentValue - totalInvestment;

  const sectorMap = new Map<string, SectorSummary>();
  for (const holding of holdings) {
    const current = sectorMap.get(holding.sector) ?? {
      sector: holding.sector,
      holdings: 0,
      investment: 0,
      presentValue: 0,
      gainLoss: 0,
      gainLossPct: 0,
      portfolioWeight: 0,
    };

    current.holdings += 1;
    current.investment += holding.investment;
    current.presentValue += holding.presentValue;
    current.gainLoss += holding.gainLoss;
    current.portfolioWeight += holding.portfolioWeight;
    sectorMap.set(holding.sector, current);
  }

  const sectors = Array.from(sectorMap.values()).map((sector) => ({
    ...sector,
    investment: round(sector.investment),
    presentValue: round(sector.presentValue),
    gainLoss: round(sector.gainLoss),
    gainLossPct: round(sector.gainLoss / sector.investment, 4),
    portfolioWeight: round(sector.portfolioWeight, 4),
  }));

  const fallbackQuotes = holdings.filter(
    (holding) => holding.quoteSource === "fallback",
  ).length;
  const realizedGainLoss = soldHoldingSeeds.reduce(
    (sum, holding) => sum + holding.gainLoss,
    0,
  );

  const notices = [
    "Yahoo Finance and Google Finance do not provide stable public APIs for this assignment; live requests are cached and workbook values are used as fallbacks.",
  ];

  if (market.error) {
    notices.push(`Live quote fetch failed: ${market.error}`);
  }

  return {
    asOf: market.fetchedAt,
    nextRefreshSeconds: 15,
    totals: {
      holdings: holdings.length,
      investment: round(totalInvestment),
      presentValue: round(totalPresentValue),
      gainLoss: round(totalGainLoss),
      gainLossPct: round(totalGainLoss / totalInvestment, 4),
      liveQuotes: holdings.length - fallbackQuotes,
      fallbackQuotes,
    },
    sectors,
    holdings,
    sold: {
      count: soldHoldingSeeds.length,
      realizedGainLoss: round(realizedGainLoss),
    },
    notices,
  };
}
