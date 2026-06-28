import { NextResponse } from "next/server";
import { buildPortfolioSnapshot } from "@/lib/portfolio";

export async function GET() {
  const snapshot = await buildPortfolioSnapshot();

  return NextResponse.json(
    {
      asOf: snapshot.asOf,
      nextRefreshSeconds: snapshot.nextRefreshSeconds,
      quotes: snapshot.holdings.map((holding) => ({
        id: holding.id,
        name: holding.name,
        yahooSymbol: holding.yahooSymbol,
        googleSymbol: holding.googleSymbol,
        cmp: holding.cmp,
        peRatio: holding.peRatio,
        latestEarnings: holding.latestEarnings,
        quoteSource: holding.quoteSource,
        fundamentalsSource: holding.fundamentalsSource,
      })),
      notices: snapshot.notices,
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}
