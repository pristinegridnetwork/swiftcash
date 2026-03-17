"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { getCurrentUser, getUserWallets, getUserTransactions, FIAT_RATES, type Transaction, type Wallet } from "@/lib/store";

interface RateData { bitcoin: { usd: number }; ethereum: { usd: number } }

const ASSET_PRICES_FALLBACK: Record<string, number> = { BTC: 97200, ETH: 3720, USDT: 1, USD: 1, NGN: 1/FIAT_RATES.NGN, GHS: 1/FIAT_RATES.GHS };

export default function DashboardOverview() {
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [txs, setTxs] = useState<Transaction[]>([]);
  const [prices, setPrices] = useState(ASSET_PRICES_FALLBACK);
  const [userId, setUserId] = useState("");

  useEffect(() => {
    const u = getCurrentUser();
    if (!u) return;
    setUserId(u.id);
    setWallets(getUserWallets(u.id));
    setTxs(getUserTransactions(u.id).slice(0, 10));

    fetch("https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum&vs_currencies=usd")
      .then(r => r.json())
      .then((d: RateData) => setPrices({ ...ASSET_PRICES_FALLBACK, BTC: d.bitcoin?.usd ?? 97200, ETH: d.ethereum?.usd ?? 3720 }))
      .catch(() => {});
  }, []);

  // Group wallets by asset name
  const assetMap: Record<string, number> = {};
  wallets.forEach(w => { assetMap[w.asset] = (assetMap[w.asset] ?? 0) + w.balance; });

  const totalUsd = Object.entries(assetMap).reduce((s, [a, b]) => s + b * (prices[a] ?? 0), 0);

  const ASSET_META: Record<string, { icon: string; cls: string; symbol: string; fiat?: string }> = {
    BTC:  { icon: "₿", cls: "sc-ci-btc",  symbol: "BTC" },
    ETH:  { icon: "Ξ", cls: "sc-ci-eth",  symbol: "ETH" },
    USDT: { icon: "₮", cls: "sc-ci-usdt", symbol: "USDT" },
    USD:  { icon: "$", cls: "sc-ci-usd",  symbol: "USD",  fiat: "$" },
    NGN:  { icon: "₦", cls: "sc-ci-ngn",  symbol: "NGN",  fiat: "₦" },
    GHS:  { icon: "₵", cls: "sc-ci-ghs",  symbol: "GHS",  fiat: "₵" },
  };

  function formatBalance(asset: string, amount: number) {
    const meta = ASSET_META[asset];
    if (meta?.fiat) return `${meta.fiat}${amount.toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    return `${amount.toFixed(asset === "USDT" ? 2 : 6)} ${asset}`;
  }

  const txStatusBadge = (s: string) => {
    const map: Record<string, string> = { confirmed: "sc-badge-success", pending: "sc-badge-warning", failed: "sc-badge-danger", reversed: "sc-badge-gray" };
    return map[s] ?? "sc-badge-gray";
  };

  const txTypeIcon: Record<string, string> = { sell:"📉", buy:"📈", bill:"💳", invoice:"📄", withdrawal:"🏦", deposit:"💸" };

  return (
    <div>
      {/* Portfolio overview */}
      <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(200px,1fr))",gap:"1rem",marginBottom:"1.5rem" }}>
        <div className="sc-card sc-card-p" style={{ background:"linear-gradient(135deg,#065F46,#059669)",border:"none",color:"white",gridColumn:"span 2" }}>
          <div style={{ fontSize:".82rem",opacity:.85,marginBottom:".4rem" }}>Total Portfolio Value</div>
          <div style={{ fontSize:"2rem",fontWeight:800 }}>${totalUsd.toLocaleString("en",{minimumFractionDigits:2,maximumFractionDigits:2})}</div>
          <div style={{ fontSize:".78rem",opacity:.75,marginTop:".25rem" }}>≈ ₦{(totalUsd*FIAT_RATES.NGN).toLocaleString("en",{maximumFractionDigits:0})}</div>
        </div>

        {[
          { label:"24h Trades",   value: txs.filter(t => (new Date().getTime())-new Date(t.createdAt).getTime()<86400000).length,         icon:"📊", unit:"", change:"↑ 2" },
          { label:"Pending Txns", value: txs.filter(t => t.status==="pending").length,                                          icon:"⏳", unit:"",change:"" },
          { label:"NGN Balance",  value: `₦${(assetMap["NGN"]??0).toLocaleString("en",{maximumFractionDigits:0})}`,            icon:"₦",  unit:"", change:"" },
        ].map(s => (
          <div key={s.label} className="sc-stat">
            <div className="sc-stat-icon">{s.icon}</div>
            <div className="sc-stat-val">{s.value}</div>
            <div className="sc-stat-label">{s.label}</div>
            {s.change && <div className="sc-stat-change sc-stat-up">{s.change} today</div>}
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="sc-card sc-card-p" style={{ marginBottom:"1.5rem" }}>
        <h3 style={{ fontWeight:700,marginBottom:".75rem",fontSize:".95rem" }}>Quick Actions</h3>
        <div style={{ display:"flex",gap:".75rem",flexWrap:"wrap" }}>
          {[
            { label:"Sell Crypto",  href:"/dashboard/convert?tab=sell",    icon:"📉", style:{ background:"var(--color-primary)",color:"white" } },
            { label:"Buy Crypto",   href:"/dashboard/convert?tab=buy",     icon:"📈", style:{ background:"#3B82F6",color:"white" } },
            { label:"Create Invoice",href:"/dashboard/invoices?new=1",     icon:"📄", style:{ background:"#8B5CF6",color:"white" } },
            { label:"Pay Bills",    href:"/dashboard/bills",               icon:"💳", style:{ background:"#F59E0B",color:"white" } },
            { label:"View Wallets", href:"/dashboard/wallets",             icon:"💰", style:{} },
            { label:"Support",      href:"/dashboard/support",             icon:"🎫", style:{} },
          ].map(a => (
            <Link key={a.label} href={a.href}
              className={`sc-btn${!a.style.background?" sc-btn-ghost":""}`}
              style={a.style}>
              {a.icon} {a.label}
            </Link>
          ))}
        </div>
      </div>

      <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:"1.5rem" }}>
        {/* Wallet Balances */}
        <div className="sc-card sc-card-p">
          <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"1rem" }}>
            <h3 style={{ fontWeight:700,fontSize:".95rem" }}>Asset Balances</h3>
            <Link href="/dashboard/wallets" className="sc-btn sc-btn-ghost sc-btn-sm">View All</Link>
          </div>
          {Object.entries(assetMap).map(([asset, balance]) => {
            const meta = ASSET_META[asset];
            const usdVal = balance * (prices[asset] ?? 0);
            return (
              <div key={asset} style={{ display:"flex",alignItems:"center",justifyContent:"space-between",padding:".6rem 0",borderBottom:"1px solid var(--color-border)" }}>
                <div style={{ display:"flex",alignItems:"center",gap:".75rem" }}>
                  <span className={`sc-ci ${meta?.cls}`}>{meta?.icon}</span>
                  <div>
                    <div style={{ fontWeight:600,fontSize:".875rem" }}>{meta?.symbol ?? asset}</div>
                    <div style={{ fontSize:".75rem",color:"var(--color-text-muted)" }}>{asset}</div>
                  </div>
                </div>
                <div style={{ textAlign:"right" }}>
                  <div style={{ fontWeight:600,fontSize:".875rem" }}>{formatBalance(asset, balance)}</div>
                  {!meta?.fiat && <div style={{ fontSize:".75rem",color:"var(--color-text-muted)" }}>${usdVal.toFixed(2)}</div>}
                </div>
              </div>
            );
          })}
        </div>

        {/* Recent Transactions */}
        <div className="sc-card sc-card-p">
          <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"1rem" }}>
            <h3 style={{ fontWeight:700,fontSize:".95rem" }}>Recent Transactions</h3>
            <span style={{ fontSize:".8rem",color:"var(--color-text-muted)" }}>Last {txs.length}</span>
          </div>
          {txs.length === 0 ? (
            <div style={{ textAlign:"center",padding:"2rem",color:"var(--color-text-muted)",fontSize:".875rem" }}>No transactions yet</div>
          ) : (
            txs.slice(0,7).map(tx => (
              <div key={tx.id} style={{ display:"flex",alignItems:"flex-start",justifyContent:"space-between",padding:".6rem 0",borderBottom:"1px solid var(--color-border)" }}>
                <div style={{ display:"flex",alignItems:"center",gap:".6rem" }}>
                  <span style={{ fontSize:"1.2rem" }}>{txTypeIcon[tx.type] ?? "💸"}</span>
                  <div>
                    <div style={{ fontWeight:500,fontSize:".82rem",lineHeight:1.3 }}>{tx.description}</div>
                    <div style={{ fontSize:".72rem",color:"var(--color-text-muted)" }}>{new Date(tx.createdAt).toLocaleDateString()}</div>
                  </div>
                </div>
                <div style={{ textAlign:"right",flexShrink:0 }}>
                  <span className={`sc-badge ${txStatusBadge(tx.status)}`} style={{ fontSize:".7rem" }}>{tx.status}</span>
                  <div style={{ fontSize:".78rem",marginTop:".2rem",fontWeight:600 }}>{tx.amount} {tx.asset}</div>
                </div>
              </div>
            ))
          )}
          <Link href="/dashboard/convert" className="sc-btn sc-btn-ghost sc-btn-sm sc-btn-full" style={{ marginTop:"1rem" }}>New Transaction</Link>
        </div>
      </div>

      {/* KYC Banner */}
      {userId && (() => { const u = getCurrentUser(); return u?.kycStatus !== "verified"; })() && (
        <div className="sc-alert sc-alert-warning" style={{ marginTop:"1.5rem" }}>
          ⚠️ <div>
            <strong>KYC Verification Required</strong>
            <p style={{ fontSize:".82rem",marginTop:".2rem" }}>To unlock higher trading limits and withdrawals, please complete your identity verification.</p>
            <Link href="/dashboard/profile" className="sc-btn sc-btn-sm sc-btn-primary" style={{ marginTop:".5rem" }}>Complete KYC →</Link>
          </div>
        </div>
      )}
    </div>
  );
}
