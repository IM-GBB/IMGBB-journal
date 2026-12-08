import { NextResponse } from "next/server";

function kstStamp(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value || "";
  return `${get("year")}-${get("month")}-${get("day")} ${get("hour")}:${get("minute")} KST`;
}

export async function GET() {
  try {
    const res = await fetch("https://fxapi.app/api/usd/krw.json", {
      next: { revalidate: 300 },
    });
    if (!res.ok) throw new Error("fx failed");
    const json = (await res.json()) as { rate?: number; timestamp?: string };
    if (!json.rate) throw new Error("no rate");
    return NextResponse.json({
      base: "USD",
      quote: "KRW",
      rate: Number(json.rate),
      date: json.timestamp ? kstStamp(json.timestamp) : "",
    });
  } catch {
    return NextResponse.json({ error: "rate unavailable" }, { status: 502 });
  }
}
