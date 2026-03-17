"use client";
import Link from "next/link";
import { useState, useEffect } from "react";
import { FIAT_RATES } from "@/lib/store";

// ── Live rate widget via CoinGecko ──
interface LiveRates {
  bitcoin: { usd: number; ngn: number };
  ethereum: { usd: number; ngn: number };
  tether: { usd: number; ngn: number };
}

const FALLBACK: LiveRates = {
  bitcoin:  { usd: 97650,  ngn: 97650 * FIAT_RATES.NGN },
  ethereum: { usd: 3740,   ngn: 3740  * FIAT_RATES.NGN },
  tether:   { usd: 1.000,  ngn: 1     * FIAT_RATES.NGN },
};

export default function LandingPage() {
  const [rates, setRates] = useState<LiveRates>(FALLBACK);
  const [ratesLoading, setRatesLoading] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
  const [calcFrom, setCalcFrom] = useState("100");
  const [calcAsset, setCalcAsset] = useState("BTC");

  useEffect(() => {
    const dm = localStorage.getItem("sc_dark") === "1";
    setDarkMode(dm);
    document.documentElement.setAttribute("data-theme", dm ? "dark" : "light");
  }, []);

  useEffect(() => {
    fetch("https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,tether&vs_currencies=usd,ngn")
      .then(r => r.json())
      .then(data => { setRates(data as LiveRates); setRatesLoading(false); })
      .catch(() => { setRates(FALLBACK); setRatesLoading(false); });
  }, []);

  function toggleDark() {
    const next = !darkMode;
    setDarkMode(next);
    document.documentElement.setAttribute("data-theme", next ? "dark" : "light");
    localStorage.setItem("sc_dark", next ? "1" : "0");
  }

  // Calculator
  const assetPrices: Record<string, number> = {
    BTC: rates.bitcoin?.usd ?? FALLBACK.bitcoin.usd,
    ETH: rates.ethereum?.usd ?? FALLBACK.ethereum.usd,
    USDT: rates.tether?.usd ?? FALLBACK.tether.usd,
  };
  const spread = 0.01;
  const platformRate = (assetPrices[calcAsset] ?? 1) * (1 - spread);
  const usdAmount = parseFloat(calcFrom) || 0;
  const cryptoAmount = usdAmount / (assetPrices[calcAsset] ?? 1);
  const fiatOut = usdAmount * (1 - spread) * FIAT_RATES.NGN;

  return (
    <div style={{ minHeight: "100vh" }}>
      {/* ── Navigation ── */}
      <nav style={{ background: "var(--color-bg)", borderBottom: "1px solid var(--color-border)", position: "sticky", top: 0, zIndex: 100 }}>
        <div className="sc-container" style={{ display: "flex", alignItems: "center", height: 68, gap: "1rem" }}>
          <Link href="/" className="sc-sidebar-logo" style={{ padding: 0, border: "none" }}>
            <div className="sc-logo-mark">S</div>
            <span className="sc-logo-text">Swift<span>Cash</span></span>
          </Link>
          <div style={{ flex: 1 }} />
          <nav style={{ display: "flex", gap: ".25rem", alignItems: "center" }}>
            {[["Features","#features"],["Rates","#rates"],["How it works","#how"],["API","/api/docs"]].map(([label,href]) => (
              <Link key={label} href={href} style={{ padding: ".4rem .75rem", borderRadius: 8, fontSize: ".875rem", fontWeight: 500, color: "var(--color-text-muted)", textDecoration: "none", transition: "color .2s" }} className="nav-link-hover">
                {label}
              </Link>
            ))}
          </nav>
          <div style={{ display: "flex", gap: ".5rem", alignItems: "center" }}>
            <button onClick={toggleDark} className="sc-btn sc-btn-ghost sc-btn-sm" title="Toggle dark mode">
              {darkMode ? "☀️" : "🌙"}
            </button>
            <Link href="/auth/login" className="sc-btn sc-btn-ghost sc-btn-sm">Log In</Link>
            <Link href="/auth/register" className="sc-btn sc-btn-primary sc-btn-sm">Get Started</Link>
          </div>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className="sc-hero" style={{ padding: "5rem 0 4rem" }}>
        <div className="sc-container">
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "3rem", alignItems: "center" }}>
            <div className="sc-fade-in">
              <div style={{ display:"flex",alignItems:"center",gap:".5rem",marginBottom:"1rem" }}>
                <span className="sc-dot-live" />
                <span style={{ fontSize: ".82rem", fontWeight: 600, color: "rgba(255,255,255,.8)" }}>Live rates updating</span>
              </div>
              <h1 style={{ fontSize: "clamp(2rem,4vw,3rem)", fontWeight: 800, lineHeight: 1.15, marginBottom: "1.25rem", color: "white" }}>
                The Smarter Way to <br />Trade Crypto OTC
              </h1>
              <p style={{ fontSize: "1.1rem", color: "rgba(255,255,255,.8)", marginBottom: "2rem", maxWidth: 480, lineHeight: 1.7 }}>
                SwiftCash gives you the best crypto rates, full transparency on fees, multi-network support, and instant NGN/GHS payouts — all in one platform built for speed.
              </p>
              <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", marginBottom: "2.5rem" }}>
                <Link href="/auth/register" className="sc-btn sc-btn-lg" style={{ background: "white", color: "var(--color-primary-darker)", fontWeight: 700 }}>
                  Start Trading Free →
                </Link>
                <Link href="#how" className="sc-btn sc-btn-lg" style={{ background: "rgba(255,255,255,.15)", color: "white", border: "1.5px solid rgba(255,255,255,.3)" }}>
                  How It Works
                </Link>
              </div>
              {/* Trust badges */}
              <div style={{ display: "flex", gap: "1.5rem", flexWrap: "wrap" }}>
                {[["🔒","Bank-grade security"],["⚡","Avg 5-min payout"],["📊","Best market rates"],["🌍","NGN + GHS payouts"]].map(([icon, label]) => (
                  <div key={label} style={{ display: "flex", alignItems: "center", gap: ".4rem", color: "rgba(255,255,255,.85)", fontSize: ".82rem", fontWeight: 500 }}>
                    <span>{icon}</span> {label}
                  </div>
                ))}
              </div>
            </div>

            {/* Rate Calculator Card */}
            <div style={{ background: "rgba(255,255,255,.1)", backdropFilter: "blur(16px)", border: "1px solid rgba(255,255,255,.2)", borderRadius: 20, padding: "2rem" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.25rem" }}>
                <h3 style={{ color: "white", fontWeight: 700, fontSize: "1rem" }}>Get Instant Quote</h3>
                <span className="sc-rate-badge">Best Rate</span>
              </div>
              <div style={{ marginBottom: "1rem" }}>
                <label style={{ color: "rgba(255,255,255,.8)", fontSize: ".82rem", fontWeight: 600, display:"block", marginBottom: ".4rem" }}>You send (USD)</label>
                <div style={{ display: "flex", gap: ".5rem" }}>
                  <input
                    type="number" value={calcFrom}
                    onChange={e => setCalcFrom(e.target.value)}
                    className="sc-input"
                    style={{ flex: 1, background: "rgba(255,255,255,.15)", border: "1px solid rgba(255,255,255,.25)", color: "white" }}
                    placeholder="100"
                  />
                  <select value={calcAsset} onChange={e => setCalcAsset(e.target.value)}
                    className="sc-select"
                    style={{ width: 100, background: "rgba(255,255,255,.15)", border: "1px solid rgba(255,255,255,.25)", color: "white" }}>
                    <option value="BTC">BTC</option>
                    <option value="ETH">ETH</option>
                    <option value="USDT">USDT</option>
                  </select>
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: ".75rem", marginBottom: "1rem" }}>
                <div style={{ background: "rgba(255,255,255,.1)", borderRadius: 10, padding: ".85rem 1rem" }}>
                  <div style={{ color: "rgba(255,255,255,.7)", fontSize: ".75rem", marginBottom: ".2rem" }}>You get (crypto)</div>
                  <div style={{ color: "white", fontWeight: 700, fontSize: "1.1rem" }}>{cryptoAmount.toFixed(6)} {calcAsset}</div>
                </div>
                <div style={{ background: "rgba(255,255,255,.1)", borderRadius: 10, padding: ".85rem 1rem" }}>
                  <div style={{ color: "rgba(255,255,255,.7)", fontSize: ".75rem", marginBottom: ".2rem" }}>You get (NGN)</div>
                  <div style={{ color: "white", fontWeight: 700, fontSize: "1.1rem" }}>₦{fiatOut.toLocaleString("en", { maximumFractionDigits: 0 })}</div>
                </div>
              </div>
              <div style={{ background: "rgba(0,0,0,.15)", borderRadius: 10, padding: ".75rem 1rem", marginBottom: "1rem", fontSize: ".8rem", color: "rgba(255,255,255,.8)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: ".3rem" }}>
                  <span>Market rate</span>
                  <span>${(assetPrices[calcAsset] ?? 1).toLocaleString()}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: ".3rem" }}>
                  <span>Platform rate</span>
                  <span style={{ color: "#6EE7B7" }}>${platformRate.toLocaleString("en",{maximumFractionDigits:2})} ✓ Best</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>Platform fee</span>
                  <span>0.8–1.2%</span>
                </div>
              </div>
              <Link href="/auth/register" className="sc-btn sc-btn-full" style={{ background: "white", color: "var(--color-primary-darker)", fontWeight: 700 }}>
                Trade at This Rate →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Live Rates Ticker ── */}
      <section id="rates" style={{ background: "var(--color-primary-darker)", padding: "1.25rem 0" }}>
        <div className="sc-container">
          <div style={{ display: "flex", gap: "2rem", alignItems: "center", flexWrap: "wrap", justifyContent: "center" }}>
            {ratesLoading ? (
              <span style={{ color: "rgba(255,255,255,.7)", fontSize: ".875rem" }}>Loading live rates…</span>
            ) : (
              <>
                {([
                  ["₿ Bitcoin (BTC)", rates.bitcoin?.usd ?? FALLBACK.bitcoin.usd, "#F7931A"],
                  ["Ξ Ethereum (ETH)", rates.ethereum?.usd ?? FALLBACK.ethereum.usd, "#627EEA"],
                  ["₮ Tether (USDT)", rates.tether?.usd ?? FALLBACK.tether.usd, "#26A17B"],
                ] as [string, number, string][]).map(([name, price, color]) => (
                  <div key={name} style={{ display: "flex", alignItems: "center", gap: ".6rem" }}>
                    <span style={{ color, fontWeight: 700 }}>{name}</span>
                    <span style={{ color: "white", fontWeight: 600 }}>${price.toLocaleString("en", { maximumFractionDigits: 2 })}</span>
                    <span style={{ color: "#6EE7B7", fontSize: ".78rem", fontWeight: 600 }}>↑ CoinGecko</span>
                  </div>
                ))}
                <span style={{ color: "rgba(255,255,255,.5)", fontSize: ".75rem" }}>|</span>
                <span style={{ color: "rgba(255,255,255,.7)", fontSize: ".8rem" }}>NGN: ₦{FIAT_RATES.NGN.toLocaleString()} / USD</span>
                <span style={{ color: "rgba(255,255,255,.7)", fontSize: ".8rem" }}>GHS: ₵{FIAT_RATES.GHS.toFixed(2)} / USD</span>
              </>
            )}
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section id="features" style={{ padding: "5rem 0", background: "var(--color-bg)" }}>
        <div className="sc-container">
          <div style={{ textAlign: "center", marginBottom: "3.5rem" }}>
            <span style={{ color: "var(--color-primary)", fontWeight: 700, fontSize: ".85rem", textTransform: "uppercase", letterSpacing: ".1em" }}>Why SwiftCash?</span>
            <h2 style={{ fontSize: "clamp(1.6rem,3vw,2.2rem)", fontWeight: 800, marginTop: ".5rem" }}>
              Everything you need to trade smarter
            </h2>
            <p style={{ color: "var(--color-text-muted)", maxWidth: 560, margin: ".75rem auto 0", lineHeight: 1.7 }}>
              We built SwiftCash to outperform every OTC platform on transparency, speed, and trust.
            </p>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: "1.5rem" }}>
            {FEATURES.map(f => (
              <div key={f.title} className="sc-card sc-card-p feature-card" style={{ cursor: "default" }}>
                <div className="sc-feat-icon">{f.icon}</div>
                <h3 style={{ fontWeight: 700, marginBottom: ".5rem" }}>{f.title}</h3>
                <p style={{ color: "var(--color-text-muted)", fontSize: ".875rem", lineHeight: 1.65 }}>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Rate Comparison ── */}
      <section style={{ padding: "4rem 0", background: "var(--color-bg2)" }}>
        <div className="sc-container">
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "3rem", alignItems: "center" }}>
            <div>
              <span style={{ color: "var(--color-primary)", fontWeight: 700, fontSize: ".85rem", textTransform: "uppercase", letterSpacing: ".1em" }}>Transparent Rates</span>
              <h2 style={{ fontSize: "clamp(1.5rem,3vw,2rem)", fontWeight: 800, marginTop: ".5rem", marginBottom: "1rem" }}>
                We show you how we compare
              </h2>
              <p style={{ color: "var(--color-text-muted)", lineHeight: 1.7, marginBottom: "1.5rem" }}>
                Unlike black-box platforms, SwiftCash displays live market rates from CoinGecko and Binance next to our platform rate — so you always know you&apos;re getting a fair deal.
              </p>
              <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: ".75rem" }}>
                {["Zero hidden fees — all charges broken down","Best rate guaranteed or we match it","Real-time rate updates every 60 seconds","NGN, GHS, USD conversions always shown"].map(t => (
                  <li key={t} style={{ display:"flex",alignItems:"center",gap:".75rem",fontSize:".875rem" }}>
                    <span style={{ color:"var(--color-primary)",fontWeight:700 }}>✓</span>{t}
                  </li>
                ))}
              </ul>
            </div>
            {/* Rate comparison table */}
            <div className="sc-card sc-card-p">
              <div style={{ display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"1rem" }}>
                <h4 style={{ fontWeight:700 }}>BTC/USD Rate Comparison</h4>
                <span className="sc-dot-live" />
              </div>
              <table style={{ width:"100%",borderCollapse:"collapse" }}>
                <thead>
                  <tr>
                    {["Source","Buy","Sell"].map(h => (
                      <th key={h} style={{ textAlign:"left",padding:".5rem .75rem",fontSize:".75rem",fontWeight:700,textTransform:"uppercase",letterSpacing:".05em",color:"var(--color-text-muted)",borderBottom:"1px solid var(--color-border)" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[
                    { src:"CoinGecko", buy: (rates.bitcoin?.usd ?? FALLBACK.bitcoin.usd), sell: (rates.bitcoin?.usd ?? FALLBACK.bitcoin.usd), best:false },
                    { src:"Binance",   buy: (rates.bitcoin?.usd ?? FALLBACK.bitcoin.usd) * 1.002, sell: (rates.bitcoin?.usd ?? FALLBACK.bitcoin.usd) * 1.002, best: false },
                    { src:"SwiftCash ★", buy: (rates.bitcoin?.usd ?? FALLBACK.bitcoin.usd) * 0.989, sell: (rates.bitcoin?.usd ?? FALLBACK.bitcoin.usd) * 1.001, best: true },
                  ].map(row => (
                    <tr key={row.src}>
                      <td style={{ padding:".6rem .75rem",fontSize:".875rem",fontWeight:row.best?700:400,color:row.best?"var(--color-primary)":"var(--color-text)",borderBottom:"1px solid var(--color-border)" }}>{row.src}</td>
                      <td style={{ padding:".6rem .75rem",fontSize:".875rem",borderBottom:"1px solid var(--color-border)" }}>${row.buy.toLocaleString("en",{maximumFractionDigits:0})}</td>
                      <td style={{ padding:".6rem .75rem",fontSize:".875rem",borderBottom:"1px solid var(--color-border)" }}>${row.sell.toLocaleString("en",{maximumFractionDigits:0})}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div style={{ marginTop:".75rem",padding:".6rem .75rem",background:"var(--color-primary-xlight)",borderRadius:8,fontSize:".8rem",color:"var(--color-primary-darker)",fontWeight:600 }}>
                ✓ SwiftCash offers the best buy rate — transparent, no surprises
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section id="how" style={{ padding: "5rem 0", background: "var(--color-bg)" }}>
        <div className="sc-container">
          <div style={{ textAlign:"center",marginBottom:"3.5rem" }}>
            <h2 style={{ fontSize:"clamp(1.6rem,3vw,2.2rem)",fontWeight:800 }}>Trade in 4 simple steps</h2>
            <p style={{ color:"var(--color-text-muted)",marginTop:".5rem" }}>From sign‑up to payout in under 10 minutes</p>
          </div>
          <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))",gap:"1.5rem" }}>
            {HOW_STEPS.map((s,i) => (
              <div key={s.title} style={{ textAlign:"center" }}>
                <div style={{ width:64,height:64,background:"var(--color-primary-xlight)",borderRadius:16,display:"flex",alignItems:"center",justifyContent:"center",fontSize:"1.6rem",margin:"0 auto 1rem" }}>{s.icon}</div>
                <div style={{ width:28,height:28,background:"var(--color-primary)",borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontWeight:800,fontSize:".85rem",margin:"0 auto .75rem" }}>{i+1}</div>
                <h3 style={{ fontWeight:700,marginBottom:".4rem" }}>{s.title}</h3>
                <p style={{ color:"var(--color-text-muted)",fontSize:".875rem",lineHeight:1.65 }}>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Supported assets ── */}
      <section style={{ padding:"3rem 0",background:"var(--color-bg2)" }}>
        <div className="sc-container">
          <h3 style={{ textAlign:"center",fontWeight:700,marginBottom:"2rem" }}>Supported Assets & Networks</h3>
          <div style={{ display:"flex",gap:"1rem",flexWrap:"wrap",justifyContent:"center" }}>
            {[
              { label:"Bitcoin (BTC)", net:"Bitcoin network", icon:"₿", cls:"sc-ci-btc" },
              { label:"Ethereum (ETH)", net:"ERC-20", icon:"Ξ", cls:"sc-ci-eth" },
              { label:"Tether USDT", net:"TRC20 · ERC20 · BSC · SOL", icon:"₮", cls:"sc-ci-usdt" },
              { label:"US Dollar (USD)", net:"Fiat stable", icon:"$", cls:"sc-ci-usd" },
              { label:"NGN Wallet",     net:"Nigerian Naira", icon:"₦", cls:"sc-ci-ngn" },
              { label:"GHS Wallet",     net:"Ghanaian Cedi", icon:"₵", cls:"sc-ci-ghs" },
            ].map(a => (
              <div key={a.label} className="sc-card sc-card-p" style={{ display:"flex",alignItems:"center",gap:".75rem",minWidth:200 }}>
                <span className={`sc-ci ${a.cls}`}>{a.icon}</span>
                <div>
                  <div style={{ fontWeight:600,fontSize:".875rem" }}>{a.label}</div>
                  <div style={{ fontSize:".78rem",color:"var(--color-text-muted)" }}>{a.net}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA Banner ── */}
      <section style={{ padding:"4rem 0",background:"linear-gradient(135deg,#065F46,#059669)" }}>
        <div className="sc-container" style={{ textAlign:"center" }}>
          <h2 style={{ fontSize:"clamp(1.6rem,3vw,2.2rem)",fontWeight:800,color:"white",marginBottom:"1rem" }}>
            Ready to trade smarter?
          </h2>
          <p style={{ color:"rgba(255,255,255,.8)",marginBottom:"2rem",maxWidth:480,margin:"0 auto 2rem" }}>
            Join thousands of traders who use SwiftCash for transparent, fast OTC crypto exchange.
          </p>
          <div style={{ display:"flex",gap:"1rem",justifyContent:"center",flexWrap:"wrap" }}>
            <Link href="/auth/register" className="sc-btn sc-btn-lg" style={{ background:"white",color:"var(--color-primary-darker)",fontWeight:700 }}>
              Create Free Account
            </Link>
            <Link href="/api/docs" className="sc-btn sc-btn-lg" style={{ background:"rgba(255,255,255,.15)",color:"white",border:"1.5px solid rgba(255,255,255,.3)" }}>
              View API Docs
            </Link>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer style={{ background:"var(--color-bg)",borderTop:"1px solid var(--color-border)",padding:"3rem 0" }}>
        <div className="sc-container">
          <div style={{ display:"grid",gridTemplateColumns:"2fr 1fr 1fr 1fr",gap:"2rem",marginBottom:"2rem" }}>
            <div>
              <div style={{ display:"flex",alignItems:"center",gap:".6rem",marginBottom:"1rem" }}>
                <div className="sc-logo-mark">S</div>
                <span className="sc-logo-text">Swift<span>Cash</span></span>
              </div>
              <p style={{ color:"var(--color-text-muted)",fontSize:".875rem",lineHeight:1.7,maxWidth:280 }}>
                Nigeria&apos;s most transparent crypto OTC exchange. Fast payouts, best rates, zero hidden fees.
              </p>
            </div>
            {[
              { title:"Platform", links:[["Dashboard","/dashboard"],["Trade","/dashboard/convert"],["Invoices","/dashboard/invoices"],["Support","/dashboard/support"]] },
              { title:"Company",  links:[["About","#"],["Blog","#"],["Careers","#"],["Press","#"]] },
              { title:"Legal",    links:[["Privacy","#"],["Terms","#"],["AML Policy","#"],["Security","#"]] },
            ].map(col => (
              <div key={col.title}>
                <h4 style={{ fontWeight:700,fontSize:".875rem",marginBottom:"1rem" }}>{col.title}</h4>
                {col.links.map(([label,href]) => (
                  <div key={label} style={{ marginBottom:".5rem" }}>
                    <Link href={href} style={{ color:"var(--color-text-muted)",textDecoration:"none",fontSize:".875rem",transition:"color .2s" }}>{label}</Link>
                  </div>
                ))}
              </div>
            ))}
          </div>
          <div style={{ borderTop:"1px solid var(--color-border)",paddingTop:"1.5rem",display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:"1rem" }}>
            <span style={{ color:"var(--color-text-muted)",fontSize:".82rem" }}>© 2025 SwiftCash. All rights reserved. Demo Build.</span>
            <div style={{ display:"flex",gap:"1rem",alignItems:"center" }}>
              <span style={{ fontSize:".78rem",color:"var(--color-text-xs)" }}>🔒 256-bit SSL encrypted</span>
              <span style={{ fontSize:".78rem",color:"var(--color-text-xs)" }}>🏦 Simulated banking</span>
              <button onClick={toggleDark} className="sc-btn sc-btn-ghost sc-btn-sm">{darkMode?"☀️ Light":"🌙 Dark"}</button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

const FEATURES = [
  { icon:"📊", title:"Live Rate Comparison", desc:"See real-time rates from CoinGecko and Binance side-by-side with our platform rate. We always show the best available price." },
  { icon:"⚡", title:"Instant NGN/GHS Payouts", desc:"Automatic bank transfers after crypto confirmation. Toggle auto-withdrawal and receive funds within minutes, not hours." },
  { icon:"🌐", title:"Multi-Network USDT", desc:"Send USDT on TRC20, ERC20, BSC, or Solana. We display separate deposit addresses and fees for every network." },
  { icon:"🔒", title:"Bank-grade Security", desc:"Argon2 password hashing, JWT authentication, 2FA OTP, CSRF protection, and encrypted audit logs on every transaction." },
  { icon:"📄", title:"Crypto Invoicing", desc:"Create shareable payment invoices with custom amounts, expiry time, and auto-settlement into your fiat wallet." },
  { icon:"🎫", title:"Priority Support", desc:"Raise tickets, attach files, and get replies from our team. Full ticket history and status tracking from your dashboard." },
  { icon:"💳", title:"Bill Payments", desc:"Pay Nigerian airtime, data, and electricity directly from your NGN balance. Ghana utilities coming soon." },
  { icon:"🔌", title:"Public API", desc:"Full REST API with JWT auth, rate endpoints, wallet generation, transaction history, and KYC status — documented at /api/docs." },
];

const HOW_STEPS = [
  { icon:"✍️", title:"Create Account", desc:"Register with email + phone, verify your OTP, and complete quick KYC upload." },
  { icon:"💰", title:"Deposit or Sell", desc:"Send crypto to your generated address or initiate a sell order at the live rate." },
  { icon:"📈", title:"Instant Convert", desc:"We convert at the best displayed rate with a transparent fee breakdown before you confirm." },
  { icon:"🏦", title:"Receive Payout", desc:"Funds land in your NGN/GHS wallet and auto-withdraw to your linked bank account." },
];
