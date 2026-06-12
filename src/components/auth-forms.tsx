"use client";

import { FormEvent, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";

type Team = {
  slug: string;
  name: string;
};

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const result = await signIn("credentials", {
      email: form.get("email"),
      password: form.get("password"),
      redirect: false
    });

    setLoading(false);
    if (result?.error) {
      setError("이메일 또는 비밀번호를 확인해 주세요.");
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <form className="form" onSubmit={onSubmit}>
      <div className="field">
        <label htmlFor="email">이메일</label>
        <input id="email" name="email" type="email" required autoComplete="email" />
      </div>
      <div className="field">
        <label htmlFor="password">비밀번호</label>
        <input id="password" name="password" type="password" required autoComplete="current-password" />
      </div>
      {error ? <p style={{ color: "var(--brand)", margin: 0 }}>{error}</p> : null}
      <button className="button primary" type="submit" disabled={loading}>
        {loading ? "로그인 중" : "로그인"}
      </button>
    </form>
  );
}

export function SignupForm({ teams }: { teams: Team[] }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: form.get("email"),
        password: form.get("password"),
        nickname: form.get("nickname"),
        phone: form.get("phone"),
        teamSlug: form.get("teamSlug")
      })
    });

    setLoading(false);
    if (!response.ok) {
      const body = await response.json();
      setError(body.error ?? "회원가입에 실패했습니다.");
      return;
    }
    router.push("/login");
  }

  return (
    <form className="form" onSubmit={onSubmit}>
      <div className="field">
        <label htmlFor="signup-email">이메일</label>
        <input id="signup-email" name="email" type="email" required autoComplete="email" />
      </div>
      <div className="field">
        <label htmlFor="nickname">닉네임</label>
        <input id="nickname" name="nickname" required minLength={2} maxLength={20} />
      </div>
      <div className="field">
        <label htmlFor="phone">휴대폰 번호</label>
        <input id="phone" name="phone" type="tel" required inputMode="numeric" placeholder="01012345678" autoComplete="tel" />
      </div>
      <div className="field">
        <label htmlFor="teamSlug">응원팀</label>
        <select id="teamSlug" name="teamSlug" required defaultValue="">
          <option value="" disabled>응원팀을 선택해 주세요</option>
          {teams.map((team) => (
            <option value={team.slug} key={team.slug}>{team.name}</option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="signup-password">비밀번호</label>
        <input id="signup-password" name="password" type="password" required minLength={8} autoComplete="new-password" />
      </div>
      {error ? <p style={{ color: "var(--brand)", margin: 0 }}>{error}</p> : null}
      <button className="button primary" type="submit" disabled={loading}>
        {loading ? "가입 중" : "회원가입"}
      </button>
    </form>
  );
}
