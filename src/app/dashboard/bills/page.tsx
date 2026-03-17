"use client";
import { useState, useEffect } from "react";
import { getCurrentUser, getWalletBalance, addTransaction, updateWalletBalance } from "@/lib/store";

type BillType = "airtime" | "data" | "electricity";

const PROVIDERS: Record<BillType, string[]> = {
  airtime:     ["MTN","Airtel","Glo","9mobile"],
  data:        ["MTN Data","Airtel Data","Glo Data","9mobile Data"],
  electricity: ["EKEDC","IKEDC","AEDC","PHED","JED","KAEDB","EEDC","IBEDC"],
};

const DATA_PLANS: Record<string, {label:string;amount:number}[]> = {
  "MTN Data":    [{label:"500 MB - 30 days",amount:250},{label:"1 GB - 30 days",amount:450},{label:"2 GB - 30 days",amount:750},{label:"5 GB - 30 days",amount:1500},{label:"10 GB - 30 days",amount:2500}],
  "Airtel Data": [{label:"1 GB - 30 days",amount:500},{label:"2 GB - 30 days",amount:800},{label:"5 GB - 30 days",amount:1600}],
  "Glo Data":    [{label:"1 GB - 30 days",amount:400},{label:"2 GB - 30 days",amount:700},{label:"5 GB - 30 days",amount:1200}],
  "9mobile Data":[{label:"500 MB - 30 days",amount:300},{label:"1.5 GB - 30 days",amount:500},{label:"4 GB - 30 days",amount:1200}],
};

export default function BillsPage() {
  const [activeTab, setActiveTab] = useState<BillType>("airtime");
  const [provider, setProvider] = useState("");
  const [amount, setAmount] = useState("");
  const [phone, setPhone] = useState("");
  const [meterNumber, setMeterNumber] = useState("");
  const [selectedPlan, setSelectedPlan] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [ngnBalance, setNgnBalance] = useState(0);
  const [userId, setUserId] = useState("");
  const [history, setHistory] = useState<{id:string;desc:string;amount:number;date:string}[]>([]);

  useEffect(() => {
    const u = getCurrentUser();
    if (u) { setUserId(u.id); setNgnBalance(getWalletBalance(u.id, "NGN")); }
  }, []);

  function refreshBalance() {
    if (userId) setNgnBalance(getWalletBalance(userId, "NGN"));
  }

  async function handlePay(e: React.FormEvent) {
    e.preventDefault();
    const payAmount = activeTab === "data" && selectedPlan
      ? DATA_PLANS[provider]?.find(p => p.label === selectedPlan)?.amount ?? 0
      : parseFloat(amount) || 0;

    if (payAmount <= 0) { setError("Enter a valid amount."); return; }
    if (payAmount > ngnBalance) { setError(`Insufficient NGN balance. You have ₦${ngnBalance.toLocaleString()}`); return; }
    if (activeTab !== "electricity" && !phone) { setError("Phone number is required."); return; }
    if (activeTab === "electricity" && !meterNumber) { setError("Meter number is required."); return; }

    setError(""); setLoading(true);
    await new Promise(r => setTimeout(r, 1200));

    const desc = activeTab === "airtime"
      ? `${provider} Airtime ₦${payAmount.toLocaleString()}`
      : activeTab === "data"
      ? `${selectedPlan} - ${provider}`
      : `${provider} Electricity ₦${payAmount.toLocaleString()}`;

    updateWalletBalance(userId, "NGN", undefined, -payAmount);
    addTransaction({ userId, type:"bill", asset:"NGN", amount:payAmount, status:"confirmed", description:desc });
    setHistory(h => [{ id: Date.now().toString(), desc, amount: payAmount, date: new Date().toLocaleString() }, ...h]);
    refreshBalance();

    setSuccess(`✓ ${desc} — paid successfully!`);
    setAmount(""); setPhone(""); setMeterNumber(""); setSelectedPlan("");
    setLoading(false);
    setTimeout(() => setSuccess(""), 5000);
  }

  const tabs: { key: BillType; label: string; icon: string }[] = [
    { key: "airtime",     label: "Airtime",     icon: "📱" },
    { key: "data",        label: "Data",         icon: "🌐" },
    { key: "electricity", label: "Electricity",  icon: "⚡" },
  ];

  return (
    <div style={{ maxWidth:640 }}>
      <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"1.5rem" }}>
        <div>
          <h2 style={{ fontWeight:800,fontSize:"1.3rem" }}>Bill Payments</h2>
          <p style={{ color:"var(--color-text-muted)",fontSize:".875rem" }}>Pay bills directly from your NGN wallet</p>
        </div>
        <div style={{ textAlign:"right" }}>
          <div style={{ fontSize:".78rem",color:"var(--color-text-muted)" }}>NGN Balance</div>
          <div style={{ fontWeight:800,fontSize:"1.1rem",color:"var(--color-primary)" }}>₦{ngnBalance.toLocaleString("en",{minimumFractionDigits:2})}</div>
        </div>
      </div>

      {success && <div className="sc-alert sc-alert-success" style={{ marginBottom:"1rem" }}>{success}</div>}

      <div className="sc-card sc-card-p">
        <div className="sc-tabs" style={{ marginBottom:"1.5rem" }}>
          {tabs.map(t => (
            <button key={t.key} className={`sc-tab${activeTab===t.key?" sc-active":""}`}
              onClick={() => { setActiveTab(t.key); setProvider(""); setAmount(""); setError(""); }}>
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        <form onSubmit={handlePay}>
          {error && <div className="sc-alert sc-alert-danger">⚠️ {error}</div>}

          <div style={{ marginBottom:"1rem" }}>
            <label className="sc-label">Provider</label>
            <select className="sc-select" value={provider} onChange={e => setProvider(e.target.value)} required>
              <option value="">Select provider…</option>
              {PROVIDERS[activeTab].map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>

          {activeTab === "airtime" && (
            <>
              <div style={{ marginBottom:"1rem" }}>
                <label className="sc-label">Phone Number</label>
                <input type="tel" className="sc-input" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+234 801 234 5678" required />
              </div>
              <div style={{ marginBottom:"1rem" }}>
                <label className="sc-label">Amount (₦)</label>
                <div className="sc-input-group">
                  <input type="number" className="sc-input" value={amount} onChange={e => setAmount(e.target.value)} placeholder="100" min="50" max="50000" required />
                  <span className="sc-input-addon">NGN</span>
                </div>
                <div style={{ display:"flex",gap:".4rem",marginTop:".4rem",flexWrap:"wrap" }}>
                  {[100,200,500,1000,2000,5000].map(v => (
                    <button key={v} type="button" className="sc-btn sc-btn-sm sc-btn-ghost" onClick={() => setAmount(String(v))}>₦{v.toLocaleString()}</button>
                  ))}
                </div>
              </div>
            </>
          )}

          {activeTab === "data" && provider && DATA_PLANS[provider] && (
            <>
              <div style={{ marginBottom:"1rem" }}>
                <label className="sc-label">Phone Number</label>
                <input type="tel" className="sc-input" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+234 801 234 5678" required />
              </div>
              <div style={{ marginBottom:"1rem" }}>
                <label className="sc-label">Data Plan</label>
                <div style={{ display:"flex",flexDirection:"column",gap:".5rem" }}>
                  {DATA_PLANS[provider].map(plan => (
                    <label key={plan.label} style={{ display:"flex",justifyContent:"space-between",alignItems:"center",padding:".75rem 1rem",border:`1.5px solid ${selectedPlan===plan.label?"var(--color-primary)":"var(--color-border)"}`,borderRadius:8,cursor:"pointer",background:selectedPlan===plan.label?"var(--color-primary-xlight)":"var(--color-bg)",transition:"all .2s" }}>
                      <div style={{ display:"flex",alignItems:"center",gap:".75rem" }}>
                        <input type="radio" name="plan" value={plan.label} checked={selectedPlan===plan.label} onChange={() => setSelectedPlan(plan.label)} />
                        <span style={{ fontWeight:500,fontSize:".875rem" }}>{plan.label}</span>
                      </div>
                      <span style={{ fontWeight:700,color:"var(--color-primary)" }}>₦{plan.amount.toLocaleString()}</span>
                    </label>
                  ))}
                </div>
              </div>
            </>
          )}

          {activeTab === "electricity" && (
            <>
              <div style={{ marginBottom:"1rem" }}>
                <label className="sc-label">Meter Number</label>
                <input type="text" className="sc-input" value={meterNumber} onChange={e => setMeterNumber(e.target.value)} placeholder="04123456789" required />
              </div>
              <div style={{ marginBottom:"1rem" }}>
                <label className="sc-label">Amount (₦)</label>
                <div className="sc-input-group">
                  <input type="number" className="sc-input" value={amount} onChange={e => setAmount(e.target.value)} placeholder="1000" min="500" required />
                  <span className="sc-input-addon">NGN</span>
                </div>
                <div style={{ display:"flex",gap:".4rem",marginTop:".4rem",flexWrap:"wrap" }}>
                  {[1000,2000,5000,10000].map(v => <button key={v} type="button" className="sc-btn sc-btn-sm sc-btn-ghost" onClick={() => setAmount(String(v))}>₦{v.toLocaleString()}</button>)}
                </div>
              </div>
            </>
          )}

          <div style={{ background:"var(--color-bg2)",borderRadius:8,padding:".75rem 1rem",marginBottom:"1.25rem",fontSize:".82rem",color:"var(--color-text-muted)" }}>
            💡 Bills are processed instantly and your NGN balance is deducted. A token/receipt will be sent to your email (simulated).
          </div>

          <button type="submit" className="sc-btn sc-btn-primary sc-btn-full sc-btn-lg" disabled={loading || !provider}>
            {loading ? <><span className="sc-spinner" />Processing payment…</> : `Pay Now`}
          </button>
        </form>
      </div>

      {/* Payment history */}
      {history.length > 0 && (
        <div className="sc-card sc-card-p" style={{ marginTop:"1.5rem" }}>
          <h3 style={{ fontWeight:700,marginBottom:".75rem",fontSize:".95rem" }}>Recent Payments</h3>
          {history.map(h => (
            <div key={h.id} style={{ display:"flex",justifyContent:"space-between",alignItems:"center",padding:".6rem 0",borderBottom:"1px solid var(--color-border)" }}>
              <div>
                <div style={{ fontWeight:500,fontSize:".875rem" }}>{h.desc}</div>
                <div style={{ fontSize:".75rem",color:"var(--color-text-muted)" }}>{h.date}</div>
              </div>
              <div style={{ display:"flex",alignItems:"center",gap:".5rem" }}>
                <span style={{ fontWeight:700,color:"var(--color-danger)",fontSize:".875rem" }}>-₦{h.amount.toLocaleString()}</span>
                <span className="sc-badge sc-badge-success">paid</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
