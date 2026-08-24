import Link from "next/link";
import { Icon } from "@/components/icon";

export default function Home() {
  return <main className="landing">
    <nav className="marketing-nav"><Link className="logo" href="/">Persist Ventures</Link><div><Link className="nav-link" href="/login">Sign in</Link><Link className="nav-button" href="/register">Get started</Link></div></nav>
    <section className="hero">
      <div className="hero-copy"><span className="hero-badge"><span /> Private by default</span><h1>A calmer place for your files.</h1><p>Keep important files organized, control who can access them, and share with a simple link when you need to.</p><div className="hero-actions"><Link className="primary-link" href="/register">Create free account</Link><Link className="secondary-link" href="/login">I already have an account</Link></div><div className="hero-notes"><span><Icon name="check" size={15} /> Up to 100 MB</span><span><Icon name="check" size={15} /> Private storage</span><span><Icon name="check" size={15} /> Shareable links</span></div></div>
      <div className="hero-preview"><div className="preview-top"><div><span className="preview-dot" /><span className="preview-dot" /><span className="preview-dot" /></div><span>My files</span></div><div className="preview-upload"><span><Icon name="upload" size={20} /></span><div><strong>Drop a file here</strong><small>or click to browse</small></div></div><div className="preview-list"><PreviewFile name="Product brief.pdf" meta="2.4 MB · Private" /><PreviewFile name="Brand assets.zip" meta="18 MB · Shared" /><PreviewFile name="Project notes.txt" meta="12 KB · Private" /></div></div>
    </section>
  </main>;
}

function PreviewFile({ name, meta }: { name: string; meta: string }) {
  return <div className="preview-file"><span><Icon name="file" size={17} /></span><div><strong>{name}</strong><small>{meta}</small></div><i /></div>;
}
