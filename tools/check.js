/* 수학 검산: node tools/check.js [단원 이름] (-v: 읽지 못한 식 보기, 1: 서로 다른 문제 수)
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
  t = t.replace(/\\text\{ [^}]*\}|\\left|\\right|\\displaystyle|\$|\\[,;! ]/g, '').replace(/\\[ABC](?=\{)/g, '').replace(/\\\{/g, '(').replace(/\\\}/g, ')'); let i = 0;
  const ws = () => { while (t[i] === ' ') i++; };
  const group = () => { ws(); if (/\d/.test(t[i])) return +t[i++]; if (t[i] !== '{') return atom(); i++; const r = sum(); ws(); if (t[i++] !== '}') throw Error('} ' + t); return r; };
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
  // 곱셈 기호를 줄여 쓴 것은 한 덩어리로 먼저 계산한다 (6√2 ÷ 2√3 은 (6√2) ÷ (2√3))
  function lump() { let r = power(); for (;;) { ws(); if (i < t.length && (/[({a-z\d]/.test(t[i]) || /^\\(frac|sqrt)/.test(t.slice(i)))) r *= power(); else return r; } }
  const signed = () => { ws(); if (t[i] === '-') { i++; return -lump(); } return lump(); };
  function prod() { let r = lump(); for (;;) { ws(); if (t.startsWith('\\times', i)) { i += 6; r *= signed(); } else if (t.startsWith('\\div', i)) { i += 4; r /= signed(); } else return r; } }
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
const errs = [], counts = [], notes = []; let n = 0;
/* 식의 변형: 문자에 아무 양수나 넣어도 처음 식과 값이 같아야 한다 */
const sames = (base, list, bad) => { for (let k = 0; k < 3; k++) { const v = {}; 'abcdefghijklmnopqrstuvwxyz'.split('').forEach(c => v[c] = .3 + Math.random() * 3); const b = val(base, v); list.forEach(e => e.replace(/^=/, '').split('=').forEach(q => { n++; const w = val(q, v); if (!near(b, w)) bad(`값이 다름 ${base} → ${q}`); })); } };
/* 수만 있는 등식과 부등식이 참인지 본다. 문자가 있으면 넘어간다 */
const truth = (t, bad) => { if (/[a-zA-Z]/.test(t.replace(/\\[a-zA-Z]+/g, '')) || /\\(cdots|text|quad|qquad|pm|Right|Left|begin|html|mathrm|dot|le|ge)|,/.test(t) || !/[=<>]/.test(t)) return; const ps = t.split(/([=<>])/); if (!ps[0]) return; try { for (let i = 0; i + 2 < ps.length; i += 2) { const a = val(ps[i], {}), b = val(ps[i + 2], {}), o = ps[i + 1]; n++; if (o === '=' ? !near(a, b) : o === '<' ? !(a < b) : !(a > b)) bad('거짓인 식 ' + t); } } catch (e) { notes.push(t + ' : ' + e.message); } };
const inText = (h, bad) => typeof h === 'string' && [...h.replace(/\$\$/g, '$').matchAll(/\$([^$]+)\$/g)].forEach(m => truth(m[1], bad));
// 중근이면 그 점에서 기울기가 0이다
const flat = (eq, x) => { const [l, r] = eq.split('='), f = y => val(l, { x: y }) - val(r, { x: y }), h = 1e-4; return Math.abs((f(x + h) - f(x - h)) / 2 / h) < 1e-6; };
const sols = t => { const out = new Set(); t.replace(/\$/g, '').split('\\text{또는}').forEach(p => { const e = p.split('=')[1]; [1, -1].forEach(s => out.add(val(e, {}, s).toFixed(8))); }); return [...out].sort().join(' '); };

const only = process.argv.find(a => /^[a-z]+$/.test(a)), ids = new Set();
for (const u of App.units) {
  for (const t of [...Object.keys(u.types), ...Object.keys(u.practice)]) if (!App.units.some(x => x !== u && (x.types[t] || x.practice[t]))) ids.add(t); else errs.push('단원끼리 겹치는 이름 ' + t);
  if (only && only !== u.id) continue;
  // 유형별 생성 문제: 답을 처음 식에 넣어 보고, 풀이의 모든 줄도 해를 넣어 확인한다
  const M = App.math, rootsOf = a => a.k === 'rad' ? [1, -1].map(s => (a.p + s * a.q * Math.sqrt(a.r)) / a.s) : a.v.map(M.qv);
  const show = a => a.k === 'rad' ? { k: 'rad', v: [a.p, a.q, a.r, a.s].map(String) } : a.k === 'count' || a.k === 'pick' ? { k: a.k, v: [String(a.v)] } : a.k === 'cells' ? { k: 'cells', v: a.v } : { k: a.k, v: a.v.map(([n, d]) => d === 1 ? `${n}` : `${n}/${d}`) };
  for (const [id, t] of Object.entries(u.types)) { const seen = new Set();
    if (!u.lessons.some(l => l.id === t.lesson)) errs.push(`${id}: 없는 수업 ${t.lesson}`);
    for (const L of [1, 2, 3]) for (let k = 0; k < 1500; k++) { n++; let p; const bad = m => errs.push(`${id} ${L}: ${m} | ${p.tex || p.q} | ${JSON.stringify(p.ans)}`);
      try {
        p = App.make(u, id, L, k * 7919 + L); seen.add(p.tex + p.q + (p.ans.o ? [...p.ans.o].sort() : p.both ? p.ans.tex : ''));
        if (JSON.stringify(App.make(u, id, L, k * 7919 + L)) !== JSON.stringify(p)) bad('같은 씨앗인데 다른 문제');
        if (!App.judge(p, show(p.ans)).ok) bad('정답을 오답으로 채점');
        if (!p.hints.length || !p.sol.length) bad('힌트나 풀이 없음');
        const marks = [p.tex, p.eqn || '', ...p.sol.filter(s => !s.nc && s.x).map(s => s.x)].find(x => /undefined|NaN|\+-|--|\+0(?!\.)|(?<![\d.])1x|(?<![\d.])0x/.test(x.replace(/=-\d+\+/g, '='))); if (marks) bad('식 표기 ' + marks);
        p.sol.forEach(s => { if (s.x) truth(s.x, bad); inText(s.d, bad); }); p.hints.forEach(h => inText(h, bad));
        if (p.e) { const A = p.ans, end = A.k === 'cells' ? A.tex : A.k === 'num' ? M.qt(A.v[0]) : null, ls = p.sol.filter(s => !s.nc && s.x).map(s => s.x); if (ls.some(x => x[0] !== '=')) bad('= 로 시작하지 않는 줄'); if (!ls.length || !end) bad('확인할 줄이 없음'); sames(p.tex, [...ls, end], bad); if (A.k === 'cells' && !p.loose && ls[ls.length - 1] !== '=' + end) bad('풀이의 끝과 답이 다름 ' + ls[ls.length - 1] + ' / ' + end); }
        if (p.val !== undefined && !near(p.val, val(p.ans.k === 'num' ? M.qt(p.ans.v[0]) : p.ans.tex, {}))) bad('답의 값이 다름');
        if (p.both) { const [l, r] = p.ans.tex.split('='); sames(l, [r], bad); }
        if (p.at) { const v = { x: val(p.at[0], {}), y: val(p.at[1], {}) }; if (!near(val(p.tex, v), p.val)) bad('식의 값이 다름'); }
        if (p.area) sames(p.area[0], [`(${p.area[1]})(${p.ans.tex})`], bad);
        if (p.ans.k === 'cells' && !p.e && !p.sq && p.val === undefined && !p.both && !p.area) bad('답을 확인할 방법이 없음');
        if (p.sq) [1, -1].forEach(s => { if (!near(val(p.ans.tex, {}, s) ** 2, val(p.tex, {}))) bad('제곱근이 아님'); });
        if (p.ans.k === 'cells') { if (App.tools.slots(p.ans.f).length !== p.ans.v.length) bad('빈칸 수가 다름'); p.ans.v.forEach((x, i) => [1, -1].forEach(d => { const v = [...p.ans.v]; v[i] = x.includes('/') ? x.replace(/^-?\d+/, m => +m + d * 2) : String(+x + d * 7); if (!(p.sq && v[i].replace('-', '') === x) && App.judge(p, { k: 'cells', v }).ok) bad('틀린 답을 맞았다고 함 ' + v); })); if (App.judge(p, { k: 'cells', v: p.ans.v.map(() => '') }).ok) bad('빈칸을 맞았다고 함'); }
        else if (p.ans.k === 'pick') { const o = p.ans.o.map(x => x.replace(/\$/g, '')); if (new Set(o).size !== o.length || o.length < 2) bad('보기 중복 ' + o); o.forEach((_, i) => { if (!!App.judge(p, { k: 'pick', v: [String(i)] }).ok !== (i === p.ans.v)) bad('보기 채점'); });
          if (p.cmp) { const [a, b] = p.cmp.map(x => val(x, {})); o.forEach((x, i) => { const c = x.includes('<') ? a < b && !near(a, b) : x.includes('>') ? a > b && !near(a, b) : near(a, b); if (c !== (i === p.ans.v)) bad('대소가 틀림 ' + x); }); }
          if (p.irr !== undefined) o.forEach((x, i) => { const v = val(x, {}); let q = false; for (let d = 1; d < 700; d++) if (Math.abs(v * d - Math.round(v * d)) < 1e-10) q = true; if ((p.irr ? !q : q) !== (i === p.ans.v)) bad('유리수 판정이 틀림 ' + x); });
          if (p.truth !== undefined) o.forEach((x, i) => { if (near(val(x, {}), p.truth) !== (i === p.ans.v)) bad('보기의 값 ' + x); });
          if (p.eqv) for (let k = 0; k < 2; k++) { const v = { x: 1.7 + k, y: 2.3 - k, a: 1.31 + k, b: .77 }, b = val(p.tex, v); o.forEach((x, i) => { if (near(val(x, v), b) !== (i === p.ans.v) && !(p.part || []).includes(x)) bad('보기의 식 ' + x); }); }
          if (!p.cmp && p.irr === undefined && p.truth === undefined && !p.eqv) bad('보기를 확인할 방법이 없음'); }
        else if (p.ans.k === 'num' && p.e) { if (App.judge(p, { k: 'num', v: [String(M.qv(p.ans.v[0]) + 1)] }).ok) bad('틀린 답'); }
        else if (p.ans.k === 'count') { const m = /^(-?\d*)x\^2([+-]\d*)x([+-]\d+)=0$/.exec(p.tex), f = x => x === '' || x === '+' ? 1 : x === '-' ? -1 : +x, D = f(m[2]) ** 2 - 4 * f(m[1]) * m[3]; if ((D > 0 ? 2 : D ? 0 : 1) !== p.ans.v) bad('개수가 틀림'); }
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
    const say = m => errs.push(`${l.id}: ${m}`);
    for (const b of l.blocks) { if (b.t === 'steps' && b.e) sames(b.x, b.lines.map(q => q.x), say); if (b.t === 'grid') { sames(`(${b.top.join('+')})(${b.left.join('+')})`.replace(/\+-/g, '-'), [b.cells.join('+').replace(/\+-/g, '-')], say); b.cells.forEach((c, i) => sames(c, [`(${b.left[Math.floor(i / b.top.length)]})(${b.top[i % b.top.length]})`], say)); }
      [b.h, b.why, b.q, b.end, ...(Array.isArray(b.c) ? b.c : []).flatMap(c => [c.ok, c.no]), ...(b.lines || []).map(q => q.d)].forEach(h => inText(h, say)); }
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
    if (q.e) { const c = q.stages[q.stages.length - 1].c, v = { x: 1.37, y: 2.11, a: .83, b: 1.9 }, w = val(q.tex, v); c.forEach(x => { if (near(val(x.h, v), w) !== x.ok) errs.push(`${id}: 보기의 값 ${q.tex} → ${x.h}`); }); continue; }
    const c = q.stages[q.stages.length - 1].c, good = c.find(x => x.ok).h, set = sols(good);
    const xs = set.split(' ').map(Number);
    if (xs.length !== 2 || !xs.every(x => holds(q.tex, { x }))) errs.push(`${id}: 정답이 틀림 ${q.tex} → ${good}`);
    c.filter(x => !x.ok).forEach(x => { if (sols(x.h) === set) errs.push(`${id}: 오답도 맞음 ${q.tex} → ${x.h}`); });
  }
}
if (notes.length && process.argv.includes('-v')) console.log('읽지 못한 식:', [...new Set(notes)].slice(0, 40));
if (errs.length) { console.error([...new Set(errs)].slice(0, 20).join('\n')); process.exit(1); }
console.log(`검산 통과: ${n}개`); if (process.argv[2]) console.log('서로 다른 문제 수: ' + counts.join(', '));
