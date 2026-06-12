"use client";

import { LogOut } from "lucide-react";
import { signOut } from "next-auth/react";

export function LogoutButton() {
  return (
    <button className="button small ghost" type="button" onClick={() => signOut({ callbackUrl: "/login" })}>
      <LogOut size={16} aria-hidden="true" />
      로그아웃
    </button>
  );
}
