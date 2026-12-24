import { AuthError } from "next-auth";
import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { signIn } from "@/auth";
import { jsonError, jsonOk, zodError } from "@/server/api";
import { getAdminCredentials } from "@/server/admin-credentials";
import { adminLoginRateLimiter, extractClientIp } from "@/server/rate-limit";

const bodySchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});

function tooManyAttemptsResponse(retryAfterSeconds: number) {
  return NextResponse.json(
    { error: "Too many login attempts. Please try again later." },
    {
      status: 429,
      headers: {
        "Retry-After": String(retryAfterSeconds),
        "Cache-Control": "private, no-store",
      },
    },
  );
}

/**
 * POST /api/admin/login
 */
export async function POST(req: Request) {
  const clientIp = extractClientIp(req);
  const ipKey = `ip:${clientIp}`;
  const ipCheck = adminLoginRateLimiter.check(ipKey);
  if (!ipCheck.allowed) {
    return tooManyAttemptsResponse(ipCheck.retryAfterSeconds);
  }

  const json = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) return zodError(parsed.error);

  const email = parsed.data.email.trim();
  const emailKey = `email:${email.toLowerCase()}`;
  const emailCheck = adminLoginRateLimiter.check(emailKey);
  if (!emailCheck.allowed) {
    return tooManyAttemptsResponse(emailCheck.retryAfterSeconds);
  }

  const password = parsed.data.password;

  const creds = getAdminCredentials();
  if (!creds.ok) {
    console.error("[login]", creds.message);
    return jsonError("Admin authentication is not configured", 503);
  }

  const emailOk = email.toLowerCase() === creds.email.toLowerCase();
  const passOk = await bcrypt.compare(password, creds.hash);

  if (!emailOk || !passOk) {
    adminLoginRateLimiter.recordFailure(ipKey);
    adminLoginRateLimiter.recordFailure(emailKey);
    return jsonError("Invalid credentials", 401);
  }

  adminLoginRateLimiter.reset(ipKey);
  adminLoginRateLimiter.reset(emailKey);

  try {
    await signIn("credentials", {
      email,
      password,
      redirect: false,
    });
    return jsonOk({ ok: true });
  } catch (error) {
    if (error instanceof AuthError) {
      console.error("[login] AuthError after successful bcrypt", error.type, error);
      return jsonError("Login failed creating session", 500);
    }
    const message = error instanceof Error ? error.message : "";
    const digest = (error as { digest?: string })?.digest ?? "";
    if (message.includes("NEXT_REDIRECT") || digest.includes("NEXT_REDIRECT")) {
      return jsonOk({ ok: true });
    }
    console.error("[login] unexpected error after bcrypt ok", error);
    return jsonError("Login failed creating session", 500);
  }
}
