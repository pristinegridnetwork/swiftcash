"use client";
import { useState, useEffect } from "react";
import { getTickets, addTicketReply, updateTicket, getUserById, type Ticket } from "@/lib/store";

export default function AdminTicketsPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [filter, setFilter] = useState("open");
  const [activeTicket, setActiveTicket] = useState<Ticket | null>(null);
  const [replyMsg, setReplyMsg] = useState("");
  const [replyLoading, setReplyLoading] = useState(false);

  function load() {
    const all = getTickets().sort((a,b) => new Date(b.createdAt).getTime()-new Date(a.createdAt).getTime());
    setTickets(filter === "all" ? all : all.filter(t => t.status === filter || (filter === "open" && t.status === "in_progress")));
  }

  useEffect(() => { load(); }, [filter]);

  function refreshActive() {
    load();
    if (activeTicket) {
      const t = getTickets().find(t => t.id === activeTicket.id);
      setActiveTicket(t ?? null);
    }
  }

  async function handleReply(e: React.FormEvent) {
    e.preventDefault();
    if (!activeTicket || !replyMsg) return;
    setReplyLoading(true);
    await new Promise(r => setTimeout(r, 500));
    addTicketReply(activeTicket.id, { sender:"admin", message: replyMsg });
    setReplyMsg(""); refreshActive(); setReplyLoading(false);
  }

  async function handleClose(id: string) {
    updateTicket(id, { status:"closed" });
    refreshActive();
    if (activeTicket?.id === id) setActiveTicket(null);
  }

  const statusCls: Record<string,string> = { open:"sc-badge-success",in_progress:"sc-badge-info",closed:"sc-badge-gray" };
  const priorityCls: Record<string,string> = { low:"sc-badge-gray",medium:"sc-badge-warning",high:"sc-badge-danger" };

  return (
    <div style={{ display:"grid",gridTemplateColumns: activeTicket ? "1fr 1fr" : "1fr",gap:"1.5rem" }}>
      <div>
        <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"1.5rem",flexWrap:"wrap",gap:"1rem" }}>
          <div>
            <h2 style={{ fontWeight:800,fontSize:"1.3rem",color:"#F1F5F9" }}>Support Tickets</h2>
            <p style={{ color:"#94A3B8",fontSize:".875rem" }}>{tickets.length} ticket{tickets.length!==1?"s":""}</p>
          </div>
          <div className="sc-tabs" style={{ background:"#1E293B" }}>
            {[["open","Open"],["closed","Closed"],["all","All"]].map(([k,l]) => (
              <button key={k} className={`sc-tab${filter===k?" sc-active":""}`} onClick={() => { setFilter(k); setActiveTicket(null); }} style={{ color:filter===k?"var(--color-primary)":"#94A3B8" }}>{l}</button>
            ))}
          </div>
        </div>

        {tickets.length === 0 ? (
          <div style={{ background:"#1E293B",borderRadius:12,border:"1px solid #334155",padding:"3rem",textAlign:"center",color:"#94A3B8" }}>No {filter} tickets</div>
        ) : (
          tickets.map(t => {
            const user = getUserById(t.userId);
            return (
              <div key={t.id}
                onClick={() => setActiveTicket(activeTicket?.id===t.id?null:t)}
                style={{ background:activeTicket?.id===t.id?"rgba(16,185,129,.08)":"#1E293B",border:`1px solid ${activeTicket?.id===t.id?"#10B981":"#334155"}`,borderRadius:10,padding:"1rem 1.25rem",marginBottom:".75rem",cursor:"pointer",transition:"all .2s",borderLeft:`4px solid ${t.status!=="closed"?"#10B981":"#475569"}` }}>
                <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start" }}>
                  <div>
                    <div style={{ fontWeight:600,color:"#F1F5F9",marginBottom:".3rem" }}>{t.subject}</div>
                    <div style={{ fontSize:".78rem",color:"#94A3B8" }}>{user?.fullName ?? t.userId} · {user?.email}</div>
                  </div>
                  <div style={{ textAlign:"right",flexShrink:0,marginLeft:"1rem" }}>
                    <div style={{ display:"flex",gap:".3rem",flexWrap:"wrap",justifyContent:"flex-end",marginBottom:".3rem" }}>
                      <span className={`sc-badge ${statusCls[t.status]}`}>{t.status}</span>
                      <span className={`sc-badge ${priorityCls[t.priority]}`}>{t.priority}</span>
                    </div>
                    <div style={{ fontSize:".72rem",color:"#64748B" }}>{new Date(t.createdAt).toLocaleDateString()}</div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {activeTicket && (
        <div style={{ background:"#1E293B",borderRadius:12,border:"1px solid #334155",padding:"1.25rem" }} className="sc-fade-in">
          <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"1rem" }}>
            <h3 style={{ fontWeight:700,color:"#F1F5F9",fontSize:".95rem" }}>{activeTicket.subject}</h3>
            <div style={{ display:"flex",gap:".5rem" }}>
              {activeTicket.status !== "closed" && (
                <button onClick={() => handleClose(activeTicket.id)} className="sc-btn sc-btn-sm sc-btn-ghost" style={{ color:"#94A3B8",borderColor:"#334155" }}>Close Ticket</button>
              )}
              <button onClick={() => setActiveTicket(null)} style={{ background:"none",border:"none",color:"#94A3B8",cursor:"pointer",fontSize:"1.1rem" }}>✕</button>
            </div>
          </div>

          <div style={{ maxHeight:380,overflowY:"auto",display:"flex",flexDirection:"column",gap:".6rem",marginBottom:"1rem",paddingRight:".25rem" }}>
            {activeTicket.replies.map(r => (
              <div key={r.id} style={{
                alignSelf:r.sender==="admin"?"flex-start":"flex-end",maxWidth:"85%",
                background:r.sender==="admin"?"rgba(16,185,129,.1)":"#0F172A",
                border:`1px solid ${r.sender==="admin"?"#10B981":"#334155"}`,
                borderRadius:10,padding:".75rem 1rem",
              }}>
                <div style={{ display:"flex",gap:".75rem",marginBottom:".2rem" }}>
                  <span style={{ fontSize:".72rem",fontWeight:700,color:r.sender==="admin"?"#10B981":"#94A3B8" }}>
                    {r.sender==="admin"?"🛡 Support (You)":"👤 "+getUserById(activeTicket.userId)?.fullName}
                  </span>
                  <span style={{ fontSize:".72rem",color:"#475569",marginLeft:"auto" }}>{new Date(r.createdAt).toLocaleTimeString()}</span>
                </div>
                <div style={{ fontSize:".875rem",color:"#F1F5F9",whiteSpace:"pre-wrap" }}>{r.message}</div>
              </div>
            ))}
          </div>

          {activeTicket.status !== "closed" ? (
            <form onSubmit={handleReply}>
              <textarea value={replyMsg} onChange={e => setReplyMsg(e.target.value)}
                placeholder="Type admin reply…"
                style={{ width:"100%",padding:".75rem",borderRadius:8,border:"1px solid #334155",background:"#0F172A",color:"#F1F5F9",fontFamily:"inherit",fontSize:".875rem",resize:"vertical",minHeight:90,outline:"none" }} />
              <button type="submit" className="sc-btn sc-btn-primary sc-btn-full" style={{ marginTop:".5rem" }} disabled={replyLoading}>
                {replyLoading ? <><span className="sc-spinner" />Sending…</> : "Send Reply"}
              </button>
            </form>
          ) : (
            <div style={{ padding:"1rem",background:"#0F172A",borderRadius:8,textAlign:"center",color:"#64748B",fontSize:".875rem" }}>Ticket closed</div>
          )}
        </div>
      )}
    </div>
  );
}
