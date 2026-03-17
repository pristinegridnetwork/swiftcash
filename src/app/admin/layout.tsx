"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { getCurrentUser, clearCurrentUser, getAdminStats, type User } from "@/lib/store";

const ADMIN_NAV = [
  { href:"/admin",              icon:"📊", label:"Overview" },
  { href:"/admin/users",        icon:"👥", label:"Users" },
  { href:"/admin/kyc",          icon:"🪪", label:"KYC Queue" },
  { href:"/admin/transactions", icon:"💸", label:"Transactions" },
  { href:"/admin/rates",        icon:"📈", label:"Rates & Fees" },
  { href:"/admin/tickets",      icon:"🎫", label:"Support Tickets" },
  { href:"/admin/logs",         icon:"📋", label:"Audit Logs" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [stats, setStats] = useState({ pendingKyc:0, openTickets:0, pendingTx:0 });
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const loadAdmin = useCallback(() => {
    const u = getCurrentUser();
    if (!u || u.role !== "admin") { router.replace("/auth/login"); return; }
    setUser(u);
    setStats(getAdminStats());
  }, [router]);

  useEffect(() => { loadAdmin(); }, [loadAdmin]);

  function logout() { clearCurrentUser(); router.push("/auth/login"); }

  if (!user) return <div style={{ minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center" }}><span className="sc-spinner sc-spinner-green" /></div>;

  const currentLabel = ADMIN_NAV.find(n => n.href === pathname)?.label ?? "Admin";

  return (
    <div>
      {/* Admin Sidebar */}
      <aside className={`sc-sidebar${sidebarOpen?" sc-open":""}`} style={{ background:"#0F172A",borderColor:"#1E293B" }}>
        <Link href="/admin" className="sc-sidebar-logo" style={{ borderColor:"#1E293B" }}>
          <div className="sc-logo-mark" style={{ background:"linear-gradient(135deg,#10B981,#1E293B)" }}>S</div>
          <div>
            <span className="sc-logo-text" style={{ color:"#F1F5F9" }}>Swift<span>Cash</span></span>
            <div style={{ fontSize:".7rem",color:"#94A3B8",fontWeight:500 }}>Admin Panel</div>
          </div>
        </Link>

        <nav className="sc-sidebar-nav" style={{ background:"#0F172A" }}>
          <div className="sc-nav-section" style={{ color:"#475569" }}>Administration</div>
          {ADMIN_NAV.map(item => {
            const badge = item.href === "/admin/kyc" ? stats.pendingKyc
                        : item.href === "/admin/tickets" ? stats.openTickets
                        : item.href === "/admin/transactions" ? stats.pendingTx : 0;
            return (
              <Link key={item.href} href={item.href}
                className={`sc-nav-item${pathname === item.href ? " sc-active" : ""}`}
                style={{ color: pathname === item.href ? "#10B981" : "#94A3B8", background: pathname === item.href ? "rgba(16,185,129,.1)" : "transparent" }}
                onClick={() => setSidebarOpen(false)}>
                <span className="sc-nav-icon">{item.icon}</span>
                {item.label}
                {badge > 0 && <span className="sc-nav-badge">{badge}</span>}
              </Link>
            );
          })}
          <div className="sc-nav-section" style={{ color:"#475569",marginTop:"1rem" }}>Users</div>
          <Link href="/dashboard" className="sc-nav-item" style={{ color:"#94A3B8" }}>
            <span className="sc-nav-icon">👤</span> User Dashboard
          </Link>
        </nav>

        <div className="sc-sidebar-footer" style={{ borderColor:"#1E293B" }}>
          <div style={{ fontSize:".8rem",color:"#94A3B8",marginBottom:".5rem" }}>Logged in as <strong style={{ color:"#F1F5F9" }}>{user.fullName}</strong></div>
          <button onClick={logout} className="sc-btn sc-btn-sm sc-btn-full" style={{ background:"rgba(239,68,68,.15)",color:"#F87171",border:"1px solid rgba(239,68,68,.25)",justifyContent:"flex-start",gap:".6rem" }}>
            🚪 Log Out
          </button>
        </div>
      </aside>

      {sidebarOpen && <div onClick={() => setSidebarOpen(false)} style={{ position:"fixed",inset:0,background:"rgba(0,0,0,.5)",zIndex:40 }} />}

      <div className="sc-main">
        <header className="sc-topbar" style={{ background:"#0F172A",borderColor:"#1E293B" }}>
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="sc-btn sc-btn-sm" style={{ display:"none",background:"rgba(255,255,255,.1)",color:"white",border:"1px solid rgba(255,255,255,.15)" }} id="admin-menu-btn">☰</button>
          <style>{`@media(max-width:1023px){#admin-menu-btn{display:flex!important}}`}</style>
          <div style={{ flex:1 }}>
            <h1 style={{ fontSize:"1rem",fontWeight:700,color:"#F1F5F9" }}>{currentLabel}</h1>
          </div>
          <div style={{ display:"flex",alignItems:"center",gap:"1rem" }}>
            {stats.pendingKyc > 0 && <span className="sc-badge sc-badge-warning">{stats.pendingKyc} KYC</span>}
            {stats.openTickets > 0 && <span className="sc-badge sc-badge-info">{stats.openTickets} tickets</span>}
            <span style={{ fontSize:".78rem",color:"#94A3B8" }}>🛡 Admin Mode</span>
          </div>
        </header>
        <main className="sc-page sc-fade-in" style={{ background:"#0F1F2D" }}>
          {children}
        </main>
      </div>
    </div>
  );
}
