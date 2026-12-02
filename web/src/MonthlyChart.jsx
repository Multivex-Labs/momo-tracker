import { useEffect, useMemo, useRef, useState } from "react";
import {
  Chart,
  BarController,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
} from "chart.js";

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip);
Chart.defaults.font.family = "Arial, sans-serif";
Chart.defaults.color = "#1D4E89";

const OCEAN = "#1D4E89";
const AQUA = "#2FD3A0";
const ICE = "#E8F1FA";

const MONTHS = [
  "Jan", "Feb", "Mac", "Apr", "Mei", "Jun",
  "Jul", "Ago", "Sep", "Okt", "Nov", "Des",
];

// Aina za entry ambazo si matumizi (ni mapato)
const INCOME_TYPES = ["received", "deposit"];

function fmtTsh(n) {
  return "TSh " + Math.round(n).toLocaleString("en-US");
}

function monthLabel(key) {
  const [y, m] = key.split("-");
  return MONTHS[Number(m) - 1] + " " + y;
}

// Matumizi ya entry moja = kiasi + ada
function spendOf(e) {
  return (Number(e.amount) || 0) + (Number(e.fee) || 0);
}

export default function MonthlyChart({ entries = [] }) {
  const catCanvas = useRef(null);
  const monthCanvas = useRef(null);
  const catChart = useRef(null);
  const monthChart = useRef(null);

  // Chukua matumizi tu yenye date
  const { spending, noDate } = useMemo(() => {
    const spending = [];
    let noDate = 0;
    for (const e of entries) {
      if (INCOME_TYPES.includes(e.type)) continue;
      if (!e.date) {
        noDate += 1;
        continue;
      }
      spending.push(e);
    }
    return { spending, noDate };
  }, [entries]);

  // Miezi yote iliyopo (mf. "2026-09"), ya karibuni kwanza kwenye dropdown
  const months = useMemo(() => {
    const set = new Set(spending.map((e) => e.date.slice(0, 7)));
    return [...set].sort();
  }, [spending]);

  const [month, setMonth] = useState("");

  // Kama mwezi uliochaguliwa haupo tena (SMS mpya zimebandikwa), chagua wa mwisho
  useEffect(() => {
    if (months.length === 0) {
      setMonth("");
    } else if (!months.includes(month)) {
      setMonth(months[months.length - 1]);
    }
  }, [months, month]);

  // Matumizi ya mwezi uliochaguliwa kwa category
  const byCategory = useMemo(() => {
    const totals = {};
    for (const e of spending) {
      if (e.date.slice(0, 7) !== month) continue;
      const cat = e.category || "Nyingine";
      totals[cat] = (totals[cat] || 0) + spendOf(e);
    }
    return Object.entries(totals).sort((a, b) => b[1] - a[1]);
  }, [spending, month]);

  // Jumla ya matumizi kwa kila mwezi
  const byMonth = useMemo(() => {
    const totals = {};
    for (const e of spending) {
      const k = e.date.slice(0, 7);
      totals[k] = (totals[k] || 0) + spendOf(e);
    }
    return months.map((k) => [k, totals[k] || 0]);
  }, [spending, months]);

  const monthTotal = byCategory.reduce((s, [, v]) => s + v, 0);

  // Chart 1: category za mwezi (bar za kulala)
  useEffect(() => {
    if (!catCanvas.current) return;
    if (catChart.current) catChart.current.destroy();
    catChart.current = new Chart(catCanvas.current, {
      type: "bar",
      data: {
        labels: byCategory.map(([c]) => c),
        datasets: [
          {
            data: byCategory.map(([, v]) => v),
            backgroundColor: AQUA,
            borderRadius: 2,
          },
        ],
      },
      options: {
        indexAxis: "y",
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: { label: (ctx) => fmtTsh(ctx.parsed.x) },
          },
        },
        scales: {
          x: {
            beginAtZero: true,
            grid: { color: "#c9dcef" },
            ticks: { callback: (v) => Number(v).toLocaleString("en-US") },
          },
          y: { grid: { display: false } },
        },
      },
    });
    return () => {
      if (catChart.current) catChart.current.destroy();
      catChart.current = null;
    };
  }, [byCategory]);

  // Chart 2: jumla kwa mwezi (bar za wima), mwezi uliochaguliwa unaonekana wazi
  useEffect(() => {
    if (!monthCanvas.current) return;
    if (monthChart.current) monthChart.current.destroy();
    monthChart.current = new Chart(monthCanvas.current, {
      type: "bar",
      data: {
        labels: byMonth.map(([k]) => monthLabel(k)),
        datasets: [
          {
            data: byMonth.map(([, v]) => v),
            backgroundColor: byMonth.map(([k]) => (k === month ? OCEAN : AQUA)),
            borderRadius: 2,
          },
        ],
      },
      options: {
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: { label: (ctx) => fmtTsh(ctx.parsed.y) },
          },
        },
        scales: {
          x: { grid: { display: false } },
          y: {
            beginAtZero: true,
            grid: { color: "#c9dcef" },
            ticks: { callback: (v) => Number(v).toLocaleString("en-US") },
          },
        },
      },
    });
    return () => {
      if (monthChart.current) monthChart.current.destroy();
      monthChart.current = null;
    };
  }, [byMonth, month]);

  const box = {
    background: "#fff",
    border: "1px solid #c9dcef",
    borderRadius: 4,
    padding: 16,
    marginBottom: 16,
  };
  const title = { margin: "0 0 4px", fontSize: 16, color: OCEAN };
  const sub = { margin: "0 0 12px", fontSize: 13, color: "#555" };

  if (months.length === 0) {
    return (
      <div style={box}>
        <h3 style={title}>Matumizi ya mwezi</h3>
        <p style={sub}>
          Hakuna matumizi yenye tarehe bado. Bandika SMS zenye tarehe ili chati zionekane.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div style={box}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 8,
          }}
        >
          <div>
            <h3 style={title}>Matumizi kwa category</h3>
            <p style={sub}>
              Jumla ya {monthLabel(month)}: <strong>{fmtTsh(monthTotal)}</strong>
              {" "}(kiasi + ada)
            </p>
          </div>
          <select
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            style={{
              fontFamily: "Arial, sans-serif",
              fontSize: 14,
              padding: "6px 8px",
              border: "1px solid " + OCEAN,
              borderRadius: 4,
              background: ICE,
              color: OCEAN,
            }}
          >
            {[...months].reverse().map((k) => (
              <option key={k} value={k}>
                {monthLabel(k)}
              </option>
            ))}
          </select>
        </div>
        <div style={{ height: Math.max(180, byCategory.length * 40 + 60) }}>
          <canvas ref={catCanvas} />
        </div>
      </div>

      <div style={box}>
        <h3 style={title}>Matumizi kwa mwezi</h3>
        <p style={sub}>Mwezi uliochaguliwa umeonyeshwa kwa rangi nyeusi (Ocean).</p>
        <div style={{ height: 220 }}>
          <canvas ref={monthCanvas} />
        </div>
      </div>

      {noDate > 0 && (
        <p style={{ ...sub, marginBottom: 16 }}>
          SMS {noDate} za matumizi hazina tarehe, hazijaonyeshwa kwenye chati.
        </p>
      )}
    </div>
  );
}
