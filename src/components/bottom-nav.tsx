"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Flame, Home, List, Trophy, User } from "lucide-react";

const links = [
  { href: "/", label: "홈", icon: Home },
  { href: "/boards", label: "게시판", icon: List },
  { href: "/games", label: "경기", icon: Trophy },
  { href: "/popular", label: "인기", icon: Flame },
  { href: "/me", label: "마이", icon: User }
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="bottom-nav" aria-label="주요 메뉴">
      <div className="bottom-nav-inner">
        {links.map((link) => {
          const Icon = link.icon;
          const active = pathname === link.href || (link.href !== "/" && pathname.startsWith(link.href));
          return (
            <Link key={link.href} href={link.href} className={`bottom-link ${active ? "active" : ""}`}>
              <Icon size={20} aria-hidden="true" />
              <span>{link.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
