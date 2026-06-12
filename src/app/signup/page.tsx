import Link from "next/link";
import { SignupForm } from "@/components/auth-forms";
import { prisma } from "@/lib/db";

export default async function SignupPage() {
  const teams = await prisma.team.findMany({ orderBy: { name: "asc" } });

  return (
    <main className="container auth-page">
      <section className="section auth-card wide">
        <div className="section-header">
          <h1 className="section-title">회원가입</h1>
          <Link className="button" href="/login">로그인</Link>
        </div>
        <SignupForm teams={teams} />
      </section>
    </main>
  );
}
