/* 수학 검산: node tools/check.js
   1) 유도 과정의 모든 줄이 처음 방정식과 같은 해를 갖는지 수를 넣어 확인한다.
   2) 생성 문제를 유형과 난이도마다 1500개씩 만들어 답, 풀이의 모든 줄, 채점을 확인한다.
   3) 단계별 연습을 종류마다 5000개 만들어, 정답이 문제의 해와 같고 오답은 다른지 확인한다. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const W = path.join(__dirname, '../app/www');
const ctx = { window: {}, console, Math, Date };
const fake = () => ({ addEventListener() {}, style: {}, classList: { toggle() {} } });
Object.assign(ctx, { document: { querySelector: fake, addEventListener() {} }, matchMedia: fake, addEventListener() {}, localStorage: { getItem: () => null, setItem() {} } });
vm.createContext(ctx);
const files = [...fs.readFileSync(W + '/index.html', 'utf8').matchAll(/<script src="(units\/[^"]+)"/g)].map(m => m[1]);
vm.runInContext(fs.readFileSync(W + '/app.js', 'utf8') + ';globalThis.App=App;', ctx);
files.forEach(f => vm.runInContext(fs.readFileSync(W + '/' + f, 'utf8'), ctx));
const App = ctx.App;

/* TeX 식을 수로 계산한다. sg: ± 자리에 쓸 부호 */
function val(t, v, sg = 1) {
  t = t.replace(/\\left|\\right|\\displaystyle|\$|\\[,;! ]/g, '').replace(/\\[ABC](?=\{)/g, ''); let i = 0;
  const ws = () => { while (t[i] === ' ') i++; };
  const group = () => { ws(); if (t[i] !== '{') return atom(); i++; const r = sum(); ws(); if (t[i++] !== '}') throw Error('} ' + t); return r; };
  function atom() {
    ws(); const c = t[i];
    if (c === '(' || c === '{') { i++; const r = sum(); ws(); i++; return r; }
    let m = /^\d+(\.\d+)?/.exec(t.slice(i)); if (m) { i += m[0].length; return +m[0]; }
    if (t.startsWith('\\frac', i)) { i += 5; const a = group(); return a / group(); }
    if (t.startsWith('\\sqrt', i)) { i += 5; return Math.sqrt(group()); }
    if (/[a-z]/.test(c) && c in v) { i++; return v[c]; }
    throw Error('모르는 기호: ' + t.slice(i) + ' / ' + t);
  }
  function power() { let r = atom(); ws(); if (t[i] === '^') { i++; r = Math.pow(r, group()); } return r; }
  function prod() { let r = power(); for (;;) { ws(); if (t.startsWith('\\times', i)) { i += 6; r *= power(); } else if (i < t.length && (/[({a-z\d]/.test(t[i]) || /^\\(frac|sqrt)/.test(t.slice(i)))) r *= power(); else return r; } }
  function sum() {
    let r = 0, first = true;
    for (;;) { ws(); let s = 1, any = false;
      if (t[i] === '+') { i++; any = true; } else if (t[i] === '-') { i++; s = -1; any = true; } else if (t.startsWith('\\pm', i)) { i += 3; s = sg; any = true; }
      if (!any && !first) return r; first = false; r += s * prod(); }
  }
  const r = sum(); ws(); if (i < t.length) throw Error('남은 식: ' + t.slice(i)); return r;
}
const near = (a, b) => Math.abs(a - b) < 1e-7 * Math.max(1, Math.abs(a), Math.abs(b));
const holds = (eq, v) => eq.split(/\\;\\text\{또는\}\\;/).some(e => hold1(e, v));
const hold1 = (eq, v) => { const [l, r] = eq.split('='); return [1, -1].some(s => near(val(l, v, s), val(r, v, s))); };
const errs = [], counts = []; let n = 0;
// 중근이면 그 점에서 기울기가 0이다
const flat = (eq, x) => { const [l, r] = eq.split('='), f = y => val(l, { x: y }) - val(r, { x: y }), h = 1e-4; return Math.abs((f(x + h) - f(x - h)) / 2 / h) < 1e-6; };
const sols = t => { const out = new Set(); t.replace(/\$/g, '').split('\\text{또는}').forEach(p => { const e = p.split('=')[1]; [1, -1].forEach(s => out.add(val(e, {}, s).toFixed(8))); }); return [...out].sort().join(' '); };

for (const u of App.units) {
  // 유형별 생성 문제: 답을 처음 식에 넣어 보고, 풀이의 모든 줄도 해를 넣어 확인한다
  const M = App.math, rootsOf = a => a.k === 'rad' ? [1, -1].map(s => (a.p + s * a.q * Math.sqrt(a.r)) / a.s) : a.v.map(M.qv);
  const show = a => a.k === 'rad' ? { k: 'rad', v: [a.p, a.q, a.r, a.s].map(String) } : a.k === 'count' ? { k: 'count', v: [String(a.v)] } : { k: a.k, v: a.v.map(([n, d]) => d === 1 ? `${n}` : `${n}/${d}`) };
  for (const [id, t] of Object.entries(u.types)) { const seen = new Set();
    if (!u.lessons.some(l => l.id === t.lesson)) errs.push(`${id}: 없는 수업 ${t.lesson}`);
    for (const L of [1, 2, 3]) for (let k = 0; k < 1500; k++) { n++; let p; const bad = m => errs.push(`${id} ${L}: ${m} | ${p.tex || p.q} | ${JSON.stringify(p.ans)}`);
      try {
        p = App.make(u, id, L, k * 7919 + L); seen.add(p.tex + p.q);
        if (JSON.stringify(App.make(u, id, L, k * 7919 + L)) !== JSON.stringify(p)) bad('같은 씨앗인데 다른 문제');
        if (!App.judge(p, show(p.ans)).ok) bad('정답을 오답으로 채점');
        if (!p.hints.length || !p.sol.length) bad('힌트나 풀이 없음');
        const marks = [p.tex, p.eqn || '', ...p.sol.filter(s => !s.nc).map(s => s.x)].find(x => /undefined|NaN|\+-|--|\+0(?!\.)|(?<![\d.])1x|(?<![\d.])0x/.test(x.replace(/=-\d+\+/g, '='))); if (marks) bad('식 표기 ' + marks);
        if (p.ans.k === 'count') { const m = /^(-?\d*)x\^2([+-]\d*)x([+-]\d+)=0$/.exec(p.tex), f = x => x === '' || x === '+' ? 1 : x === '-' ? -1 : +x, D = f(m[2]) ** 2 - 4 * f(m[1]) * m[3]; if ((D > 0 ? 2 : D ? 0 : 1) !== p.ans.v) bad('개수가 틀림'); }
        else if (p.ans.k === 'num') { const v = M.qv(p.ans.v[0]); if (!p.test(v)) bad('조건에 맞지 않음'); for (let x = 1; x < 60; x++) if (p.q && !p.tex && x !== v && p.test(x)) bad('답이 또 있음 ' + x);
          if (p.roots) { if (!p.roots.some(r => near(r, v))) bad('방정식의 해가 아님'); [p.eqn, ...p.sol.filter(s => !s.nc).map(s => s.x)].forEach(e => p.roots.forEach(x => { if (!holds(e, { x })) bad('풀이 줄이 틀림 ' + e); })); } }
        else { const xs = rootsOf(p.ans); [p.tex, ...p.sol.filter(s => !s.nc).map(s => s.x)].forEach(e => { xs.forEach(x => { if (!holds(e, { x })) bad('해가 맞지 않는 줄 ' + e); }); if (holds(e, { x: xs[0] + 1.2345 }) && holds(e, { x: xs[0] + 2.71 })) bad('아무 수나 맞는 줄 ' + e); });
          if (xs.length === 1 && !flat(p.tex, xs[0])) bad('중근이 아님'); if (App.judge(p, { k: 'one', v: ['997'] }).ok) bad('오답을 정답으로 채점');
          const last = p.sol[p.sol.length - 1].x; if (last !== M.at(p.ans)) bad('풀이의 끝이 답과 다름 ' + last); }
      } catch (e) { errs.push(`${id} ${L}: ${e.message} ${p && p.tex} ${p && p.sol.map(s => s.x).join(' / ')}`); }
    }
    if (seen.size < 25) errs.push(`${id}: 문제 종류가 너무 적음 ${seen.size}`); counts.push(`${id} ${seen.size}`);
  }
  for (const c of u.check) { if (c.c.filter(x => x.ok).length !== 1) errs.push('진단 정답 ' + c.q); if (c.to && !u.lessons.some(l => l.id === c.to) || c.back && !App.hasBasic(c.back)) errs.push('진단 연결 ' + c.q); }
  for (const f of u.formulas) if (!u.lessons.some(l => l.id === f.lesson)) errs.push('공식 연결 ' + f.name);
  for (const l of u.lessons) {
    for (const b of l.blocks.filter(b => b.t === 'steps')) if (b.r) for (const e of [b.x, ...b.lines.map(q => q.x)]) { n++; b.r.forEach(x => { if (!holds(e, { x })) errs.push(`${l.id}: 해가 맞지 않는 줄 ${e}`); }); if (holds(e, { x: 1.2345 }) && holds(e, { x: 2.71 })) errs.push(`${l.id}: 아무 수나 맞는 줄 ${e}`); }
    if (l.drill && !u.types[l.drill] || l.practice && !u.practice[l.practice]) errs.push(`${l.id}: 연습 연결 오류`);
    const ps = l.blocks.filter(b => b.t === 'pair');
    if (ps.length) for (let k = 0; k < 500; k++) for (const f of ['n', 's']) {
      let a, b, c, d; do { [a, b, c] = f === 'n' ? [2, 5, 1] : [0, 0, 0].map(() => (Math.random() - .5) * 12); d = b * b - 4 * a * c; } while (Math.abs(a) < .1 || d < .01);
      const root = s => (-b + s * Math.sqrt(d)) / 2 / a;
      for (const p of ps) { n++; for (const s of [1, -1]) if (!holds(p[f], { a, b, c, x: root(s) })) errs.push(`${l.id}: 해가 맞지 않는 줄 ${p[f]}`); if (holds(p[f], { a, b, c, x: root(1) + 1.2345 }) && holds(p[f], { a, b, c, x: root(1) + 2.71 })) errs.push(`${l.id}: 아무 수나 맞는 줄 ${p[f]}`); }
    }
    for (const b of l.blocks) { if (b.back && !App.hasBasic(b.back)) errs.push(`${l.id}: 없는 복습 ${b.back}`); if (b.t === 'ask' && b.c.filter(c => c.ok).length !== 1) errs.push(`${l.id}: 정답이 하나가 아님 ${b.q}`); if (b.t === 'ask' && b.c.some(c => !c.ok && !c.no)) errs.push(`${l.id}: 틀린 이유가 없음 ${b.q}`); }
  }
  for (const [id, p] of Object.entries(u.practice)) for (let k = 0; k < 5000; k++) {
    const q = p.make(); n++;
    for (const s of q.stages) { if (s.c.filter(c => c.ok).length !== 1 || s.c.length < 3 || new Set(s.c.map(c => c.h)).size !== s.c.length) errs.push(`${id}: 보기 오류 ${q.tex}`); }
    const c = q.stages[q.stages.length - 1].c, good = c.find(x => x.ok).h, set = sols(good);
    const xs = set.split(' ').map(Number);
    if (xs.length !== 2 || !xs.every(x => holds(q.tex, { x }))) errs.push(`${id}: 정답이 틀림 ${q.tex} → ${good}`);
    c.filter(x => !x.ok).forEach(x => { if (sols(x.h) === set) errs.push(`${id}: 오답도 맞음 ${q.tex} → ${x.h}`); });
  }
}
if (errs.length) { console.error([...new Set(errs)].slice(0, 20).join('\n')); process.exit(1); }
console.log(`검산 통과: ${n}개`); if (process.argv[2]) console.log('서로 다른 문제 수: ' + counts.join(', '));
