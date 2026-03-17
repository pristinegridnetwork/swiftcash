"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getUserByEmail, createUser, generateOtp, setCurrentUser } from "@/lib/store";

type Step = 1 | 2 | 3;

export default function RegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>(1);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [agreeTerms, setAgreeTerms] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme",
      localStorage.getItem("sc_dark") === "1" ? "dark" : "light");
  }, []);

  function validateStep1() {
    if (!fullName.trim()) return "Full name is required.";
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Valid email is required.";
    if (!phone || phone.length < 10) return "Valid phone number is required.";
    if (password.length < 8) return "Password must be at least 8 characters.";
    if (password !== confirmPw) return "Passwords do not match.";
    if (!agreeTerms) return "You must agree to the terms.";
    if (getUserByEmail(email)) return "An account with this email already exists.";
    return "";
  }

  async function submitStep1(e: React.FormEvent) {
    e.preventDefault();
    const err = validateStep1();
    if (err) { setError(err); return; }
    setError(""); setLoading(true);
    await new Promise(r => setTimeout(r, 600));
    const otpCode = generateOtp(email);
    console.log(`[SwiftCash Register OTP] ${email}: ${otpCode}`);
    setLoading(false); setStep(2);
  }

  async function submitStep2(e: React.FormEvent) {
    e.preventDefault();
    if (!otp || otp.length !== 6) { setError("Enter the 6-digit OTP."); return; }
    setError(""); setLoading(true);
    await new Promise(r => setTimeout(r, 500));
    const { verifyOtp } = await import("@/lib/store");
    const valid = verifyOtp(email, otp);
    if (!valid) { setError("Invalid or expired OTP. Check console for code."); setLoading(false); return; }
    setLoading(false); setStep(3);
  }

  async function finishRegistration() {
    setLoading(true);
    await new Promise(r => setTimeout(r, 700));
    const user = createUser({
      email, phone, passwordHash: password, fullName,
      role: "user", kycStatus: "none", autoWithdraw: false,
      twoFaEnabled: false,
    });
    setCurrentUser(user.id, false);
    router.push("/dashboard/profile?welcome=1");
  }

  const strength = password.length === 0 ? 0
    : password.length < 6 ? 1
    : password.length < 10 ? 2
    : /[A-Z]/.test(password) && /[0-9]/.test(password) ? 4 : 3;
  const strengthLabel = ["","Weak","Fair","Good","Strong"][strength];
  const strengthColor = ["","#EF4444","#F59E0B","#3B82F6","#10B981"][strength];

  return (
    <div style={{ minHeight:"100vh",background:"var(--color-bg2)",display:"flex",alignItems:"center",justifyContent:"center",padding:"1.5rem" }}>
      <div style={{ width:"100%",maxWidth:440 }}>
        <div style={{ textAlign:"center",marginBottom:"1.75rem" }}>
          <Link href="/" style={{ display:"inline-flex",alignItems:"center",gap:".6rem",textDecoration:"none" }}>
            <div className="sc-logo-mark">S</div>
            <span className="sc-logo-text">Swift<span>Cash</span></span>
          </Link>
          <p style={{ color:"var(--color-text-muted)",fontSize:".875rem",marginTop:".5rem" }}>Create your free account</p>
        </div>

        {/* Step indicator */}
        <div style={{ display:"flex",alignItems:"center",marginBottom:"1.75rem",padding:"0 1rem" }}>
          {[1,2,3].map((s,i) => (
            <div key={s} style={{ display:"flex",alignItems:"center",flex:1 }}>
              <div style={{ width:32,height:32,borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",fontWeight:700,fontSize:".85rem",flexShrink:0,
                background: step >= s ? "var(--color-primary)" : "var(--color-bg3)",
                color: step >= s ? "white" : "var(--color-text-muted)",
                border: `2px solid ${step >= s ? "var(--color-primary)" : "var(--color-border)"}`,
                transition: "all .3s" }}>{s > step ? s : step > s ? "✓" : s}</div>
              {i < 2 && <div style={{ flex:1,height:2,background:step>s?"var(--color-primary)":"var(--color-border)",transition:"background .3s" }} />}
            </div>
          ))}
        </div>
        <div style={{ display:"flex",justifyContent:"space-between",marginBottom:"1.5rem",padding:"0 .25rem" }}>
          {["Account Info","Verify Email","Complete"].map((l,i) => (
            <span key={l} style={{ fontSize:".72rem",fontWeight:step>i+1?600:step===i+1?700:400,color:step===i+1?"var(--color-primary)":step>i+1?"var(--color-text)":"var(--color-text-muted)" }}>{l}</span>
          ))}
        </div>

        <div className="sc-card sc-card-p sc-fade-in">
          {step === 1 && (
            <form onSubmit={submitStep1}>
              <h2 style={{ fontWeight:700,marginBottom:"1.5rem",fontSize:"1.1rem" }}>Your details</h2>
              {error && <div className="sc-alert sc-alert-danger">⚠️ {error}</div>}
              <div style={{ marginBottom:"1rem" }}>
                <label className="sc-label">Full name</label>
                <input type="text" className="sc-input" value={fullName} onChange={e => setFullName(e.target.value)} placeholder="John Doe" required />
              </div>
              <div style={{ marginBottom:"1rem" }}>
                <label className="sc-label">Email address</label>
                <input type="email" className="sc-input" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required />
              </div>
              <div style={{ marginBottom:"1rem" }}>
                <label className="sc-label">Phone number</label>
                <input type="tel" className="sc-input" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+234 801 234 5678" required />
              </div>
              <div style={{ marginBottom:"1rem" }}>
                <label className="sc-label">Password</label>
                <div className="sc-input-group">
                  <input type={showPw?"text":"password"} className="sc-input" value={password} onChange={e => setPassword(e.target.value)} placeholder="Min. 8 characters" required />
                  <button type="button" className="sc-input-addon" onClick={() => setShowPw(!showPw)} style={{ background:"none",border:"none",cursor:"pointer" }}>{showPw?"🙈":"👁️"}</button>
                </div>
                {password && (
                  <div style={{ marginTop:".4rem" }}>
                    <div style={{ display:"flex",justifyContent:"space-between",marginBottom:".3rem" }}>
                      <span style={{ fontSize:".75rem",color:"var(--color-text-muted)" }}>Password strength</span>
                      <span style={{ fontSize:".75rem",fontWeight:600,color:strengthColor }}>{strengthLabel}</span>
                    </div>
                    <div className="sc-progress">
                      <div className="sc-progress-fill" style={{ width:`${strength*25}%`,background:strengthColor }} />
                    </div>
                  </div>
                )}
              </div>
              <div style={{ marginBottom:"1.25rem" }}>
                <label className="sc-label">Confirm password</label>
                <input type="password" className="sc-input" value={confirmPw} onChange={e => setConfirmPw(e.target.value)} placeholder="Repeat password" required />
              </div>
              <div style={{ display:"flex",alignItems:"flex-start",gap:".6rem",marginBottom:"1.5rem" }}>
                <input type="checkbox" id="terms" checked={agreeTerms} onChange={e => setAgreeTerms(e.target.checked)} style={{ marginTop:3,flexShrink:0 }} />
                <label htmlFor="terms" style={{ fontSize:".82rem",color:"var(--color-text-muted)",cursor:"pointer",lineHeight:1.5 }}>
                  I agree to the <Link href="#" style={{ color:"var(--color-primary)" }}>Terms of Service</Link> and <Link href="#" style={{ color:"var(--color-primary)" }}>Privacy Policy</Link>
                </label>
              </div>
              <button type="submit" className="sc-btn sc-btn-primary sc-btn-full sc-btn-lg" disabled={loading}>
                {loading ? <><span className="sc-spinner" />Processing…</> : "Continue →"}
              </button>
              <p style={{ textAlign:"center",marginTop:"1rem",fontSize:".875rem",color:"var(--color-text-muted)" }}>
                Already have an account? <Link href="/auth/login" style={{ color:"var(--color-primary)",fontWeight:600,textDecoration:"none" }}>Log in</Link>
              </p>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={submitStep2}>
              <div style={{ textAlign:"center",marginBottom:"1.5rem" }}>
                <div style={{ fontSize:"2.5rem",marginBottom:".5rem" }}>📧</div>
                <h3 style={{ fontWeight:700,marginBottom:".4rem" }}>Verify your email</h3>
                <p style={{ color:"var(--color-text-muted)",fontSize:".875rem" }}>
                  We sent a 6-digit code to <strong>{email}</strong><br />
                  <span style={{ color:"var(--color-primary)",fontSize:".8rem" }}>💡 Check browser console for demo OTP</span>
                </p>
              </div>
              {error && <div className="sc-alert sc-alert-danger">⚠️ {error}</div>}
              <div style={{ marginBottom:"1.5rem" }}>
                <label className="sc-label" style={{ textAlign:"center",display:"block" }}>Enter OTP</label>
                <input type="text" className="sc-input" value={otp} onChange={e => setOtp(e.target.value.replace(/\D/g,"").slice(0,6))}
                  placeholder="000000" maxLength={6}
                  style={{ textAlign:"center",fontSize:"1.6rem",letterSpacing:".8rem",fontWeight:700,paddingLeft:"1.5rem" }} />
              </div>
              <button type="submit" className="sc-btn sc-btn-primary sc-btn-full sc-btn-lg" disabled={loading}>
                {loading ? <><span className="sc-spinner" />Verifying…</> : "Verify Email"}
              </button>
              <button type="button" onClick={async() => { setLoading(true); const c = generateOtp(email); console.log(`[OTP resent] ${email}: ${c}`); setLoading(false); }}
                style={{ display:"block",width:"100%",textAlign:"center",marginTop:".75rem",background:"none",border:"none",color:"var(--color-text-muted)",fontSize:".875rem",cursor:"pointer",fontFamily:"'Poppins',sans-serif" }}>
                Resend code
              </button>
            </form>
          )}

          {step === 3 && (
            <div style={{ textAlign:"center" }}>
              <div style={{ fontSize:"3rem",marginBottom:"1rem" }}>🎉</div>
              <h3 style={{ fontWeight:800,marginBottom:".5rem" }}>Email verified!</h3>
              <p style={{ color:"var(--color-text-muted)",lineHeight:1.65,marginBottom:"1.5rem" }}>
                Your account is ready. Complete your KYC verification in the dashboard to unlock full trading features.
              </p>
              <div className="sc-alert sc-alert-info" style={{ textAlign:"left" }}>
                📋 <strong>Next step:</strong> Upload your ID, selfie, and proof of address to verify your account and start trading.
              </div>
              <button onClick={finishRegistration} className="sc-btn sc-btn-primary sc-btn-full sc-btn-lg" disabled={loading} style={{ marginTop:"1rem" }}>
                {loading ? <><span className="sc-spinner" />Setting up your account…</> : "Go to Dashboard →"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
