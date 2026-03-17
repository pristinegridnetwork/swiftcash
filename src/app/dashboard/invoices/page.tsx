"use client";
import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { getCurrentUser, getUserInvoices, createInvoice, updateInvoice, updateWalletBalance, addTransaction, type Invoice } from "@/lib/store";

export default function InvoicesPage() {
  const params = useSearchParams();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [showForm, setShowForm] = useState(params.get("new") === "1");
  const [asset, setAsset] = useState("USDT");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [expiry, setExpiry] = useState("24");
  const [loading, setLoading] = useState(false);
  const [simLoading, setSimLoading] = useState<string | null>(null);
  const [success, setSuccess] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const [userId, setUserId] = useState("");

  useEffect(() => {
    const u = getCurrentUser();
    if (u) { setUserId(u.id); setInvoices(getUserInvoices(u.id)); }
  }, []);

  function refresh() {
    if (userId) setInvoices(getUserInvoices(userId));
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!amount || !description) return;
    setLoading(true);
    await new Promise(r => setTimeout(r, 600));
    const expiresAt = new Date(Date.now() + parseInt(expiry) * 3600000).toISOString();
    createInvoice({ userId, asset, amount: parseFloat(amount), description, status: "pending", expiresAt });
    refresh(); setShowForm(false); setLoading(false); setAmount(""); setDescription("");
  }

  async function simulatePayment(inv: Invoice) {
    setSimLoading(inv.id);
    await new Promise(r => setTimeout(r, 1800));
    updateInvoice(inv.id, { status:"paid", settledAmount: inv.amount });
    updateWalletBalance(userId, inv.asset, undefined, inv.amount);
    addTransaction({ userId, type:"invoice", asset:inv.asset, amount:inv.amount, status:"confirmed", description:`Invoice payment: ${inv.description}`, confirmedAt:new Date().toISOString() });
    setSimLoading(null);
    setSuccess(`✓ Invoice "${inv.description}" paid — ${inv.amount} ${inv.asset} credited`);
    refresh();
    setTimeout(() => setSuccess(""), 5000);
  }

  function copyLink(inv: Invoice) {
    const link = `${window.location.origin}/invoice/${inv.id}`;
    navigator.clipboard.writeText(link).catch(() => {});
    setCopied(inv.id); setTimeout(() => setCopied(null), 2000);
  }

  const statusBadge = (s: string) => ({ pending:"sc-badge-warning", paid:"sc-badge-success", expired:"sc-badge-gray" }[s] ?? "sc-badge-gray");

  return (
    <div>
      <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"1.5rem" }}>
        <div>
          <h2 style={{ fontWeight:800,fontSize:"1.3rem" }}>Crypto Invoices</h2>
          <p style={{ color:"var(--color-text-muted)",fontSize:".875rem" }}>Create payment requests, share links, track payments</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="sc-btn sc-btn-primary">
          {showForm ? "✕ Cancel" : "＋ New Invoice"}
        </button>
      </div>

      {success && <div className="sc-alert sc-alert-success" style={{ marginBottom:"1rem" }}>{success}</div>}

      {/* Create form */}
      {showForm && (
        <div className="sc-card sc-card-p sc-fade-in" style={{ marginBottom:"1.5rem" }}>
          <h3 style={{ fontWeight:700,marginBottom:"1.25rem" }}>New Invoice</h3>
          <form onSubmit={handleCreate}>
            <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:"1rem" }}>
              <div>
                <label className="sc-label">Asset</label>
                <select className="sc-select" value={asset} onChange={e => setAsset(e.target.value)}>
                  <option value="USDT">USDT</option>
                  <option value="BTC">BTC</option>
                  <option value="ETH">ETH</option>
                </select>
              </div>
              <div>
                <label className="sc-label">Amount</label>
                <div className="sc-input-group">
                  <input type="number" className="sc-input" value={amount} onChange={e => setAmount(e.target.value)} placeholder="100" min="1" step="any" required />
                  <span className="sc-input-addon">{asset}</span>
                </div>
              </div>
            </div>
            <div style={{ marginTop:"1rem" }}>
              <label className="sc-label">Description / Notes</label>
              <input type="text" className="sc-input" value={description} onChange={e => setDescription(e.target.value)} placeholder="e.g. Payment for web design services" required />
            </div>
            <div style={{ marginTop:"1rem",marginBottom:"1.25rem" }}>
              <label className="sc-label">Expires in</label>
              <select className="sc-select" value={expiry} onChange={e => setExpiry(e.target.value)}>
                {[["1","1 hour"],["6","6 hours"],["24","24 hours"],["72","3 days"],["168","7 days"]].map(([v,l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
            <button type="submit" className="sc-btn sc-btn-primary" disabled={loading}>
              {loading ? <><span className="sc-spinner" />Creating…</> : "Create Invoice"}
            </button>
          </form>
        </div>
      )}

      {/* Invoice list */}
      {invoices.length === 0 && !showForm ? (
        <div className="sc-card sc-card-p" style={{ textAlign:"center",padding:"3rem" }}>
          <div style={{ fontSize:"3rem",marginBottom:"1rem" }}>📄</div>
          <h3 style={{ fontWeight:700,marginBottom:".5rem" }}>No invoices yet</h3>
          <p style={{ color:"var(--color-text-muted)",marginBottom:"1.25rem" }}>Create your first crypto invoice and share it with anyone.</p>
          <button onClick={() => setShowForm(true)} className="sc-btn sc-btn-primary">Create Invoice</button>
        </div>
      ) : (
        <div style={{ display:"grid",gap:"1rem" }}>
          {invoices.map(inv => (
            <div key={inv.id} className="sc-card sc-card-p" style={{ display:"grid",gridTemplateColumns:"1fr auto",gap:"1rem",alignItems:"start" }}>
              <div>
                <div style={{ display:"flex",alignItems:"center",gap:".6rem",marginBottom:".4rem" }}>
                  <h4 style={{ fontWeight:700,fontSize:".95rem" }}>{inv.description}</h4>
                  <span className={`sc-badge ${statusBadge(inv.status)}`}>{inv.status}</span>
                </div>
                <div style={{ display:"flex",gap:"1.5rem",flexWrap:"wrap",fontSize:".82rem",color:"var(--color-text-muted)",marginBottom:".6rem" }}>
                  <span><strong style={{ color:"var(--color-text)" }}>{inv.amount} {inv.asset}</strong></span>
                  <span>Created {new Date(inv.createdAt).toLocaleDateString()}</span>
                  <span>Expires {new Date(inv.expiresAt).toLocaleDateString()}</span>
                  {inv.settledAmount && <span style={{ color:"var(--color-primary)" }}>✓ Settled {inv.settledAmount} {inv.asset}</span>}
                </div>
                {/* Shareable link */}
                <div style={{ display:"flex",alignItems:"center",gap:".5rem",marginTop:".4rem" }}>
                  <code style={{ fontSize:".75rem",background:"var(--color-bg2)",padding:".2rem .5rem",borderRadius:4,color:"var(--color-text-muted)",flex:1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" }}>
                    {typeof window !== "undefined" ? `${window.location.origin}/invoice/${inv.id}` : `/invoice/${inv.id}`}
                  </code>
                  <button onClick={() => copyLink(inv)} className={`sc-copy${copied===inv.id?" sc-copy-done":""}`}>
                    {copied === inv.id ? "✓ Copied" : "Copy"}
                  </button>
                </div>
              </div>
              <div style={{ display:"flex",flexDirection:"column",gap:".5rem",alignItems:"flex-end" }}>
                {inv.status === "pending" && (
                  <button onClick={() => simulatePayment(inv)} className="sc-btn sc-btn-primary sc-btn-sm" disabled={simLoading === inv.id}>
                    {simLoading === inv.id ? <><span className="sc-spinner" />Simulating…</> : "⚡ Simulate Pay"}
                  </button>
                )}
                <button className="sc-btn sc-btn-ghost sc-btn-sm" onClick={() => copyLink(inv)}>🔗 Share</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
