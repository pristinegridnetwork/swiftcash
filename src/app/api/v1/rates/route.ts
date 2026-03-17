import { NextRequest, NextResponse } from "next/server";

// ── SwiftCash Public API v1 – /api/v1/rates ──
// Returns current platform rates for all supported assets.
// Rate-limited: 60 req/min per IP (simulated via simple counter).
// JWT auth optional (public endpoint).

const RATES = [
  { asset:"BTC",  buyRate:97200,  sellRate:98100,  spread:0.9,  marketRate:97650,  currency:"USD" },
  { asset:"ETH",  buyRate:3720,   sellRate:3760,   spread:1.1,  marketRate:3740,   currency:"USD" },
  { asset:"USDT", buyRate:0.998,  sellRate:1.001,  spread:0.3,  marketRate:1.000,  currency:"USD" },
];

const FIAT_RATES: Record<string,number> = { NGN:1620, GHS:15.8, USD:1 };

// Simple in-memory rate limiter (per-process, not distributed)
const requestCounts = new Map<string, { count: number; windowStart: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = requestCounts.get(ip);
  if (!entry || now - entry.windowStart > 60000) {
    requestCounts.set(ip, { count: 1, windowStart: now });
    return true;
  }
  if (entry.count >= 60) return false;
  entry.count++;
  return true;
}

export async function GET(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") ?? "127.0.0.1";

  // Rate limiting
  if (!checkRateLimit(ip)) {
    return NextResponse.json({ error: "Rate limit exceeded. Max 60 requests/minute." }, { status: 429 });
  }

  const { searchParams } = new URL(req.url);
  const asset = searchParams.get("asset")?.toUpperCase();
  const fiat  = searchParams.get("fiat")?.toUpperCase() ?? "USD";
  const multiplier = FIAT_RATES[fiat] ?? 1;

  // Optionally fetch fresh rates from CoinGecko as a proxy (CORS bypass)
  let liveMarket: Record<string,number> = {};
  try {
    const cgRes = await fetch(
      "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,tether&vs_currencies=usd",
      { next: { revalidate: 60 } }
    );
    if (cgRes.ok) {
      const cgData = await cgRes.json() as { bitcoin:{usd:number}; ethereum:{usd:number}; tether:{usd:number} };
      liveMarket = { BTC: cgData.bitcoin.usd, ETH: cgData.ethereum.usd, USDT: cgData.tether.usd };
    }
  } catch { /* use fallback */ }

  const responseRates = (asset ? RATES.filter(r => r.asset === asset) : RATES).map(r => {
    const mkt = liveMarket[r.asset] ?? r.marketRate;
    const spread = r.spread / 100;
    return {
      asset:       r.asset,
      marketRate:  mkt,
      buyRate:     parseFloat((mkt * (1 - spread)).toFixed(r.asset === "USDT" ? 5 : 2)),
      sellRate:    parseFloat((mkt * (1 + spread * 0.1)).toFixed(r.asset === "USDT" ? 5 : 2)),
      spreadPct:   r.spread,
      fiatCurrency: fiat,
      fiatBuyRate:  parseFloat(((mkt * (1 - spread)) * multiplier).toFixed(2)),
      fiatSellRate: parseFloat(((mkt * (1 + spread * 0.1)) * multiplier).toFixed(2)),
      source:      Object.keys(liveMarket).length ? "CoinGecko (live)" : "SwiftCash (cached)",
      lastUpdated: new Date().toISOString(),
    };
  });

  return NextResponse.json({
    success: true,
    data: responseRates,
    meta: {
      fiatRates: FIAT_RATES,
      platformFee: "0.8–1.2%",
      lastUpdated: new Date().toISOString(),
    },
  }, {
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=60",
    },
  });
}

export async function OPTIONS() {
  return new NextResponse(null, {
    headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, OPTIONS" },
  });
}
