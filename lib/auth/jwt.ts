import { SignJWT, jwtVerify } from 'jose';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'super-secret-ecommerce-jwt-key-2026-shopify-alternative'
);

export interface TokenPayload {
  userId: string;
  email: string;
  role?: string;
  isSuperAdmin?: boolean;
  storeId?: string | null;
  storeSlug?: string | null;
  memberRole?: string | null;
  type: 'admin' | 'customer';
  [key: string]: any;
}

export async function signToken(payload: TokenPayload, expiresIn: string = '7d'): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(JWT_SECRET);
}

export async function verifyToken(token: string): Promise<TokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return payload as unknown as TokenPayload;
  } catch (error) {
    return null;
  }
}
