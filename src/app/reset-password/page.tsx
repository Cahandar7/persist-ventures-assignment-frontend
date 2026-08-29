"use client";

import { FormEvent, Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { api, getErrorMessage } from "@/lib/api";
import { Brand } from "@/components/brand";
import { Icon } from "@/components/icon";
import { PreferenceControls, usePreferences } from "@/components/preferences";

export default function ResetPasswordPage() {
  return <Suspense fallback={<main className="loading-screen"><Brand /><span className="page-spinner" /></main>}><ResetPasswordForm /></Suspense>;
}

function ResetPasswordForm() {
  const { t } = usePreferences();
  const router = useRouter();
  const token = useSearchParams().get("token") ?? "";
  const [loading, setLoading] = useState(false);
  const [complete, setComplete] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const password = String(values.get("password") ?? "");
    const confirmPassword = String(values.get("confirmPassword") ?? "");
    if (password !== confirmPassword) { setError("Passwords do not match."); return; }
    if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) { setError("Use at least one letter and one number."); return; }
    setLoading(true); setError("");
    try {
      await api.post("/auth/reset-password", { token, password });
      setComplete(true);
      window.setTimeout(() => router.replace("/login?passwordReset=1"), 1500);
    }
    catch (requestError) { setError(getErrorMessage(requestError)); }
    finally { setLoading(false); }
  }

  return <main className="auth-page compact-auth-page"><div className="auth-topbar"><Brand /><PreferenceControls compact /></div><div className="auth-wrap">{complete ? <section className="auth-card standalone-auth-card auth-complete"><span className="auth-state-icon success"><Icon name="check" size={23} /></span><h1>Password updated</h1><p>Your new password is ready. Redirecting you to sign in…</p><Link className="primary-link" href="/login">{t("signIn")}</Link></section> : <form className="auth-card standalone-auth-card" onSubmit={submit}><span className="auth-state-icon"><Icon name="lock" size={22} /></span><div className="auth-heading"><span className="auth-kicker">Secure recovery</span><h1>{t("resetPassword")}</h1><p>Choose a strong password with at least eight characters, one letter and one number.</p></div>{!token && <p className="form-error"><Icon name="error" size={15} />This reset link is missing its token.</p>}<label className="form-field"><span>{t("password")}</span><span className="input-with-icon"><Icon name="lock" size={17} /><input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={72} required /></span></label><label className="form-field"><span>{t("confirmPassword")}</span><span className="input-with-icon"><Icon name="check" size={17} /><input name="confirmPassword" type="password" autoComplete="new-password" minLength={8} maxLength={72} required /></span></label>{error && <p className="form-error"><Icon name="error" size={15} />{error}</p>}<button className="primary-button auth-submit" disabled={loading || !token}>{loading ? t("wait") : t("resetPassword")}</button></form>}</div></main>;
}
