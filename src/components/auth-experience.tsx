"use client";

import { useEffect, useRef, useState } from "react";
import { AuthForm } from "@/components/auth-form";
import { Brand } from "@/components/brand";
import { Icon } from "@/components/icon";
import { PreferenceControls, usePreferences } from "@/components/preferences";
import { useToast } from "@/components/toast";

type AuthMode = "login" | "register";

export function AuthExperience({ initialMode }: { initialMode: AuthMode }) {
  const { t } = usePreferences();
  const { showToast } = useToast();
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const didShowResetToast = useRef(false);

  useEffect(() => {
    function syncWithHistory() {
      setMode(window.location.pathname === "/register" ? "register" : "login");
    }
    window.addEventListener("popstate", syncWithHistory);
    return () => window.removeEventListener("popstate", syncWithHistory);
  }, []);

  useEffect(() => {
    if (didShowResetToast.current || new URLSearchParams(window.location.search).get("passwordReset") !== "1") return;
    didShowResetToast.current = true;
    showToast("Password updated. Please sign in with your new password.", "success");
    window.history.replaceState({}, "", "/login");
  }, [showToast]);

  function switchMode(next: AuthMode) {
    if (next === mode) return;
    setMode(next);
    window.history.pushState({}, "", next === "register" ? "/register" : "/login");
  }

  const isRegister = mode === "register";
  return <main className="auth-page">
    <div className="auth-topbar"><Brand /><PreferenceControls compact /></div>
    <div className={`auth-stage auth-experience auth-${mode}`}>
      <aside className="auth-promo">
        <span><Icon name={isRegister ? "folder" : "lock"} size={16} />{isRegister ? "Start organized" : "Private by design"}</span>
        <h2>{isRegister ? <>A better home<br />for every file.</> : <>Your digital workspace,<br />ready when you are.</>}</h2>
        <p>{isRegister ? "Create a free workspace and keep your documents, media and shared work under control." : "Upload, organize, preview and share every important file from one calm place."}</p>
        <div>{isRegister ? <><small><Icon name="check" size={14} />Upload many files at once</small><small><Icon name="check" size={14} />Private by default</small><small><Icon name="check" size={14} />No payment details required</small></> : <><small><Icon name="check" size={14} />3 GB private storage</small><small><Icon name="check" size={14} />Instant media previews</small><small><Icon name="check" size={14} />Folders and secure links</small></>}</div>
      </aside>
      <div className="auth-wrap">
        <AuthForm key={mode} mode={mode} />
        <p className="auth-switch">{isRegister ? "Already have an account?" : "New to LumaVault?"} <button type="button" onClick={() => switchMode(isRegister ? "login" : "register")}>{isRegister ? t("signIn") : t("createAccount")}</button></p>
      </div>
    </div>
    <p className="auth-footnote">Private cloud storage, made simple.</p>
  </main>;
}
