/* 문제 생성기가 함께 쓰는 도구. 근호가 있는 수는 {n, d, r} = n√r / d 로 다룬다.
   빈칸 답: {k:'cells', f:틀, v:정답 글자들, tex:답 식}. 틀의 칸은 {s:1 부호까지, d:'1' 비우면 1, fr:1 분수 가능} */
(function () {
  const { rnd, pick, sgn, josa } = App.tools;
  const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
  const nz = (a, b) => { let n; do n = rnd(a, b); while (!n); return n; };
  const rad = n => { let o = 1; for (let i = 2; i * i <= n; i++) while (n % (i * i) === 0) { n /= i * i; o *= i; } return [o, n]; };
  const sq = n => { const r = Math.round(Math.sqrt(n)); return n >= 0 && r * r === n; };
  const Q = (n, d = 1) => { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d) || 1; return [n / g, d / g]; };
  const qv = ([n, d]) => n / d, qt = ([n, d]) => d === 1 ? `${n}` : `${n < 0 ? '-' : ''}\\frac{${Math.abs(n)}}{${d}}`;
  /* n√r 를 간단히 하지 않고 그대로 쓴다 */
  const rs = (n, r) => r === 1 ? `${n}` : `${n === 1 ? '' : n === -1 ? '-' : n}\\sqrt{${r}}`;
  const mono = (n, d, r) => { const [o, i] = rad(r), [N, D] = Q(n * o, d); return { n: N, d: D, r: i }; };
  const mt = m => m.d === 1 ? rs(m.n, m.r) : `${m.n < 0 ? '-' : ''}\\frac{${rs(Math.abs(m.n), m.r)}}{${m.d}}`;
  const par = n => n < 0 ? `(${n})` : `${n}`;
  const parT = t => t.startsWith('-') ? `(${t})` : t;
  /* 항 목록을 식으로: [[계수, 글자]] */
  const P = ts => { const s = ts.filter(([c]) => c).map(([c, m], i) => { const a = Math.abs(c); return (c < 0 ? '-' : i ? '+' : '') + (a === 1 && m ? '' : a) + m; }).join(''); return s || '0'; };
  /* 근호 있는 항들의 합 [[계수, 근호 안]] */
  const S = ts => { const s = ts.filter(([c]) => c).map(([c, r], i) => (c < 0 ? '-' : i ? '+' : '') + rs(Math.abs(c), r)).join(''); return s || '0'; };
  /* 같은 근호끼리 모으기 */
  const collect = ts => { const m = new Map(); ts.forEach(([c, r]) => { const [o, i] = rad(r); m.set(i, (m.get(i) || 0) + c * o); }); return [...m].map(([r, c]) => [c, r]).filter(([c]) => c); }; // 처음 나온 차례대로
  const TIDY = '값은 맞아요. 근호 안에 제곱수가 남아 있으니 밖으로 더 꺼내 보세요.', CUT = '값은 맞아요. 분자와 분모를 더 약분할 수 있어요.', FLIP = '크기는 맞아요. 부호를 다시 확인해 보세요.';
  const near = (a, b) => Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(a));
  const num = (n, d = 1, unit = '', label = '') => ({ ans: { k: 'num', v: [Q(n, d)], unit, label } });
  /* n√r/d 를 묻는 답 */
  function aMono(m, unit = '') {
    if (m.r === 1) return num(m.n, m.d, unit);
    const u = unit ? [`\\text{ ${unit}}`] : [], v = m.n * Math.sqrt(m.r) / m.d;
    const test = (n, r, d) => { if (r < 0 || !d) return false; const x = n * Math.sqrt(r) / d; if (near(-x, v)) return { m: FLIP }; if (!near(x, v)) return false; if (rad(r)[0] > 1) return { m: TIDY }; if (gcd(n, d) > 1 || d < 0) return { m: CUT }; return true; };
    const tex = mt(m) + (unit ? `\\text{ ${unit}}` : '');
    return m.d === 1 ? { ans: { k: 'cells', f: [{ d: '1' }, '\\surd', {}, ...u], v: [m.n, m.r].map(String), tex }, check: ([n, r]) => test(n, r, 1) }
      : { ans: { k: 'cells', f: [{ over: [{ d: '1' }, '\\surd', {}], under: [{}] }, ...u], v: [m.n, m.r, m.d].map(String), tex }, check: ([n, r, d]) => test(n, r, d) };
  }
  /* 두 항의 합 (a√p + b√q)/s 를 묻는 답. 순서를 바꿔 써도 맞는다 */
  function aSum(ts, s = 1, unit = '') {
    if (ts.length === 1) return aMono(mono(ts[0][0], s, ts[0][1]), unit);
    const g = ts.reduce((x, [c]) => gcd(x, c), s); ts = ts.map(([c, r]) => [c / g, r]); s /= g; const plain = ts[0][1] === 1 ? 1 : ts[1][1] === 1 ? 2 : 0;
    const top = plain === 1 ? [{}, { s: 1 }, '\\surd', {}] : plain ? [{ d: '1' }, '\\surd', {}, { s: 1 }] : [{ d: '1' }, '\\surd', {}, { s: 1 }, '\\surd', {}], key = (x, d) => collect(x).map(([c, r]) => qt(Q(c, d)) + 'r' + r).sort().join();
    const check = vs => { const d = s === 1 ? 1 : vs[vs.length - 1], t = plain === 1 ? [[vs[0], 1], [vs[1], vs[2]]] : plain ? [[vs[0], vs[1]], [vs[2], 1]] : [[vs[0], vs[1]], [vs[2], vs[3]]]; if (!d || t.some(x => x[1] < 0)) return false; if (key(t, d) !== key(ts, s)) return key(t.map(([c, r]) => [-c, r]), d) === key(ts, s) ? { m: FLIP } : false;
      if (t.some(x => rad(x[1] || 1)[0] > 1)) return { m: TIDY }; if (d < 0 || t.reduce((x, [c]) => gcd(x, c), d) > 1) return { m: CUT }; return true; };
    const v = (plain === 1 ? [ts[0][0], ...ts[1]] : plain ? [...ts[0], ts[1][0]] : [...ts[0], ...ts[1]]).concat(s === 1 ? [] : [s]).map(String), body = S(ts);
    return { ans: { k: 'cells', f: [...(s === 1 ? top : [{ over: top, under: [{}] }]), ...(unit ? [`\\text{ ${unit}}`] : [])], v, tex: (s === 1 ? (unit ? `(${body})` : body) : `\\frac{${body}}{${s}}`) + (unit ? `\\text{ ${unit}}` : '') }, check };
  }
  /* 계수를 채우는 답 [[계수, 글자]]: 첫 항 말고는 부호까지 쓴다 */
  function aPoly(ts) { return { ans: { k: 'cells', f: ts.flatMap(([, m], i) => [i ? { s: 1 } : { d: '1' }, ...(m ? [m] : [])]), v: ts.map(([c]) => `${c}`), tex: P(ts) }, check: vs => vs.every((x, i) => x === ts[i][0]) || (vs.every((x, i) => Math.abs(x) === Math.abs(ts[i][0])) ? { m: '수는 모두 맞아요. 부호를 하나씩 다시 확인해 보세요.' } : false) }; }
  /* 고르는 답. right 는 정답, wrong 은 오답들 */
  function aPick(right, wrong, miss) { const o = App.tools.shuffle([right, ...new Set(wrong.filter(w => w !== right))]); return { ans: { k: 'pick', o, v: o.indexOf(right) }, miss }; }
  App.math = { Q, qv, qt, rad, gcd };
  App.kit = { rnd, pick, sgn, J: josa, gcd, nz, rad, sq, Q, qv, qt, rs, mono, mt, par, parT, P, S, collect, num, aMono, aSum, aPoly, aPick, near };
})();
