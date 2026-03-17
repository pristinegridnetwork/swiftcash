"use client";
import { useState, useEffect } from "react";
import { getLogs, getUserById, type AuditLog } from "@/lib/store";

export default function AdminLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    setLogs(getLogs());
  }, []);

  const filtered = logs.filter(l =>
    l.action.toLowerCase().includes(search.toLowerCase()) ||
    l.details.toLowerCase().includes(search.toLowerCase()) ||
    l.userId.toLowerCase().includes(search.toLowerCase())
  );

  function simulateCsvExport() {
    const csv = ["id,userId,action,details,ip,timestamp",
      ...filtered.map(l => `${l.id},${l.userId},"${l.action}","${l.details}",${l.ip},${l.createdAt}`)
    ].join("\n");
    const blob = new Blob([csv], { type:"text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `swiftcash-audit-${Date.now()}.csv`; a.click();
    URL.revokeObjectURL(url);
  }

  const actionColor: Record<string, string> = {
    "auth.login":"#10B981","auth.2fa_login":"#3B82F6","transaction.sell":"#F59E0B","transaction.buy":"#8B5CF6","transaction.bill":"#94A3B8","transaction.invoice":"#EF4444",
  };

  return (
    <div>
      <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"1.5rem",flexWrap:"wrap",gap:"1rem" }}>
        <div>
          <h2 style={{ fontWeight:800,fontSize:"1.3rem",color:"#F1F5F9" }}>Audit Logs</h2>
          <p style={{ color:"#94A3B8",fontSize:".875rem" }}>{filtered.length} entries</p>
        </div>
        <div style={{ display:"flex",gap:".75rem" }}>
          <input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search logs…"
            style={{ padding:".5rem .9rem",borderRadius:8,border:"1px solid #334155",background:"#1E293B",color:"#F1F5F9",fontSize:".82rem",fontFamily:"inherit",width:220,outline:"none" }} />
          <button onClick={simulateCsvExport} className="sc-btn sc-btn-sm" style={{ background:"rgba(16,185,129,.15)",color:"#10B981",border:"1px solid rgba(16,185,129,.3)" }}>
            📥 Export CSV
          </button>
        </div>
      </div>

      <div style={{ background:"#1E293B",borderRadius:12,border:"1px solid #334155",overflow:"hidden" }}>
        <div style={{ overflowX:"auto" }}>
          <table style={{ width:"100%",borderCollapse:"collapse" }}>
            <thead>
              <tr>
                {["Timestamp","User","Action","Details","IP"].map(h => (
                  <th key={h} style={{ textAlign:"left",padding:".65rem .85rem",fontSize:".72rem",fontWeight:700,textTransform:"uppercase",color:"#64748B",borderBottom:"1px solid #334155",background:"#162032",whiteSpace:"nowrap" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.slice(0, 200).map(log => {
                const user = getUserById(log.userId);
                return (
                  <tr key={log.id} style={{ borderBottom:"1px solid #1a2d40" }}>
                    <td style={{ padding:".6rem .85rem",fontSize:".78rem",color:"#64748B",whiteSpace:"nowrap" }}>
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td style={{ padding:".6rem .85rem",fontSize:".82rem",color:"#94A3B8",maxWidth:150,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" }}>
                      {user?.fullName ?? log.userId.slice(0,8)}
                    </td>
                    <td style={{ padding:".6rem .85rem" }}>
                      <code style={{ fontSize:".78rem",padding:".15rem .45rem",borderRadius:4,background:`${actionColor[log.action]??="#475569"}20`,color:actionColor[log.action]??"#94A3B8",whiteSpace:"nowrap" }}>
                        {log.action}
                      </code>
                    </td>
                    <td style={{ padding:".6rem .85rem",fontSize:".82rem",color:"#94A3B8",maxWidth:300,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" }}>
                      {log.details}
                    </td>
                    <td style={{ padding:".6rem .85rem",fontSize:".78rem",color:"#475569",whiteSpace:"nowrap",fontFamily:"monospace" }}>
                      {log.ip}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && <div style={{ padding:"3rem",textAlign:"center",color:"#94A3B8" }}>No log entries</div>}
      </div>
    </div>
  );
}
