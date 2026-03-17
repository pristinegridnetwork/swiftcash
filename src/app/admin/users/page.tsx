"use client";
import { useState, useEffect } from "react";
import { getUsers, updateUser, type User } from "@/lib/store";

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState<string | null>(null);

  function load() {
    setUsers(getUsers().filter(u => u.role !== "admin"));
  }

  useEffect(() => { load(); }, []);

  const filtered = users.filter(u =>
    u.email.toLowerCase().includes(search.toLowerCase()) ||
    u.fullName.toLowerCase().includes(search.toLowerCase()) ||
    u.phone.includes(search)
  );

  async function toggleSuspend(u: User) {
    setLoading(u.id);
    await new Promise(r => setTimeout(r, 400));
    updateUser(u.id, { suspended: !u.suspended });
    load(); setLoading(null);
  }

  const kycBadge = (s: string) => ({ none:"sc-badge-gray",pending:"sc-badge-warning",verified:"sc-badge-success",rejected:"sc-badge-danger" }[s] ?? "sc-badge-gray");

  return (
    <div>
      <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"1.5rem" }}>
        <div>
          <h2 style={{ fontWeight:800,fontSize:"1.3rem",color:"#F1F5F9" }}>Users</h2>
          <p style={{ color:"#94A3B8",fontSize:".875rem" }}>{filtered.length} user{filtered.length!==1?"s":""} found</p>
        </div>
        <input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name, email, phone…"
          style={{ padding:".55rem 1rem",borderRadius:8,border:"1px solid #334155",background:"#1E293B",color:"#F1F5F9",fontSize:".875rem",fontFamily:"inherit",width:260,outline:"none" }} />
      </div>

      <div style={{ background:"#1E293B",borderRadius:12,border:"1px solid #334155",overflow:"hidden" }}>
        <div style={{ overflowX:"auto" }}>
          <table style={{ width:"100%",borderCollapse:"collapse" }}>
            <thead>
              <tr>
                {["User","Email","Phone","KYC","Auto-W","Joined","Status","Actions"].map(h => (
                  <th key={h} style={{ textAlign:"left",padding:".75rem 1rem",fontSize:".75rem",fontWeight:700,textTransform:"uppercase",letterSpacing:".05em",color:"#64748B",borderBottom:"1px solid #334155",whiteSpace:"nowrap",background:"#162032" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(u => (
                <tr key={u.id} style={{ borderBottom:"1px solid #1a2d40" }}>
                  <td style={{ padding:".75rem 1rem" }}>
                    <div style={{ display:"flex",alignItems:"center",gap:".6rem" }}>
                      <div style={{ width:32,height:32,borderRadius:"50%",background:"linear-gradient(135deg,#10B981,#065F46)",display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontWeight:700,fontSize:".8rem",flexShrink:0 }}>
                        {u.fullName.charAt(0).toUpperCase()}
                      </div>
                      <span style={{ fontWeight:600,fontSize:".875rem",color:"#F1F5F9",whiteSpace:"nowrap" }}>{u.fullName}</span>
                    </div>
                  </td>
                  <td style={{ padding:".75rem 1rem",fontSize:".82rem",color:"#94A3B8",maxWidth:200,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" }}>{u.email}</td>
                  <td style={{ padding:".75rem 1rem",fontSize:".82rem",color:"#94A3B8",whiteSpace:"nowrap" }}>{u.phone}</td>
                  <td style={{ padding:".75rem 1rem" }}>
                    <span className={`sc-badge ${kycBadge(u.kycStatus)}`}>{u.kycStatus}</span>
                  </td>
                  <td style={{ padding:".75rem 1rem",textAlign:"center" }}>
                    <span style={{ fontSize:".9rem" }}>{u.autoWithdraw ? "✅" : "—"}</span>
                  </td>
                  <td style={{ padding:".75rem 1rem",fontSize:".78rem",color:"#64748B",whiteSpace:"nowrap" }}>{new Date(u.createdAt).toLocaleDateString()}</td>
                  <td style={{ padding:".75rem 1rem" }}>
                    <span className={`sc-badge ${u.suspended ? "sc-badge-danger" : "sc-badge-success"}`}>{u.suspended ? "Suspended" : "Active"}</span>
                  </td>
                  <td style={{ padding:".75rem 1rem" }}>
                    <button onClick={() => toggleSuspend(u)} className={`sc-btn sc-btn-sm ${u.suspended ? "sc-btn-primary" : "sc-btn-danger"}`} disabled={loading === u.id} style={{ whiteSpace:"nowrap" }}>
                      {loading === u.id ? <span className="sc-spinner" /> : u.suspended ? "Unsuspend" : "Suspend"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && (
          <div style={{ padding:"3rem",textAlign:"center",color:"#94A3B8" }}>No users found</div>
        )}
      </div>
    </div>
  );
}
