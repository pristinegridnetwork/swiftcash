"use client";
import { useState, useEffect } from "react";
import { getTransactions, updateTransaction, getUserById, type Transaction } from "@/lib/store";

export default function AdminTransactionsPage() {
  const [txs, setTxs] = useState<Transaction[]>([]);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState<string | null>(null);
  const [detail, setDetail] = useState<Transaction | null>(null);

  function load() {
    let all = getTransactions().sort((a,b) => new Date(b.createdAt).getTime()-new Date(a.createdAt).getTime());
    if (filter !== "all") all = all.filter(t => t.status === filter);
    if (search) all = all.filter(t => t.userId.includes(search) || t.description.toLowerCase().includes(search.toLowerCase()) || t.asset.toLowerCase().includes(search.toLowerCase()));
    setTxs(all);
  }

  useEffect(() => { load(); }, [filter, search]);

  async function confirm(tx: Transaction) {
    setLoading(tx.id);
    await new Promise(r => setTimeout(r, 800));
    updateTransaction(tx.id, { status:"confirmed", confirmedAt: new Date().toISOString() });
    load(); setLoading(null);
  }

  async function reverse(tx: Transaction) {
    setLoading(tx.id);
    await new Promise(r => setTimeout(r, 800));
    updateTransaction(tx.id, { status:"reversed" });
    load(); setLoading(null);
  }

  const statusBadge = (s: string) => ({ confirmed:"sc-badge-success",pending:"sc-badge-warning",failed:"sc-badge-danger",reversed:"sc-badge-gray" }[s]??"sc-badge-gray");
  const typeIcon: Record<string,string> = { sell:"📉",buy:"📈",bill:"💳",invoice:"📄",withdrawal:"🏦",deposit:"💸" };

  return (
    <div>
      <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"1.5rem",flexWrap:"wrap",gap:"1rem" }}>
        <div>
          <h2 style={{ fontWeight:800,fontSize:"1.3rem",color:"#F1F5F9" }}>Transactions</h2>
          <p style={{ color:"#94A3B8",fontSize:".875rem" }}>{txs.length} records</p>
        </div>
        <div style={{ display:"flex",gap:".75rem",flexWrap:"wrap" }}>
          <input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search…"
            style={{ padding:".5rem .9rem",borderRadius:8,border:"1px solid #334155",background:"#1E293B",color:"#F1F5F9",fontSize:".82rem",fontFamily:"inherit",width:200,outline:"none" }} />
          <div className="sc-tabs" style={{ background:"#1E293B" }}>
            {[["all","All"],["pending","Pending"],["confirmed","Confirmed"],["failed","Failed"]].map(([k,l]) => (
              <button key={k} className={`sc-tab${filter===k?" sc-active":""}`} onClick={() => setFilter(k)} style={{ color:filter===k?"var(--color-primary)":"#94A3B8" }}>{l}</button>
            ))}
          </div>
        </div>
      </div>

      <div style={{ background:"#1E293B",borderRadius:12,border:"1px solid #334155",overflow:"hidden" }}>
        <div style={{ overflowX:"auto" }}>
          <table style={{ width:"100%",borderCollapse:"collapse" }}>
            <thead>
              <tr>
                {["Type","User","Asset","Amount","Fiat","Fee","Status","Date","Actions"].map(h => (
                  <th key={h} style={{ textAlign:"left",padding:".65rem .85rem",fontSize:".72rem",fontWeight:700,textTransform:"uppercase",color:"#64748B",borderBottom:"1px solid #334155",background:"#162032",whiteSpace:"nowrap" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {txs.map(tx => {
                const u = getUserById(tx.userId);
                return (
                  <tr key={tx.id} onClick={() => setDetail(detail?.id===tx.id?null:tx)} style={{ cursor:"pointer",borderBottom:"1px solid #1a2d40",background:detail?.id===tx.id?"rgba(16,185,129,.05)":"transparent" }}>
                    <td style={{ padding:".65rem .85rem",fontSize:".85rem",color:"#F1F5F9" }}>{typeIcon[tx.type]} {tx.type}</td>
                    <td style={{ padding:".65rem .85rem",fontSize:".78rem",color:"#94A3B8",maxWidth:120,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" }}>{u?.fullName ?? tx.userId.slice(0,8)}</td>
                    <td style={{ padding:".65rem .85rem",fontWeight:600,color:"#F1F5F9",fontSize:".85rem" }}>{tx.asset}</td>
                    <td style={{ padding:".65rem .85rem",fontWeight:600,color:"#F1F5F9",fontSize:".85rem" }}>{tx.amount}</td>
                    <td style={{ padding:".65rem .85rem",fontSize:".82rem",color:"#94A3B8",whiteSpace:"nowrap" }}>
                      {tx.fiatAmount ? `${tx.fiatCurrency==="NGN"?"₦":"$"}${tx.fiatAmount.toLocaleString("en",{maximumFractionDigits:0})}` : "—"}
                    </td>
                    <td style={{ padding:".65rem .85rem",fontSize:".78rem",color:"#94A3B8" }}>{tx.fee?.toFixed(6) ?? "—"}</td>
                    <td style={{ padding:".65rem .85rem" }}><span className={`sc-badge ${statusBadge(tx.status)}`}>{tx.status}</span></td>
                    <td style={{ padding:".65rem .85rem",fontSize:".75rem",color:"#64748B",whiteSpace:"nowrap" }}>{new Date(tx.createdAt).toLocaleDateString()}</td>
                    <td style={{ padding:".65rem .85rem" }} onClick={e => e.stopPropagation()}>
                      <div style={{ display:"flex",gap:".35rem" }}>
                        {tx.status === "pending" && (
                          <button onClick={() => confirm(tx)} className="sc-btn sc-btn-primary sc-btn-sm" disabled={loading===tx.id}>
                            {loading===tx.id ? <span className="sc-spinner" /> : "✓"}
                          </button>
                        )}
                        {tx.status === "confirmed" && (
                          <button onClick={() => reverse(tx)} className="sc-btn sc-btn-danger sc-btn-sm" disabled={loading===tx.id}>
                            {loading===tx.id ? <span className="sc-spinner" /> : "↩"}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {txs.length === 0 && <div style={{ padding:"3rem",textAlign:"center",color:"#94A3B8" }}>No transactions</div>}
      </div>

      {/* Detail panel */}
      {detail && (
        <div style={{ background:"#1E293B",borderRadius:12,border:"1px solid #334155",padding:"1.25rem",marginTop:"1rem" }}>
          <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"1rem" }}>
            <h3 style={{ fontWeight:700,color:"#F1F5F9",fontSize:".95rem" }}>Transaction Detail</h3>
            <button onClick={() => setDetail(null)} style={{ background:"none",border:"none",color:"#94A3B8",cursor:"pointer",fontSize:"1.2rem" }}>✕</button>
          </div>
          <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:".75rem" }}>
            {[["ID",detail.id],["Type",detail.type],["Asset",detail.asset],["Amount",String(detail.amount)],["Fiat",detail.fiatAmount?`${detail.fiatCurrency} ${detail.fiatAmount}`:"n/a"],["Rate",detail.rate?`$${detail.rate}`:"n/a"],["Platform Fee",detail.platformFee?.toFixed(8)??"n/a"],["Network Fee",detail.networkFee?.toFixed(8)??"n/a"],["Status",detail.status],["Description",detail.description],["TX Hash",detail.txHash??"n/a"],["Created",new Date(detail.createdAt).toLocaleString()]].map(([k,v]) => (
              <div key={k} style={{ fontSize:".82rem" }}>
                <span style={{ color:"#64748B" }}>{k}: </span>
                <span style={{ color:"#F1F5F9",fontWeight:500,wordBreak:"break-all" }}>{v}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
