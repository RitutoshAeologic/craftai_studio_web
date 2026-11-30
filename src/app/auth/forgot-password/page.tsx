'use client'

import { useState } from "react";
import Link from "next/link";
import Logo from "@/components/ui/Logo";
import { Mail, ArrowLeft, ArrowRight, Loader2, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useTheme } from "@/context/ThemeContext";

export default function ForgotPasswordPage() {
  const { colors } = useTheme();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const supabase = createClient();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      if (!supabase) {
        setError("Authentication service is not configured.");
        return;
      }
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim());
      if (resetError) {
        setError(resetError.message);
      } else {
        setSent(true);
      }
    } catch {
      setError("Could not send password reset email. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ minHeight: "100vh", background: colors.background, display: "flex", alignItems: "center", justifyContent: "center", padding: "24px" }}>
      <div
        className="w-full max-w-md rounded-2xl p-8"
        style={{
          background: colors.surface,
          border: `1px solid ${colors.borderLight}`,
          boxShadow: colors.isDark ? "0 20px 60px rgba(0,0,0,0.6)" : "0 20px 60px rgba(15,23,42,0.08)",
        }}
      >
        <div className="mb-6">
          <Logo />
        </div>

        <h1 className="text-xl font-bold mb-1" style={{ color: colors.textPrimary }}>
          Reset your password
        </h1>
        <p className="text-xs mb-6" style={{ color: colors.textSecondary }}>
          Enter the email associated with your CraftAI Studio account and we&apos;ll send a reset link.
        </p>

        {error && (
          <div
            className="mb-4 px-3.5 py-2.5 rounded-xl text-xs font-medium"
            style={{
              background: "rgba(239, 68, 68, 0.12)",
              border: "1px solid rgba(239, 68, 68, 0.3)",
              color: "#f87171",
            }}
          >
            {error}
          </div>
        )}

        {sent ? (
          <div
            className="p-4 rounded-xl text-xs leading-relaxed mb-6 flex items-start gap-2.5"
            style={{
              background: "rgba(16, 185, 129, 0.12)",
              border: "1px solid rgba(16, 185, 129, 0.3)",
              color: colors.textPrimary,
            }}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" style={{ color: "#10b981" }} />
            <div>
              Password reset link sent to <strong>{email}</strong>. Please check your inbox and spam folder.
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="reset-email" className="block text-xs font-medium mb-1.5" style={{ color: colors.textSecondary }}>
                Email address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none" style={{ color: colors.textMuted }} />
                <input
                  id="reset-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="glass-input w-full pl-10 pr-4 py-3 rounded-xl text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-cyan w-full py-3.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Sending link...
                </>
              ) : (
                <>
                  Send Reset Link
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        )}

        <div className="mt-6 text-center">
          <Link
            href="/auth/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold"
            style={{ color: colors.cyan }}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}

