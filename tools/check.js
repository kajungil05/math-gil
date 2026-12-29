/* 수학 검산: node tools/check.js
   1) 유도 과정의 모든 줄이 처음 방정식과 같은 해를 갖는지 수를 넣어 확인한다.
   2) 연습 문제를 종류마다 5000개 만들어, 정답이 문제의 해와 같고 오답은 다른지 확인한다. */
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
    let m = /^\d+/.exec(t.slice(i)); if (m) { i += m[0].length; return +m[0]; }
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
const holds = (eq, v) => { const [l, r] = eq.split('='); return [1, -1].some(s => near(val(l, v, s), val(r, v, s))); };
const errs = []; let n = 0;
const sols = t => { const out = new Set(); t.replace(/\$/g, '').split('\\text{또는}').forEach(p => { const e = p.split('=')[1]; [1, -1].forEach(s => out.add(val(e, {}, s).toFixed(8))); }); return [...out].sort().join(' '); };

for (const u of App.units) {
  for (const l of u.lessons) {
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
console.log(`검산 통과: ${n}개`);
