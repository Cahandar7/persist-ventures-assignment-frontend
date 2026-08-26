"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, getErrorMessage } from "@/lib/api";
import { useToast } from "@/components/toast";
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
    setLoading(true);
    setError("");
    const values = new FormData(event.currentTarget);
    const email = String(values.get("email") ?? "").trim();
    const password = String(values.get("password") ?? "");
    try {
      const { data } = await api.post(`/auth/${isRegister ? "register" : "login"}`, {
        email, password
      });
      saveBrowserCredential(email, password);
      localStorage.setItem("token", data.token);
      showToast(isRegister ? t("accountCreated") : t("signedIn"), "success");
      router.replace("/dashboard");
    } catch (err) {
      const message = getErrorMessage(err);
      setError(message);
      showToast(message, "error");
    } finally {
      setLoading(false);
    }
  }

  return <form className="auth-card" onSubmit={submit} autoComplete="on">
    <div className="auth-heading"><h1>{isRegister ? t("createTitle") : t("welcomeBack")}</h1><p>{isRegister ? t("registerDesc") : t("loginDesc")}</p></div>
    <label className="form-field"><span>{t("email")}</span><input name="email" type="email" autoComplete="username" placeholder="you@example.com" maxLength={254} required /></label>
    <label className="form-field"><span>{t("password")}</span>
      <span className="password-field">
        <input name="password" type={showPassword ? "text" : "password"} autoComplete={isRegister ? "new-password" : "current-password"} placeholder={isRegister ? t("atLeast") : t("enterPassword")} minLength={8} required />
        <button className="password-toggle" type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}>
          {showPassword ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" /><circle cx="12" cy="12" r="2.5" /></svg> : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" /><path d="m4 4 16 16" /></svg>}
        </button>
      </span>
    </label>
    {error && <p className="form-error" role="alert">{error}</p>}
    <button className="primary-button auth-submit" disabled={loading}>{loading ? <><span className="button-spinner" /> {t("wait")}</> : isRegister ? t("createAccount") : t("signIn")}</button>
  </form>;
}

type PasswordCredentialConstructor = new (data: { id: string; password: string; name: string }) => Credential;

function saveBrowserCredential(email: string, password: string) {
  const PasswordCredential = (window as typeof window & { PasswordCredential?: PasswordCredentialConstructor }).PasswordCredential;
  if (!PasswordCredential || !navigator.credentials?.store) return;

  void navigator.credentials.store(new PasswordCredential({ id: email, password, name: email })).catch(() => undefined);
}
