"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { api, getErrorMessage } from "@/lib/api";
import { Brand } from "@/components/brand";
import { Icon } from "@/components/icon";
import { PreferenceControls, usePreferences } from "@/components/preferences";

export default function ForgotPasswordPage() {
  const { t } = usePreferences();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true); setError(""); setMessage("");
    const email = String(new FormData(event.currentTarget).get("email") ?? "").trim().toLowerCase();
    try {
      const { data } = await api.post("/auth/forgot-password", { email });
      setMessage(data.message);
    } catch (requestError) { setError(getErrorMessage(requestError)); }
    finally { setLoading(false); }
  }

  return <main className="auth-page compact-auth-page"><div className="auth-topbar"><Brand /><PreferenceControls compact /></div><div className="auth-wrap"><form className="auth-card standalone-auth-card" onSubmit={submit}><span className="auth-state-icon"><Icon name="mail" size={22} /></span><div className="auth-heading"><span className="auth-kicker">Account recovery</span><h1>{t("forgotPassword")}</h1><p>Enter your account email. We will send a secure link that expires in 30 minutes.</p></div><label className="form-field"><span>{t("email")}</span><span className="input-with-icon"><Icon name="mail" size={17} /><input name="email" type="email" autoComplete="email" placeholder="you@example.com" required /></span></label>{error && <p className="form-error"><Icon name="error" size={15} />{error}</p>}{message && <p className="form-success"><Icon name="check" size={15} />{message}</p>}<button className="primary-button auth-submit" disabled={loading}>{loading ? t("wait") : t("sendResetLink")}</button><Link className="auth-back-link" href="/login"><Icon name="chevronRight" size={14} />{t("backToLogin")}</Link></form></div></main>;
}
