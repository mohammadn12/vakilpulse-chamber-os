"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import ThemeToggle from "../../components/ThemeToggle";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

function AuthForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isSignup, setIsSignup] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  async function handleGuestDemo() {
    setError("");
    setDemoLoading(true);
    try {
      const res = await fetch(`${API_URL}/guest-demo`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || "Unable to launch Guest Chamber Demo.");
      }
      localStorage.setItem("saas_token", data.access_token);
      localStorage.setItem("saas_user", JSON.stringify(data.user));
      router.push("/dashboard");
    } catch (err) {
      setError(err.message || "Unable to reach the VakilPulse Chamber server.");
    } finally {
      setDemoLoading(false);
    }
  }

  useEffect(() => {
    const mode = searchParams.get("mode");
    if (mode === "signup") {
      setIsSignup(true);
    } else if (mode === "demo") {
      handleGuestDemo();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const endpoint = isSignup ? "/register" : "/login";
      const payload = isSignup
        ? { email, password, full_name: fullName }
        : { email, password };

      const res = await fetch(`${API_URL}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || "Authentication failed.");
      }

      localStorage.setItem("saas_token", data.access_token);
      localStorage.setItem("saas_user", JSON.stringify(data.user));
      router.push("/dashboard");
    } catch (err) {
      setError(err.message || "Unable to reach the VakilPulse Chamber server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-6 py-12"
      style={{ backgroundColor: "var(--saas-bg)", color: "var(--saas-text)" }}
    >
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-25"
        style={{ backgroundImage: "url('/chamber-hero-bg.jpg')" }}
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: "var(--saas-hero-overlay)" }}
      />
      <div className="absolute right-6 top-6 z-10">
        <ThemeToggle />
      </div>
      <Link href="/" className="relative mb-8 flex items-center gap-3">
        <img
          src="/vakilpulse-logo.jpg"
          alt="VakilPulse Emblem"
          className="h-12 w-12 rounded-xl border object-cover shadow-lg"
          style={{ borderColor: "var(--saas-accent)" }}
        />
        <div>
          <span className="saas-heading block text-xl font-bold">
            VakilPulse Chamber OS
          </span>
          <span className="block text-[11px]" style={{ color: "var(--saas-muted)" }}>
            All-India Digital Law Chamber
          </span>
        </div>
      </Link>

      <div className="chamber-card relative w-full max-w-md rounded-2xl p-8">
        <div
          className="mb-6 flex rounded-xl p-1"
          style={{
            backgroundColor: "var(--saas-surface-alt)",
            border: "1px solid var(--saas-border)",
          }}
        >
          <button
            type="button"
            onClick={() => {
              setIsSignup(false);
              setError("");
            }}
            className="flex-1 rounded-lg py-2 text-xs font-bold transition"
            style={{
              backgroundColor: !isSignup ? "var(--saas-accent)" : "transparent",
              color: !isSignup ? "#090806" : "var(--saas-muted)",
            }}
          >
            Advocate Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setIsSignup(true);
              setError("");
            }}
            className="flex-1 rounded-lg py-2 text-xs font-bold transition"
            style={{
              backgroundColor: isSignup ? "var(--saas-accent)" : "transparent",
              color: isSignup ? "#090806" : "var(--saas-muted)",
            }}
          >
            Create Chamber Account
          </button>
        </div>

        <h1 className="saas-heading text-2xl font-bold">
          {isSignup ? "Open Your Digital Chamber" : "Welcome Back, Counsel"}
        </h1>
        <p className="mt-1 text-xs" style={{ color: "var(--saas-muted)" }}>
          {isSignup
            ? "Access Court Diary, Roznama, 8-Language Drafting, Real PDF Analyzer & Verified BNS/IPC Reference."
            : "Sign in to access your private cases, Roznama logs, and drafting desk."}
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {isSignup && (
            <div>
              <label
                htmlFor="adv-name"
                className="mb-1.5 block text-xs font-semibold"
                style={{ color: "var(--saas-muted)" }}
              >
                Advocate Full Name
              </label>
              <input
                id="adv-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Adv. Priya Deshmukh"
                className="w-full rounded-xl px-4 py-2.5 text-sm focus:outline-none"
                style={{
                  backgroundColor: "var(--saas-surface-alt)",
                  border: "1px solid var(--saas-border)",
                }}
              />
            </div>
          )}

          <div>
            <label
              htmlFor="adv-email"
              className="mb-1.5 block text-xs font-semibold"
              style={{ color: "var(--saas-muted)" }}
            >
              Chamber Email Address
            </label>
            <input
              id="adv-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="counsel@chamber.in"
              className="w-full rounded-xl px-4 py-2.5 text-sm focus:outline-none"
              style={{
                backgroundColor: "var(--saas-surface-alt)",
                border: "1px solid var(--saas-border)",
              }}
            />
          </div>

          <div>
            <label
              htmlFor="adv-password"
              className="mb-1.5 block text-xs font-semibold"
              style={{ color: "var(--saas-muted)" }}
            >
              Password
            </label>
            <input
              id="adv-password"
              name="password"
              type="password"
              autoComplete={isSignup ? "new-password" : "current-password"}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full rounded-xl px-4 py-2.5 text-sm focus:outline-none"
              style={{
                backgroundColor: "var(--saas-surface-alt)",
                border: "1px solid var(--saas-border)",
              }}
            />
          </div>

          <button
            type="submit"
            disabled={loading || demoLoading}
            className="chamber-gold-btn w-full rounded-xl px-4 py-3 text-sm font-bold transition disabled:opacity-60"
          >
            {loading
              ? "Opening Chamber..."
              : isSignup
              ? "Create Free Chamber Account"
              : "Enter Chamber OS"}
          </button>
        </form>

        <div className="mt-4 border-t pt-4" style={{ borderColor: "var(--saas-border)" }}>
          <button
            type="button"
            disabled={loading || demoLoading}
            onClick={handleGuestDemo}
            className="w-full rounded-xl px-4 py-2.5 text-xs font-bold transition hover:opacity-85 disabled:opacity-60"
            style={{
              backgroundColor: "var(--saas-surface-alt)",
              border: "1px solid var(--saas-border)",
              color: "var(--saas-accent)",
            }}
          >
            {demoLoading
              ? "Loading Demo Chamber..."
              : "⚡ Try Live Guest Chamber Demo (No Signup Needed)"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen" style={{ backgroundColor: "var(--saas-bg)" }} />}>
      <AuthForm />
    </Suspense>
  );
}
