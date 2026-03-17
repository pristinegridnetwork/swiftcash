"use client";
import { useState, useEffect } from "react";
import { getRates, updateRate, FIAT_RATES, type Rate } from "@/lib/store";

export default function AdminRatesPage() {
  const [rates, setRates] = useState<Rate[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [spread, setSpread] = useState("1.0");
  const [buyRate, setBuyRate] = useState("");
  const [sellRate, setSellRate] = useState("");
  const [liveMarket, setLiveMarket] = useState<Record<string,number>>({ BTC:97200, ETH:3720, USDT:1 });
  const [saved, setSaved] = useState("");

  useEffect(() => {
    setRates(getRates());
    fetch("https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,tether&vs_currencies=usd")
      .then(r => r.json())
      .then((d: { bitcoin:{usd:number}; ethereum:{usd:number}; tether:{usd:number} }) => setLiveMarket({ BTC:d.bitcoin.usd, ETH:d.ethereum.usd, USDT:d.tether.usd }))
      .catch(() => {});
  }, []);

  function openEdit(r: Rate) {
    setEditing(r.asset);
    setSpread(String(r.spread));
    setBuyRate(String(r.buyRate));
    setSellRate(String(r.sellRate));
  }

  function saveEdit(asset: string) {
    const mkt = liveMarket[asset] ?? 1;
    updateRate(asset, {
      spread: parseFloat(spread),
      buyRate: parseFloat(buyRate) || mkt * (1 - parseFloat(spread)/100),
      sellRate: parseFloat(sellRate) || mkt * (1 + parseFloat(spread)/100),
    });
    setSaved(`✓ ${asset} rates updated`);
    setEditing(null);
    setRates(getRates());
    setTimeout(() => setSaved(""), 3000);
  }

  function recalcFromSpread(asset: string) {
    const mkt = liveMarket[asset] ?? 1;
    const s = parseFloat(spread) / 100;
    setBuyRate((mkt * (1 - s)).toFixed(asset === "USDT" ? 5 : 2));
    setSellRate((mkt * (1 + s)).toFixed(asset === "USDT" ? 5 : 2));
  }

  return (
    <div>
      <div style={{ marginBottom:"1.5rem" }}>
        <h2 style={{ fontWeight:800,fontSize:"1.3rem",color:"#F1F5F9" }}>Rates & Fees</h2>
        <p style={{ color:"#94A3B8",fontSize:".875rem" }}>Manage platform buy/sell rates and spread per asset</p>
      </div>

      {saved && <div className="sc-alert sc-alert-success" style={{ marginBottom:"1rem" }}>{saved}</div>}

      <div style={{ display:"grid",gap:"1rem" }}>
        {rates.map(r => (
          <div key={r.asset} style={{ background:"#1E293B",border:"1px solid #334155",borderRadius:12,padding:"1.5rem" }}>
            <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"1rem" }}>
              <div style={{ display:"flex",alignItems:"center",gap:".75rem" }}>
                <div style={{ width:44,height:44,borderRadius:10,background:r.asset==="BTC"?"#FFF3E0":r.asset==="ETH"?"#EDE7F6":"#E0F2F1",display:"flex",alignItems:"center",justifyContent:"center",fontWeight:800,fontSize:"1.1rem",color:r.asset==="BTC"?"#F7931A":r.asset==="ETH"?"#627EEA":"#26A17B" }}>
                  {r.asset==="BTC"?"₿":r.asset==="ETH"?"Ξ":"₮"}
                </div>
                <div>
                  <div style={{ fontWeight:700,color:"#F1F5F9",fontSize:"1rem" }}>{r.asset}</div>
                  <div style={{ fontSize:".78rem",color:"#94A3B8" }}>Market: ${(liveMarket[r.asset]??r.marketRate).toLocaleString("en",{maximumFractionDigits:2})}</div>
                </div>
              </div>
              <button onClick={() => editing===r.asset ? setEditing(null) : openEdit(r)}
                className="sc-btn sc-btn-sm" style={{ background:"rgba(16,185,129,.15)",color:"#10B981",border:"1px solid rgba(16,185,129,.3)" }}>
                {editing===r.asset ? "Cancel" : "Edit Rates"}
              </button>
            </div>

            {editing === r.asset ? (
              <div style={{ padding:"1rem",background:"#0F172A",borderRadius:10 }}>
                <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:"1rem",marginBottom:"1rem" }}>
                  <div>
                    <label style={{ display:"block",fontSize:".78rem",fontWeight:600,color:"#94A3B8",marginBottom:".3rem" }}>Spread (%)</label>
                    <div style={{ display:"flex",gap:".4rem" }}>
                      <input type="number" value={spread} onChange={e => setSpread(e.target.value)} step="0.1" min="0" max="10"
                        style={{ width:"100%",padding:".5rem .75rem",borderRadius:6,border:"1px solid #334155",background:"#1E293B",color:"#F1F5F9",fontFamily:"inherit",fontSize:".875rem",outline:"none" }} />
                      <button type="button" onClick={() => recalcFromSpread(r.asset)} className="sc-btn sc-btn-sm sc-btn-ghost" style={{ color:"#94A3B8",borderColor:"#334155",flexShrink:0 }}>Calc</button>
                    </div>
                  </div>
                  <div>
                    <label style={{ display:"block",fontSize:".78rem",fontWeight:600,color:"#94A3B8",marginBottom:".3rem" }}>Buy Rate (USD)</label>
                    <input type="number" value={buyRate} onChange={e => setBuyRate(e.target.value)} step="any"
                      style={{ width:"100%",padding:".5rem .75rem",borderRadius:6,border:"1px solid #334155",background:"#1E293B",color:"#F1F5F9",fontFamily:"inherit",fontSize:".875rem",outline:"none" }} />
                  </div>
                  <div>
                    <label style={{ display:"block",fontSize:".78rem",fontWeight:600,color:"#94A3B8",marginBottom:".3rem" }}>Sell Rate (USD)</label>
                    <input type="number" value={sellRate} onChange={e => setSellRate(e.target.value)} step="any"
                      style={{ width:"100%",padding:".5rem .75rem",borderRadius:6,border:"1px solid #334155",background:"#1E293B",color:"#F1F5F9",fontFamily:"inherit",fontSize:".875rem",outline:"none" }} />
                  </div>
                </div>
                <button onClick={() => saveEdit(r.asset)} className="sc-btn sc-btn-primary sc-btn-sm">Save Changes</button>
              </div>
            ) : (
              <div style={{ display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:"1rem" }}>
                {[
                  { label:"Buy Rate",   value:`$${r.buyRate.toLocaleString("en",{maximumFractionDigits:4})}` },
                  { label:"Sell Rate",  value:`$${r.sellRate.toLocaleString("en",{maximumFractionDigits:4})}` },
                  { label:"Spread",     value:`${r.spread}%` },
                  { label:"Last Updated", value:new Date(r.lastUpdated).toLocaleTimeString() },
                ].map(s => (
                  <div key={s.label} style={{ padding:".75rem",background:"#0F172A",borderRadius:8 }}>
                    <div style={{ fontSize:".75rem",color:"#64748B",marginBottom:".2rem" }}>{s.label}</div>
                    <div style={{ fontWeight:700,color:"#F1F5F9" }}>{s.value}</div>
                  </div>
                ))}
              </div>
            )}

            {/* Source comparison */}
            <div style={{ marginTop:"1rem",padding:".75rem",background:"#0F172A",borderRadius:8 }}>
              <div style={{ fontSize:".75rem",fontWeight:700,color:"#64748B",textTransform:"uppercase",letterSpacing:".04em",marginBottom:".5rem" }}>Source Comparison</div>
              <div style={{ display:"flex",gap:"1.5rem",flexWrap:"wrap" }}>
                {r.sources.map(s => (
                  <div key={s.name} style={{ fontSize:".82rem" }}>
                    <span style={{ color:"#64748B" }}>{s.name}: </span>
                    <span style={{ color:"#94A3B8",fontWeight:600 }}>${s.rate.toLocaleString()}</span>
                  </div>
                ))}
                <div style={{ fontSize:".82rem" }}>
                  <span style={{ color:"#64748B" }}>NGN rate: </span>
                  <span style={{ color:"#10B981",fontWeight:600 }}>₦{(r.buyRate*FIAT_RATES.NGN).toLocaleString("en",{maximumFractionDigits:0})}</span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Fiat rates info */}
      <div style={{ background:"#1E293B",borderRadius:12,border:"1px solid #334155",padding:"1.5rem",marginTop:"1rem" }}>
        <h3 style={{ fontWeight:700,color:"#F1F5F9",marginBottom:"1rem",fontSize:".95rem" }}>Fiat Conversion Rates (Static)</h3>
        <div style={{ display:"flex",gap:"2rem",flexWrap:"wrap" }}>
          {Object.entries(FIAT_RATES).map(([currency, rate]) => (
            <div key={currency} style={{ fontSize:".875rem" }}>
              <span style={{ color:"#64748B" }}>1 USD = </span>
              <span style={{ color:"#F1F5F9",fontWeight:700 }}>{rate} {currency}</span>
            </div>
          ))}
        </div>
        <p style={{ fontSize:".78rem",color:"#64748B",marginTop:".75rem" }}>Fiat rates are set statically for demo. In production, integrate a forex API.</p>
      </div>
    </div>
  );
}
