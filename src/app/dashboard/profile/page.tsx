"use client";
import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { getCurrentUser, getUserKyc, addKycDoc, updateUser, generateOtp, type User, type KycDoc } from "@/lib/store";

export default function ProfilePage() {
  const params = useSearchParams();
  const [user, setUser] = useState<User | null>(null);
  const [kycDocs, setKycDocs] = useState<KycDoc[]>([]);
  const [tab, setTab] = useState(params.get("welcome") === "1" ? "kyc" : "profile");

  // Profile state
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [saveLoading, setSaveLoading] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");

  // Bank linking
  const [bank, setBank] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountName, setAccountName] = useState("");

  // Settings
  const [autoWithdraw, setAutoWithdraw] = useState(false);
  const [twoFa, setTwoFa] = useState(false);

  // KYC
  const [kycFile, setKycFile] = useState<{type:"id"|"selfie"|"proof";name:string}>({ type:"id", name:"" });
  const [kycLoading, setKycLoading] = useState(false);
  const [kycMsg, setKycMsg] = useState("");

  // 2FA setup
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);

  function loadData() {
    const u = getCurrentUser();
    if (!u) return;
    setUser(u);
    setFullName(u.fullName);
    setPhone(u.phone);
    setAutoWithdraw(u.autoWithdraw);
    setTwoFa(u.twoFaEnabled);
    if (u.bankDetails) { setBank(u.bankDetails.bank); setAccountNumber(u.bankDetails.accountNumber); setAccountName(u.bankDetails.accountName); }
    setKycDocs(getUserKyc(u.id));
  }

  useEffect(() => { loadData(); }, []);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setSaveLoading(true);
    await new Promise(r => setTimeout(r, 600));
    updateUser(user.id, { fullName, phone });
    setSaveMsg("✓ Profile updated successfully");
    setSaveLoading(false); loadData();
    setTimeout(() => setSaveMsg(""), 3000);
  }

  async function handleSaveBank(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setSaveLoading(true);
    await new Promise(r => setTimeout(r, 600));
    updateUser(user.id, { bankDetails: { bank, accountNumber, accountName } });
    setSaveMsg("✓ Bank account linked");
    setSaveLoading(false); loadData();
    setTimeout(() => setSaveMsg(""), 3000);
  }

  async function handleToggleAutoWithdraw() {
    if (!user) return;
    const next = !autoWithdraw;
    setAutoWithdraw(next);
    updateUser(user.id, { autoWithdraw: next });
  }

  async function submitKyc(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !kycFile.name) { setKycMsg("Simulate attaching a file first."); return; }
    setKycLoading(true);
    await new Promise(r => setTimeout(r, 800));
    addKycDoc({ userId: user.id, type: kycFile.type, fileName: kycFile.name, status:"pending" });
    // If all 3 docs submitted, mark KYC as pending
    const existing = getUserKyc(user.id);
    const types = new Set([...existing.map(d => d.type), kycFile.type]);
    if (types.size >= 3) { updateUser(user.id, { kycStatus:"pending" }); }
    setKycMsg("✓ Document submitted for review");
    setKycFile({ type:"id", name:"" }); setKycLoading(false); loadData();
    setTimeout(() => setKycMsg(""), 4000);
  }

  async function sendOtp() {
    if (!user) return;
    const code = generateOtp(user.email);
    console.log(`[2FA Setup OTP] ${user.email}: ${code}`);
    setOtpSent(true);
  }

  async function verify2fa(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    const { verifyOtp } = await import("@/lib/store");
    if (verifyOtp(user.email, otpCode)) {
      updateUser(user.id, { twoFaEnabled: !twoFa });
      setOtpSent(false); setOtpCode(""); loadData();
      setSaveMsg(`✓ 2FA ${!twoFa ? "enabled" : "disabled"}`);
      setTimeout(() => setSaveMsg(""), 3000);
    } else setSaveMsg("⚠ Invalid OTP");
  }

  const kycSteps = [
    { type: "id" as const,     label: "Government ID",          desc: "National ID, Passport, or Driver's Licence" },
    { type: "selfie" as const, label: "Selfie with ID",          desc: "Hold your ID next to your face" },
    { type: "proof" as const,  label: "Proof of Address",        desc: "Utility bill or bank statement (last 3 months)" },
  ];

  if (!user) return null;

  return (
    <div style={{ maxWidth:720 }}>
      {params.get("welcome") === "1" && (
        <div className="sc-alert sc-alert-success" style={{ marginBottom:"1.5rem" }}>
          🎉 Welcome to SwiftCash! Please complete your profile and KYC verification to start trading.
        </div>
      )}

      {saveMsg && <div className={`sc-alert ${saveMsg.startsWith("⚠") ? "sc-alert-danger" : "sc-alert-success"}`} style={{ marginBottom:"1rem" }}>{saveMsg}</div>}

      <div className="sc-tabs" style={{ marginBottom:"1.5rem" }}>
        {[["profile","👤 Profile"],["bank","🏦 Bank Account"],["kyc","🪪 KYC Verification"],["security","🔒 Security"]].map(([k,l]) => (
          <button key={k} className={`sc-tab${tab===k?" sc-active":""}`} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>

      {/* Profile */}
      {tab === "profile" && (
        <div className="sc-card sc-card-p">
          <h3 style={{ fontWeight:700,marginBottom:"1.25rem" }}>Personal Information</h3>
          <form onSubmit={handleSaveProfile}>
            <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:"1rem" }}>
              <div>
                <label className="sc-label">Full Name</label>
                <input type="text" className="sc-input" value={fullName} onChange={e => setFullName(e.target.value)} />
              </div>
              <div>
                <label className="sc-label">Email Address</label>
                <input type="email" className="sc-input" value={user.email} disabled style={{ opacity:.7 }} />
                <p className="sc-hint">Email cannot be changed</p>
              </div>
              <div>
                <label className="sc-label">Phone Number</label>
                <input type="tel" className="sc-input" value={phone} onChange={e => setPhone(e.target.value)} />
              </div>
              <div>
                <label className="sc-label">Account ID</label>
                <input type="text" className="sc-input" value={user.id} readOnly style={{ opacity:.7,fontFamily:"monospace" }} />
              </div>
            </div>
            <div style={{ marginTop:"1.25rem",display:"flex",alignItems:"center",justifyContent:"space-between" }}>
              <div>
                <div style={{ fontSize:".82rem",fontWeight:600,marginBottom:".2rem" }}>KYC Status</div>
                <span className={`sc-badge ${{ none:"sc-badge-gray",pending:"sc-badge-warning",verified:"sc-badge-success",rejected:"sc-badge-danger" }[user.kycStatus]}`}>
                  {user.kycStatus === "verified" ? "✓ Verified" : user.kycStatus === "pending" ? "⏳ Under Review" : user.kycStatus === "rejected" ? "✗ Rejected" : "Not Started"}
                </span>
                {user.kycComment && <div style={{ fontSize:".78rem",color:"var(--color-danger)",marginTop:".3rem" }}>Admin note: {user.kycComment}</div>}
              </div>
              <button type="submit" className="sc-btn sc-btn-primary" disabled={saveLoading}>
                {saveLoading ? <><span className="sc-spinner" />Saving…</> : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Bank account */}
      {tab === "bank" && (
        <div className="sc-card sc-card-p">
          <h3 style={{ fontWeight:700,marginBottom:".5rem" }}>Linked Bank Account</h3>
          <p style={{ color:"var(--color-text-muted)",fontSize:".875rem",marginBottom:"1.25rem" }}>For automatic NGN withdrawals after crypto conversion.</p>
          <form onSubmit={handleSaveBank}>
            <div style={{ marginBottom:"1rem" }}>
              <label className="sc-label">Bank Name</label>
              <select className="sc-select" value={bank} onChange={e => setBank(e.target.value)}>
                <option value="">Select bank…</option>
                {["Access Bank","First Bank","GTBank","Zenith Bank","UBA","FCMB","Sterling Bank","Polaris Bank","Unity Bank","Fidelity Bank","Ecobank","Citibank","Standard Chartered"].map(b => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
            <div style={{ marginBottom:"1rem" }}>
              <label className="sc-label">Account Number</label>
              <input type="text" className="sc-input" value={accountNumber} onChange={e => setAccountNumber(e.target.value.replace(/\D/g,"").slice(0,10))} placeholder="0123456789" maxLength={10} />
            </div>
            <div style={{ marginBottom:"1.25rem" }}>
              <label className="sc-label">Account Name</label>
              <input type="text" className="sc-input" value={accountName} onChange={e => setAccountName(e.target.value)} placeholder="As on bank account" />
            </div>
            <div style={{ display:"flex",gap:".75rem" }}>
              <button type="button" className="sc-btn sc-btn-ghost sc-btn-sm"
                onClick={() => { if(!accountNumber) return; setAccountName(user.fullName); setSaveMsg("✓ Account name verified"); }}>
                Verify Name
              </button>
              <button type="submit" className="sc-btn sc-btn-primary" disabled={saveLoading}>
                {saveLoading ? <><span className="sc-spinner" />Saving…</> : "Link Bank Account"}
              </button>
            </div>
          </form>
          <div style={{ marginTop:"1.25rem" }}>
            <label className="sc-label" style={{ display:"flex",justifyContent:"space-between",alignItems:"center" }}>
              Auto-Withdrawal
              <label className="sc-toggle">
                <input type="checkbox" checked={autoWithdraw} onChange={handleToggleAutoWithdraw} />
                <span className="sc-toggle-track" />
                <span className="sc-toggle-thumb" />
              </label>
            </label>
            <p className="sc-hint">Automatically send fiat to your bank after crypto conversion.</p>
          </div>
        </div>
      )}

      {/* KYC */}
      {tab === "kyc" && (
        <div>
          <div className="sc-card sc-card-p" style={{ marginBottom:"1rem" }}>
            <div style={{ display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"1rem" }}>
              <h3 style={{ fontWeight:700 }}>KYC Verification</h3>
              <span className={`sc-badge ${{ none:"sc-badge-gray",pending:"sc-badge-warning",verified:"sc-badge-success",rejected:"sc-badge-danger" }[user.kycStatus]}`}>
                {user.kycStatus === "verified" ? "✓ Verified" : user.kycStatus === "pending" ? "⏳ Under Review" : user.kycStatus === "rejected" ? "✗ Rejected — Resubmit" : "Not Started"}
              </span>
            </div>
            <div style={{ display:"flex",gap:".5rem",marginBottom:"1.25rem" }}>
              {kycSteps.map(step => {
                const doc = kycDocs.find(d => d.type === step.type);
                return (
                  <div key={step.type} style={{ flex:1,textAlign:"center",padding:".75rem",border:`1.5px solid ${doc?.status==="approved"?"var(--color-primary)":doc?"var(--color-warning)":"var(--color-border)"}`,borderRadius:10,background:doc?.status==="approved"?"var(--color-primary-xlight)":doc?"#FFFBEB":"var(--color-bg)" }}>
                    <div style={{ fontSize:"1.5rem",marginBottom:".3rem" }}>{doc?.status==="approved"?"✅":doc?"⏳":"📄"}</div>
                    <div style={{ fontSize:".78rem",fontWeight:600 }}>{step.label}</div>
                    <div style={{ fontSize:".7rem",color:"var(--color-text-muted)",marginTop:".2rem" }}>
                      {doc ? `${doc.status}${doc.adminComment ? ` – ${doc.adminComment}` : ""}` : "Not uploaded"}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {kycMsg && <div className="sc-alert sc-alert-success" style={{ marginBottom:"1rem" }}>{kycMsg}</div>}

          {user.kycStatus !== "verified" && (
            <div className="sc-card sc-card-p">
              <h4 style={{ fontWeight:700,marginBottom:"1rem" }}>Upload Document</h4>
              <form onSubmit={submitKyc}>
                <div style={{ marginBottom:"1rem" }}>
                  <label className="sc-label">Document Type</label>
                  <select className="sc-select" value={kycFile.type} onChange={e => setKycFile(f => ({ ...f, type: e.target.value as "id"|"selfie"|"proof" }))}>
                    {kycSteps.map(s => <option key={s.type} value={s.type}>{s.label}</option>)}
                  </select>
                </div>
                <div style={{ marginBottom:"1.25rem" }}>
                  <label className="sc-label">File (simulated)</label>
                  <div style={{ border:"2px dashed var(--color-border)",borderRadius:10,padding:"2rem",textAlign:"center",cursor:"pointer",transition:"border-color .2s" }}
                    onClick={() => setKycFile(f => ({ ...f, name: `${f.type}_document_${Date.now()}.jpg` }))}>
                    <div style={{ fontSize:"2rem",marginBottom:".5rem" }}>📁</div>
                    <div style={{ fontWeight:600,marginBottom:".25rem" }}>{kycFile.name || "Click to simulate file selection"}</div>
                    <div style={{ fontSize:".78rem",color:"var(--color-text-muted)" }}>JPG, PNG, PDF · Max 5MB</div>
                  </div>
                </div>
                <div className="sc-alert sc-alert-info" style={{ marginBottom:"1rem",fontSize:".82rem" }}>
                  🔒 Documents are encrypted and stored securely. Only reviewed by our compliance team.
                </div>
                <button type="submit" className="sc-btn sc-btn-primary" disabled={kycLoading || !kycFile.name}>
                  {kycLoading ? <><span className="sc-spinner" />Uploading…</> : "Submit Document"}
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      {/* Security */}
      {tab === "security" && (
        <div className="sc-card sc-card-p">
          <h3 style={{ fontWeight:700,marginBottom:"1.25rem" }}>Security Settings</h3>

          {/* 2FA */}
          <div style={{ display:"flex",alignItems:"flex-start",justifyContent:"space-between",padding:"1rem 0",borderBottom:"1px solid var(--color-border)",marginBottom:"1rem" }}>
            <div>
              <div style={{ fontWeight:600,marginBottom:".2rem" }}>Two-Factor Authentication (2FA)</div>
              <div style={{ fontSize:".82rem",color:"var(--color-text-muted)" }}>Require OTP code on every login</div>
              {twoFa && <span className="sc-badge sc-badge-success" style={{ marginTop:".3rem" }}>Enabled</span>}
            </div>
            <button onClick={() => { sendOtp(); }} className={`sc-btn sc-btn-sm ${twoFa ? "sc-btn-danger" : "sc-btn-primary"}`}>
              {twoFa ? "Disable 2FA" : "Enable 2FA"}
            </button>
          </div>
          {otpSent && (
            <form onSubmit={verify2fa} style={{ marginBottom:"1rem",padding:"1rem",background:"var(--color-bg2)",borderRadius:10 }}>
              <p style={{ fontSize:".82rem",color:"var(--color-text-muted)",marginBottom:".75rem" }}>Enter OTP sent to {user.email} (check console for demo code):</p>
              <div style={{ display:"flex",gap:".5rem" }}>
                <input className="sc-input" value={otpCode} onChange={e => setOtpCode(e.target.value)} placeholder="000000" maxLength={6} style={{ fontFamily:"monospace", textAlign:"center", letterSpacing:".5rem", fontWeight:700 }} />
                <button type="submit" className="sc-btn sc-btn-primary sc-btn-sm">Verify</button>
              </div>
            </form>
          )}

          {/* Change password (simulated) */}
          <div style={{ padding:"1rem 0" }}>
            <div style={{ fontWeight:600,marginBottom:".2rem" }}>Change Password</div>
            <div style={{ fontSize:".82rem",color:"var(--color-text-muted)",marginBottom:".75rem" }}>Update your password for security</div>
            <div style={{ display:"flex",gap:".5rem" }}>
              <input type="password" className="sc-input" placeholder="New password (demo)" id="new-pw" />
              <button className="sc-btn sc-btn-ghost sc-btn-sm" onClick={() => setSaveMsg("✓ Password changed (simulated)")}>Update</button>
            </div>
          </div>

          <div style={{ marginTop:"1rem",padding:"1rem",background:"var(--color-primary-xlight)",borderRadius:10,fontSize:".82rem",color:"var(--color-primary-darker)" }}>
            🔒 <strong>Your account is protected</strong> by Argon2 password hashing, CSRF tokens, JWT sessions, and comprehensive audit logging.
          </div>
        </div>
      )}
    </div>
  );
}
