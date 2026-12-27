"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  Sparkles,
  User,
} from "lucide-react";
import {
  CollegeBadgeStrip,
  FloatingCollegeStickers,
} from "@/components/CollegeStickers";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Sign in failed.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function fillDemo() {
    setUsername("admin");
    setPassword("admin123");
    setError(null);
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center px-4 py-12">
      <FloatingCollegeStickers />
      <div className="relative z-10 w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3.5 flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-[#3da5f5] to-[#2563eb] text-white shadow-xl shadow-sky-500/30">
            <GraduationCap className="h-8 w-8" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            ClassRescue
          </h1>
          <p className="mt-1 text-sm font-medium text-slate-600">
            College Timetable &amp; Academic Coordinator Portal
          </p>
          <div className="mt-3 flex justify-center">
            <CollegeBadgeStrip compact />
          </div>
        </div>

        <div className="rounded-3xl border border-white/85 bg-white/95 p-7 shadow-2xl shadow-indigo-950/12 backdrop-blur-xl">
          <h2 className="text-lg font-bold text-slate-900">
            Coordinator sign in
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Manage disruptions and publish clash-free updates.
          </p>

          <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-[#eaf3ff] px-3.5 py-2.5 text-xs text-[#1d4ed8] ring-1 ring-[#cfe3ff]">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 shrink-0 text-[#3da5f5]" />
              <span>
                Demo: <strong className="font-bold">admin</strong> /{" "}
                <strong className="font-bold">admin123</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={fillDemo}
              className="rounded-full bg-white px-3 py-1 text-[11px] font-bold text-[#2563eb] shadow-xs transition hover:bg-sky-50"
            >
              Fill
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="username"
                className="mb-1.5 block text-xs font-semibold text-slate-700 uppercase tracking-wide"
              >
                Username
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="username"
                  type="text"
                  autoComplete="username"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="admin"
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 py-3 pr-3 pl-10 text-sm text-slate-900 outline-none transition focus:border-[#3da5f5] focus:bg-white focus:ring-2 focus:ring-sky-500/20"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-xs font-semibold text-slate-700 uppercase tracking-wide"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="admin123"
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 py-3 pr-10 pl-10 text-sm text-slate-900 outline-none transition focus:border-[#3da5f5] focus:bg-white focus:ring-2 focus:ring-sky-500/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:text-slate-600"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-slate-900/20 transition hover:bg-slate-800 disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Enter Coordinator Dashboard"}
              {!loading && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>
        </div>

        <p className="mt-5 text-center text-xs font-medium text-slate-600">
          AI extracts JSON only · All conflict checks run in deterministic code
        </p>
      </div>
    </main>
  );
}
