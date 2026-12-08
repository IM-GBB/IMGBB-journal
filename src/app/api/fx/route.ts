import { NextResponse } from "next/server";

export async function GET() {
  try {
    const res = await fetch("https://fxapi.app/api/usd/krw.json", {
      next: { revalidate: 300 },
    });
    if (!res.ok) throw new Error("fx failed");
    const json = (await res.json()) as { rate?: number; timestamp?: string };
    if (!json.rate) throw new Error("no rate");
    const date = json.timestamp ? json.timestamp.slice(0, 16).replace("T", " ") : "";
    return NextResponse.json({
      base: "USD",
      quote: "KRW",
      rate: Number(json.rate),
      date,
    });
  } catch {
    return NextResponse.json({ error: "rate unavailable" }, { status: 502 });
  }
}
