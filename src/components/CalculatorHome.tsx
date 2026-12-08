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

function ArithmeticCalc() {
  const [display, setDisplay] = useState("0");
  const [prev, setPrev] = useState<number | null>(null);
  const [op, setOp] = useState<string | null>(null);
  const [fresh, setFresh] = useState(false);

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
    } else {
      setPrev(current);
    }
    setOp(next);
    setFresh(true);
  }
  function equals() {
    if (prev == null || !op) return;
    const current = Number(display);
    const result = apply(prev, current, op);
    setDisplay(Number.isFinite(result) ? String(result) : "Error");
    setPrev(null);
    setOp(null);
    setFresh(true);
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

export default function CalculatorHome() {
  const [seed, setSeed] = useState("1000");
  const [lev, setLev] = useState("10");
  const [tp, setTp] = useState("2");
  const [sl, setSl] = useState("1");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const saved = load();
    if (saved) {
      if (saved.seed != null) setSeed(saved.seed);
      if (saved.lev != null) setLev(saved.lev);
      if (saved.tp != null) setTp(saved.tp);
      if (saved.sl != null) setSl(saved.sl);
    }
    setReady(true);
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
    <main className="mx-auto max-w-xl px-4 py-10">
      <p className="text-sm text-[#6b7280]">IMGBB Journal</p>
      <h1 className="mt-1 text-3xl font-semibold">Calculator</h1>

      <section className="mt-6 rounded-2xl border border-[#e5e7eb] bg-white p-5 shadow-sm">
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

      <ArithmeticCalc />
    </main>
  );
}
