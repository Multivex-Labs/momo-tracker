#!/usr/bin/env bash
# Wiki 2: React UI (Vite) inayotumia parser ya ../src
# Matumizi (ndani ya folder momo-tracker):  bash setup-web.sh
set -e

if [ ! -f src/parser.js ]; then
  echo "Hitilafu: endesha script hii ndani ya folder momo-tracker (src/parser.js haipo)."
  exit 1
fi

mkdir -p web/src

# ---------- web/package.json ----------
cat > web/package.json << 'EOF'
{
  "name": "momo-tracker-web",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.3.4",
    "vite": "^5.4.11"
  }
}
EOF

# ---------- web/vite.config.js ----------
cat > web/vite.config.js << 'EOF'
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// fs.allow [".."] inaruhusu kuimport parser kutoka ../src
export default defineConfig({
  plugins: [react()],
  server: { fs: { allow: [".."] } },
});
EOF

# ---------- web/index.html ----------
cat > web/index.html << 'EOF'
<!doctype html>
<html lang="sw">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Momo Tracker</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
EOF

# ---------- web/src/main.jsx ----------
cat > web/src/main.jsx << 'EOF'
import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./styles.css";

createRoot(document.getElementById("root")).render(<App />);
EOF

# ---------- web/src/App.jsx ----------
cat > web/src/App.jsx << 'EOF'
import { useState, useMemo } from "react";
import { parseSms } from "../../src/parser.js";
import { categorize } from "../../src/categories.js";
import { summarize } from "../../src/summary.js";

const USD_RATE = 2500; // makadirio: TSh 2,500 = $1

const SAMPLE = `Umetuma TSh 20,000 kwa Juma 0712345678. Ada TSh 700. Salio lako ni TSh 85,000.
Umepokea TSh 50,000 kutoka kwa Asha. Salio lako ni TSh 135,000.
Umelipa TSh 35,000 kwa LUKU. Salio lako ni TSh 100,000.
Umetoa TSh 40,000 kwa wakala Duka la Pesa. Ada TSh 1,200. Salio lako ni TSh 58,800.
You have sent TSh 5,000 to Bolt. Fee TSh 300. Balance is TSh 53,500.`;

const tsh = (n) => `TSh ${Math.round(n).toLocaleString()}`;
const usd = (n) => `$${(n / USD_RATE).toFixed(1)}`;
const money = (n) => `${tsh(n)} (~${usd(n)})`;

export default function App() {
  const [text, setText] = useState(SAMPLE);
  const [submitted, setSubmitted] = useState(SAMPLE);

  const { entries, unmatched } = useMemo(() => {
    const lines = submitted.split(/\n+/).map((l) => l.trim()).filter(Boolean);
    const entries = [];
    const unmatched = [];
    for (const line of lines) {
      const p = parseSms(line);
      if (p) entries.push({ ...p, category: categorize(p) });
      else unmatched.push(line);
    }
    return { entries, unmatched };
  }, [submitted]);

  const s = useMemo(() => summarize(entries), [entries]);
  const maxCat = Math.max(1, ...Object.values(s.byCategory));

  return (
    <main className="wrap">
      <h1>Momo Tracker</h1>
      <p className="muted">
        Paste SMS za M-Pesa, Tigo Pesa au Airtel Money (moja kwa kila mstari). Data inabaki kwenye browser yako.
      </p>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={8}
        placeholder="Paste SMS hapa..."
      />
      <div className="actions">
        <button onClick={() => setSubmitted(text)}>Changanua</button>
        <button className="ghost" onClick={() => { setText(""); setSubmitted(""); }}>Futa</button>
      </div>

      <p className="muted">
        Zimetambulika: {entries.length} | Hazijatambulika: {unmatched.length}
      </p>

      <section className="cards">
        <div className="card"><span>Mapato</span><b>{money(s.income)}</b></div>
        <div className="card"><span>Matumizi</span><b>{money(s.spent)}</b></div>
        <div className="card"><span>Baki</span><b className={s.net < 0 ? "neg" : ""}>{money(s.net)}</b></div>
      </section>

      {Object.keys(s.byCategory).length > 0 && (
        <section>
          <h2>Matumizi kwa category</h2>
          {Object.entries(s.byCategory)
            .sort((a, b) => b[1] - a[1])
            .map(([cat, total]) => (
              <div className="bar-row" key={cat}>
                <span className="bar-label">{cat}</span>
                <div className="bar"><div style={{ width: `${(total / maxCat) * 100}%` }} /></div>
                <span className="bar-val">{tsh(total)}</span>
              </div>
            ))}
        </section>
      )}

      {entries.length > 0 && (
        <section>
          <h2>Miamala</h2>
          <div className="scroll">
            <table>
              <thead>
                <tr><th>Aina</th><th>Kiasi</th><th>Mhusika</th><th>Ada</th><th>Salio</th><th>Category</th></tr>
              </thead>
              <tbody>
                {entries.map((e, i) => (
                  <tr key={i}>
                    <td>{e.type}</td>
                    <td>{tsh(e.amount)}</td>
                    <td>{e.party}</td>
                    <td>{e.fee ? tsh(e.fee) : "-"}</td>
                    <td>{e.balance != null ? tsh(e.balance) : "-"}</td>
                    <td>{e.category}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {unmatched.length > 0 && (
        <section>
          <h2>SMS zisizotambulika</h2>
          <ul className="unmatched">
            {unmatched.map((l, i) => <li key={i}>{l}</li>)}
          </ul>
        </section>
      )}
    </main>
  );
}
EOF

# ---------- web/src/styles.css ----------
cat > web/src/styles.css << 'EOF'
:root {
  --bg: #f7f7f5; --fg: #1d1d1b; --muted: #6b6b66; --card: #fff;
  --line: #e4e4df; --accent: #0f7b5f; --neg: #c0392b;
}
@media (prefers-color-scheme: dark) {
  :root { --bg: #151514; --fg: #eeeeea; --muted: #9a9a94; --card: #1e1e1c; --line: #333330; --accent: #3ec9a0; --neg: #ff7a6b; }
}
* { box-sizing: border-box; }
body { margin: 0; background: var(--bg); color: var(--fg); font-family: system-ui, -apple-system, Segoe UI, sans-serif; }
.wrap { max-width: 880px; margin: 0 auto; padding: 24px 16px 64px; }
h1 { margin: 0 0 4px; }
h2 { margin: 28px 0 10px; font-size: 1.1rem; }
.muted { color: var(--muted); font-size: 0.9rem; }
textarea { width: 100%; padding: 12px; border: 1px solid var(--line); border-radius: 8px; background: var(--card); color: var(--fg); font-family: ui-monospace, Consolas, monospace; font-size: 0.85rem; }
.actions { display: flex; gap: 8px; margin: 10px 0; }
button { padding: 10px 18px; border: 0; border-radius: 8px; background: var(--accent); color: #fff; font-weight: 600; cursor: pointer; }
button.ghost { background: transparent; color: var(--fg); border: 1px solid var(--line); }
.cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 12px; margin-top: 12px; }
.card { background: var(--card); border: 1px solid var(--line); border-radius: 10px; padding: 14px; display: flex; flex-direction: column; gap: 4px; }
.card span { color: var(--muted); font-size: 0.85rem; }
.card b { font-size: 1.05rem; }
.neg { color: var(--neg); }
.bar-row { display: grid; grid-template-columns: 110px 1fr 110px; gap: 10px; align-items: center; margin: 6px 0; font-size: 0.9rem; }
.bar { background: var(--line); border-radius: 6px; height: 12px; overflow: hidden; }
.bar > div { background: var(--accent); height: 100%; }
.bar-val { text-align: right; color: var(--muted); }
.scroll { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; font-size: 0.9rem; background: var(--card); }
th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--line); white-space: nowrap; }
th { color: var(--muted); font-weight: 600; }
.unmatched { padding-left: 18px; color: var(--muted); font-size: 0.85rem; }
EOF

# ---------- .gitignore: ongeza build output ----------
grep -q "^dist/" .gitignore 2>/dev/null || printf "\ndist/\n" >> .gitignore

echo ""
echo "Tayari. Endesha:"
echo "  cd web"
echo "  npm install"
echo "  npm run dev"
