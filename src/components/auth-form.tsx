"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, getErrorMessage } from "@/lib/api";
import { useToast } from "@/components/toast";
import { Icon } from "@/components/icon";
import { usePreferences } from "@/components/preferences";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const { showToast } = useToast();
  const { t } = usePreferences();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const isRegister = mode === "register";

  useEffect(() => { void api.get("/health", { timeout: 8000 }).catch(() => undefined); }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setError("");
    const values = new FormData(event.currentTarget);
    const email = String(values.get("email") ?? "").trim().toLowerCase();
    const password = String(values.get("password") ?? "");
    const confirmPassword = String(values.get("confirmPassword") ?? "");

    if (isRegister && !/[A-Za-z]/.test(password)) { setError("Password needs at least one letter."); return; }
    if (isRegister && !/\d/.test(password)) { setError("Password needs at least one number."); return; }
    if (isRegister && password !== confirmPassword) { setError("Passwords do not match."); return; }

    setLoading(true);
    try {
      const { data } = await api.post(`/auth/${isRegister ? "register" : "login"}`, { email, password });
      localStorage.setItem("token", data.token);
      showToast(isRegister ? t("accountCreated") : t("signedIn"), "success");
      router.replace("/dashboard");
    } catch (err) {
      const message = getErrorMessage(err);
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  return <form className="auth-card" onSubmit={submit} autoComplete="on">
    <div className="auth-heading"><span className="auth-kicker">{isRegister ? "Create your workspace" : "Welcome back"}</span><h1>{isRegister ? t("createTitle") : t("welcomeBack")}</h1><p>{isRegister ? t("registerDesc") : t("loginDesc")}</p></div>
    <label className="form-field"><span>{t("email")}</span><span className="input-with-icon"><Icon name="mail" size={17} /><input name="email" type="email" autoComplete="email" placeholder="you@example.com" maxLength={254} disabled={loading} required /></span></label>
    <label className="form-field"><span>{t("password")}</span>
      <span className="password-field input-with-icon">
        <Icon name="lock" size={17} />
        <input name="password" type={showPassword ? "text" : "password"} autoComplete={isRegister ? "new-password" : "current-password"} placeholder={isRegister ? "8+ characters, letter and number" : t("enterPassword")} minLength={isRegister ? 8 : 1} maxLength={72} disabled={loading} required />
        <button className="password-toggle" type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}><Icon name={showPassword ? "eyeOff" : "eye"} size={18} /></button>
      </span>
    </label>
    {isRegister && <label className="form-field"><span>{t("confirmPassword")}</span><span className="input-with-icon"><Icon name="check" size={17} /><input name="confirmPassword" type={showPassword ? "text" : "password"} autoComplete="new-password" placeholder="Enter the same password" minLength={8} maxLength={72} disabled={loading} required /></span></label>}
    {!isRegister && <div className="auth-options"><span>Secure 7-day session</span><Link href="/forgot-password">{t("forgotPassword")}</Link></div>}
    {error && <p className="form-error" role="alert"><Icon name="error" size={15} />{error}</p>}
    <button className="primary-button auth-submit" disabled={loading}>{loading ? <><span className="button-spinner" /> {t("wait")}</> : isRegister ? t("createAccount") : t("signIn")}</button>
    <p className="auth-security-note"><Icon name="lock" size={13} />Your password is encrypted and never stored as plain text.</p>
  </form>;
}
