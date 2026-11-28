import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export const VISITOR_COOKIE_NAME = "xc_vid";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 120; // 120 Days

const secretKey = new TextEncoder().encode(
  process.env.VISITOR_JWT_SECRET || "change-this-in-production-min-32-chars!",
);

export interface VisitorTokenPayload {
  vid: string; // MongoDB Visitor _id
  vkey: string; // Public UUID visitorKey
  bot: boolean;
}

export async function signVisitorToken(
  payload: VisitorTokenPayload,
): Promise<string> {
  return await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("120d")
    .sign(secretKey);
}

export async function verifyVisitorToken(
  token: string,
): Promise<VisitorTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey);
    if (
      typeof payload.vid === "string" &&
      typeof payload.vkey === "string" &&
      typeof payload.bot === "boolean"
    ) {
      return {
        vid: payload.vid,
        vkey: payload.vkey,
        bot: payload.bot,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function getVisitorTokenFromCookie(): Promise<VisitorTokenPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(VISITOR_COOKIE_NAME)?.value;
  if (!token) return null;
  return await verifyVisitorToken(token);
}

export async function setVisitorCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(VISITOR_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: COOKIE_MAX_AGE,
  });
}