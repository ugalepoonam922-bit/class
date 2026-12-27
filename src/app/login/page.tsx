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
  UserPlus,
} from "lucide-react";
import {
  CollegeBadgeStrip,
  FloatingCollegeStickers,
} from "@/components/CollegeStickers";
import { Tilt3D } from "@/components/Tilt3D";

const DEMO_ACCOUNTS_UI = [
  { username: "admin", password: "admin123", role: "Admin" },
  { username: "coordinator", password: "coord123", role: "Coordinator" },
  { username: "hod", password: "hod123", role: "HOD" },
  { username: "principal", password: "principal123", role: "Principal" },
  { username: "faculty", password: "faculty123", role: "Faculty" },
];

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (mode === "signup" && password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const endpoint =
        mode === "signup" ? "/api/auth/register" : "/api/auth/login";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Authentication failed.");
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

  function fillDemo(user: string, pass: string) {
    setMode("login");
    setUsername(user);
    setPassword(pass);
    setConfirmPassword("");
    setError(null);
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center px-4 py-12">
      <FloatingCollegeStickers />
      <div className="relative z-10 w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="icon-3d animate-float-3d-slow mx-auto mb-3.5 flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-[#3da5f5] to-[#2563eb] text-white">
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

        <Tilt3D maxTilt={4} className="rounded-3xl">
          <div className="card-3d rounded-3xl border border-white/85 bg-white/95 p-7 backdrop-blur-xl">
          {/* Sign In / Sign Up Tabs */}
          <div className="mb-5 grid grid-cols-2 gap-1 rounded-2xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={`rounded-xl py-2 text-xs font-bold transition ${
                mode === "login"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("signup");
                setError(null);
              }}
              className={`inline-flex items-center justify-center gap-1 rounded-xl py-2 text-xs font-bold transition ${
                mode === "signup"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              Sign up / Create account
            </button>
          </div>

          <h2 className="text-lg font-bold text-slate-900">
            {mode === "login" ? "Coordinator sign in" : "Create an account"}
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            {mode === "login"
              ? "Use a demo account below or your registered login."
              : "Register your own username and password to access the portal."}
          </p>

          {/* Demo Accounts Quick-Fill */}
          {mode === "login" && (
            <div className="mt-4 rounded-2xl bg-[#eaf3ff] p-3 ring-1 ring-[#cfe3ff]">
              <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold text-[#1d4ed8]">
                <Sparkles className="h-3.5 w-3.5 text-[#3da5f5]" />
                Quick-fill demo accounts:
              </div>
              <div className="space-y-1.5">
                {DEMO_ACCOUNTS_UI.map((acc) => (
                  <div
                    key={acc.username}
                    className="flex items-center justify-between gap-2 rounded-xl bg-white/85 px-2.5 py-1.5 text-xs text-slate-700"
                  >
                    <span>
                      <strong className="font-bold text-slate-900">
                        {acc.username}
                      </strong>{" "}
                      / <span className="text-slate-500">{acc.password}</span>
                      <span className="ml-1.5 rounded-full bg-sky-50 px-1.5 py-0.5 text-[10px] font-semibold text-sky-700">
                        {acc.role}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => fillDemo(acc.username, acc.password)}
                      className="rounded-full bg-[#3da5f5] px-2.5 py-0.5 text-[10px] font-bold text-white transition hover:bg-[#2563eb]"
                    >
                      Use
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="username"
                className="mb-1.5 block text-xs font-semibold tracking-wide text-slate-700 uppercase"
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
                  placeholder={mode === "login" ? "admin" : "Choose a username (min 3 chars)"}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 py-3 pr-3 pl-10 text-sm text-slate-900 outline-none transition focus:border-[#3da5f5] focus:bg-white focus:ring-2 focus:ring-sky-500/20"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-xs font-semibold tracking-wide text-slate-700 uppercase"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === "login" ? "admin123" : "Create a password (min 4 chars)"}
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

            {mode === "signup" && (
              <div>
                <label
                  htmlFor="confirm-password"
                  className="mb-1.5 block text-xs font-semibold tracking-wide text-slate-700 uppercase"
                >
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="confirm-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 py-3 pr-10 pl-10 text-sm text-slate-900 outline-none transition focus:border-[#3da5f5] focus:bg-white focus:ring-2 focus:ring-sky-500/20"
                  />
                </div>
              </div>
            )}

            {error && (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-3d flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
            >
              {loading
                ? mode === "login"
                  ? "Signing in..."
                  : "Creating account..."
                : mode === "login"
                  ? "Enter Coordinator Dashboard"
                  : "Create Account & Enter"}
              {!loading && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>
          </div>
        </Tilt3D>

        <p className="mt-5 text-center text-xs font-medium text-slate-600">
          AI extracts JSON only · All conflict checks run in deterministic code
        </p>
      </div>
    </main>
  );
}
