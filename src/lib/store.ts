// ── SwiftCash Mock Data Store ──
// In production this would be backed by MySQL + PHP backend.
// For this demo build we use localStorage for persistence.

export type Role = "user" | "admin";
export type KycStatus = "none" | "pending" | "verified" | "rejected";

export interface User {
  id: string;
  email: string;
  phone: string;
  passwordHash: string; // plain for demo
  fullName: string;
  role: Role;
  kycStatus: KycStatus;
  kycComment?: string;
  autoWithdraw: boolean;
  twoFaEnabled: boolean;
  bankDetails?: { bank: string; accountNumber: string; accountName: string };
  createdAt: string;
  suspended: boolean;
  otp?: string;
  otpExpiry?: number;
}

export interface Wallet {
  id: string;
  userId: string;
  asset: "BTC" | "ETH" | "USDT" | "USD" | "NGN" | "GHS";
  network?: string;
  address?: string;
  balance: number;
}

export type TxType = "sell" | "buy" | "bill" | "invoice" | "withdrawal" | "deposit";
export type TxStatus = "pending" | "confirmed" | "failed" | "reversed";

export interface Transaction {
  id: string;
  userId: string;
  type: TxType;
  asset: string;
  amount: number;
  fiatAmount?: number;
  fiatCurrency?: string;
  rate?: number;
  fee?: number;
  platformFee?: number;
  networkFee?: number;
  status: TxStatus;
  description: string;
  txHash?: string;
  createdAt: string;
  confirmedAt?: string;
}

export interface KycDoc {
  id: string;
  userId: string;
  type: "id" | "selfie" | "proof";
  fileName: string;
  status: "pending" | "approved" | "rejected";
  adminComment?: string;
  createdAt: string;
}

export type TicketStatus = "open" | "in_progress" | "closed";

export interface Ticket {
  id: string;
  userId: string;
  subject: string;
  status: TicketStatus;
  priority: "low" | "medium" | "high";
  createdAt: string;
  replies: TicketReply[];
}

export interface TicketReply {
  id: string;
  ticketId: string;
  sender: "user" | "admin";
  message: string;
  createdAt: string;
}

export interface Rate {
  asset: string;
  buyRate: number;     // platform buys from user / user sells
  sellRate: number;    // platform sells to user / user buys
  spread: number;
  marketRate: number;
  sources: { name: string; rate: number }[];
  lastUpdated: string;
}

export interface Invoice {
  id: string;
  userId: string;
  asset: string;
  amount: number;
  description: string;
  status: "pending" | "paid" | "expired";
  shareLink: string;
  expiresAt: string;
  createdAt: string;
  settledAmount?: number;
}

export interface AuditLog {
  id: string;
  userId: string;
  action: string;
  details: string;
  ip: string;
  createdAt: string;
}

// ── Wallet address generators ──
const fakeAddresses: Record<string, Record<string, string>> = {
  BTC: { bitcoin: "1A2b3C4d5E6f7G8h9I0jSwiftCash001" },
  ETH: { erc20: "0xSwiftCash001A2b3C4d5E6f7G8h9I0j001" },
  USDT: {
    trc20: "TSwiftCash001A2b3C4d5E6f7G8h9I0j",
    erc20: "0xSwiftCash002A2b3C4d5E6f7G8h9I0j002",
    bsc:   "0xSwiftCash003A2b3C4d5E6f7G8h9I0j003",
    sol:   "SwiftCashSol1A2b3C4d5E6f7G8h9I0j",
  },
};

export function getDepositAddress(asset: string, network: string, userId: string): string {
  const base = fakeAddresses[asset]?.[network.toLowerCase()] ?? "";
  return base ? base.slice(0, -6) + userId.slice(-6) : `SC_${asset}_${network}_${userId.slice(-8)}`;
}

// ── Default data ──
const defaultRates: Rate[] = [
  { asset: "BTC",  buyRate: 97200,  sellRate: 98100,  spread: 0.9, marketRate: 97650,  sources: [{name:"CoinGecko",rate:97650},{name:"Binance",rate:97720}], lastUpdated: new Date().toISOString() },
  { asset: "ETH",  buyRate: 3720,   sellRate: 3760,   spread: 1.1, marketRate: 3740,   sources: [{name:"CoinGecko",rate:3740},{name:"Binance",rate:3745}],  lastUpdated: new Date().toISOString() },
  { asset: "USDT", buyRate: 0.998,  sellRate: 1.001,  spread: 0.3, marketRate: 1.000,  sources: [{name:"CoinGecko",rate:1.000},{name:"Binance",rate:1.001}], lastUpdated: new Date().toISOString() },
];

// USD/NGN/GHS static conversion rates
export const FIAT_RATES: Record<string, number> = {
  NGN: 1620,  // 1 USD = 1620 NGN
  GHS: 15.8,  // 1 USD = 15.8 GHS
  USD: 1,
};

// ── Store helpers (localStorage) ──
function load<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : fallback;
  } catch { return fallback; }
}

function save<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(key, JSON.stringify(value));
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

// ── Users ──
export function getUsers(): User[] {
  const users = load<User[]>("sc_users", []);
  // Seed admin on first load
  if (!users.find(u => u.role === "admin")) {
    const admin: User = {
      id: "admin001", email: "admin@swiftcash.io", phone: "+2347000000000",
      passwordHash: "Admin@1234", fullName: "SwiftCash Admin",
      role: "admin", kycStatus: "verified", autoWithdraw: false,
      twoFaEnabled: false, createdAt: new Date().toISOString(), suspended: false,
    };
    const demo: User = {
      id: "user001", email: "demo@swiftcash.io", phone: "+2348012345678",
      passwordHash: "Demo@1234", fullName: "Demo User",
      role: "user", kycStatus: "verified", autoWithdraw: true,
      twoFaEnabled: false, createdAt: new Date().toISOString(), suspended: false,
      bankDetails: { bank: "Access Bank", accountNumber: "0123456789", accountName: "Demo User" },
    };
    users.push(admin, demo);
    save("sc_users", users);
    // Seed wallets for demo user
    initWalletsForUser("user001");
  }
  return load<User[]>("sc_users", []);
}

export function saveUsers(users: User[]): void { save("sc_users", users); }

export function getUserById(id: string): User | undefined {
  return getUsers().find(u => u.id === id);
}

export function getUserByEmail(email: string): User | undefined {
  return getUsers().find(u => u.email.toLowerCase() === email.toLowerCase());
}

export function createUser(data: Omit<User, "id" | "createdAt" | "suspended">): User {
  const users = getUsers();
  const user: User = { ...data, id: uid(), createdAt: new Date().toISOString(), suspended: false };
  users.push(user);
  saveUsers(users);
  initWalletsForUser(user.id);
  return user;
}

export function updateUser(id: string, updates: Partial<User>): void {
  const users = getUsers();
  const idx = users.findIndex(u => u.id === id);
  if (idx >= 0) { users[idx] = { ...users[idx], ...updates }; saveUsers(users); }
}

// ── Wallets ──
function initWalletsForUser(userId: string): void {
  const existing = getWallets().filter(w => w.userId === userId);
  if (existing.length) return;
  const wallets: Wallet[] = [
    { id: uid(), userId, asset: "BTC",  network: "bitcoin", address: getDepositAddress("BTC","bitcoin",userId),  balance: userId === "user001" ? 0.018 : 0 },
    { id: uid(), userId, asset: "ETH",  network: "erc20",   address: getDepositAddress("ETH","erc20",userId),    balance: userId === "user001" ? 0.45 : 0 },
    { id: uid(), userId, asset: "USDT", network: "trc20",   address: getDepositAddress("USDT","trc20",userId),   balance: userId === "user001" ? 250 : 0 },
    { id: uid(), userId, asset: "USDT", network: "erc20",   address: getDepositAddress("USDT","erc20",userId),   balance: 0 },
    { id: uid(), userId, asset: "USDT", network: "bsc",     address: getDepositAddress("USDT","bsc",userId),     balance: 0 },
    { id: uid(), userId, asset: "USDT", network: "sol",     address: getDepositAddress("USDT","sol",userId),     balance: 0 },
    { id: uid(), userId, asset: "USD",  balance: userId === "user001" ? 840 : 0 },
    { id: uid(), userId, asset: "NGN",  balance: userId === "user001" ? 156000 : 0 },
    { id: uid(), userId, asset: "GHS",  balance: userId === "user001" ? 1200 : 0 },
  ];
  const all = getWallets();
  save("sc_wallets", [...all, ...wallets]);
}

export function getWallets(): Wallet[] { return load<Wallet[]>("sc_wallets", []); }
export function getUserWallets(userId: string): Wallet[] { return getWallets().filter(w => w.userId === userId); }

export function updateWalletBalance(userId: string, asset: string, network: string | undefined, delta: number): void {
  const all = getWallets();
  const idx = network
    ? all.findIndex(w => w.userId === userId && w.asset === asset && w.network === network)
    : all.findIndex(w => w.userId === userId && w.asset === asset);
  if (idx >= 0) { all[idx].balance = Math.max(0, all[idx].balance + delta); save("sc_wallets", all); }
}

export function getWalletBalance(userId: string, asset: string): number {
  const wallets = getUserWallets(userId).filter(w => w.asset === asset);
  return wallets.reduce((s, w) => s + w.balance, 0);
}

// ── Transactions ──
export function getTransactions(): Transaction[] {
  const txs = load<Transaction[]>("sc_transactions", []);
  if (!txs.length) {
    // Seed demo transactions
    const demos: Transaction[] = [
      { id: uid(), userId:"user001", type:"sell", asset:"BTC", amount:0.005, fiatAmount:480000, fiatCurrency:"NGN", rate:97200, fee:4320, platformFee:3840, networkFee:480, status:"confirmed", description:"Sold 0.005 BTC → NGN", createdAt: new Date(Date.now()-3*86400000).toISOString(), confirmedAt: new Date(Date.now()-3*86400000).toISOString() },
      { id: uid(), userId:"user001", type:"buy",  asset:"ETH", amount:0.2, fiatAmount:748, fiatCurrency:"USD", rate:3740, fee:8.2, platformFee:7.5, networkFee:0.7, status:"confirmed", description:"Bought 0.2 ETH with USD", createdAt: new Date(Date.now()-86400000).toISOString(), confirmedAt: new Date(Date.now()-86400000).toISOString() },
      { id: uid(), userId:"user001", type:"bill", asset:"NGN", amount:2000, status:"confirmed", description:"MTN Airtime ₦2,000", createdAt: new Date(Date.now()-7200000).toISOString() },
    ];
    save("sc_transactions", demos);
    return demos;
  }
  return txs;
}

export function getUserTransactions(userId: string): Transaction[] {
  return getTransactions().filter(t => t.userId === userId).sort((a,b) => new Date(b.createdAt).getTime()-new Date(a.createdAt).getTime());
}

export function addTransaction(tx: Omit<Transaction, "id" | "createdAt">): Transaction {
  const all = getTransactions();
  const newTx: Transaction = { ...tx, id: uid(), createdAt: new Date().toISOString() };
  all.push(newTx);
  save("sc_transactions", all);
  addLog({ userId: tx.userId, action: `transaction.${tx.type}`, details: tx.description, ip: "127.0.0.1" });
  return newTx;
}

export function updateTransaction(id: string, updates: Partial<Transaction>): void {
  const all = getTransactions();
  const idx = all.findIndex(t => t.id === id);
  if (idx >= 0) { all[idx] = { ...all[idx], ...updates }; save("sc_transactions", all); }
}

// ── KYC docs ──
export function getKycDocs(): KycDoc[] { return load<KycDoc[]>("sc_kyc", []); }

export function getUserKyc(userId: string): KycDoc[] {
  return getKycDocs().filter(d => d.userId === userId);
}

export function addKycDoc(doc: Omit<KycDoc, "id" | "createdAt">): KycDoc {
  const all = getKycDocs();
  const newDoc: KycDoc = { ...doc, id: uid(), createdAt: new Date().toISOString() };
  all.push(newDoc);
  save("sc_kyc", all);
  return newDoc;
}

export function updateKycDoc(id: string, updates: Partial<KycDoc>): void {
  const all = getKycDocs();
  const idx = all.findIndex(d => d.id === id);
  if (idx >= 0) { all[idx] = { ...all[idx], ...updates }; save("sc_kyc", all); }
}

// ── Tickets ──
export function getTickets(): Ticket[] { return load<Ticket[]>("sc_tickets", []); }
export function getUserTickets(userId: string): Ticket[] {
  return getTickets().filter(t => t.userId === userId).sort((a,b) => new Date(b.createdAt).getTime()-new Date(a.createdAt).getTime());
}

export function createTicket(data: Omit<Ticket, "id" | "createdAt" | "replies">): Ticket {
  const all = getTickets();
  const ticket: Ticket = { ...data, id: uid(), createdAt: new Date().toISOString(), replies: [] };
  all.push(ticket);
  save("sc_tickets", all);
  return ticket;
}

export function addTicketReply(ticketId: string, reply: Omit<TicketReply, "id" | "createdAt" | "ticketId">): void {
  const all = getTickets();
  const idx = all.findIndex(t => t.id === ticketId);
  if (idx >= 0) {
    all[idx].replies.push({ ...reply, id: uid(), ticketId, createdAt: new Date().toISOString() });
    if (reply.sender === "admin") all[idx].status = "in_progress";
    save("sc_tickets", all);
  }
}

export function updateTicket(id: string, updates: Partial<Ticket>): void {
  const all = getTickets();
  const idx = all.findIndex(t => t.id === id);
  if (idx >= 0) { all[idx] = { ...all[idx], ...updates }; save("sc_tickets", all); }
}

// ── Rates ──
export function getRates(): Rate[] { return load<Rate[]>("sc_rates", defaultRates); }
export function saveRates(rates: Rate[]): void { save("sc_rates", rates); }
export function updateRate(asset: string, updates: Partial<Rate>): void {
  const all = getRates();
  const idx = all.findIndex(r => r.asset === asset);
  if (idx >= 0) { all[idx] = { ...all[idx], ...updates, lastUpdated: new Date().toISOString() }; }
  else all.push({ ...defaultRates[0], asset, ...updates, lastUpdated: new Date().toISOString() });
  saveRates(all);
}

// ── Invoices ──
export function getInvoices(): Invoice[] { return load<Invoice[]>("sc_invoices", []); }
export function getUserInvoices(userId: string): Invoice[] {
  return getInvoices().filter(i => i.userId === userId).sort((a,b) => new Date(b.createdAt).getTime()-new Date(a.createdAt).getTime());
}
export function createInvoice(data: Omit<Invoice, "id" | "createdAt" | "shareLink">): Invoice {
  const all = getInvoices();
  const id = uid();
  const inv: Invoice = { ...data, id, createdAt: new Date().toISOString(), shareLink: `/invoice/${id}` };
  all.push(inv);
  save("sc_invoices", all);
  return inv;
}
export function updateInvoice(id: string, updates: Partial<Invoice>): void {
  const all = getInvoices();
  const idx = all.findIndex(i => i.id === id);
  if (idx >= 0) { all[idx] = { ...all[idx], ...updates }; save("sc_invoices", all); }
}

// ── Audit logs ──
export function getLogs(): AuditLog[] { return load<AuditLog[]>("sc_logs", []); }
export function addLog(data: Omit<AuditLog, "id" | "createdAt">): void {
  const all = getLogs();
  all.unshift({ ...data, id: uid(), createdAt: new Date().toISOString() });
  if (all.length > 500) all.splice(500);
  save("sc_logs", all);
}

// ── Auth session ──
export function getCurrentUserId(): string | null {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem("sc_uid") ?? localStorage.getItem("sc_uid");
}

export function setCurrentUser(userId: string, remember = false): void {
  sessionStorage.setItem("sc_uid", userId);
  if (remember) localStorage.setItem("sc_uid", userId);
}

export function clearCurrentUser(): void {
  sessionStorage.removeItem("sc_uid");
  localStorage.removeItem("sc_uid");
}

export function getCurrentUser(): User | null {
  const id = getCurrentUserId();
  if (!id) return null;
  // Ensure users are seeded
  getUsers();
  return getUserById(id) ?? null;
}

// ── OTP simulation ──
export function generateOtp(email: string): string {
  const otp = String(Math.floor(100000 + Math.random() * 900000));
  const users = getUsers();
  const idx = users.findIndex(u => u.email.toLowerCase() === email.toLowerCase());
  if (idx >= 0) {
    users[idx].otp = otp;
    users[idx].otpExpiry = Date.now() + 10 * 60 * 1000; // 10 min
    saveUsers(users);
  }
  // Log OTP (simulated email)
  console.log(`[SwiftCash OTP] To: ${email} | Code: ${otp} | Expires: 10 minutes`);
  return otp;
}

export function verifyOtp(email: string, otp: string): boolean {
  const user = getUserByEmail(email);
  if (!user) return false;
  if (user.otp === otp && user.otpExpiry && Date.now() < user.otpExpiry) {
    updateUser(user.id, { otp: undefined, otpExpiry: undefined });
    return true;
  }
  return false;
}

// ── Admin stats ──
export function getAdminStats() {
  const users = getUsers().filter(u => u.role === "user");
  const txs = getTransactions();
  const tickets = getTickets();
  const kyc = getKycDocs();
  return {
    totalUsers: users.length,
    pendingKyc: kyc.filter(k => k.status === "pending").length,
    openTickets: tickets.filter(t => t.status !== "closed").length,
    confirmedVolume: txs.filter(t => t.status === "confirmed").reduce((s,t) => s + (t.fiatAmount ?? (t.amount * 1)), 0),
    pendingTx: txs.filter(t => t.status === "pending").length,
  };
}

// ── Fee calculation ──
export function calculateFees(amount: number, asset: string): { platformFee: number; networkFee: number; totalFee: number } {
  const rates: Record<string, number> = { BTC: 0.01, ETH: 0.01, USDT: 0.005 };
  const netFees: Record<string, number> = { BTC: 0.000015, ETH: 0.0008, USDT: 1.5 };
  const platformRate = 0.01; // 1% platform fee
  const platformFee = amount * platformRate;
  const networkFee = netFees[asset] ?? amount * (rates[asset] ?? 0.008);
  return { platformFee, networkFee, totalFee: platformFee + networkFee };
}
