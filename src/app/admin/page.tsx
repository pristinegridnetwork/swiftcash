"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getAdminStats, getTransactions, getUsers, getTickets, getKycDocs } from "@/lib/store";

export default function AdminOverview() {
  const [stats, setStats] = useState({ totalUsers:0, pendingKyc:0, openTickets:0, confirmedVolume:0, pendingTx:0 });
  const [recentTx, setRecentTx] = useState<ReturnType<typeof getTransactions>>([]);

  useEffect(() => {
    setStats(getAdminStats());
    setRecentTx(getTransactions().sort((a,b) => new Date(b.createdAt).getTime()-new Date(a.createdAt).getTime()).slice(0,8));
  }, []);

  const statCards = [
    { label:"Total Users",   value: stats.totalUsers,   icon:"👥", color:"#3B82F6", href:"/admin/users" },
    { label:"Pending KYC",   value: stats.pendingKyc,   icon:"🪪", color:"#F59E0B", href:"/admin/kyc" },
    { label:"Open Tickets",  value: stats.openTickets,  icon:"🎫", color:"#8B5CF6", href:"/admin/tickets" },
    { label:"Pending Txns",  value: stats.pendingTx,    icon:"⚙️", color:"#EF4444", href:"/admin/transactions" },
    { label:"Trade Volume",  value: `$${(stats.confirmedVolume/1e3).toFixed(1)}K`, icon:"💰", color:"#10B981", href:"/admin/transactions" },
  ];

  const txStatusBadge = (s: string) => ({ confirmed:"sc-badge-success",pending:"sc-badge-warning",failed:"sc-badge-danger",reversed:"sc-badge-gray" }[s]??"sc-badge-gray");

  return (
    <div>
      <div style={{ marginBottom:"1.5rem" }}>
        <h2 style={{ fontWeight:800,fontSize:"1.3rem",color:"#F1F5F9" }}>Admin Overview</h2>
        <p style={{ color:"#94A3B8",fontSize:".875rem" }}>Platform health and activity</p>
      </div>

      {/* Stat Cards */}
      <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:"1rem",marginBottom:"1.5rem" }}>
        {statCards.map(s => (
          <Link key={s.label} href={s.href} style={{ textDecoration:"none" }}>
            <div style={{ background:"#1E293B",border:"1px solid #334155",borderRadius:12,padding:"1.25rem",cursor:"pointer",transition:"all .2s" }}
              onMouseEnter={e => (e.currentTarget.style.borderColor=s.color)} onMouseLeave={e => (e.currentTarget.style.borderColor="#334155")}>
              <div style={{ width:42,height:42,borderRadius:10,background:`${s.color}20`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:"1.2rem",marginBottom:".75rem" }}>{s.icon}</div>
              <div style={{ fontSize:"1.4rem",fontWeight:800,color:"#F1F5F9" }}>{s.value}</div>
              <div style={{ fontSize:".8rem",color:"#94A3B8",marginTop:".2rem" }}>{s.label}</div>
            </div>
          </Link>
        ))}
      </div>

      {/* Quick Actions */}
      <div style={{ background:"#1E293B",border:"1px solid #334155",borderRadius:12,padding:"1.25rem",marginBottom:"1.5rem" }}>
        <h3 style={{ fontWeight:700,color:"#F1F5F9",marginBottom:".75rem",fontSize:".95rem" }}>Quick Actions</h3>
        <div style={{ display:"flex",gap:".75rem",flexWrap:"wrap" }}>
          {[
            { label:"Review KYC",         href:"/admin/kyc",          color:"#F59E0B" },
            { label:"Manage Tickets",      href:"/admin/tickets",       color:"#8B5CF6" },
            { label:"Monitor Transactions",href:"/admin/transactions",  color:"#3B82F6" },
            { label:"Update Rates",        href:"/admin/rates",         color:"#10B981" },
            { label:"View Audit Logs",     href:"/admin/logs",          color:"#94A3B8" },
          ].map(a => (
            <Link key={a.label} href={a.href}
              style={{ padding:".5rem 1rem",borderRadius:8,fontSize:".82rem",fontWeight:600,textDecoration:"none",background:`${a.color}20`,color:a.color,border:`1px solid ${a.color}30`,transition:"all .2s" }}>
              {a.label}
            </Link>
          ))}
        </div>
      </div>

      {/* Recent Transactions */}
      <div style={{ background:"#1E293B",border:"1px solid #334155",borderRadius:12,padding:"1.25rem" }}>
        <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"1rem" }}>
          <h3 style={{ fontWeight:700,color:"#F1F5F9",fontSize:".95rem" }}>Recent Transactions</h3>
          <Link href="/admin/transactions" style={{ fontSize:".82rem",color:"#10B981",textDecoration:"none" }}>View all →</Link>
        </div>
        <div style={{ overflowX:"auto" }}>
          <table style={{ width:"100%",borderCollapse:"collapse" }}>
            <thead>
              <tr>
                {["User","Type","Asset","Amount","Fiat","Status","Date"].map(h => (
                  <th key={h} style={{ textAlign:"left",padding:".5rem .75rem",fontSize:".72rem",fontWeight:700,textTransform:"uppercase",letterSpacing:".05em",color:"#64748B",borderBottom:"1px solid #334155" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {recentTx.map(tx => (
                <tr key={tx.id}>
                  <td style={{ padding:".5rem .75rem",fontSize:".82rem",color:"#94A3B8",borderBottom:"1px solid #1E293B" }}>{tx.userId.slice(0,8)}</td>
                  <td style={{ padding:".5rem .75rem",fontSize:".82rem",color:"#F1F5F9",fontWeight:500,borderBottom:"1px solid #1E293B" }}>{tx.type}</td>
                  <td style={{ padding:".5rem .75rem",fontSize:".82rem",color:"#94A3B8",borderBottom:"1px solid #1E293B" }}>{tx.asset}</td>
                  <td style={{ padding:".5rem .75rem",fontSize:".82rem",color:"#F1F5F9",fontWeight:600,borderBottom:"1px solid #1E293B" }}>{tx.amount}</td>
                  <td style={{ padding:".5rem .75rem",fontSize:".82rem",color:"#94A3B8",borderBottom:"1px solid #1E293B" }}>{tx.fiatCurrency ? `${tx.fiatCurrency === "NGN" ? "₦" : "$"}${(tx.fiatAmount??0).toLocaleString("en",{maximumFractionDigits:0})}` : "—"}</td>
                  <td style={{ padding:".5rem .75rem",borderBottom:"1px solid #1E293B" }}>
                    <span className={`sc-badge ${txStatusBadge(tx.status)}`}>{tx.status}</span>
                  </td>
                  <td style={{ padding:".5rem .75rem",fontSize:".78rem",color:"#64748B",borderBottom:"1px solid #1E293B" }}>{new Date(tx.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
