"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { getCurrentUser, clearCurrentUser, type User, getWallets, FIAT_RATES } from "@/lib/store";

const NAV = [
  { href:"/dashboard",          icon:"📊", label:"Overview" },
  { href:"/dashboard/wallets",  icon:"💰", label:"Wallets" },
  { href:"/dashboard/convert",  icon:"🔄", label:"Buy / Sell" },
  { href:"/dashboard/bills",    icon:"💳", label:"Bill Payments" },
  { href:"/dashboard/invoices", icon:"📄", label:"Invoices" },
  { href:"/dashboard/support",  icon:"🎫", label:"Support" },
  { href:"/dashboard/profile",  icon:"👤", label:"Profile & KYC" },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [totalUsd, setTotalUsd] = useState(0);

  const loadUser = useCallback(() => {
    const u = getCurrentUser();
    if (!u || u.role !== "user") { router.replace("/auth/login"); return; }
    setUser(u);
    // Compute portfolio value in USD
    const wallets = getWallets().filter(w => w.userId === u.id);
    const prices: Record<string,number> = { BTC:97200, ETH:3720, USDT:1, USD:1, NGN:1/FIAT_RATES.NGN, GHS:1/FIAT_RATES.GHS };
    const total = wallets.reduce((s,w) => s + w.balance * (prices[w.asset] ?? 0), 0);
    setTotalUsd(total);
  }, [router]);

  useEffect(() => { loadUser(); }, [loadUser]);

  function logout() {
    clearCurrentUser();
    router.push("/auth/login");
  }

  if (!user) return <div style={{ minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center" }}><span className="sc-spinner sc-spinner-green sc-fade-in" /></div>;

  return (
    <div>
      {/* Sidebar */}
      <aside className={`sc-sidebar${sidebarOpen?" sc-open":""}`}>
        <Link href="/" className="sc-sidebar-logo">
          <div className="sc-logo-mark">S</div>
          <span className="sc-logo-text">Swift<span>Cash</span></span>
        </Link>

        {/* User mini card */}
        <div style={{ padding:"1rem 1.25rem",borderBottom:"1px solid var(--color-border)" }}>
          <div style={{ display:"flex",alignItems:"center",gap:".75rem" }}>
            <div style={{ width:36,height:36,borderRadius:"50%",background:"linear-gradient(135deg,#10B981,#065F46)",display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontWeight:700,fontSize:".9rem",flexShrink:0 }}>
              {user.fullName.charAt(0).toUpperCase()}
            </div>
            <div style={{ flex:1,minWidth:0 }}>
              <div style={{ fontWeight:600,fontSize:".85rem",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" }}>{user.fullName}</div>
              <div style={{ fontSize:".73rem",color:"var(--color-text-muted)" }}>
                {user.kycStatus === "verified" ? <span style={{ color:"var(--color-primary)" }}>✓ Verified</span>
                  : user.kycStatus === "pending" ? <span style={{ color:"var(--color-warning)" }}>⏳ KYC Pending</span>
                  : <span style={{ color:"var(--color-danger)" }}>⚠ KYC Required</span>}
              </div>
            </div>
          </div>
          <div style={{ marginTop:".6rem",padding:".5rem .75rem",background:"var(--color-primary-xlight)",borderRadius:8,fontSize:".78rem",color:"var(--color-primary-darker)",fontWeight:600 }}>
            Portfolio: ${totalUsd.toLocaleString("en",{maximumFractionDigits:2})}
          </div>
        </div>

        <nav className="sc-sidebar-nav">
          <div className="sc-nav-section">Main</div>
          {NAV.map(item => (
            <Link key={item.href} href={item.href}
              className={`sc-nav-item${pathname === item.href ? " sc-active" : ""}`}
              onClick={() => setSidebarOpen(false)}>
              <span className="sc-nav-icon">{item.icon}</span>
              {item.label}
            </Link>
          ))}
          <div className="sc-nav-section">API</div>
          <Link href="/api/docs" className="sc-nav-item" target="_blank">
            <span className="sc-nav-icon">🔌</span> API Docs
          </Link>
        </nav>

        <div className="sc-sidebar-footer">
          <button onClick={logout} className="sc-btn sc-btn-ghost sc-btn-sm sc-btn-full" style={{ justifyContent:"flex-start",gap:".6rem" }}>
            🚪 Log Out
          </button>
        </div>
      </aside>

      {/* Overlay for mobile */}
      {sidebarOpen && <div onClick={() => setSidebarOpen(false)} style={{ position:"fixed",inset:0,background:"rgba(0,0,0,.4)",zIndex:40 }} />}

      {/* Main */}
      <div className="sc-main">
        {/* Topbar */}
        <header className="sc-topbar">
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="sc-btn sc-btn-ghost sc-btn-sm" style={{ display:"none" }} id="menu-btn">☰</button>
          <style>{`@media(max-width:1023px){#menu-btn{display:flex!important}}`}</style>

          <div style={{ flex:1 }}>
            <h1 style={{ fontSize:"1rem",fontWeight:700,color:"var(--color-text)" }}>
              {NAV.find(n => n.href === pathname)?.label ?? "Dashboard"}
            </h1>
          </div>

          <div style={{ display:"flex",alignItems:"center",gap:".75rem" }}>
            <span className="sc-dot-live" title="Live rates" />
            {user.kycStatus !== "verified" && (
              <Link href="/dashboard/profile" className="sc-badge sc-badge-warning" style={{ textDecoration:"none",cursor:"pointer" }}>
                ⚠ KYC
              </Link>
            )}
            <div style={{ width:32,height:32,borderRadius:"50%",background:"linear-gradient(135deg,#10B981,#065F46)",display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontWeight:700,fontSize:".8rem",cursor:"pointer" }} onClick={() => router.push("/dashboard/profile")}>
              {user.fullName.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        <main className="sc-page sc-fade-in">
          {children}
        </main>
      </div>
    </div>
  );
}
