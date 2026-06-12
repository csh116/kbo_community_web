import Link from "next/link";
import { LoginForm } from "@/components/auth-forms";

export default function LoginPage() {
  return (
    <main className="container auth-page">
      <section className="section auth-card">
        <div className="section-header">
          <h1 className="section-title">로그인</h1>
          <Link className="button" href="/signup">회원가입</Link>
        </div>
        <LoginForm />
        <div className="auth-links">
          <Link href="/find-account">아이디/비밀번호 찾기</Link>
        </div>
        <div className="meta" style={{ padding: "0 16px 16px" }}>
          샘플 계정: fan@kbo.local / fan1234!, admin@kbo.local / admin1234!
        </div>
      </section>
    </main>
  );
}
