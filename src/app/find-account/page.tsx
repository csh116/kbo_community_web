import Link from "next/link";

export default function FindAccountPage() {
  return (
    <main className="container auth-page">
      <section className="section auth-card">
        <div className="section-header">
          <h1 className="section-title">아이디/비밀번호 찾기</h1>
          <Link className="button" href="/login">로그인</Link>
        </div>
        <div className="form">
          <div className="field">
            <label htmlFor="phone">가입한 휴대폰 번호</label>
            <input id="phone" name="phone" type="tel" inputMode="numeric" placeholder="01012345678" />
          </div>
          <button className="button primary" type="button">계정 찾기</button>
          <p className="meta" style={{ margin: 0 }}>
            현재 버전에서는 휴대폰 번호로 가입 계정을 확인하는 화면만 제공합니다. 실제 인증번호 발송과 비밀번호 재설정은 다음 단계에서 연결합니다.
          </p>
        </div>
      </section>
    </main>
  );
}
