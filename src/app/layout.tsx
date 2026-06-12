import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { getServerSession } from "next-auth";
import { BottomNav } from "@/components/bottom-nav";
import { authOptions } from "@/lib/auth";
import "./globals.css";

export const metadata: Metadata = {
  title: "야구장터",
  description: "KBO 팬을 위한 한국어 야구 커뮤니티"
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const session = await getServerSession(authOptions);

  return (
    <html lang="ko">
      <body>
        <div className="app-shell">
          <header className="topbar">
            <div className="topbar-inner">
              <Link href="/" className="brand" aria-label="야구장터 홈">
                <span className="brand-mark">야</span>
              </Link>
              {session?.user ? (
                <nav className="topbar-nav" aria-label="주요 메뉴">
                  <Link href="/">홈</Link>
                  <Link href="/boards">게시판</Link>
                  <Link href="/games">경기</Link>
                  <Link href="/popular">인기</Link>
                  <Link href="/me">내 정보</Link>
                </nav>
              ) : null}
              {session?.user ? (
                <Link className="button ghost topbar-action" href="/me">
                  {session.user.name}
                </Link>
              ) : (
                <Link className="button primary topbar-action" href="/login">
                  로그인
                </Link>
              )}
            </div>
          </header>
          {children}
          {session?.user ? <BottomNav /> : null}
        </div>
      </body>
    </html>
  );
}
