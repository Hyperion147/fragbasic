import bcrypt from "bcryptjs";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { signIn, getAdminCredentials } = vi.hoisted(() => ({
  signIn: vi.fn(),
  getAdminCredentials: vi.fn(),
}));

vi.mock("next-auth", () => ({
  AuthError: class AuthError extends Error {
    type = "CredentialsSignin";
  },
}));
vi.mock("@/auth", () => ({ signIn }));
vi.mock("@/server/admin-credentials", () => ({ getAdminCredentials }));

import { adminLoginRateLimiter } from "@/server/rate-limit";
import { POST } from "./route";

const validHash = bcrypt.hashSync("correct-horse-battery", 4);

function makeLoginRequest(body: unknown, ip = "198.51.100.42") {
  return new Request("https://fragbasic.fun/api/admin/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": ip,
    },
    body: JSON.stringify(body),
  });
}

describe("POST /api/admin/login security", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    adminLoginRateLimiter.reset("ip:198.51.100.42");
    adminLoginRateLimiter.reset("ip:198.51.100.99");
    adminLoginRateLimiter.reset("email:admin@fragbasic.fun");
  });

  it("does not leak internal credential configuration diagnostics to callers", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    getAdminCredentials.mockReturnValue({
      ok: false,
      message: "ADMIN_PASSWORD_HASH_B64 did not decode to a bcrypt hash",
    });

    const res = await POST(
      makeLoginRequest({ email: "admin@fragbasic.fun", password: "pw" }),
    );
    expect(res.status).toBe(503);
    const body = (await res.json()) as { error: string };
    expect(body.error).toBe("Admin authentication is not configured");
    expect(body.error).not.toContain("ADMIN_PASSWORD_HASH_B64");
    expect(errorSpy).toHaveBeenCalled();
    errorSpy.mockRestore();
  });

  it("rate-limits repeated failed login attempts and resets on success", async () => {
    getAdminCredentials.mockReturnValue({
      ok: true,
      email: "admin@fragbasic.fun",
      hash: validHash,
    });
    signIn.mockResolvedValue(undefined);

    for (let i = 0; i < 10; i++) {
      const res = await POST(
        makeLoginRequest(
          { email: "admin@fragbasic.fun", password: "wrong-password" },
          "198.51.100.99",
        ),
      );
      expect(res.status).toBe(401);
    }

    const blocked = await POST(
      makeLoginRequest(
        { email: "admin@fragbasic.fun", password: "correct-horse-battery" },
        "198.51.100.99",
      ),
    );
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get("retry-after"))).toBeGreaterThan(0);
    expect(blocked.headers.get("cache-control")).toContain("no-store");

    // Resetting simulates window expiry; valid credentials succeed.
    adminLoginRateLimiter.reset("ip:198.51.100.99");
    adminLoginRateLimiter.reset("email:admin@fragbasic.fun");

    const okRes = await POST(
      makeLoginRequest(
        { email: "admin@fragbasic.fun", password: "correct-horse-battery" },
        "198.51.100.99",
      ),
    );
    expect(okRes.status).toBe(200);
  });
});
