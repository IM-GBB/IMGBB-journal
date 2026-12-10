"use client";

import { useEffect, useMemo, useState } from "react";
import { money } from "@/lib/format";

const KEY = "imgbb-calculator";

function num(v: string) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function usd(n: number) {
  return `$${Math.abs(n).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function krw(n: number) {
  const sign = n > 0 ? "+" : n < 0 ? "-" : "";
  return `${sign}₩${Math.abs(Math.round(n)).toLocaleString()}`;
}

function load() {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as { seed?: string; lev?: string; tp?: string; sl?: string }) : null;
  } catch {
    return null;
  }
}

function Field({
  label,
  value,
  onChange,
  suffix,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  suffix: string;
}) {
  return (
    <label className="block">
      <span className="text-xs text-[#6b7280]">{label}</span>
      <div className="mt-1 flex items-center rounded-xl border border-[#e5e7eb] bg-white px-3">
        <input
          inputMode="decimal"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full bg-transparent py-3 text-lg font-semibold outline-none"
        />
        <span className="text-sm text-[#9ca3af]">{suffix}</span>
      </div>
    </label>
  );
}

function ArithmeticCalc({ onResult }: { onResult: (v: string) => void }) {
  const [display, setDisplay] = useState("0");
  const [prev, setPrev] = useState<number | null>(null);
  const [op, setOp] = useState<string | null>(null);
  const [fresh, setFresh] = useState(false);

  function publish(n: number) {
    if (!Number.isFinite(n)) return;
    onResult(String(n));
  }
  function inputDigit(d: string) {
    setDisplay((cur) => {
      if (fresh || cur === "0") return d;
      if (cur === "-0") return "-" + d;
      return cur + d;
    });
    setFresh(false);
  }
  function inputDot() {
    setDisplay((cur) => {
      if (fresh) return "0.";
      if (cur.includes(".")) return cur;
      return cur + ".";
    });
    setFresh(false);
  }
  function clear() {
    setDisplay("0");
    setPrev(null);
    setOp(null);
    setFresh(false);
  }
  function toggleSign() {
    setDisplay((cur) => (cur.startsWith("-") ? cur.slice(1) : "-" + cur));
  }
  function back() {
    setDisplay((cur) => {
      if (fresh || cur.length <= 1 || (cur.length === 2 && cur.startsWith("-"))) return "0";
      return cur.slice(0, -1);
    });
    setFresh(false);
  }
  function apply(a: number, b: number, operator: string) {
    if (operator === "+") return a + b;
    if (operator === "-") return a - b;
    if (operator === "×") return a * b;
    if (operator === "÷") return b === 0 ? NaN : a / b;
    return b;
  }
  function chooseOp(next: string) {
    const current = Number(display);
    if (prev != null && op && !fresh) {
      const result = apply(prev, current, op);
      setDisplay(Number.isFinite(result) ? String(result) : "Error");
      setPrev(Number.isFinite(result) ? result : null);
      publish(result);
    } else {
      setPrev(current);
    }
    setOp(next);
    setFresh(true);
  }
  function equals() {
    if (prev == null || !op) {
      publish(Number(display));
      return;
    }
    const current = Number(display);
    const result = apply(prev, current, op);
    setDisplay(Number.isFinite(result) ? String(result) : "Error");
    setPrev(null);
    setOp(null);
    setFresh(true);
    publish(result);
  }

  const keys = ["C", "±", "⌫", "÷", "7", "8", "9", "×", "4", "5", "6", "-", "1", "2", "3", "+", "0", ".", "="];

  function onKey(k: string) {
    if (k === "C") return clear();
    if (k === "±") return toggleSign();
    if (k === "⌫") return back();
    if (k === ".") return inputDot();
    if (k === "=") return equals();
    if (["+", "-", "×", "÷"].includes(k)) return chooseOp(k);
    inputDigit(k);
  }

  return (
    <section className="mt-6 rounded-2xl border border-[#e5e7eb] bg-white p-5 shadow-sm">
      <div className="text-xs text-[#6b7280]">Arithmetic</div>
      <div className="mt-2 mb-3 overflow-x-auto rounded-xl bg-[#f9fafb] px-4 py-3 text-right text-3xl font-semibold tracking-tight">
        {display}
      </div>
      <div className="grid grid-cols-4 gap-2">
        {keys.map((k) => {
          const isOp = ["+", "-", "×", "÷", "="].includes(k);
          const isZero = k === "0";
          return (
            <button
              key={k}
              type="button"
              onClick={() => onKey(k)}
              className={`rounded-xl py-3 text-lg font-medium ${
                isOp ? "bg-[#6d5cff] text-white" : "bg-[#f3f4f6] text-[#111827] hover:bg-[#e5e7eb]"
              } ${isZero ? "col-span-2" : ""}`}
            >
              {k}
            </button>
          );
        })}
      </div>
    </section>
  );
}

function FxPanel({
  rate,
  date,
  busy,
  onRefresh,
  tp,
  sl,
  calcUsd,
}: {
  rate: number | null;
  date: string;
  busy: boolean;
  onRefresh: () => void;
  tp: number;
  sl: number;
  calcUsd: string;
}) {
  const [manual, setManual] = useState("100");
  useEffect(() => {
    if (calcUsd) setManual(calcUsd);
  }, [calcUsd]);
  const m = Math.max(0, num(manual));
  const manualKrw = rate ? m * rate : null;
  const tpKrw = rate ? tp * rate : null;
  const slKrw = rate ? sl * rate : null;

  return (
    <aside className="h-fit w-full rounded-2xl border border-[#e5e7eb] bg-white p-4 shadow-sm lg:sticky lg:top-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-xs text-[#6b7280]">USD / KRW</div>
          <div className="mt-1 text-xl font-semibold">{rate ? rate.toLocaleString(undefined, { maximumFractionDigits: 2 }) : "—"}</div>
          <div className="text-[11px] text-[#9ca3af]">{date || (busy ? "loading…" : "—")}</div>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={busy}
          className="rounded-lg border border-[#e5e7eb] px-2 py-1 text-xs text-[#6b7280] disabled:opacity-50"
        >
          {busy ? "…" : "Refresh"}
        </button>
      </div>

      <div className="mt-4 space-y-3 border-t border-[#f3f4f6] pt-4">
        <div>
          <div className="text-xs text-[#16a34a]">TP in KRW</div>
          <div className="mt-0.5 font-semibold text-[#16a34a]">{tpKrw == null ? "—" : krw(tpKrw)}</div>
        </div>
        <div>
          <div className="text-xs text-[#ef4444]">SL in KRW</div>
          <div className="mt-0.5 font-semibold text-[#ef4444]">{slKrw == null ? "—" : `-${krw(slKrw).replace(/^-/, "")}`}</div>
        </div>
      </div>

      <div className="mt-4 border-t border-[#f3f4f6] pt-4">
        <div className="text-xs text-[#6b7280]">Manual USD</div>
        <div className="mt-1 flex items-center rounded-xl border border-[#e5e7eb] px-3">
          <input
            inputMode="decimal"
            value={manual}
            onChange={(e) => setManual(e.target.value)}
            className="w-full bg-transparent py-2 text-lg font-semibold outline-none"
          />
          <span className="text-sm text-[#9ca3af]">$</span>
        </div>
        <div className="mt-2 text-lg font-semibold">{manualKrw == null ? "—" : `₩${Math.round(manualKrw).toLocaleString()}`}</div>
      </div>
    </aside>
  );
}

export default function CalculatorHome() {
  const [seed, setSeed] = useState("1000");
  const [lev, setLev] = useState("10");
  const [tp, setTp] = useState("2");
  const [sl, setSl] = useState("1");
  const [ready, setReady] = useState(false);
  const [rate, setRate] = useState<number | null>(null);
  const [fxDate, setFxDate] = useState("");
  const [fxBusy, setFxBusy] = useState(false);
  const [calcUsd, setCalcUsd] = useState("");

  async function loadFx() {
    setFxBusy(true);
    try {
      const res = await fetch("/api/fx", { cache: "no-store" });
      const json = await res.json();
      if (res.ok && json.rate) {
        setRate(Number(json.rate));
        setFxDate(json.date || "");
      }
    } finally {
      setFxBusy(false);
    }
  }

  useEffect(() => {
    const saved = load();
    if (saved) {
      if (saved.seed != null) setSeed(saved.seed);
      if (saved.lev != null) setLev(saved.lev);
      if (saved.tp != null) setTp(saved.tp);
      if (saved.sl != null) setSl(saved.sl);
    }
    setReady(true);
    loadFx();
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(KEY, JSON.stringify({ seed, lev, tp, sl }));
  }, [ready, seed, lev, tp, sl]);

  const result = useMemo(() => {
    const s = Math.max(0, num(seed));
    const l = Math.max(0, num(lev));
    const t = Math.max(0, num(tp));
    const x = Math.max(0, num(sl));
    const position = s * l;
    const tpPnl = s * l * (t / 100);
    const slPnl = s * l * (x / 100);
    const rr = slPnl > 0 ? tpPnl / slPnl : null;
    return { position, tpPnl, slPnl, rr };
  }, [seed, lev, tp, sl]);

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <p className="text-sm text-[#6b7280]">IMGBB Journal</p>
      <h1 className="mt-1 text-3xl font-semibold">Calculator</h1>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0">
          <section className="rounded-2xl border border-[#e5e7eb] bg-white p-5 shadow-sm">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Seed" value={seed} onChange={setSeed} suffix="$" />
              <Field label="Leverage" value={lev} onChange={setLev} suffix="x" />
              <Field label="Take Profit" value={tp} onChange={setTp} suffix="%" />
              <Field label="Stop Loss" value={sl} onChange={setSl} suffix="%" />
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-[#f9fafb] px-4 py-3">
                <div className="text-xs text-[#6b7280]">Position</div>
                <div className="mt-1 text-xl font-semibold">{money(result.position)}</div>
              </div>
              <div className="rounded-xl bg-[#f9fafb] px-4 py-3">
                <div className="text-xs text-[#6b7280]">Risk / Reward</div>
                <div className="mt-1 text-xl font-semibold">
                  {result.rr == null ? "—" : result.rr.toFixed(2)}
                </div>
              </div>
              <div className="rounded-xl bg-[#f0fdf4] px-4 py-3">
                <div className="text-xs text-[#16a34a]">TP Profit</div>
                <div className="mt-1 text-xl font-semibold text-[#16a34a]">+{usd(result.tpPnl)}</div>
              </div>
              <div className="rounded-xl bg-[#fef2f2] px-4 py-3">
                <div className="text-xs text-[#ef4444]">SL Loss</div>
                <div className="mt-1 text-xl font-semibold text-[#ef4444]">-{usd(result.slPnl)}</div>
              </div>
            </div>
          </section>

          <ArithmeticCalc onResult={setCalcUsd} />
        </div>

        <FxPanel rate={rate} date={fxDate} busy={fxBusy} onRefresh={loadFx} tp={result.tpPnl} sl={result.slPnl} calcUsd={calcUsd} />
      </div>
    </main>
  );
}
