"use client";
import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { getCurrentUser, getRates, getWalletBalance, addTransaction, updateWalletBalance, FIAT_RATES, calculateFees } from "@/lib/store";

interface LiveRate { bitcoin:{usd:number;ngn:number}; ethereum:{usd:number;ngn:number}; tether:{usd:number;ngn:number} }

const FALLBACK_RATES = { bitcoin:{usd:97200,ngn:97200*FIAT_RATES.NGN}, ethereum:{usd:3720,ngn:3720*FIAT_RATES.NGN}, tether:{usd:1,ngn:FIAT_RATES.NGN} };
const ASSET_IDS: Record<string,string> = { BTC:"bitcoin", ETH:"ethereum", USDT:"tether" };
const FIAT_OPTIONS = ["USD","NGN","GHS"];

type TabType = "sell" | "buy";

export default function ConvertPage() {
  const params = useSearchParams();
  const [tab, setTab] = useState<TabType>((params.get("tab") as TabType) ?? "sell");
  const [asset, setAsset] = useState("BTC");
  const [fiat, setFiat] = useState("NGN");
  const [amount, setAmount] = useState("");
  const [liveRates, setLiveRates] = useState(FALLBACK_RATES);
  const [loading, setLoading] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [userId, setUserId] = useState("");

  useEffect(() => {
    const u = getCurrentUser();
    if (u) setUserId(u.id);
    fetch("https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,tether&vs_currencies=usd,ngn,ghs")
      .then(r => r.json()).then((d: LiveRate) => setLiveRates({ ...FALLBACK_RATES, ...d })).catch(() => {});
  }, []);

  const getMarketRate = useCallback((a: string) => {
    const id = ASSET_IDS[a];
    return (liveRates as Record<string,Record<string,number>>)[id]?.usd ?? FALLBACK_RATES.bitcoin.usd;
  }, [liveRates]);

  const platformRates = getRates();
  const platformRate = tab === "sell"
    ? (platformRates.find(r => r.asset === asset)?.buyRate ?? getMarketRate(asset) * 0.99)
    : (platformRates.find(r => r.asset === asset)?.sellRate ?? getMarketRate(asset) * 1.01);

  const marketRate = getMarketRate(asset);
  const fiatMultiplier = fiat === "NGN" ? FIAT_RATES.NGN : fiat === "GHS" ? FIAT_RATES.GHS : 1;
  const platformRateFiat = platformRate * fiatMultiplier;

  const cryptoAmount = parseFloat(amount) || 0;
  const { platformFee, networkFee, totalFee } = calculateFees(cryptoAmount, asset);
  const netReceive = tab === "sell" ? (cryptoAmount - totalFee) * platformRateFiat : 0;
  const fiatNeeded = tab === "buy" ? cryptoAmount * platformRateFiat * 1.01 : 0;
  const cryptoOut = tab === "buy" ? (fiatNeeded / platformRateFiat) * (1 - 0.01) : 0;

  const balance = getWalletBalance(userId, tab === "sell" ? asset : fiat);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!amount || cryptoAmount <= 0) { setError("Enter a valid amount."); return; }
    if (tab === "sell" && cryptoAmount > balance) { setError("Insufficient balance."); return; }
    if (tab === "buy" && fiatNeeded > balance) { setError(`Insufficient ${fiat} balance.`); return; }
    setError(""); setConfirming(true);
  }

  async function confirmTrade() {
    setConfirming(false); setLoading(true);
    await new Promise(r => setTimeout(r, 1500));

    if (tab === "sell") {
      updateWalletBalance(userId, asset, undefined, -cryptoAmount);
      const fiatReceived = netReceive;
      const hash1 = "0x" + Array.from({length:16},()=>Math.floor(Math.random()*16).toString(16)).join("");
      updateWalletBalance(userId, fiat, undefined, fiatReceived);
      addTransaction({
        userId, type:"sell", asset, amount: cryptoAmount,
        fiatAmount: fiatReceived, fiatCurrency: fiat,
        rate: platformRate, fee: totalFee, platformFee, networkFee,
        status:"confirmed", description:`Sold ${cryptoAmount} ${asset} → ${fiat}`,
        txHash: hash1,
        confirmedAt: new Date().toISOString(),
      });
      setSuccess(`✓ Sold ${cryptoAmount} ${asset} for ${fiat === "NGN" ? "₦" : fiat === "GHS" ? "₵" : "$"}${fiatReceived.toLocaleString("en",{maximumFractionDigits:2})}`);
    } else {
      const hash2 = "0x" + Array.from({length:16},()=>Math.floor(Math.random()*16).toString(16)).join("");
      updateWalletBalance(userId, fiat, undefined, -fiatNeeded);
      updateWalletBalance(userId, asset, undefined, cryptoOut);
      addTransaction({
        userId, type:"buy", asset, amount: cryptoOut,
        fiatAmount: fiatNeeded, fiatCurrency: fiat,
        rate: platformRate, fee: fiatNeeded * 0.01, platformFee: fiatNeeded * 0.01, networkFee: 0,
        status:"confirmed", description:`Bought ${cryptoOut.toFixed(6)} ${asset} with ${fiat}`,
        txHash: hash2,
        confirmedAt: new Date().toISOString(),
      });
      setSuccess(`✓ Bought ${cryptoOut.toFixed(6)} ${asset} for ${fiat === "NGN" ? "₦" : fiat === "GHS" ? "₵" : "$"}${fiatNeeded.toLocaleString("en",{maximumFractionDigits:2})}`);
    }

    setAmount(""); setLoading(false);
    setTimeout(() => setSuccess(""), 5000);
  }

  // Source comparison data
  const sources = [
    { name: "CoinGecko", rate: marketRate, fiatRate: marketRate * fiatMultiplier },
    { name: "Binance",   rate: marketRate * 1.002, fiatRate: marketRate * 1.002 * fiatMultiplier },
    { name: "SwiftCash ★", rate: platformRate, fiatRate: platformRateFiat, best: tab === "sell" },
  ];

  return (
    <div style={{ display:"grid",gridTemplateColumns:"1.4fr 1fr",gap:"1.5rem" }}>
      {/* Main form */}
      <div>
        <div style={{ display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"1.25rem" }}>
          <h2 style={{ fontWeight:800,fontSize:"1.3rem" }}>Trade Crypto</h2>
          <div className="sc-tabs">
            <button className={`sc-tab${tab==="sell"?" sc-active":""}`} onClick={() => setTab("sell")}>📉 Sell</button>
            <button className={`sc-tab${tab==="buy"?" sc-active":""}`} onClick={() => setTab("buy")}>📈 Buy</button>
          </div>
        </div>

        {success && <div className="sc-alert sc-alert-success">{success}</div>}
        {error && <div className="sc-alert sc-alert-danger">⚠️ {error}</div>}

        <div className="sc-card sc-card-p">
          <form onSubmit={handleSubmit}>
            <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:"1rem",marginBottom:"1.25rem" }}>
              <div>
                <label className="sc-label">Crypto Asset</label>
                <select className="sc-select" value={asset} onChange={e => setAsset(e.target.value)}>
                  <option value="BTC">₿ Bitcoin (BTC)</option>
                  <option value="ETH">Ξ Ethereum (ETH)</option>
                  <option value="USDT">₮ Tether (USDT)</option>
                </select>
              </div>
              <div>
                <label className="sc-label">Fiat Currency</label>
                <select className="sc-select" value={fiat} onChange={e => setFiat(e.target.value)}>
                  {FIAT_OPTIONS.map(f => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>
            </div>

            <div style={{ marginBottom:"1.25rem" }}>
              <label className="sc-label" style={{ display:"flex",justifyContent:"space-between" }}>
                {tab === "sell" ? "Amount to Sell" : "Amount to Buy"}
                <span style={{ fontWeight:500,color:"var(--color-text-muted)",fontSize:".8rem" }}>
                  Balance: {tab === "sell" ? `${balance.toFixed(6)} ${asset}` : `${fiat === "NGN" ? "₦" : fiat === "GHS" ? "₵" : "$"}${balance.toLocaleString("en",{maximumFractionDigits:2})}`}
                </span>
              </label>
              <div className="sc-input-group">
                <input type="number" className="sc-input" value={amount} onChange={e => setAmount(e.target.value)}
                  placeholder="0.00" step="any" min="0" />
                <span className="sc-input-addon">{asset}</span>
              </div>
              {tab === "sell" && balance > 0 && (
                <div style={{ display:"flex",gap:".4rem",marginTop:".4rem" }}>
                  {[0.25,0.5,0.75,1].map(pct => (
                    <button key={pct} type="button" className="sc-btn sc-btn-sm sc-btn-ghost"
                      onClick={() => setAmount((balance * pct).toFixed(8).replace(/0+$/,"").replace(/\.$/,""))}>
                      {pct*100}%
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Fee breakdown */}
            {cryptoAmount > 0 && (
              <div style={{ background:"var(--color-bg2)",borderRadius:10,padding:"1rem",marginBottom:"1.25rem",fontSize:".85rem" }}>
                <div style={{ fontWeight:700,marginBottom:".6rem",color:"var(--color-text)" }}>Fee Breakdown</div>
                {[
                  ["Platform rate", `${fiat === "NGN" ? "₦" : fiat === "GHS" ? "₵" : "$"}${platformRateFiat.toLocaleString("en",{maximumFractionDigits:2})} / ${asset}`],
                  ["Platform fee (1%)", `${platformFee.toFixed(8)} ${asset}`],
                  ["Network fee (est.)",`${networkFee.toFixed(8)} ${asset}`],
                  ["Total fee",         `${totalFee.toFixed(8)} ${asset}`],
                  tab === "sell"
                    ? [`You receive (${fiat})`, `${fiat==="NGN"?"₦":fiat==="GHS"?"₵":"$"}${netReceive.toLocaleString("en",{maximumFractionDigits:2})}`]
                    : [`You receive (${asset})`, `${cryptoOut.toFixed(8)} ${asset}`],
                ].map(([l,v]) => (
                  <div key={l} style={{ display:"flex",justifyContent:"space-between",padding:".3rem 0",borderBottom:"1px solid var(--color-border)" }}>
                    <span style={{ color:"var(--color-text-muted)" }}>{l}</span>
                    <span style={{ fontWeight: l.includes("receive") ? 700 : 400, color: l.includes("receive") ? "var(--color-primary)" : "var(--color-text)" }}>{v}</span>
                  </div>
                ))}
              </div>
            )}

            <button type="submit" className="sc-btn sc-btn-primary sc-btn-full sc-btn-lg" disabled={loading || !amount}>
              {loading ? <><span className="sc-spinner" />Processing…</> : tab === "sell" ? `Sell ${asset} Now` : `Buy ${asset} Now`}
            </button>
          </form>
        </div>
      </div>

      {/* Rates panel */}
      <div>
        <h3 style={{ fontWeight:700,marginBottom:"1rem",fontSize:".95rem" }}>Rate Comparison</h3>
        <div className="sc-card sc-card-p" style={{ marginBottom:"1rem" }}>
          <div style={{ display:"flex",alignItems:"center",gap:".5rem",marginBottom:"1rem" }}>
            <span className="sc-dot-live" />
            <span style={{ fontSize:".82rem",fontWeight:600 }}>Live {asset}/USD rates</span>
          </div>
          <table style={{ width:"100%",borderCollapse:"collapse" }}>
            <thead>
              <tr>
                {["Source","USD Rate","NGN Rate"].map(h => (
                  <th key={h} style={{ textAlign:"left",padding:".4rem .5rem",fontSize:".72rem",fontWeight:700,textTransform:"uppercase",letterSpacing:".04em",color:"var(--color-text-muted)",borderBottom:"1px solid var(--color-border)" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sources.map(s => (
                <tr key={s.name}>
                  <td style={{ padding:".5rem",fontWeight:s.best?700:400,color:s.best?"var(--color-primary)":"var(--color-text)",fontSize:".82rem",borderBottom:"1px solid var(--color-border)" }}>
                    {s.name}{s.best && <span className="sc-rate-badge" style={{ marginLeft:4 }}>Best</span>}
                  </td>
                  <td style={{ padding:".5rem",fontSize:".82rem",borderBottom:"1px solid var(--color-border)" }}>${s.rate.toLocaleString("en",{maximumFractionDigits:0})}</td>
                  <td style={{ padding:".5rem",fontSize:".82rem",borderBottom:"1px solid var(--color-border)",color:s.best?"var(--color-primary)":"var(--color-text)" }}>₦{s.fiatRate.toLocaleString("en",{maximumFractionDigits:0})}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ marginTop:".75rem",padding:".6rem",background:"var(--color-primary-xlight)",borderRadius:8,fontSize:".78rem",color:"var(--color-primary-darker)",fontWeight:600 }}>
            ✓ Best {tab === "sell" ? "buy rate" : "sell rate"} — 0.5–1.1% below market
          </div>
        </div>

        {/* Market info card */}
        <div className="sc-card sc-card-p">
          <h4 style={{ fontWeight:700,marginBottom:".75rem",fontSize:".875rem" }}>Market Info</h4>
          {[
            ["Market Rate",   `$${marketRate.toLocaleString()}`],
            ["Platform Rate", `$${platformRate.toLocaleString("en",{maximumFractionDigits:2})}`],
            ["Spread",        `${((Math.abs(marketRate-platformRate)/marketRate)*100).toFixed(2)}%`],
            ["NGN/USD",       `₦${FIAT_RATES.NGN.toLocaleString()}`],
            ["GHS/USD",       `₵${FIAT_RATES.GHS.toFixed(2)}`],
          ].map(([l,v]) => (
            <div key={l} style={{ display:"flex",justifyContent:"space-between",padding:".4rem 0",borderBottom:"1px solid var(--color-border)",fontSize:".82rem" }}>
              <span style={{ color:"var(--color-text-muted)" }}>{l}</span>
              <span style={{ fontWeight:600 }}>{v}</span>
            </div>
          ))}
        </div>

        {/* Sell flow steps */}
        <div className="sc-card sc-card-p" style={{ marginTop:"1rem" }}>
          <h4 style={{ fontWeight:700,marginBottom:".75rem",fontSize:".875rem" }}>How {tab === "sell" ? "Selling" : "Buying"} Works</h4>
          {(tab === "sell" ? [
            "Enter amount → preview fee breakdown",
            "Confirm → simulated blockchain send",
            "Admin confirms receipt (auto in demo)",
            "Fiat credited to your wallet instantly",
            "Auto-withdraw to bank (if enabled)",
          ] : [
            "Enter crypto amount → see fiat cost",
            "Confirm purchase → fiat deducted",
            "Simulated network send to your wallet",
            "Crypto credited — ready to use or withdraw",
          ]).map((s, i) => (
            <div key={s} style={{ display:"flex",gap:".6rem",alignItems:"flex-start",padding:".4rem 0",fontSize:".82rem" }}>
              <span style={{ width:20,height:20,borderRadius:"50%",background:"var(--color-primary-xlight)",color:"var(--color-primary)",display:"flex",alignItems:"center",justifyContent:"center",fontWeight:700,fontSize:".72rem",flexShrink:0 }}>{i+1}</span>
              <span style={{ color:"var(--color-text-muted)" }}>{s}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Confirmation Modal */}
      {confirming && (
        <div className="sc-overlay" onClick={() => setConfirming(false)}>
          <div className="sc-modal" onClick={e => e.stopPropagation()}>
            <div className="sc-modal-hd">
              <h3 className="sc-modal-title">Confirm {tab === "sell" ? "Sale" : "Purchase"}</h3>
              <button className="sc-modal-close" onClick={() => setConfirming(false)}>✕</button>
            </div>
            <div style={{ background:"var(--color-bg2)",borderRadius:10,padding:"1rem",marginBottom:"1.25rem",fontSize:".875rem" }}>
              {[
                ["Action",        tab === "sell" ? "Sell crypto" : "Buy crypto"],
                ["Asset",         `${cryptoAmount} ${asset}`],
                ["Rate",          `$${platformRate.toLocaleString()}`],
                ["Fee",           `${totalFee.toFixed(8)} ${asset}`],
                tab === "sell" ? ["You receive",`${fiat==="NGN"?"₦":fiat==="GHS"?"₵":"$"}${netReceive.toLocaleString("en",{maximumFractionDigits:2})} ${fiat}`]
                               : ["You pay",     `${fiat==="NGN"?"₦":fiat==="GHS"?"₵":"$"}${fiatNeeded.toLocaleString("en",{maximumFractionDigits:2})} ${fiat}`],
              ].map(([l,v]) => (
                <div key={l} style={{ display:"flex",justifyContent:"space-between",padding:".4rem 0",borderBottom:"1px solid var(--color-border)" }}>
                  <span style={{ color:"var(--color-text-muted)" }}>{l}</span><span style={{ fontWeight:600 }}>{v}</span>
                </div>
              ))}
            </div>
            <div style={{ display:"flex",gap:".75rem" }}>
              <button className="sc-btn sc-btn-ghost sc-btn-full" onClick={() => setConfirming(false)}>Cancel</button>
              <button className="sc-btn sc-btn-primary sc-btn-full" onClick={confirmTrade}>Confirm Trade</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
