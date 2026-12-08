import { NextResponse } from "next/server";

export async function GET() {
  try {
    const res = await fetch("https://api.frankfurter.dev/v2/rate/usd/krw", {
      next: { revalidate: 1800 },
    });
    if (!res.ok) throw new Error("fx failed");
    const json = (await res.json()) as { date?: string; rate?: number };
    if (!json.rate) throw new Error("no rate");
    return NextResponse.json({
      base: "USD",
      quote: "KRW",
      rate: Number(json.rate),
      date: json.date || "",
    });
  } catch {
    return NextResponse.json({ error: "rate unavailable" }, { status: 502 });
  }
}
