"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { daysInMonth, kstDateKey } from "@/lib/kst";
import type { DayStats } from "@/lib/types";
import { money } from "@/lib/format";

function shiftMonth(month: string, delta: number) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function shortMoney(n: number) {
  const abs = Math.abs(n);
  const sign = n > 0 ? "+" : n < 0 ? "-" : "";
  if (abs >= 1000) return `${sign}${(abs / 1000).toFixed(abs >= 10000 ? 0 : 1)}k`;
  return `${sign}${abs.toFixed(abs >= 100 ? 0 : 1)}`;
}

export default function PnlCalendar() {
  const today = kstDateKey();
  const [days, setDays] = useState<DayStats[]>([]);
  const [rebates, setRebates] = useState<{ dateKst: string; amount: number }[]>([]);
  const [month, setMonth] = useState(today.slice(0, 7));

  useEffect(() => {
    Promise.all([
      fetch("/api/overview").then((r) => r.json()),
      fetch("/api/rebates").then((r) => r.json()).catch(() => ({ rebates: [] })),
    ]).then(([ov, rb]) => {
      const list: DayStats[] = ov.days || [];
      setDays(list);
      setRebates(rb.rebates || []);
      if (list.length) setMonth(list[list.length - 1].dateKst.slice(0, 7));
    });
  }, []);

  const statsMap = useMemo(() => new Map(days.map((d) => [d.dateKst, d])), [days]);
  const rebateMap = useMemo(() => new Map(rebates.map((r) => [r.dateKst, r.amount])), [rebates]);
  const y = Number(month.slice(0, 4)) || Number(today.slice(0, 4));
  const mo = Number(month.slice(5, 7)) || Number(today.slice(5, 7));
  const count = daysInMonth(y, mo);
  const first = new Date(`${y}-${String(mo).padStart(2, "0")}-01T12:00:00+09:00`);
  const pad = first.getDay();

  const monthStats = days.filter((d) => d.dateKst.startsWith(month));
  const monthNet = monthStats.reduce((s, d) => s + d.netPnl, 0);
  const monthRebate = rebates.filter((r) => r.dateKst.startsWith(month)).reduce((s, r) => s + r.amount, 0);
  const monthTotal = monthNet + monthRebate;
  const monthTrades = monthStats.reduce((s, d) => s + d.trades, 0);

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <p className="text-sm text-[#6b7280]">IMGBB Journal</p>
      <h1 className="mt-1 text-3xl font-semibold">Calendar</h1>

      <section className="mt-6 rounded-2xl border border-[#e5e7eb] bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <button type="button" onClick={() => setMonth(shiftMonth(month, -1))} className="h-9 w-9 rounded-lg text-[#6b7280] hover:bg-[#f3f4f6]">‹</button>
          <div className="text-lg font-semibold">{month}</div>
          <button type="button" onClick={() => setMonth(shiftMonth(month, 1))} className="h-9 w-9 rounded-lg text-[#6b7280] hover:bg-[#f3f4f6]">›</button>
        </div>

        <div className="mb-4 flex flex-wrap gap-6 text-sm">
          <div>
            <div className="text-xs text-[#6b7280]">Month Net</div>
            <div className={`font-semibold ${monthNet >= 0 ? "text-[#16a34a]" : "text-[#ef4444]"}`}>{money(monthNet)}</div>
          </div>
          <div>
            <div className="text-xs text-[#6b7280]">With rebate</div>
            <div className={`font-semibold ${monthTotal >= 0 ? "text-[#16a34a]" : "text-[#ef4444]"}`}>{money(monthTotal)}</div>
          </div>
          <div>
            <div className="text-xs text-[#6b7280]">Trades</div>
            <div className="font-semibold">{monthTrades}</div>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-xs text-[#9ca3af]">
          {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
            <div key={`${d}${i}`} className="py-1">{d}</div>
          ))}
          {Array.from({ length: pad }).map((_, i) => <div key={`e${i}`} />)}
          {Array.from({ length: count }).map((_, i) => {
            const day = String(i + 1).padStart(2, "0");
            const key = `${month}-${day}`;
            const st = statsMap.get(key);
            const rebate = rebateMap.get(key) || 0;
            const total = (st?.netPnl || 0) + rebate;
            const win = total > 0;
            const loss = total < 0;
            const isToday = key === today;
            return (
              <Link
                key={key}
                href={`/journal/${key}`}
                className={`flex min-h-[72px] flex-col items-center justify-center rounded-lg py-1 text-sm ${
                  isToday ? "ring-2 ring-[#6d5cff] " : ""
                }${win ? "bg-[#dcfce7] text-[#16a34a]" : loss ? "bg-[#fee2e2] text-[#ef4444]" : "text-[#374151] hover:bg-[#f9fafb]"}`}
              >
                <span className="font-medium">{i + 1}</span>
                {st || rebate ? (
                  <>
                    <span className="mt-0.5 text-[11px] font-semibold">{shortMoney(st?.netPnl || 0)}</span>
                    {rebate ? <span className="text-[10px] text-[#6b7280]">({shortMoney(total)})</span> : null}
                  </>
                ) : null}
              </Link>
            );
          })}
        </div>
      </section>
    </main>
  );
}
