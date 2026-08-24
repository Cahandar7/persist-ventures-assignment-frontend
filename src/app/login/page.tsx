import Link from "next/link";
import { AuthForm } from "@/components/auth-form";

export default function LoginPage() {
  return <main className="auth-page"><Link className="logo" href="/">Persist Ventures</Link><div className="auth-wrap"><AuthForm mode="login" /><p className="auth-switch">New to Persist Ventures? <Link href="/register">Create an account</Link></p></div><p className="auth-footnote">Secure file storage, made simple.</p></main>;
}
