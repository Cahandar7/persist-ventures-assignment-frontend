import Link from "next/link";
import { AuthForm } from "@/components/auth-form";

export default function RegisterPage() {
  return <main className="auth-page"><Link className="logo" href="/">Persist Ventures</Link><div className="auth-wrap"><AuthForm mode="register" /><p className="auth-switch">Already have an account? <Link href="/login">Sign in</Link></p></div><p className="auth-footnote">Secure file storage, made simple.</p></main>;
}
