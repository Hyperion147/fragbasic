"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function CmsLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function checkSession() {
      try {
        const res = await fetch("/api/admin/me", { credentials: "include" });
        if (!cancelled && res.ok) {
          router.replace("/cms67/dashboard");
          return;
        }
      } catch {
        // stay on login
      } finally {
        if (!cancelled) setCheckingSession(false);
      }
    }

    void checkSession();
    return () => {
      cancelled = true;
    };
  }, [router]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setPending(true);

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });

      const data = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (!res.ok) {
        setError(data?.error ?? "Login failed");
        return;
      }

      router.replace("/cms67/dashboard");
    } catch {
      setError("Network error. Try again.");
    } finally {
      setPending(false);
    }
  }

  if (checkingSession) {
    return (
      <p className="text-sm text-muted-foreground" aria-live="polite">
        Checking session…
      </p>
    );
  }

  return (
    <Card className="w-full max-w-md border border-border/80 bg-card/80">
      <CardHeader className="border-b border-border/60">
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-hover">
          FragBasic CMS
        </p>
        <h1 className="text-xl font-semibold tracking-tight">Sign in</h1>
        <CardDescription>
          Admin access for FragBasic catalog content. Session is cookie-based.
        </CardDescription>
      </CardHeader>

      <form onSubmit={onSubmit}>
        <CardContent className="flex flex-col gap-4 pt-4 pb-4">
          <div className="space-y-2">
            <Label htmlFor="cms-email">Email</Label>
            <Input
              id="cms-email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              disabled={pending}
              aria-invalid={Boolean(error)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="cms-password">Password</Label>
            <Input
              id="cms-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={pending}
              aria-invalid={Boolean(error)}
            />
          </div>

          {error ? (
            <p
              className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
              role="alert"
              aria-live="polite"
            >
              {error}
            </p>
          ) : null}
        </CardContent>

        <CardFooter className="flex flex-col gap-3 border-t border-border/60 pt-4 sm:flex-row sm:justify-end">
          <Button type="submit" className="w-full sm:w-auto" disabled={pending}>
            {pending ? "Signing in…" : "Sign in"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
