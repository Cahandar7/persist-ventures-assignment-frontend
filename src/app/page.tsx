"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Brand } from "@/components/brand";
import { Icon, type IconName } from "@/components/icon";
import { PreferenceControls, usePreferences } from "@/components/preferences";
import { api } from "@/lib/api";

export default function Home() {
  const { t } = usePreferences();
  useEffect(() => { void api.get("/health", { timeout: 8000 }).catch(() => undefined); }, []);
  return <main className="landing">
    <nav className="marketing-nav"><Brand /><div><PreferenceControls compact /><Link className="nav-link" href="/login">{t("signIn")}</Link><Link className="nav-button" href="/register">{t("getStarted")}</Link></div></nav>
    <section className="hero">
      <div className="hero-copy">
        <span className="hero-badge"><Icon name="lock" size={14} />{t("heroBadge")}</span>
        <h1>{t("heroTitle")}</h1>
        <p>{t("heroText")}</p>
        <div className="hero-actions"><Link className="primary-link" href="/register">{t("startFree")}</Link><Link className="secondary-link" href="/login">{t("existingAccount")}</Link></div>
        <div className="hero-notes"><span><Icon name="check" size={15} />{t("privateDefault")}</span><span><Icon name="check" size={15} />{t("fiveGb")}</span><span><Icon name="check" size={15} />{t("smartPreview")}</span></div>
      </div>
      <div className="workspace-showcase" aria-label="LumaVault workspace overview">
        <div className="showcase-glow" />
        <div className="showcase-card showcase-storage"><span><Icon name="folder" size={20} /></span><div><small>Workspace storage</small><strong>1.1 GB <i>of 3 GB</i></strong><div className="mini-progress"><i /></div></div></div>
        <div className="showcase-card showcase-image"><span className="showcase-art"><i /><i /><i /></span><div><strong>Summer campaign</strong><small>12 images · In Projects</small></div></div>
        <div className="showcase-card showcase-share"><span><Icon name="link" size={18} /></span><div><strong>Presentation.pdf</strong><small>Shared safely · 2.4 MB</small></div><b><Icon name="check" size={13} /></b></div>
        <div className="showcase-status"><span><i />Everything is organized</span><strong>48 files</strong></div>
      </div>
    </section>
    <section className="landing-features">
      <Feature icon="folder" title={t("featureOrganize")} text={t("featureOrganizeText")} />
      <Feature icon="link" title={t("featureShare")} text={t("featureShareText")} />
      <Feature icon="upload" title={t("featureFast")} text={t("featureFastText")} />
    </section>
  </main>;
}

function Feature({ icon, title, text }: { icon: IconName; title: string; text: string }) {
  return <article className="landing-feature"><span><Icon name={icon} size={20} /></span><h2>{title}</h2><p>{text}</p></article>;
}
