import Link from "next/link";

export function Brand({ href = "/", compact = false }: { href?: string; compact?: boolean }) {
  return <Link className={`brand${compact ? " brand-compact" : ""}`} href={href} aria-label="LumaVault home">
    <svg className="brand-mark" viewBox="0 0 36 36" aria-hidden="true">
      <path d="M10.3 27.2h15.4a6.3 6.3 0 0 0 1.1-12.5A9.2 9.2 0 0 0 9.5 12a7.6 7.6 0 0 0 .8 15.2Z" />
      <path d="m13.2 20.1 3.2 3.2 6.7-7" />
    </svg>
    {!compact && <span>LumaVault</span>}
  </Link>;
}
