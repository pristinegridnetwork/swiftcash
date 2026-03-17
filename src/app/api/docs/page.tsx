"use client";
import Link from "next/link";
import { useState } from "react";

const ENDPOINTS = [
  {
    method: "POST", path: "/api/v1/auth", auth: false,
    summary: "Get API token",
    description: "Exchange your API key for a JWT bearer token. Tokens expire after 24 hours.",
    request: `{
  "apiKey": "sk_live_swiftcash_demo_001"
}`,
    response: `{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiJ9...",
    "tokenType": "Bearer",
    "expiresIn": 86400,
    "scope": ["rates", "wallets", "transactions", "invoices", "kyc"]
  }
}`,
    params: [{ name:"apiKey", type:"string", required:true, desc:"Your SwiftCash API key" }],
  },
  {
    method: "GET", path: "/api/v1/rates", auth: false,
    summary: "Get live exchange rates",
    description: "Returns current platform buy/sell rates with live market data from CoinGecko. Public endpoint — no auth required.",
    request: null,
    response: `{
  "success": true,
  "data": [
    {
      "asset": "BTC",
      "marketRate": 97650,
      "buyRate": 96753.35,
      "sellRate": 97748.78,
      "spreadPct": 0.9,
      "fiatCurrency": "NGN",
      "fiatBuyRate": 156939432.9,
      "source": "CoinGecko (live)",
      "lastUpdated": "2025-01-15T10:30:00Z"
    }
  ],
  "meta": {
    "fiatRates": { "NGN": 1620, "GHS": 15.8, "USD": 1 },
    "platformFee": "0.8–1.2%"
  }
}`,
    params: [
      { name:"asset", type:"string", required:false, desc:"Filter by asset: BTC, ETH, USDT" },
      { name:"fiat",  type:"string", required:false, desc:"Fiat currency for conversion: NGN, GHS, USD (default)" },
    ],
  },
  {
    method: "GET", path: "/api/v1/transactions", auth: true,
    summary: "Get transaction history",
    description: "Returns paginated transaction history for the authenticated user.",
    request: null,
    response: `{
  "success": true,
  "data": [
    {
      "id": "tx_9f2a1b3c",
      "type": "sell",
      "asset": "BTC",
      "amount": 0.005,
      "fiatAmount": 480000,
      "fiatCurrency": "NGN",
      "rate": 97200,
      "platformFee": 0.00005,
      "networkFee": 0.000015,
      "status": "confirmed",
      "txHash": "0x1a2b3c4d5e6f",
      "createdAt": "2025-01-12T08:00:00Z"
    }
  ],
  "meta": { "total": 1, "limit": 20, "offset": 0 }
}`,
    params: [
      { name:"limit",  type:"integer", required:false, desc:"Results per page (max 100, default 20)" },
      { name:"offset", type:"integer", required:false, desc:"Pagination offset" },
      { name:"type",   type:"string",  required:false, desc:"Filter: sell, buy, bill, invoice, withdrawal" },
    ],
  },
  {
    method: "POST", path: "/api/v1/invoices/create", auth: true,
    summary: "Create payment invoice",
    description: "Create a crypto payment invoice with shareable link. Supports BTC, ETH, USDT.",
    request: `{
  "asset": "USDT",
  "amount": 150,
  "description": "Payment for design services",
  "expiresIn": "24h"
}`,
    response: `{
  "success": true,
  "data": {
    "id": "inv_abc123",
    "asset": "USDT",
    "amount": 150,
    "description": "Payment for design services",
    "status": "pending",
    "shareLink": "https://swiftcash.io/invoice/inv_abc123",
    "depositAddress": "TSwiftCashXXXXXXXXXXXXXXXX",
    "network": "TRC-20",
    "expiresAt": "2025-01-16T10:30:00Z",
    "createdAt": "2025-01-15T10:30:00Z"
  }
}`,
    params: [
      { name:"asset",       type:"string",  required:true,  desc:"Crypto asset: BTC, ETH, USDT" },
      { name:"amount",      type:"number",  required:true,  desc:"Invoice amount in the specified asset" },
      { name:"description", type:"string",  required:true,  desc:"Invoice description (max 200 chars)" },
      { name:"expiresIn",   type:"string",  required:false, desc:"Expiry: 1h, 6h, 24h, 72h (default 24h)" },
    ],
  },
  {
    method: "GET", path: "/api/v1/kyc/status", auth: true,
    summary: "Get KYC verification status",
    description: "Returns KYC status and document submission status for the authenticated user.",
    request: null,
    response: `{
  "success": true,
  "data": {
    "status": "verified",
    "documents": [
      { "type": "id",     "status": "approved", "submittedAt": "2025-01-10T08:00:00Z" },
      { "type": "selfie", "status": "approved", "submittedAt": "2025-01-10T08:01:00Z" },
      { "type": "proof",  "status": "approved", "submittedAt": "2025-01-10T08:02:00Z" }
    ],
    "tradingLimit": { "daily": 100000, "currency": "USD" }
  }
}`,
    params: [],
  },
  {
    method: "GET", path: "/api/v1/wallets/generate", auth: true,
    summary: "Generate deposit address",
    description: "Generate or retrieve a deposit address for a specific asset and network.",
    request: null,
    response: `{
  "success": true,
  "data": {
    "asset": "USDT",
    "network": "TRC-20",
    "address": "TSwiftCashXXXXXXXXXXXXXXXX",
    "minDeposit": "5 USDT",
    "confirmationsRequired": 20,
    "estimatedNetworkFee": "1-2 TRX (~$0.10)"
  }
}`,
    params: [
      { name:"asset",   type:"string", required:true, desc:"Asset: BTC, ETH, USDT" },
      { name:"network", type:"string", required:false, desc:"Network: bitcoin, erc20, trc20, bsc, sol" },
    ],
  },
];

const methodColors: Record<string,string> = { GET:"#10B981", POST:"#3B82F6", PUT:"#F59E0B", DELETE:"#EF4444" };

export default function ApiDocsPage() {
  const [openEndpoint, setOpenEndpoint] = useState<string | null>(ENDPOINTS[0].path);
  const [liveResult, setLiveResult] = useState("");
  const [fetching, setFetching] = useState(false);

  async function testRates() {
    setFetching(true); setLiveResult("");
    try {
      const r = await fetch("/api/v1/rates?fiat=NGN");
      const j = await r.json() as unknown;
      setLiveResult(JSON.stringify(j, null, 2));
    } catch (e) {
      setLiveResult(String(e));
    }
    setFetching(false);
  }

  return (
    <div style={{ minHeight:"100vh",background:"var(--color-bg)" }}>
      {/* Header */}
      <header style={{ background:"linear-gradient(135deg,#0F172A,#065F46)",padding:"3rem 0 2rem" }}>
        <div className="sc-container">
          <div style={{ display:"flex",alignItems:"center",gap:".75rem",marginBottom:"1.5rem" }}>
            <Link href="/" style={{ display:"flex",alignItems:"center",gap:".6rem",textDecoration:"none" }}>
              <div className="sc-logo-mark">S</div>
              <span className="sc-logo-text" style={{ color:"white" }}>Swift<span>Cash</span></span>
            </Link>
          </div>
          <h1 style={{ fontSize:"clamp(1.8rem,4vw,2.5rem)",fontWeight:800,color:"white",marginBottom:".75rem" }}>
            API Documentation
          </h1>
          <p style={{ color:"rgba(255,255,255,.75)",fontSize:"1.05rem",maxWidth:560,lineHeight:1.7 }}>
            Integrate SwiftCash rates, invoicing, wallets, and transactions into your application with our REST API.
          </p>
          <div style={{ display:"flex",gap:"1rem",marginTop:"1.5rem",flexWrap:"wrap" }}>
            <div style={{ background:"rgba(255,255,255,.1)",border:"1px solid rgba(255,255,255,.2)",borderRadius:20,padding:".4rem 1rem",fontSize:".82rem",color:"rgba(255,255,255,.85)" }}>
              🔑 Base URL: <code style={{ color:"#6EE7B7" }}>https://swiftcash.io/api/v1</code>
            </div>
            <div style={{ background:"rgba(255,255,255,.1)",border:"1px solid rgba(255,255,255,.2)",borderRadius:20,padding:".4rem 1rem",fontSize:".82rem",color:"rgba(255,255,255,.85)" }}>
              🔒 JWT Bearer authentication
            </div>
            <div style={{ background:"rgba(255,255,255,.1)",border:"1px solid rgba(255,255,255,.2)",borderRadius:20,padding:".4rem 1rem",fontSize:".82rem",color:"rgba(255,255,255,.85)" }}>
              ⚡ 60 req/min rate limit
            </div>
          </div>
        </div>
      </header>

      <div className="sc-container" style={{ padding:"2rem 1.5rem" }}>
        <div style={{ display:"grid",gridTemplateColumns:"260px 1fr",gap:"2rem",alignItems:"start" }}>
          {/* Sidebar nav */}
          <div style={{ position:"sticky",top:"2rem" }}>
            <div className="sc-card sc-card-p">
              <div style={{ fontWeight:700,marginBottom:".75rem",fontSize:".85rem",textTransform:"uppercase",letterSpacing:".06em",color:"var(--color-text-muted)" }}>Endpoints</div>
              {ENDPOINTS.map(ep => (
                <button key={ep.path} onClick={() => setOpenEndpoint(ep.path === openEndpoint ? null : ep.path)}
                  style={{ display:"flex",alignItems:"center",gap:".6rem",width:"100%",padding:".55rem .75rem",borderRadius:8,border:"none",cursor:"pointer",background:openEndpoint===ep.path?"var(--color-primary-xlight)":"transparent",textAlign:"left",marginBottom:".2rem",transition:"background .2s",fontFamily:"inherit" }}>
                  <span style={{ fontSize:".68rem",fontWeight:800,padding:".15rem .4rem",borderRadius:4,background:`${methodColors[ep.method]}20`,color:methodColors[ep.method],minWidth:36,textAlign:"center" }}>{ep.method}</span>
                  <code style={{ fontSize:".8rem",color:openEndpoint===ep.path?"var(--color-primary)":"var(--color-text-muted)" }}>{ep.path}</code>
                </button>
              ))}
            </div>

            {/* Demo API keys */}
            <div className="sc-card sc-card-p" style={{ marginTop:"1rem" }}>
              <div style={{ fontWeight:700,marginBottom:".75rem",fontSize:".85rem" }}>Demo API Keys</div>
              {[
                ["User Key",  "sk_live_swiftcash_demo_001"],
                ["Admin Key", "sk_live_swiftcash_admin_001"],
              ].map(([label,key]) => (
                <div key={key} style={{ marginBottom:".75rem" }}>
                  <div style={{ fontSize:".75rem",color:"var(--color-text-muted)",marginBottom:".2rem" }}>{label}</div>
                  <code style={{ fontSize:".72rem",wordBreak:"break-all",color:"var(--color-primary)" }}>{key}</code>
                </div>
              ))}
            </div>
          </div>

          {/* Endpoint details */}
          <div>
            {/* Quick test */}
            <div className="sc-card sc-card-p" style={{ marginBottom:"1.5rem",border:"1.5px solid var(--color-primary-light)" }}>
              <div style={{ display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:".75rem" }}>
                <h3 style={{ fontWeight:700 }}>Quick Test — Live Rates</h3>
                <button onClick={testRates} className="sc-btn sc-btn-primary sc-btn-sm" disabled={fetching}>
                  {fetching ? <><span className="sc-spinner" />Fetching…</> : "▶ Test /api/v1/rates"}
                </button>
              </div>
              {liveResult && (
                <pre style={{ background:"#0F172A",color:"#6EE7B7",padding:"1rem",borderRadius:8,fontSize:".78rem",overflow:"auto",maxHeight:300,margin:0 }}>
                  {liveResult}
                </pre>
              )}
              {!liveResult && <p style={{ color:"var(--color-text-muted)",fontSize:".875rem" }}>Click &quot;Test&quot; to make a live API call to /api/v1/rates</p>}
            </div>

            {/* Authentication guide */}
            <div className="sc-card sc-card-p" style={{ marginBottom:"1.5rem" }}>
              <h2 style={{ fontWeight:800,marginBottom:"1rem",fontSize:"1.15rem" }}>Authentication</h2>
              <p style={{ color:"var(--color-text-muted)",marginBottom:"1rem",lineHeight:1.7,fontSize:".875rem" }}>
                All protected endpoints require a JWT Bearer token. Get one by posting your API key to <code>/api/v1/auth</code>.
              </p>
              <pre style={{ background:"#0F172A",color:"#E2E8F0",padding:"1.25rem",borderRadius:10,fontSize:".8rem",overflow:"auto",margin:0 }}>
{`# Step 1: Get token
curl -X POST https://swiftcash.io/api/v1/auth \\
  -H "Content-Type: application/json" \\
  -d '{"apiKey":"sk_live_swiftcash_demo_001"}'

# Step 2: Use token
curl https://swiftcash.io/api/v1/transactions \\
  -H "Authorization: Bearer eyJhbGci..."`}
              </pre>
            </div>

            {/* Each endpoint */}
            {ENDPOINTS.map(ep => (
              <div key={ep.path} id={ep.path.replace(/\//g,"-")} className="sc-card sc-card-p" style={{ marginBottom:"1rem" }}>
                <div style={{ display:"flex",alignItems:"center",gap:".75rem",marginBottom:".75rem",cursor:"pointer" }} onClick={() => setOpenEndpoint(ep.path===openEndpoint?null:ep.path)}>
                  <span style={{ fontSize:".8rem",fontWeight:800,padding:".2rem .6rem",borderRadius:6,background:`${methodColors[ep.method]}20`,color:methodColors[ep.method],flexShrink:0 }}>{ep.method}</span>
                  <code style={{ fontWeight:700,fontSize:".95rem",color:"var(--color-primary)" }}>{ep.path}</code>
                  {!ep.auth && <span style={{ fontSize:".72rem",padding:".15rem .5rem",background:"var(--color-primary-xlight)",color:"var(--color-primary)",borderRadius:20,fontWeight:600 }}>Public</span>}
                  {ep.auth && <span style={{ fontSize:".72rem",padding:".15rem .5rem",background:"#DBEAFE",color:"#1E40AF",borderRadius:20,fontWeight:600 }}>🔑 Auth</span>}
                  <span style={{ marginLeft:"auto",color:"var(--color-text-muted)" }}>{openEndpoint===ep.path?"▲":"▼"}</span>
                </div>
                <p style={{ color:"var(--color-text-muted)",fontSize:".875rem",marginBottom:openEndpoint===ep.path?".75rem":0 }}>{ep.summary} — {ep.description}</p>

                {openEndpoint===ep.path && (
                  <div className="sc-fade-in">
                    {/* Parameters */}
                    {ep.params.length > 0 && (
                      <div style={{ marginBottom:"1rem" }}>
                        <h4 style={{ fontWeight:700,fontSize:".85rem",marginBottom:".5rem",textTransform:"uppercase",letterSpacing:".05em",color:"var(--color-text-muted)" }}>
                          {ep.method==="GET" ? "Query" : "Body"} Parameters
                        </h4>
                        <div style={{ border:"1px solid var(--color-border)",borderRadius:8,overflow:"hidden" }}>
                          {ep.params.map((p,i) => (
                            <div key={p.name} style={{ display:"grid",gridTemplateColumns:"140px 80px 60px 1fr",gap:".5rem",alignItems:"start",padding:".6rem 1rem",borderBottom:i<ep.params.length-1?"1px solid var(--color-border)":"none",fontSize:".82rem" }}>
                              <code style={{ color:"var(--color-primary)",fontWeight:600 }}>{p.name}</code>
                              <span style={{ color:"var(--color-text-muted)" }}>{p.type}</span>
                              <span style={{ color:p.required?"var(--color-danger)":"var(--color-text-xs)",fontSize:".75rem",fontWeight:600 }}>{p.required?"required":"optional"}</span>
                              <span style={{ color:"var(--color-text-muted)" }}>{p.desc}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div style={{ display:"grid",gridTemplateColumns:ep.request?"1fr 1fr":"1fr",gap:"1rem" }}>
                      {ep.request && (
                        <div>
                          <h4 style={{ fontWeight:700,fontSize:".82rem",marginBottom:".5rem",textTransform:"uppercase",letterSpacing:".05em",color:"var(--color-text-muted)" }}>Request Body</h4>
                          <pre style={{ background:"#0F172A",color:"#93C5FD",padding:"1rem",borderRadius:8,fontSize:".78rem",overflow:"auto",margin:0 }}>{ep.request}</pre>
                        </div>
                      )}
                      <div>
                        <h4 style={{ fontWeight:700,fontSize:".82rem",marginBottom:".5rem",textTransform:"uppercase",letterSpacing:".05em",color:"var(--color-text-muted)" }}>Response (200 OK)</h4>
                        <pre style={{ background:"#0F172A",color:"#6EE7B7",padding:"1rem",borderRadius:8,fontSize:".78rem",overflow:"auto",margin:0 }}>{ep.response}</pre>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}

            {/* Error codes */}
            <div className="sc-card sc-card-p">
              <h2 style={{ fontWeight:800,marginBottom:"1rem",fontSize:"1.15rem" }}>Error Codes</h2>
              <table style={{ width:"100%",borderCollapse:"collapse" }}>
                <thead><tr>
                  {["Code","Meaning","Example Response"].map(h => <th key={h} style={{ textAlign:"left",padding:".5rem .75rem",fontSize:".78rem",fontWeight:700,textTransform:"uppercase",color:"var(--color-text-muted)",borderBottom:"1px solid var(--color-border)" }}>{h}</th>)}
                </tr></thead>
                <tbody>
                  {[
                    ["400", "Bad Request",       '{"error": "Invalid request body"}'],
                    ["401", "Unauthorized",       '{"error": "Authorization required"}'],
                    ["403", "Forbidden",          '{"error": "Insufficient scope"}'],
                    ["404", "Not Found",          '{"error": "Resource not found"}'],
                    ["422", "Validation Error",    '{"error": "amount must be > 0"}'],
                    ["429", "Rate Limit Exceeded", '{"error": "Max 60 req/min"}'],
                    ["500", "Server Error",        '{"error": "Internal server error"}'],
                  ].map(([code,msg,ex]) => (
                    <tr key={code}><td style={{ padding:".55rem .75rem",borderBottom:"1px solid var(--color-border)" }}><code style={{ color:"var(--color-danger)",fontWeight:700 }}>{code}</code></td><td style={{ padding:".55rem .75rem",fontSize:".875rem",borderBottom:"1px solid var(--color-border)" }}>{msg}</td><td style={{ padding:".55rem .75rem",borderBottom:"1px solid var(--color-border)" }}><code style={{ fontSize:".75rem",color:"var(--color-text-muted)" }}>{ex}</code></td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
