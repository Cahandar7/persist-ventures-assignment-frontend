"use client";

import { FormEvent, Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { api, getErrorMessage } from "@/lib/api";
import { useToast } from "@/components/toast";

export default function VerifyEmailPage() {
  return <Suspense fallback={<LoadingVerification />}><VerificationForm /></Suspense>;
}

function VerificationForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();
  const [email, setEmail] = useState(searchParams.get("email") ?? "");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { data } = await api.post("/auth/verify-email", { email, code });
      localStorage.setItem("token", data.token);
      showToast("Email verified. Welcome to Persist Ventures!", "success");
      router.replace("/dashboard");
    } catch (err) {
      const message = getErrorMessage(err);
      setError(message);
      showToast(message, "error");
    } finally {
      setLoading(false);
    }
  }

  async function resendCode() {
    setError("");
    setResending(true);
    try {
      const { data } = await api.post("/auth/resend-verification", { email });
      showToast(data.message, "success");
    } catch (err) {
      const message = getErrorMessage(err);
      setError(message);
      showToast(message, "error");
    } finally {
      setResending(false);
    }
  }

  return <main className="auth-page">
    <Link className="logo" href="/">Persist Ventures</Link>
    <div className="auth-wrap">
      <form className="auth-card" onSubmit={verify}>
        <div className="auth-heading"><h1>Verify your email</h1><p>Enter the six-digit code we sent to your email address.</p></div>
        <label className="form-field"><span>Email address</span><input name="email" type="email" autoComplete="email" placeholder="you@example.com" maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
        <label className="form-field"><span>Verification code</span><input className="verification-code" name="code" inputMode="numeric" autoComplete="one-time-code" placeholder="123456" pattern="[0-9]{6}" maxLength={6} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))} required /></label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="primary-button auth-submit" disabled={loading}>{loading ? <><span className="button-spinner" /> Verifying</> : "Verify email"}</button>
        <button className="resend-code" type="button" onClick={resendCode} disabled={!email || resending}>{resending ? "Sending code…" : "Resend code"}</button>
      </form>
      <p className="auth-switch">Already verified? <Link href="/login">Sign in</Link></p>
    </div>
    <p className="auth-footnote">Secure file storage, made simple.</p>
  </main>;
}

function LoadingVerification() {
  return <main className="auth-page"><Link className="logo" href="/">Persist Ventures</Link><div className="auth-wrap"><section className="auth-card share-loading"><span className="page-spinner" /><p>Loading verification</p></section></div></main>;
}
