"use client";
import { useState, useEffect } from "react";
import { getCurrentUser, getUserTickets, createTicket, addTicketReply, updateTicket, type Ticket } from "@/lib/store";

export default function SupportPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [priority, setPriority] = useState<"low"|"medium"|"high">("medium");
  const [attachSim, setAttachSim] = useState("");
  const [loading, setLoading] = useState(false);
  const [openTicket, setOpenTicket] = useState<Ticket | null>(null);
  const [replyMsg, setReplyMsg] = useState("");
  const [replyLoading, setReplyLoading] = useState(false);
  const [userId, setUserId] = useState("");

  useEffect(() => {
    const u = getCurrentUser();
    if (u) { setUserId(u.id); setTickets(getUserTickets(u.id)); }
  }, []);

  function refresh() {
    if (userId) {
      const ts = getUserTickets(userId);
      setTickets(ts);
      if (openTicket) setOpenTicket(ts.find(t => t.id === openTicket.id) ?? null);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!subject || !message) return;
    setLoading(true);
    await new Promise(r => setTimeout(r, 600));
    const ticket = createTicket({ userId, subject, priority, status:"open" });
    // Add first message as a reply from user
    addTicketReply(ticket.id, { sender:"user", message: attachSim ? `${message}\n\n[Attachment: ${attachSim}]` : message });
    refresh(); setShowForm(false); setLoading(false);
    setSubject(""); setMessage(""); setAttachSim("");
  }

  async function handleReply(e: React.FormEvent) {
    e.preventDefault();
    if (!replyMsg || !openTicket) return;
    setReplyLoading(true);
    await new Promise(r => setTimeout(r, 500));
    addTicketReply(openTicket.id, { sender:"user", message: replyMsg });
    setReplyMsg(""); refresh(); setReplyLoading(false);
  }

  async function closeTicket(id: string) {
    updateTicket(id, { status:"closed" });
    refresh();
  }

  const statusCls: Record<string, string> = { open:"sc-badge-success", in_progress:"sc-badge-info", closed:"sc-badge-gray" };
  const priorityCls: Record<string, string> = { low:"sc-badge-gray", medium:"sc-badge-warning", high:"sc-badge-danger" };

  return (
    <div style={{ display:"grid",gridTemplateColumns: openTicket ? "1fr 1fr" : "1fr",gap:"1.5rem" }}>
      {/* Ticket list */}
      <div>
        <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"1.5rem" }}>
          <div>
            <h2 style={{ fontWeight:800,fontSize:"1.3rem" }}>Support Center</h2>
            <p style={{ color:"var(--color-text-muted)",fontSize:".875rem" }}>Get help from our support team</p>
          </div>
          <button onClick={() => { setShowForm(!showForm); setOpenTicket(null); }} className="sc-btn sc-btn-primary">
            {showForm ? "✕ Cancel" : "＋ New Ticket"}
          </button>
        </div>

        {showForm && (
          <div className="sc-card sc-card-p sc-fade-in" style={{ marginBottom:"1.5rem" }}>
            <h3 style={{ fontWeight:700,marginBottom:"1.25rem" }}>New Support Ticket</h3>
            <form onSubmit={handleCreate}>
              <div style={{ marginBottom:"1rem" }}>
                <label className="sc-label">Subject</label>
                <input type="text" className="sc-input" value={subject} onChange={e => setSubject(e.target.value)} placeholder="Briefly describe your issue" required />
              </div>
              <div style={{ marginBottom:"1rem" }}>
                <label className="sc-label">Priority</label>
                <select className="sc-select" value={priority} onChange={e => setPriority(e.target.value as "low"|"medium"|"high")}>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
              <div style={{ marginBottom:"1rem" }}>
                <label className="sc-label">Message</label>
                <textarea className="sc-textarea" value={message} onChange={e => setMessage(e.target.value)} placeholder="Describe your issue in detail..." required />
              </div>
              <div style={{ marginBottom:"1.25rem" }}>
                <label className="sc-label">Attach screenshot (simulated)</label>
                <div style={{ display:"flex",gap:".5rem" }}>
                  <input type="text" className="sc-input" value={attachSim} onChange={e => setAttachSim(e.target.value)} placeholder="screenshot.png (filename only)" />
                  <button type="button" className="sc-btn sc-btn-ghost sc-btn-sm" onClick={() => setAttachSim(`evidence_${Date.now()}.png`)}>📎 Attach</button>
                </div>
                <p className="sc-hint">File upload is simulated — enter filename for demo.</p>
              </div>
              <button type="submit" className="sc-btn sc-btn-primary" disabled={loading}>
                {loading ? <><span className="sc-spinner" />Submitting…</> : "Submit Ticket"}
              </button>
            </form>
          </div>
        )}

        {tickets.length === 0 ? (
          <div className="sc-card sc-card-p" style={{ textAlign:"center",padding:"3rem" }}>
            <div style={{ fontSize:"3rem",marginBottom:"1rem" }}>🎫</div>
            <h3 style={{ fontWeight:700,marginBottom:".5rem" }}>No tickets yet</h3>
            <p style={{ color:"var(--color-text-muted)",marginBottom:"1.25rem" }}>Have an issue? Our team is here to help 24/7.</p>
            <button onClick={() => setShowForm(true)} className="sc-btn sc-btn-primary">Create Ticket</button>
          </div>
        ) : (
          <div>
            {tickets.map(t => (
              <div key={t.id}
                className={`sc-ticket${t.status !== "closed" ? " sc-ticket-open" : " sc-ticket-closed"}`}
                onClick={() => { setOpenTicket(openTicket?.id===t.id ? null : t); setShowForm(false); }}
                style={{ cursor:"pointer", background: openTicket?.id===t.id ? "var(--color-primary-xlight)" : "var(--color-bg)" }}>
                <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start" }}>
                  <div>
                    <div style={{ fontWeight:600,marginBottom:".3rem" }}>{t.subject}</div>
                    <div style={{ display:"flex",gap:".5rem",flexWrap:"wrap" }}>
                      <span className={`sc-badge ${statusCls[t.status]}`}>{t.status.replace("_"," ")}</span>
                      <span className={`sc-badge ${priorityCls[t.priority]}`}>{t.priority}</span>
                      <span style={{ fontSize:".75rem",color:"var(--color-text-muted)" }}>{t.replies.length} {t.replies.length===1?"reply":"replies"}</span>
                    </div>
                  </div>
                  <div style={{ textAlign:"right",fontSize:".75rem",color:"var(--color-text-muted)",flexShrink:0 }}>
                    {new Date(t.createdAt).toLocaleDateString()}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Open ticket thread */}
      {openTicket && (
        <div className="sc-card sc-card-p sc-fade-in">
          <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"1rem" }}>
            <h3 style={{ fontWeight:700,fontSize:".95rem" }}>{openTicket.subject}</h3>
            <div style={{ display:"flex",gap:".5rem" }}>
              {openTicket.status !== "closed" && (
                <button className="sc-btn sc-btn-ghost sc-btn-sm" onClick={() => closeTicket(openTicket.id)}>Close</button>
              )}
              <button className="sc-btn sc-btn-ghost sc-btn-sm" onClick={() => setOpenTicket(null)}>✕</button>
            </div>
          </div>

          <div style={{ maxHeight:400,overflowY:"auto",display:"flex",flexDirection:"column",gap:".6rem",marginBottom:"1rem",paddingRight:".25rem" }}>
            {openTicket.replies.length === 0 ? (
              <div style={{ textAlign:"center",padding:"1.5rem",color:"var(--color-text-muted)",fontSize:".875rem" }}>No messages yet</div>
            ) : (
              openTicket.replies.map(r => (
                <div key={r.id} className={`sc-msg${r.sender==="admin"?" sc-msg-admin":""}`}
                  style={{ alignSelf:r.sender==="admin"?"flex-start":"flex-end",maxWidth:"85%" }}>
                  <div style={{ display:"flex",justifyContent:"space-between",gap:"1rem",marginBottom:".2rem" }}>
                    <span style={{ fontSize:".72rem",fontWeight:700,color:r.sender==="admin"?"var(--color-primary)":"var(--color-text-muted)" }}>
                      {r.sender === "admin" ? "🛡 Support Agent" : "You"}
                    </span>
                    <span style={{ fontSize:".72rem",color:"var(--color-text-xs)" }}>{new Date(r.createdAt).toLocaleTimeString()}</span>
                  </div>
                  <div style={{ fontSize:".875rem",whiteSpace:"pre-wrap" }}>{r.message}</div>
                </div>
              ))
            )}
          </div>

          {openTicket.status !== "closed" ? (
            <form onSubmit={handleReply}>
              <label className="sc-label">Reply</label>
              <textarea className="sc-textarea" value={replyMsg} onChange={e => setReplyMsg(e.target.value)}
                placeholder="Type your message…" style={{ minHeight:80 }} required />
              <button type="submit" className="sc-btn sc-btn-primary sc-btn-full" style={{ marginTop:".5rem" }} disabled={replyLoading}>
                {replyLoading ? <><span className="sc-spinner" />Sending…</> : "Send Reply"}
              </button>
            </form>
          ) : (
            <div className="sc-alert sc-alert-info">This ticket is closed. Open a new ticket if you need further help.</div>
          )}
        </div>
      )}
    </div>
  );
}
