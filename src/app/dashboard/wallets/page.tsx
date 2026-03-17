"use client";
import { useState, useEffect } from "react";
import { getCurrentUser, getUserWallets, getDepositAddress, FIAT_RATES, type Wallet } from "@/lib/store";

const NETWORKS: Record<string, { label: string; cls: string }[]> = {
  BTC:  [{ label:"Bitcoin", cls:"sc-net-bitcoin" }],
  ETH:  [{ label:"ERC-20",  cls:"sc-net-erc20" }],
  USDT: [{ label:"TRC-20",  cls:"sc-net-trc20" },{ label:"ERC-20",cls:"sc-net-erc20" },{ label:"BSC",cls:"sc-net-bsc" },{ label:"SOL",cls:"sc-net-sol" }],
};

const ASSET_META: Record<string, { icon: string; cls: string; name: string }> = {
  BTC:  { icon:"₿", cls:"sc-ci-btc",  name:"Bitcoin" },
  ETH:  { icon:"Ξ", cls:"sc-ci-eth",  name:"Ethereum" },
  USDT: { icon:"₮", cls:"sc-ci-usdt", name:"Tether" },
  USD:  { icon:"$", cls:"sc-ci-usd",  name:"US Dollar" },
  NGN:  { icon:"₦", cls:"sc-ci-ngn",  name:"Nigerian Naira" },
  GHS:  { icon:"₵", cls:"sc-ci-ghs",  name:"Ghanaian Cedi" },
};

const PRICES_FALLBACK: Record<string,number> = { BTC:97200, ETH:3720, USDT:1, USD:1, NGN:1/FIAT_RATES.NGN, GHS:1/FIAT_RATES.GHS };

export default function WalletsPage() {
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [selectedAsset, setSelectedAsset] = useState<string | null>(null);
  const [selectedNetwork, setSelectedNetwork] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const [prices, setPrices] = useState(PRICES_FALLBACK);
  const [showQr, setShowQr] = useState(false);

  useEffect(() => {
    const u = getCurrentUser();
    if (!u) return;
    setWallets(getUserWallets(u.id));
    fetch("https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum&vs_currencies=usd")
      .then(r => r.json()).then((d: { bitcoin:{usd:number}; ethereum:{usd:number} }) => setPrices({ ...PRICES_FALLBACK, BTC:d.bitcoin.usd, ETH:d.ethereum.usd }))
      .catch(() => {});
  }, []);

  // Group wallets
  const grouped: Record<string, Wallet[]> = {};
  wallets.forEach(w => { (grouped[w.asset] ||= []).push(w); });

  function copyAddress(addr: string) {
    navigator.clipboard.writeText(addr).catch(() => {});
    setCopied(true); setTimeout(() => setCopied(false), 2000);
  }

  // Faux QR using CSS grid
  function QrDisplay({ address }: { address: string }) {
    const seed = address.split("").reduce((s, c) => s + c.charCodeAt(0), 0);
    const cells = Array.from({ length: 49 }, (_, i) => ((seed * (i + 7)) % 3 !== 0));
    return (
      <div style={{ display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:2,width:112,height:112,background:"white",padding:8,borderRadius:6 }}>
        {cells.map((on, i) => (
          <div key={i} style={{ background: on ? "#111" : "white", borderRadius:1 }} />
        ))}
      </div>
    );
  }

  const selectedWallet = selectedNetwork
    ? wallets.find(w => w.asset === selectedAsset && w.network === selectedNetwork.toLowerCase())
    : wallets.find(w => w.asset === selectedAsset);

  const depositAddress = selectedWallet?.address ?? (
    selectedAsset && selectedNetwork
      ? getDepositAddress(selectedAsset, selectedNetwork, getCurrentUser()?.id ?? "unknown")
      : ""
  );

  const totalUsd = Object.entries(grouped).reduce((s, [asset, ws]) => {
    return s + ws.reduce((ss, w) => ss + w.balance * (prices[asset] ?? 0), 0);
  }, 0);

  return (
    <div>
      <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"1.5rem" }}>
        <div>
          <h2 style={{ fontWeight:800,fontSize:"1.3rem" }}>My Wallets</h2>
          <p style={{ color:"var(--color-text-muted)",fontSize:".875rem" }}>Total: <strong>${totalUsd.toLocaleString("en",{maximumFractionDigits:2})}</strong></p>
        </div>
      </div>

      <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(300px,1fr))",gap:"1rem",marginBottom:"1.5rem" }}>
        {Object.entries(grouped).map(([asset, ws]) => {
          const total = ws.reduce((s, w) => s + w.balance, 0);
          const meta = ASSET_META[asset];
          const usdVal = total * (prices[asset] ?? 0);
          const isFiat = ["USD","NGN","GHS"].includes(asset);
          return (
            <div key={asset} className="sc-card sc-card-p" style={{ cursor:"pointer", border: selectedAsset===asset?"1.5px solid var(--color-primary)":"1px solid var(--color-border)" }}
              onClick={() => { setSelectedAsset(asset); setSelectedNetwork(NETWORKS[asset]?.[0]?.label?.toLowerCase() ?? ""); setShowQr(false); }}>
              <div style={{ display:"flex",alignItems:"center",justifyContent:"space-between" }}>
                <div style={{ display:"flex",alignItems:"center",gap:".75rem" }}>
                  <span className={`sc-ci ${meta?.cls}`}>{meta?.icon}</span>
                  <div>
                    <div style={{ fontWeight:700 }}>{meta?.name}</div>
                    <div style={{ fontSize:".78rem",color:"var(--color-text-muted)" }}>{asset}</div>
                  </div>
                </div>
                <div style={{ textAlign:"right" }}>
                  <div style={{ fontWeight:700,fontSize:"1rem" }}>
                    {isFiat ? `${meta?.icon}${total.toLocaleString("en",{minimumFractionDigits:2,maximumFractionDigits:2})}` : `${total.toFixed(asset==="USDT"?2:8)} ${asset}`}
                  </div>
                  {!isFiat && <div style={{ fontSize:".78rem",color:"var(--color-text-muted)" }}>${usdVal.toFixed(2)}</div>}
                </div>
              </div>
              {/* Networks */}
              {NETWORKS[asset] && (
                <div style={{ marginTop:".75rem",display:"flex",gap:".3rem",flexWrap:"wrap" }}>
                  {NETWORKS[asset].map(n => (
                    <span key={n.label} className={`sc-net ${n.cls}`}>{n.label}</span>
                  ))}
                </div>
              )}
              {selectedAsset === asset && <div style={{ marginTop:".5rem",fontSize:".78rem",color:"var(--color-primary)",fontWeight:600 }}>← Click to manage</div>}
            </div>
          );
        })}
      </div>

      {/* Deposit/Receive panel */}
      {selectedAsset && NETWORKS[selectedAsset] && (
        <div className="sc-card sc-card-p sc-fade-in">
          <h3 style={{ fontWeight:700,marginBottom:"1.25rem" }}>Deposit {selectedAsset}</h3>

          {/* Network selector */}
          {NETWORKS[selectedAsset].length > 1 && (
            <div style={{ marginBottom:"1.25rem" }}>
              <label className="sc-label">Select Network</label>
              <div style={{ display:"flex",gap:".5rem",flexWrap:"wrap" }}>
                {NETWORKS[selectedAsset].map(n => (
                  <button key={n.label} onClick={() => setSelectedNetwork(n.label.toLowerCase())}
                    className="sc-btn sc-btn-sm"
                    style={{ background: selectedNetwork===n.label.toLowerCase() ? "var(--color-primary)" : "var(--color-bg3)", color: selectedNetwork===n.label.toLowerCase() ? "white" : "var(--color-text-muted)" }}>
                    {n.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="sc-alert sc-alert-warning" style={{ marginBottom:"1rem" }}>
            ⚠️ Only send {selectedAsset} on the <strong>{selectedNetwork.toUpperCase()}</strong> network to this address. Wrong network = lost funds.
          </div>

          <div style={{ display:"flex",gap:"1.5rem",flexWrap:"wrap",alignItems:"flex-start" }}>
            {/* QR code */}
            <div>
              {showQr && depositAddress ? (
                <div style={{ border:"2px solid var(--color-border)",borderRadius:8,padding:8,background:"white" }}>
                  <QrDisplay address={depositAddress} />
                </div>
              ) : (
                <div className="sc-qr" onClick={() => setShowQr(true)} style={{ cursor:"pointer" }} title="Click to show QR">
                  <div style={{ textAlign:"center",fontSize:".72rem",color:"var(--color-text-muted)" }}>Click to<br/>show QR</div>
                </div>
              )}
            </div>
            <div style={{ flex:1,minWidth:200 }}>
              <label className="sc-label">Deposit Address</label>
              <div style={{ display:"flex",gap:".5rem",alignItems:"flex-start" }}>
                <input readOnly className="sc-input" value={depositAddress} style={{ fontFamily:"monospace",fontSize:".8rem",wordBreak:"break-all" }} />
              </div>
              <button onClick={() => copyAddress(depositAddress)} className={`sc-copy${copied?" sc-copy-done":""}`} style={{ marginTop:".5rem" }}>
                {copied ? "✓ Copied!" : "📋 Copy Address"}
              </button>

              <div style={{ marginTop:"1rem",padding:"1rem",background:"var(--color-bg2)",borderRadius:8 }}>
                <div style={{ fontSize:".82rem",fontWeight:600,marginBottom:".5rem" }}>Network fees (estimated)</div>
                {selectedAsset === "BTC"  && <div style={{ fontSize:".8rem",color:"var(--color-text-muted)" }}>≈ 0.000015 BTC (~$1.46) on Bitcoin network</div>}
                {selectedAsset === "ETH"  && <div style={{ fontSize:".8rem",color:"var(--color-text-muted)" }}>≈ 0.0008 ETH (~$3.00) on ERC-20</div>}
                {selectedAsset === "USDT" && selectedNetwork === "trc20"  && <div style={{ fontSize:".8rem",color:"var(--color-text-muted)" }}>≈ 1–2 TRX (~$0.10) — cheapest!</div>}
                {selectedAsset === "USDT" && selectedNetwork === "erc20"  && <div style={{ fontSize:".8rem",color:"var(--color-text-muted)" }}>≈ $1.50–5 ETH gas fee</div>}
                {selectedAsset === "USDT" && selectedNetwork === "bsc"    && <div style={{ fontSize:".8rem",color:"var(--color-text-muted)" }}>≈ $0.05–0.20 BNB gas</div>}
                {selectedAsset === "USDT" && selectedNetwork === "sol"    && <div style={{ fontSize:".8rem",color:"var(--color-text-muted)" }}>≈ $0.00025 SOL — ultra cheap!</div>}
              </div>

              <div style={{ marginTop:".75rem",fontSize:".78rem",color:"var(--color-text-muted)" }}>
                Minimum deposit: {selectedAsset === "BTC" ? "0.0001 BTC" : selectedAsset === "ETH" ? "0.001 ETH" : "5 USDT"} · 
                Confirmations required: {selectedAsset === "BTC" ? "2" : selectedAsset === "ETH" ? "12" : "20"}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Fiat wallet info */}
      {selectedAsset && ["USD","NGN","GHS"].includes(selectedAsset) && (
        <div className="sc-card sc-card-p sc-fade-in">
          <h3 style={{ fontWeight:700,marginBottom:".75rem" }}>{selectedAsset} Wallet</h3>
          <p style={{ color:"var(--color-text-muted)",fontSize:".875rem",marginBottom:"1rem" }}>
            Your {selectedAsset} balance is auto-funded when you sell crypto or receive payouts. You can withdraw to your linked bank account anytime.
          </p>
          <div style={{ display:"flex",gap:".75rem" }}>
            <button onClick={() => window.location.href="/dashboard/convert?tab=sell"} className="sc-btn sc-btn-primary sc-btn-sm">Sell Crypto to {selectedAsset}</button>
            <button onClick={() => window.location.href="/dashboard/profile"} className="sc-btn sc-btn-ghost sc-btn-sm">Link Bank Account</button>
          </div>
        </div>
      )}
    </div>
  );
}
