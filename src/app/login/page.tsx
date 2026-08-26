"use client";

import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { Brand } from "@/components/brand";
import { PreferenceControls, usePreferences } from "@/components/preferences";

export default function LoginPage() {
  const { t } = usePreferences();
  return <main className="auth-page">
    <div className="auth-topbar"><Brand /><PreferenceControls compact /></div>
    <div className="auth-wrap"><AuthForm mode="login" /><p className="auth-switch">New to LumaVault? <Link href="/register">{t("createAccount")}</Link></p></div>
    <p className="auth-footnote">Private cloud storage, made simple.</p>
  </main>;
}
