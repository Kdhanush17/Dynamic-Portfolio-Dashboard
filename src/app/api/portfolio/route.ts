import { NextResponse } from "next/server";
import { buildPortfolioSnapshot } from "@/lib/portfolio";

export async function GET() {
  const snapshot = await buildPortfolioSnapshot();

  return NextResponse.json(snapshot, {
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
