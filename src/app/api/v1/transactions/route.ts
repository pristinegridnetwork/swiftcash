import { NextRequest, NextResponse } from "next/server";

// ── SwiftCash API v1 – /api/v1/transactions ──
// Returns transaction history for authenticated user.
// Requires: Authorization: Bearer <jwt>
// GET /api/v1/transactions?limit=20&offset=0&type=sell|buy|bill|invoice

// Since we use localStorage (client-side) in this demo, this endpoint
// returns sample structured data for API documentation purposes.
// In production: query MySQL via PDO.

const SAMPLE_TXS = [
  {
    id: "tx_9f2a1b3c",
    type: "sell",
    asset: "BTC",
    amount: 0.005,
    fiatAmount: 480000,
    fiatCurrency: "NGN",
    rate: 97200,
    platformFee: 0.00005,
    networkFee: 0.000015,
    totalFee: 0.000065,
    status: "confirmed",
    description: "Sold 0.005 BTC → NGN",
    txHash: "0x1a2b3c4d5e6f",
    createdAt: new Date(Date.now() - 3 * 86400000).toISOString(),
    confirmedAt: new Date(Date.now() - 3 * 86400000).toISOString(),
  },
  {
    id: "tx_4d5e6f7a",
    type: "buy",
    asset: "ETH",
    amount: 0.2,
    fiatAmount: 748,
    fiatCurrency: "USD",
    rate: 3740,
    platformFee: 7.48,
    networkFee: 0.7,
    totalFee: 8.18,
    status: "confirmed",
    description: "Bought 0.2 ETH with USD",
    txHash: "0x7b8c9d0e1f",
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    confirmedAt: new Date(Date.now() - 86400000).toISOString(),
  },
];

export async function GET(req: NextRequest) {
  // In a real implementation, verify JWT and query DB
  const auth = req.headers.get("authorization");
  if (!auth?.startsWith("Bearer ")) {
    return NextResponse.json({ error: "Authorization required. Provide: Authorization: Bearer <token>" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const limit  = Math.min(parseInt(searchParams.get("limit") ?? "20"), 100);
  const offset = parseInt(searchParams.get("offset") ?? "0");
  const type   = searchParams.get("type");

  let data = SAMPLE_TXS;
  if (type) data = data.filter(tx => tx.type === type);

  return NextResponse.json({
    success: true,
    data: data.slice(offset, offset + limit),
    meta: {
      total: data.length,
      limit,
      offset,
      note: "Demo data — connect to MySQL for live transactions",
    },
  }, {
    headers: { "Access-Control-Allow-Origin": "*" },
  });
}

export async function OPTIONS() {
  return new NextResponse(null, {
    headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, OPTIONS", "Access-Control-Allow-Headers": "Authorization" },
  });
}
