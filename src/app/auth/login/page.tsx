"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getUserByEmail, setCurrentUser, generateOtp, addLog } from "@/lib/store";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [remember, setRemember] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [requires2fa, setRequires2fa] = useState(false);
  const [otpCode, setOtpCode] = useState("");

  useEffect(() => {
    document.documentElement.setAttribute("data-theme",
      localStorage.getItem("sc_dark") === "1" ? "dark" : "light");
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!email || !password) { setError("Please fill all fields."); return; }
    setError(""); setLoading(true);

    await new Promise(r => setTimeout(r, 600)); // simulate network

    const user = getUserByEmail(email);
    if (!user || user.passwordHash !== password) {
      setError("Invalid email or password."); setLoading(false); return;
    }
    if (user.suspended) {
      setError("Your account has been suspended. Contact support."); setLoading(false); return;
    }

    if (user.twoFaEnabled) {
      const otp = generateOtp(email);
      console.log(`[SwiftCash 2FA] OTP for ${email}: ${otp}`);
      setRequires2fa(true); setLoading(false); return;
    }

    // Log in
    setCurrentUser(user.id, remember);
    addLog({ userId: user.id, action: "auth.login", details: `Login: ${email}`, ip: "127.0.0.1" });
    router.push(user.role === "admin" ? "/admin" : "/dashboard");
  }

  async function handle2fa(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setLoading(true);
    await new Promise(r => setTimeout(r, 500));

    // Import verifyOtp
    const { verifyOtp } = await import("@/lib/store");
    const valid = verifyOtp(email, otpCode);
    if (!valid) { setError("Invalid or expired OTP."); setLoading(false); return; }

    const user = getUserByEmail(email)!;
    setCurrentUser(user.id, remember);
    addLog({ userId: user.id, action: "auth.2fa_login", details: `2FA login: ${email}`, ip: "127.0.0.1" });
    router.push(user.role === "admin" ? "/admin" : "/dashboard");
  }

  return (
    <div style={{ minHeight:"100vh",background:"var(--color-bg2)",display:"flex",alignItems:"center",justifyContent:"center",padding:"1.5rem" }}>
      <div style={{ width:"100%",maxWidth:420 }}>
        {/* Logo */}
        <div style={{ textAlign:"center",marginBottom:"2rem" }}>
          <Link href="/" style={{ display:"inline-flex",alignItems:"center",gap:".6rem",textDecoration:"none" }}>
            <div className="sc-logo-mark">S</div>
            <span className="sc-logo-text">Swift<span>Cash</span></span>
          </Link>
          <p style={{ color:"var(--color-text-muted)",fontSize:".875rem",marginTop:".5rem" }}>Sign in to your account</p>
        </div>

        <div className="sc-card sc-card-p sc-fade-in">
          {!requires2fa ? (
            <form onSubmit={handleLogin}>
              {error && <div className="sc-alert sc-alert-danger">⚠️ {error}</div>}

              <div style={{ marginBottom:"1.25rem" }}>
                <label className="sc-label">Email address</label>
                <input type="email" className="sc-input" value={email} onChange={e => setEmail(e.target.value)}
                  placeholder="you@example.com" autoComplete="email" required />
              </div>

              <div style={{ marginBottom:"1.25rem" }}>
                <label className="sc-label" style={{ display:"flex",justifyContent:"space-between" }}>
                  Password
                  <Link href="/auth/forgot" style={{ fontWeight:500,color:"var(--color-primary)",fontSize:".82rem",textDecoration:"none" }}>Forgot?</Link>
                </label>
                <div className="sc-input-group">
                  <input type={showPw?"text":"password"} className="sc-input" value={password}
                    onChange={e => setPassword(e.target.value)} placeholder="••••••••" autoComplete="current-password" required />
                  <button type="button" className="sc-input-addon" onClick={() => setShowPw(!showPw)} style={{ background:"none",border:"none",cursor:"pointer",color:"var(--color-text-muted)" }}>
                    {showPw ? "🙈" : "👁️"}
                  </button>
                </div>
              </div>

              <div style={{ display:"flex",alignItems:"center",gap:".6rem",marginBottom:"1.5rem" }}>
                <input type="checkbox" id="remember" checked={remember} onChange={e => setRemember(e.target.checked)} />
                <label htmlFor="remember" style={{ fontSize:".875rem",color:"var(--color-text-muted)",cursor:"pointer" }}>Remember me</label>
              </div>

              <button type="submit" className="sc-btn sc-btn-primary sc-btn-full sc-btn-lg" disabled={loading}>
                {loading ? <><span className="sc-spinner" />Signing in…</> : "Sign In →"}
              </button>

              <div className="sc-divider">or</div>

              <div style={{ textAlign:"center",padding:".75rem",background:"var(--color-primary-xlight)",borderRadius:8,fontSize:".8rem",color:"var(--color-primary-darker)" }}>
                <strong>Demo credentials:</strong><br />
                User: demo@swiftcash.io / Demo@1234<br />
                Admin: admin@swiftcash.io / Admin@1234
              </div>

              <p style={{ textAlign:"center",marginTop:"1.25rem",fontSize:".875rem",color:"var(--color-text-muted)" }}>
                Don&apos;t have an account? <Link href="/auth/register" style={{ color:"var(--color-primary)",fontWeight:600,textDecoration:"none" }}>Sign up free</Link>
              </p>
            </form>
          ) : (
            <form onSubmit={handle2fa}>
              <div style={{ textAlign:"center",marginBottom:"1.5rem" }}>
                <div style={{ fontSize:"2.5rem",marginBottom:".5rem" }}>📧</div>
                <h3 style={{ fontWeight:700,marginBottom:".4rem" }}>Check your email</h3>
                <p style={{ color:"var(--color-text-muted)",fontSize:".875rem" }}>We sent a 6-digit OTP to <strong>{email}</strong><br />(Check browser console for demo code)</p>
              </div>
              {error && <div className="sc-alert sc-alert-danger">⚠️ {error}</div>}
              <div style={{ marginBottom:"1.5rem" }}>
                <label className="sc-label">Enter OTP code</label>
                <input type="text" className="sc-input" value={otpCode} onChange={e => setOtpCode(e.target.value)}
                  placeholder="000000" maxLength={6} style={{ textAlign:"center",fontSize:"1.5rem",letterSpacing:"1rem",fontWeight:700 }} />
              </div>
              <button type="submit" className="sc-btn sc-btn-primary sc-btn-full sc-btn-lg" disabled={loading}>
                {loading ? <><span className="sc-spinner" />Verifying…</> : "Verify & Sign In"}
              </button>
              <button type="button" onClick={() => { setRequires2fa(false); setError(""); }} style={{ display:"block",width:"100%",textAlign:"center",marginTop:".75rem",background:"none",border:"none",color:"var(--color-text-muted)",fontSize:".875rem",cursor:"pointer",fontFamily:"'Poppins',sans-serif" }}>
                ← Back to login
              </button>
            </form>
          )}
        </div>

        <p style={{ textAlign:"center",marginTop:"1.5rem",fontSize:".78rem",color:"var(--color-text-xs)" }}>
          🔒 Protected by 256-bit SSL encryption
        </p>
      </div>
    </div>
  );
}
