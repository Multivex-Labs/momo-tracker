import { useState } from 'react';
import * as parserMod from '../../src/parser.js';
import * as summaryMod from '../../src/summary.js';
import * as categoriesMod from '../../src/categories.js';

// Tunachukua functions kwa namespace ili UI isivunjike kama export ni named au default
const parseMany = parserMod.parseMany ?? parserMod.default?.parseMany;
const summarize = summaryMod.summarize ?? summaryMod.default;
const categorize = categoriesMod.categorize ?? categoriesMod.default;

const RATE = 2500; // TSh 2,500 = $1

// SMS za kubuni (muundo halisi wa M-Pesa), zinatumika kwa kitufe cha "Weka mfano"
const SAMPLE = `ABC1 Imethibitishwa mnamo 18/9/26, 6:06 PM umeweka Tsh2,000.00 kwa MTU A Salio lako ni Tsh2,339.00. Tuma au pokea pesa kutoka nchi 200.
ABC2 Imethibitishwa. Tsh500.00 imetumwa kwa VODACOM-BUNDLES tarehe 21/9/26 saa 6:44 PM. Salio lako la M-Pesa ni Tsh1,839.00.
ABC3 Imethibitishwa Tsh6,000.00 imetumwa kwa 255700000000 - MTU B Tarehe 28/9/26 saa 5:36 PM Jumla ya Ada Tsh130.00 (M-Pesa Ada Tsh130.00 + TOZO ya Serikali Tsh0.00). Salio lako ni Tsh63,609.00.
ABC4 Imethibitishwa. Tsh2,000.00 imetumwa kwa TIPS-AIRTELMONEY kwenye akaunti namba 111222333 tarehe 29/11/26 saa 1:35 PM Ada Jumla Tsh70.00 (M-Pesa Ada Tsh70.00 + TOZO ya Serikali Tsh0.00). Salio lako la M-Pesa ni Tsh24,827.00.
ABC5 Imethibitishwa. Tsh152.00 imetolewa kwenye akaunti yako ya M-Pesa tarehe 4/10/26 saa 2:10 PM kama malipo ya huduma ya M-Pesa Songesha. Salio lako jipya la M-Pesa ni Tsh2,848.00.`;

const TYPE_LABELS = {
  sent: 'Umetuma',
  received: 'Umepokea',
  withdraw: 'Umetoa',
  bill: 'Malipo',
  deposit: 'Umeweka',
};

// USD kwanza, kisha TSh
function money(tsh) {
  const n = Number(tsh) || 0;
  const usd = (n / RATE).toFixed(2);
  return `$${usd} / TSh ${Math.round(n).toLocaleString('en-US')}`;
}

function tsh(n) {
  return n == null ? '-' : `TSh ${Math.round(n).toLocaleString('en-US')}`;
}

function analyze(text) {
  const raw = parseMany(text);
  const list = Array.isArray(raw) ? raw : raw?.entries ?? [];
  const unrecognized = Array.isArray(raw) ? [] : raw?.unrecognized ?? [];
  const entries = list.map((e) => ({
    ...e,
    category: e.category ?? (categorize ? categorize(e) : 'Nyingine'),
  }));
  const summary = summarize(entries);

  // byCategory inaweza kuwa object {cat: number} au array; tunaisawazisha
  const bc = summary?.byCategory ?? {};
  const pairs = Array.isArray(bc)
    ? bc.map((x) => [x.category ?? x.name, x.total ?? x.amount ?? 0])
    : Object.entries(bc).map(([k, v]) => [
        k,
        typeof v === 'number' ? v : v?.total ?? v?.amount ?? 0,
      ]);
  const byCategory = pairs.filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);

  return { entries, unrecognized, summary, byCategory };
}

export default function App() {
  const [text, setText] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('Zote');

  function run(value = text) {
    try {
      setError('');
      setFilter('Zote');
      setResult(analyze(value));
    } catch (e) {
      setResult(null);
      setError(`Kuna tatizo kwenye kuchanganua: ${e.message}`);
    }
  }

  function loadSample() {
    setText(SAMPLE);
    run(SAMPLE);
  }

  function clearAll() {
    setText('');
    setResult(null);
    setError('');
  }

  const categories = result ? ['Zote', ...new Set(result.entries.map((e) => e.category))] : [];
  const rows = result
    ? result.entries.filter((e) => filter === 'Zote' || e.category === filter)
    : [];
  const maxCat = result?.byCategory[0]?.[1] || 1;

  return (
    <main className="wrap">
      <header>
        <h1>Momo Tracker</h1>
        <p className="sub">
          Bandika SMS za Mobile Money (M-Pesa, Tigo Pesa, Airtel Money), upate muhtasari wa matumizi.
          Kila kitu kinafanyika kwenye browser yako, hakuna data inayotumwa popote.
        </p>
      </header>

      <section className="card">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Bandika SMS hapa, moja kwa kila mstari..."
          rows={8}
        />
        <div className="actions">
          <button className="primary" onClick={() => run()} disabled={!text.trim()}>
            Changanua
          </button>
          <button onClick={loadSample}>Weka mfano</button>
          <button onClick={clearAll}>Futa</button>
        </div>
        {error && <p className="error">{error}</p>}
      </section>

      {result && (
        <>
          <section className="stats">
            <div className="stat">
              <span>Mapato</span>
              <strong className="pos">{money(result.summary?.income)}</strong>
            </div>
            <div className="stat">
              <span>Matumizi</span>
              <strong className="neg">{money(result.summary?.spent)}</strong>
            </div>
            <div className="stat">
              <span>Net</span>
              <strong>{money(result.summary?.net)}</strong>
            </div>
            <div className="stat">
              <span>SMS zilizotambuliwa</span>
              <strong>{result.entries.length}</strong>
            </div>
          </section>

          {result.byCategory.length > 0 && (
            <section className="card">
              <h2>Kwa category</h2>
              {result.byCategory.map(([cat, val]) => (
                <div className="bar-row" key={cat}>
                  <span className="bar-label">{cat}</span>
                  <div className="bar-track">
                    <div className="bar-fill" style={{ width: `${(val / maxCat) * 100}%` }} />
                  </div>
                  <span className="bar-val">{money(val)}</span>
                </div>
              ))}
            </section>
          )}

          <section className="card">
            <h2>Miamala</h2>
            <div className="chips">
              {categories.map((c) => (
                <button
                  key={c}
                  className={c === filter ? 'chip active' : 'chip'}
                  onClick={() => setFilter(c)}
                >
                  {c}
                </button>
              ))}
            </div>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Tarehe</th>
                    <th>Aina</th>
                    <th>Mhusika</th>
                    <th>Category</th>
                    <th className="num">Kiasi</th>
                    <th className="num">Ada</th>
                    <th className="num">Salio</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((e, i) => (
                    <tr key={i}>
                      <td>{e.date ?? '-'}</td>
                      <td>{TYPE_LABELS[e.type] ?? e.type}</td>
                      <td>{e.party || '-'}</td>
                      <td>
                        <span className="tag">{e.category}</span>
                      </td>
                      <td className="num">{money(e.amount)}</td>
                      <td className="num">{e.fee ? money(e.fee) : '-'}</td>
                      <td className="num">{tsh(e.balance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {result.unrecognized.length > 0 && (
            <section className="card warn">
              <h2>SMS zisizotambulika ({result.unrecognized.length})</h2>
              <p className="sub">Hizi hazijaingia kwenye hesabu. Ongeza pattern kwenye parser.js.</p>
              <ul>
                {result.unrecognized.map((u, i) => (
                  <li key={i}>{typeof u === 'string' ? u : u.raw ?? JSON.stringify(u)}</li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      <footer>Kiwango cha kubadilisha: $1 = TSh {RATE.toLocaleString('en-US')}</footer>
    </main>
  );
}
