"use client";
import { useState, useEffect } from "react";
import { getKycDocs, updateKycDoc, updateUser, getUserById, type KycDoc } from "@/lib/store";

export default function AdminKycPage() {
  const [docs, setDocs] = useState<KycDoc[]>([]);
  const [filter, setFilter] = useState("pending");
  const [comment, setComment] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState<string | null>(null);

  function load() {
    const all = getKycDocs();
    setDocs(filter === "all" ? all : all.filter(d => d.status === filter));
  }

  useEffect(() => { load(); }, [filter]);

  async function handleAction(doc: KycDoc, action: "approved" | "rejected") {
    setLoading(doc.id);
    await new Promise(r => setTimeout(r, 600));
    updateKycDoc(doc.id, { status: action, adminComment: comment[doc.id] ?? "" });
    // Check if all docs for this user are approved → mark verified
    const allDocs = getKycDocs().filter(d => d.userId === doc.userId);
    const updated = allDocs.map(d => d.id === doc.id ? { ...d, status: action } : d);
    if (action === "approved" && updated.length >= 3 && updated.every(d => d.status === "approved")) {
      updateUser(doc.userId, { kycStatus: "verified" });
    } else if (action === "rejected") {
      updateUser(doc.userId, { kycStatus: "rejected", kycComment: comment[doc.id] ?? "Document rejected." });
    }
    setLoading(null); load();
  }

  const groupedByUser: Record<string, { user: ReturnType<typeof getUserById>; docs: KycDoc[] }> = {};
  docs.forEach(d => {
    if (!groupedByUser[d.userId]) groupedByUser[d.userId] = { user: getUserById(d.userId), docs: [] };
    groupedByUser[d.userId].docs.push(d);
  });

  const docTypeLabel: Record<string, string> = { id:"Government ID", selfie:"Selfie with ID", proof:"Proof of Address" };
  const statusIcon: Record<string, string> = { pending:"⏳", approved:"✅", rejected:"❌" };

  return (
    <div>
      <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"1.5rem" }}>
        <div>
          <h2 style={{ fontWeight:800,fontSize:"1.3rem",color:"#F1F5F9" }}>KYC Review Queue</h2>
          <p style={{ color:"#94A3B8",fontSize:".875rem" }}>Review and approve/reject identity documents</p>
        </div>
        <div className="sc-tabs" style={{ background:"#1E293B" }}>
          {[["pending","⏳ Pending"],["approved","✅ Approved"],["rejected","❌ Rejected"],["all","All"]].map(([k,l]) => (
            <button key={k} className={`sc-tab${filter===k?" sc-active":""}`} onClick={() => setFilter(k)} style={{ color:filter===k?"var(--color-primary)":"#94A3B8" }}>{l}</button>
          ))}
        </div>
      </div>

      {Object.keys(groupedByUser).length === 0 ? (
        <div style={{ background:"#1E293B",border:"1px solid #334155",borderRadius:12,padding:"3rem",textAlign:"center",color:"#94A3B8" }}>
          No {filter} documents
        </div>
      ) : (
        Object.entries(groupedByUser).map(([uid, { user, docs: userDocs }]) => (
          <div key={uid} style={{ background:"#1E293B",border:"1px solid #334155",borderRadius:12,padding:"1.5rem",marginBottom:"1rem" }}>
            <div style={{ display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"1rem" }}>
              <div style={{ display:"flex",alignItems:"center",gap:".75rem" }}>
                <div style={{ width:36,height:36,borderRadius:"50%",background:"linear-gradient(135deg,#10B981,#065F46)",display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontWeight:700,fontSize:".9rem" }}>
                  {user?.fullName?.charAt(0) ?? "?"}
                </div>
                <div>
                  <div style={{ fontWeight:600,color:"#F1F5F9" }}>{user?.fullName ?? "(unknown)"}</div>
                  <div style={{ fontSize:".78rem",color:"#94A3B8" }}>{user?.email} · {uid}</div>
                </div>
              </div>
              <span className={`sc-badge ${{ none:"sc-badge-gray",pending:"sc-badge-warning",verified:"sc-badge-success",rejected:"sc-badge-danger" }[user?.kycStatus ?? "none"]}`}>
                {user?.kycStatus ?? "none"}
              </span>
            </div>

            <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(220px,1fr))",gap:".75rem" }}>
              {userDocs.map(doc => (
                <div key={doc.id} style={{ background:"#0F172A",border:"1px solid #334155",borderRadius:10,padding:"1rem" }}>
                  <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:".6rem" }}>
                    <span style={{ fontWeight:600,fontSize:".82rem",color:"#F1F5F9" }}>{docTypeLabel[doc.type]}</span>
                    <span>{statusIcon[doc.status]}</span>
                  </div>
                  <div style={{ fontSize:".78rem",color:"#94A3B8",marginBottom:".75rem" }}>
                    📁 {doc.fileName}<br />
                    Submitted {new Date(doc.createdAt).toLocaleDateString()}
                    {doc.adminComment && <div style={{ marginTop:".3rem",color:"#F87171" }}>Note: {doc.adminComment}</div>}
                  </div>
                  {doc.status === "pending" && (
                    <>
                      <input type="text" value={comment[doc.id]??""} onChange={e => setComment(c => ({...c,[doc.id]:e.target.value}))}
                        placeholder="Admin comment (optional)" style={{ width:"100%",padding:".4rem .6rem",borderRadius:6,border:"1px solid #334155",background:"#1E293B",color:"#F1F5F9",fontSize:".78rem",fontFamily:"inherit",marginBottom:".5rem" }} />
                      <div style={{ display:"flex",gap:".4rem" }}>
                        <button onClick={() => handleAction(doc,"approved")} className="sc-btn sc-btn-primary sc-btn-sm" disabled={loading===doc.id} style={{ flex:1 }}>
                          {loading===doc.id ? <span className="sc-spinner" /> : "✓ Approve"}
                        </button>
                        <button onClick={() => handleAction(doc,"rejected")} className="sc-btn sc-btn-danger sc-btn-sm" disabled={loading===doc.id} style={{ flex:1 }}>
                          ✕ Reject
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
