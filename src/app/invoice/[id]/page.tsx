"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { use } from "react";

interface Invoice {
  id: string;
  asset: string;
  amount: number;
  description: string;
  status: string;
  expiresAt: string;
  createdAt: string;
}

export default function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [paying, setPaying] = useState(false);
  const [paid, setPaid] = useState(false);

  useEffect(() => {
    // Look up from localStorage
    const invs: Invoice[] = JSON.parse(localStorage.getItem("sc_invoices") ?? "[]");
    const inv = invs.find(i => i.id === id);
    setInvoice(inv ?? null);
  }, [id]);

  async function simulatePay() {
    setPaying(true);
    await new Promise(r => setTimeout(r, 2000));
    setPaying(false); setPaid(true);
    // In real scenario, this would be a blockchain callback
    const invs: Invoice[] = JSON.parse(localStorage.getItem("sc_invoices") ?? "[]");
    const idx = invs.findIndex(i => i.id === id);
    if (idx >= 0) { invs[idx].status = "paid"; localStorage.setItem("sc_invoices", JSON.stringify(invs)); }
  }

  const DEPOSIT_ADDRESSES: Record<string,Record<string,string>> = {
    USDT: { trc20:"TSwiftCash_Demo_USDT_TRC20_XXXX", erc20:"0xSwiftCash_Demo_USDT_ERC20_XXXX" },
    BTC:  { bitcoin:"1SwiftCash_Demo_BTC_Address_XX" },
    ETH:  { erc20:"0xSwiftCash_Demo_ETH_ERC20_XXXX" },
  };
  const address = DEPOSIT_ADDRESSES[invoice?.asset ?? "USDT"]?.trc20 ?? DEPOSIT_ADDRESSES[invoice?.asset ?? "USDT"]?.bitcoin ?? "";

  if (!invoice) return (
    <div style={{ minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:"var(--color-bg2)" }}>
      <div style={{ textAlign:"center" }}>
        <div style={{ fontSize:"3rem",marginBottom:"1rem" }}>🔍</div>
        <h2 style={{ fontWeight:700,marginBottom:".5rem" }}>Invoice not found</h2>
        <p style={{ color:"var(--color-text-muted)" }}>This invoice doesn&apos;t exist or has expired.</p>
        <Link href="/" className="sc-btn sc-btn-primary" style={{ marginTop:"1rem" }}>← Home</Link>
      </div>
    </div>
  );

  const expired = new Date(invoice.expiresAt) < new Date();
  const isInactive = invoice.status === "paid" || invoice.status === "expired" || expired || paid;

  return (
    <div style={{ minHeight:"100vh",background:"var(--color-bg2)",display:"flex",alignItems:"center",justifyContent:"center",padding:"1.5rem" }}>
      <div style={{ width:"100%",maxWidth:480 }}>
        <div style={{ textAlign:"center",marginBottom:"2rem" }}>
          <Link href="/" style={{ display:"inline-flex",alignItems:"center",gap:".6rem",textDecoration:"none" }}>
            <div className="sc-logo-mark">S</div>
            <span className="sc-logo-text">Swift<span>Cash</span></span>
          </Link>
        </div>

        <div className="sc-card sc-card-p sc-fade-in">
          {(paid || invoice.status === "paid") ? (
            <div style={{ textAlign:"center",padding:"2rem 0" }}>
              <div style={{ fontSize:"4rem",marginBottom:"1rem" }}>✅</div>
              <h2 style={{ fontWeight:800,color:"var(--color-primary)",marginBottom:".5rem" }}>Payment Received!</h2>
              <p style={{ color:"var(--color-text-muted)" }}>This invoice has been paid. Thank you!</p>
            </div>
          ) : (
            <>
              <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"1.5rem" }}>
                <h2 style={{ fontWeight:800,fontSize:"1.15rem" }}>Payment Request</h2>
                <span className={`sc-badge ${expired||invoice.status==="expired"?"sc-badge-danger":invoice.status==="paid"?"sc-badge-success":"sc-badge-warning"}`}>
                  {expired||invoice.status==="expired" ? "Expired" : invoice.status === "paid" ? "Paid" : "Pending Payment"}
                </span>
              </div>

              <div style={{ background:"var(--color-bg2)",borderRadius:12,padding:"1.5rem",marginBottom:"1.5rem",textAlign:"center" }}>
                <div style={{ fontSize:".82rem",color:"var(--color-text-muted)",marginBottom:".4rem" }}>Amount Due</div>
                <div style={{ fontSize:"2.5rem",fontWeight:800,color:"var(--color-text)" }}>
                  {invoice.amount} <span style={{ color:"var(--color-primary)" }}>{invoice.asset}</span>
                </div>
              </div>

              <div style={{ marginBottom:"1.5rem" }}>
                <div style={{ display:"flex",justifyContent:"space-between",padding:".5rem 0",borderBottom:"1px solid var(--color-border)",fontSize:".875rem" }}>
                  <span style={{ color:"var(--color-text-muted)" }}>Description</span>
                  <span style={{ fontWeight:600,textAlign:"right",maxWidth:280 }}>{invoice.description}</span>
                </div>
                <div style={{ display:"flex",justifyContent:"space-between",padding:".5rem 0",borderBottom:"1px solid var(--color-border)",fontSize:".875rem" }}>
                  <span style={{ color:"var(--color-text-muted)" }}>Invoice ID</span>
                  <code style={{ fontSize:".78rem",color:"var(--color-text-muted)" }}>{invoice.id}</code>
                </div>
                <div style={{ display:"flex",justifyContent:"space-between",padding:".5rem 0",borderBottom:"1px solid var(--color-border)",fontSize:".875rem" }}>
                  <span style={{ color:"var(--color-text-muted)" }}>Created</span>
                  <span>{new Date(invoice.createdAt).toLocaleDateString()}</span>
                </div>
                <div style={{ display:"flex",justifyContent:"space-between",padding:".5rem 0",fontSize:".875rem" }}>
                  <span style={{ color:"var(--color-text-muted)" }}>Expires</span>
                  <span style={{ color:expired?"var(--color-danger)":"var(--color-text)" }}>{new Date(invoice.expiresAt).toLocaleString()}</span>
                </div>
              </div>

              {!isInactive && (
                <>
                  <div style={{ marginBottom:"1.25rem" }}>
                    <label style={{ display:"block",fontSize:".82rem",fontWeight:600,color:"var(--color-text-muted)",marginBottom:".5rem" }}>
                      Send exactly {invoice.amount} {invoice.asset} to:
                    </label>
                    <div style={{ display:"flex",gap:".5rem",alignItems:"center" }}>
                      <code style={{ flex:1,padding:".65rem .85rem",background:"var(--color-bg2)",borderRadius:8,border:"1px solid var(--color-border)",fontSize:".78rem",wordBreak:"break-all",color:"var(--color-text)" }}>
                        {address}
                      </code>
                    </div>
                  </div>

                  <div className="sc-alert sc-alert-warning" style={{ marginBottom:"1.25rem" }}>
                    ⚠️ Send only {invoice.asset} to this address. Other assets will be lost.
                  </div>

                  <button onClick={simulatePay} className="sc-btn sc-btn-primary sc-btn-full sc-btn-lg" disabled={paying}>
                    {paying ? (
                      <><span className="sc-spinner" />Confirming payment…</>
                    ) : (
                      `⚡ Simulate Payment (Demo)`
                    )}
                  </button>
                  <p style={{ textAlign:"center",fontSize:".75rem",color:"var(--color-text-xs)",marginTop:".75rem" }}>
                    In production, this auto-detects blockchain confirmation via webhook
                  </p>
                </>
              )}
            </>
          )}
        </div>

        <p style={{ textAlign:"center",marginTop:"1.25rem",fontSize:".78rem",color:"var(--color-text-xs)" }}>
          Powered by <Link href="/" style={{ color:"var(--color-primary)",textDecoration:"none",fontWeight:600 }}>SwiftCash</Link> · 🔒 Secure payment
        </p>
      </div>
    </div>
  );
}
