import { NextRequest, NextResponse } from "next/server";
import { SignJWT, jwtVerify } from "jose";

// ── SwiftCash API v1 – /api/v1/auth ──
// JWT token generation for API access.
// POST /api/v1/auth → { email, apiKey } → { token, expiresIn }

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET ?? "swiftcash-demo-secret-key-2025-change-in-production"
);

// Demo API keys (in production: store hashed in DB)
const VALID_API_KEYS: Record<string, { userId: string; scope: string[] }> = {
  "sk_live_swiftcash_demo_001": { userId:"user001",  scope:["rates","wallets","transactions","invoices","kyc"] },
  "sk_live_swiftcash_admin_001":{ userId:"admin001", scope:["rates","wallets","transactions","invoices","kyc","admin"] },
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json() as { email?: string; apiKey?: string };

    if (!body.apiKey) {
      return NextResponse.json({ error: "apiKey is required" }, { status: 400 });
    }

    const keyData = VALID_API_KEYS[body.apiKey];
    if (!keyData) {
      return NextResponse.json({ error: "Invalid API key" }, { status: 401 });
    }

    // Generate JWT
    const token = await new SignJWT({
      sub: keyData.userId,
      scope: keyData.scope,
      iss: "swiftcash.io",
    })
      .setProtectedHeader({ alg: "HS256" })
      .setExpirationTime("24h")
      .setIssuedAt()
      .sign(JWT_SECRET);

    return NextResponse.json({
      success: true,
      data: {
        token,
        tokenType: "Bearer",
        expiresIn: 86400,
        scope: keyData.scope,
      },
    });
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
}

// Helper: verify JWT in route handlers
export async function verifyApiToken(req: NextRequest): Promise<{ userId: string; scope: string[] } | null> {
  const auth = req.headers.get("authorization");
  if (!auth?.startsWith("Bearer ")) return null;
  try {
    const { payload } = await jwtVerify(auth.slice(7), JWT_SECRET);
    return { userId: payload.sub as string, scope: payload.scope as string[] };
  } catch { return null; }
}
