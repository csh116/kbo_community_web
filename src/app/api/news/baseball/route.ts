import { NextResponse } from "next/server";
import { getBaseballNewsWithCacheFallback } from "@/lib/baseball-news";

export async function GET() {
  const articles = await getBaseballNewsWithCacheFallback();
  return NextResponse.json({ articles });
}
