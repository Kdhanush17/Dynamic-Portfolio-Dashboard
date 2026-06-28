"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Holding, PortfolioSnapshot, SectorSummary } from "@/lib/types";

type SortKey =
  | "name"
  | "sector"
  | "investment"
  | "presentValue"
  | "gainLoss"
  | "gainLossPct"
  | "portfolioWeight"
  | "peRatio";

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const number = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 2,
});

const percent = new Intl.NumberFormat("en-IN", {
  style: "percent",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const compactCurrency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  notation: "compact",
  maximumFractionDigits: 2,
});

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "medium",
  }).format(new Date(value));
}

function toneClass(value: number) {
  if (value > 0) return "text-emerald-700";
  if (value < 0) return "text-rose-700";
  return "text-slate-700";
}

function pillTone(value: number) {
  if (value > 0) return "border-emerald-200 bg-emerald-50 text-emerald-800";
  if (value < 0) return "border-rose-200 bg-rose-50 text-rose-800";
  return "border-slate-200 bg-slate-50 text-slate-700";
}

function Kpi({
  label,
  value,
  detail,
  tone,
}: {
  label: string;
  value: string;
  detail: string;
  tone?: string;
}) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-normal text-slate-500">
        {label}
      </p>
      <p className={`mt-2 text-2xl font-semibold ${tone ?? "text-slate-950"}`}>
        {value}
      </p>
      <p className="mt-1 text-sm text-slate-500">{detail}</p>
    </div>
  );
}

function SectorRows({ sectors }: { sectors: SectorSummary[] }) {
  const maxValue = Math.max(...sectors.map((sector) => sector.presentValue), 1);

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-950">
            Sector Summary
          </h2>
          <p className="text-sm text-slate-500">
            Grouped totals from the active holdings in the Excel sheet.
          </p>
        </div>
      </div>

      <div className="mt-4 space-y-3">
        {sectors.map((sector) => (
          <div key={sector.sector} className="grid gap-2 md:grid-cols-[150px_1fr_150px] md:items-center">
            <div>
              <p className="text-sm font-medium text-slate-900">
                {sector.sector}
              </p>
              <p className="text-xs text-slate-500">
                {sector.holdings} holdings | {percent.format(sector.portfolioWeight)}
              </p>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-cyan-600"
                style={{ width: `${(sector.presentValue / maxValue) * 100}%` }}
              />
            </div>
            <div className="text-left md:text-right">
              <p className="text-sm font-semibold text-slate-950">
                {compactCurrency.format(sector.presentValue)}
              </p>
              <p className={`text-xs ${toneClass(sector.gainLoss)}`}>
                {currency.format(sector.gainLoss)} ({percent.format(sector.gainLossPct)})
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function HoldingTable({ holdings }: { holdings: Holding[] }) {
  const [query, setQuery] = useState("");
  const [sector, setSector] = useState("All");
  const [sortKey, setSortKey] = useState<SortKey>("gainLoss");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  const sectors = useMemo(
    () => ["All", ...Array.from(new Set(holdings.map((item) => item.sector)))],
    [holdings],
  );

  const filteredHoldings = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const filtered = holdings.filter((holding) => {
      const matchesSector = sector === "All" || holding.sector === sector;
      const matchesQuery =
        normalizedQuery.length === 0 ||
        holding.name.toLowerCase().includes(normalizedQuery) ||
        holding.exchangeCode.toLowerCase().includes(normalizedQuery) ||
        holding.yahooSymbol.toLowerCase().includes(normalizedQuery);

      return matchesSector && matchesQuery;
    });

    return [...filtered].sort((a, b) => {
      const left = a[sortKey];
      const right = b[sortKey];
      const modifier = sortDirection === "asc" ? 1 : -1;

      if (typeof left === "string" && typeof right === "string") {
        return left.localeCompare(right) * modifier;
      }

      return ((left ?? 0) as number) > ((right ?? 0) as number)
        ? modifier
        : -modifier;
    });
  }, [holdings, query, sector, sortDirection, sortKey]);

  const changeSort = (key: SortKey) => {
    if (key === sortKey) {
      setSortDirection((current) => (current === "asc" ? "desc" : "asc"));
      return;
    }

    setSortKey(key);
    setSortDirection("desc");
  };

  const header = (label: string, key: SortKey, align = "text-left") => (
    <th className={`px-3 py-3 ${align}`}>
      <button
        type="button"
        onClick={() => changeSort(key)}
        className="text-xs font-semibold uppercase tracking-normal text-slate-500 hover:text-slate-950"
      >
        {label}
        {sortKey === key ? (sortDirection === "asc" ? " +" : " -") : ""}
      </button>
    </th>
  );

  return (
    <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col gap-3 border-b border-slate-200 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-950">
            Holdings
          </h2>
          <p className="text-sm text-slate-500">
            {filteredHoldings.length} of {holdings.length} active positions
          </p>
        </div>
        <div className="grid gap-2 sm:grid-cols-[minmax(220px,1fr)_180px]">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search stock, code, or symbol"
            className="h-10 rounded-md border border-slate-300 px-3 text-sm text-slate-900 outline-none transition focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100"
          />
          <select
            value={sector}
            onChange={(event) => setSector(event.target.value)}
            className="h-10 rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100"
          >
            {sectors.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-[1180px] w-full border-separate border-spacing-0 text-sm">
          <thead className="bg-slate-50">
            <tr>
              {header("Stock", "name")}
              {header("Sector", "sector")}
              <th className="px-3 py-3 text-left text-xs font-semibold uppercase tracking-normal text-slate-500">
                Code
              </th>
              {header("Qty", "investment", "text-right")}
              {header("Purchase", "investment", "text-right")}
              {header("CMP", "presentValue", "text-right")}
              {header("Investment", "investment", "text-right")}
              {header("Present Value", "presentValue", "text-right")}
              {header("Gain/Loss", "gainLoss", "text-right")}
              {header("Portfolio", "portfolioWeight", "text-right")}
              {header("P/E", "peRatio", "text-right")}
              <th className="px-3 py-3 text-right text-xs font-semibold uppercase tracking-normal text-slate-500">
                EPS
              </th>
              <th className="px-3 py-3 text-right text-xs font-semibold uppercase tracking-normal text-slate-500">
                Source
              </th>
            </tr>
          </thead>
          <tbody>
            {filteredHoldings.map((holding) => (
              <tr key={holding.id} className="border-t border-slate-100 hover:bg-slate-50">
                <td className="border-t border-slate-100 px-3 py-3 font-medium text-slate-950">
                  {holding.name}
                  <div className="text-xs font-normal text-slate-500">
                    {holding.yahooSymbol}
                  </div>
                </td>
                <td className="border-t border-slate-100 px-3 py-3 text-slate-600">
                  {holding.sector}
                </td>
                <td className="border-t border-slate-100 px-3 py-3 font-mono text-xs text-slate-600">
                  {holding.exchangeCode}
                </td>
                <td className="border-t border-slate-100 px-3 py-3 text-right text-slate-700">
                  {holding.quantity}
                </td>
                <td className="border-t border-slate-100 px-3 py-3 text-right text-slate-700">
                  {currency.format(holding.purchasePrice)}
                </td>
                <td className="border-t border-slate-100 px-3 py-3 text-right font-medium text-slate-950">
                  {currency.format(holding.cmp)}
                </td>
                <td className="border-t border-slate-100 px-3 py-3 text-right text-slate-700">
                  {currency.format(holding.investment)}
                </td>
                <td className="border-t border-slate-100 px-3 py-3 text-right text-slate-950">
                  {currency.format(holding.presentValue)}
                </td>
                <td className={`border-t border-slate-100 px-3 py-3 text-right font-semibold ${toneClass(holding.gainLoss)}`}>
                  {currency.format(holding.gainLoss)}
                  <div className="text-xs">
                    {percent.format(holding.gainLossPct)}
                  </div>
                </td>
                <td className="border-t border-slate-100 px-3 py-3 text-right text-slate-700">
                  {percent.format(holding.portfolioWeight)}
                </td>
                <td className="border-t border-slate-100 px-3 py-3 text-right text-slate-700">
                  {holding.peRatio === null ? "NA" : number.format(holding.peRatio)}
                </td>
                <td className="border-t border-slate-100 px-3 py-3 text-right text-slate-700">
                  {holding.latestEarnings === null
                    ? "NA"
                    : number.format(holding.latestEarnings)}
                </td>
                <td className="border-t border-slate-100 px-3 py-3 text-right">
                  <span className={`rounded-full border px-2 py-1 text-xs font-medium ${
                    holding.quoteSource === "live"
                      ? "border-cyan-200 bg-cyan-50 text-cyan-800"
                      : "border-amber-200 bg-amber-50 text-amber-800"
                  }`}>
                    {holding.quoteSource}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function Home() {
  const [snapshot, setSnapshot] = useState<PortfolioSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchPortfolio = useCallback(async () => {
    try {
      const response = await fetch("/api/portfolio", { cache: "no-store" });
      if (!response.ok) {
        throw new Error(`Portfolio API returned ${response.status}`);
      }
      const data = (await response.json()) as PortfolioSnapshot;
      setSnapshot(data);
      setError(null);
    } catch (fetchError) {
      setError(
        fetchError instanceof Error
          ? fetchError.message
          : "Unable to refresh dashboard",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const initialFetch = window.setTimeout(() => {
      void fetchPortfolio();
    }, 0);
    const interval = window.setInterval(fetchPortfolio, 15_000);
    return () => {
      window.clearTimeout(initialFetch);
      window.clearInterval(interval);
    };
  }, [fetchPortfolio]);

  if (loading && !snapshot) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100 px-6 text-slate-700">
        Loading portfolio dashboard...
      </main>
    );
  }

  if (!snapshot) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100 px-6">
        <div className="rounded-lg border border-rose-200 bg-white p-6 text-rose-700 shadow-sm">
          {error ?? "Portfolio data is unavailable."}
        </div>
      </main>
    );
  }

  const gainTone = toneClass(snapshot.totals.gainLoss);
  const gainPill = pillTone(snapshot.totals.gainLoss);

  return (
    <main className="min-h-screen bg-slate-100 text-slate-950">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 px-4 py-5 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-4 border-b border-slate-300 pb-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-normal text-cyan-700">
              Octa Byte AI Case Study
            </p>
            <h1 className="mt-1 text-3xl font-semibold tracking-normal text-slate-950">
              Dynamic Portfolio Dashboard
            </h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
              Active holdings from the Excel workbook, refreshed every 15 seconds
              through a Node-backed API with cached live quotes and deterministic
              fallbacks.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full border px-3 py-2 text-sm font-medium ${gainPill}`}>
              Net {currency.format(snapshot.totals.gainLoss)} ({percent.format(snapshot.totals.gainLossPct)})
            </span>
            <button
              type="button"
              onClick={fetchPortfolio}
              className="h-10 rounded-md bg-slate-950 px-4 text-sm font-semibold text-white transition hover:bg-cyan-800"
            >
              Refresh
            </button>
          </div>
        </header>

        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Kpi
            label="Investment"
            value={currency.format(snapshot.totals.investment)}
            detail={`${snapshot.totals.holdings} active holdings`}
          />
          <Kpi
            label="Present Value"
            value={currency.format(snapshot.totals.presentValue)}
            detail={`Updated ${formatDate(snapshot.asOf)}`}
          />
          <Kpi
            label="Gain / Loss"
            value={currency.format(snapshot.totals.gainLoss)}
            detail={percent.format(snapshot.totals.gainLossPct)}
            tone={gainTone}
          />
          <Kpi
            label="Quote Health"
            value={`${snapshot.totals.liveQuotes}/${snapshot.totals.holdings}`}
            detail={`${snapshot.totals.fallbackQuotes} using workbook fallback`}
          />
        </section>

        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
          <HoldingTable holdings={snapshot.holdings} />

          <aside className="flex flex-col gap-5">
            <SectorRows sectors={snapshot.sectors} />

            <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
              <h2 className="text-base font-semibold text-slate-950">
                Data Strategy
              </h2>
              <div className="mt-3 space-y-3 text-sm leading-6 text-slate-600">
                {snapshot.notices.map((notice) => (
                  <p key={notice}>{notice}</p>
                ))}
                <p>
                  Sold history is tracked separately: {snapshot.sold.count} closed
                  positions with {currency.format(snapshot.sold.realizedGainLoss)} realized
                  gain/loss.
                </p>
                {error ? (
                  <p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-rose-700">
                    {error}
                  </p>
                ) : null}
              </div>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}
