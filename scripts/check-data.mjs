// Checks every level's lesson data: required parts, quiz options unique and containing the answer.
// Run: node scripts/check-data.mjs
const { parseTB, checkTB, lintEnglish } = await import('../src/lib/teach.js');
const levels = ['beginner', 'elementary', 'pre-intermediate', 'intermediate', 'upper-intermediate', 'advanced'];
let problems = 0;
const bad = (where, msg) => { problems++; console.log(`✗ ${where}: ${msg}`); };
const checkQ = (where, list, min) => {
  if (!Array.isArray(list) || list.length < min) return bad(where, `needs at least ${min} questions`);
  list.forEach((s) => {
    const [q, ...opts] = s.split('|');
    if (opts.length < 2) bad(where, `too few options: ${s}`);
    if (new Set(opts).size !== opts.length) bad(where, `duplicate option: ${s}`);
    if (!q.trim()) bad(where, `empty question: ${s}`);
  });
};
function checkTeach(at, t) {
  if (!t.tbls?.length) bad(at, 'needs tables (tbls)');
  t.tbls?.forEach((tb) => {
    const cols = tb.r.map((r) => r.split('|').length);
    if (tb.r.length < 2 || new Set(cols).size !== 1) bad(at, `table "${tb.t}" needs a header and rows with the same number of cells`);
  });
  if (!t.uz?.length) bad(at, 'needs Uzbek comparison (uz)');
  if (!t.traps || t.traps.length < 3 || t.traps.some((x) => x.split('|').length !== 3)) bad(at, 'needs 3+ traps "uz|wrong|right"');
  if (t.mx?.length !== 5 || t.mx.some((x) => x.split('|').length < 2)) bad(at, 'needs exactly 5 mistakes "wrong|right|why"');
  if (t.tr?.length !== 12 || t.tr.some((x) => x.split('|').length !== 2)) bad(at, 'needs exactly 12 translations "uz|en"');
  if (!t.ta?.t || t.ta.q?.length !== 10) bad(at, 'Text A needs a title and exactly 10 questions');
  const pos = new Set();
  t.ta?.q?.forEach((q) => {
    const p = q.split('|');
    if (p.length !== 7) return bad(at, `Text A item needs 7 parts: ${q}`);
    if (!p[0].includes('___')) bad(at, `Text A item has no gap: ${q}`);
    if (!/^[0-3]$/.test(p[5])) bad(at, `Text A answer index must be 0–3: ${q}`);
    if (new Set(p.slice(1, 5)).size !== 4) bad(at, `Text A duplicate option: ${q}`);
    pos.add(p[5]);
  });
  if (pos.size < 3) bad(at, 'Text A: vary the position of the right answer');
  const fixes = (t.tb || '').match(/\{[^|}]*\|[^}]*\}/g) || [];
  if (fixes.length !== 8) bad(at, `Text B needs exactly 8 {wrong|right} mistakes (has ${fixes.length})`);
  const words = (t.tb || '').replace(/\{([^|}]*)\|[^}]*\}/g, '$1').split(/\s+/).filter(Boolean).length;
  if (words < 70 || words > 150) bad(at, `Text B should be about 100 words (has ${words})`);
  if (!t.bonus?.task || !(t.bonus.req?.length >= 2)) bad(at, 'bonus needs task and 2+ required structures');
  // the automatic Text B marker must give 8/8 for the corrected text and 0/8 for the original
  if (fixes.length === 8) {
    const p = parseTB(t.tb);
    const good = checkTB(t.tb, p.rightText);
    const none = checkTB(t.tb, p.wrongText);
    if (good.score !== 8 || good.changed.length || good.added.length) bad(at, `Text B marker gives ${good.score}/8 for the corrected text`);
    if (none.score !== 0) bad(at, `Text B marker gives ${none.score}/8 for the original text (a fix is not a real change?)`);
  }
  // model translations must not trigger the "usual mistakes" warnings
  t.tr?.forEach((x) => { const en = x.split('|')[1] || ''; const l = lintEnglish(en); if (l.length) bad(at, `model answer triggers a warning: ${en} → ${l[0]}`); });
}

for (const id of levels) {
  const lv = (await import(`../src/data/${id}.js`)).default;
  if (!lv.files.every((f) => f.l)) { bad(id, 'a File has no lessons (l)'); continue; }
  let n = 0;
  lv.files.forEach((f, i) => f.l.forEach((l, k) => {
    n++;
    const at = `${id} ${i + 1}${'ABC'[k]}`;
    const g = Array.isArray(l.g) ? l.g : [l.g];
    if (!l.t) bad(at, 'no title');
    g.forEach((x) => { if (!x?.h || !x.r?.length || !x.e?.length) bad(at, 'grammar needs h, r and e'); });
    checkQ(`${at} exercise`, l.q, 5);
    if (!l.vt || !l.v || l.v.length < 5) bad(at, 'vocabulary needs vt and 5+ words');
    l.v?.forEach((v) => { if (v.split('|').length < 2) bad(at, `bad word: ${v}`); });
    if (!l.rd?.t || !l.rd?.x) bad(at, 'reading needs t and x'); else checkQ(`${at} reading`, l.rd.q, 3);
    if (!l.ls?.x?.length) bad(at, 'listening needs x'); else checkQ(`${at} listening`, l.ls.q, 3);
    if (!l.s?.length) bad(at, 'no speaking prompts');
    if (!l.w) bad(at, 'no writing task');
  }));
  // teacher-style content (src/data/teach/<level>.js), keyed by lesson code
  const teach = (await import(`../src/data/teach/${id}.js`)).default;
  const codes = new Set(lv.files.flatMap((f, i) => f.l.map((_, k) => `${i + 1}${'ABC'[k]}`)));
  Object.keys(teach).forEach((c) => { if (!codes.has(c)) bad(`${id} teach`, `no lesson ${c}`); });
  Object.entries(teach).forEach(([c, t]) => checkTeach(`${id} ${c}`, t));
  console.log(`✓ ${id}: ${lv.files.length} Files, ${n} lessons · teacher content ${Object.keys(teach).length}/${n}`);
}
const prac = (await import('../src/data/practical.js')).default;
Object.entries(prac).forEach(([k, arr]) => arr.forEach((p, i) => checkQ(`practical ${k} ${i + 1}`, p.q, 4)));
console.log(problems ? `\n${problems} problem(s)` : '\nAll data OK');
process.exit(problems ? 1 : 0);
