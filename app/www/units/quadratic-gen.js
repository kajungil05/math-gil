/* 이차방정식 문제 생성기. 유형마다 gen(난이도 1~3)이 문제, 답, 힌트, 줄마다 설명이 달린 풀이를 만든다.
   풀이 줄: {d: 설명, x: 식, nc: 1이면 해를 넣어 보는 검산에서 뺌}. 모든 유형은 tools/check.js 가 검산한다. */
(function () {
  const { rnd, pick, sgn, poly, josa: J } = App.tools;
  const nz = (a, b) => { let n; do n = rnd(a, b); while (!n); return n; };
  const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
  const OR = '\\;\\text{또는}\\;', par = n => n < 0 ? `(${n})` : `${n}`;
  const Q = (n, d = 1) => { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d) || 1; return [n / g, d / g]; };
  const qt = ([n, d]) => d === 1 ? `${n}` : `${n < 0 ? '-' : ''}\\frac{${Math.abs(n)}}{${d}}`;
  const qv = ([n, d]) => n / d;
  const rad = n => { let o = 1; for (let i = 2; i * i <= n; i++) while (n % (i * i) === 0) { n /= i * i; o *= i; } return [o, n]; };
  const sq = n => { const r = Math.round(Math.sqrt(n)); return n >= 0 && r * r === n; };
  const rs = (q, r) => `${q === 1 ? '' : q}\\sqrt{${r}}`;
  const rt = (p, q, r, s) => { const t = `${p || ''}\\pm${rs(q, r)}`; return s === 1 ? t : !p ? `\\pm\\frac{${rs(q, r)}}{${s}}` : `\\frac{${t}}{${s}}`; };

  /* 답 */
  const two = (u, v) => qv(u) === qv(v) ? { k: 'one', v: [u] } : { k: 'two', v: [u, v].sort((x, y) => qv(x) - qv(y)) };
  function surd(p, D, s) { // (p±√D)/s
    const [o, i] = rad(D); if (i === 1) return two(Q(p + o, s), Q(p - o, s));
    if (s < 0) { p = -p; s = -s; } const g = gcd(gcd(p, o), s); return { k: 'rad', p: p / g, q: o / g, r: i, s: s / g };
  }
  const at = a => a.k === 'rad' ? 'x=' + rt(a.p, a.q, a.r, a.s) : a.v.map(v => 'x=' + qt(v)).join(OR);
  const num = (n, unit = '', label = '') => ({ k: 'num', v: [Q(n)], unit, label });

  /* 풀이 만들기 */
  function head(a, b, c) { // 공약수로 나누고 x² 앞을 양수로
    const g = gcd(gcd(a, b), c) * (a < 0 ? -1 : 1); const s = [];
    if (g !== 1) { a /= g; b /= g; c /= g; s.push({ d: g === -1 ? '양변에 $-1$을 곱해 $x^2$의 계수를 양수로 바꿔요.' : `양변을 $${g}$${J(g, '으로', '로')} 나누면 수가 간단해져요.`, x: poly(a, b, c) + '=0' }); }
    return [a, b, c, s];
  }
  const term = ([n, d]) => `${d === 1 ? '' : d}x${n ? sgn(-n) : ''}`; // (dx-n)
  function byFactor(A, B, C) {
    const [a, b, c, s] = head(A, B, C), r = Math.round(Math.sqrt(b * b - 4 * a * c)), u = Q(-b - r, 2 * a), v = Q(-b + r, 2 * a), ans = two(u, v);
    if (ans.k === 'one') {
      const f = `(${term(u)})^2`;
      s.push({ d: `$${poly(a, b, c)}$은 완전제곱식이에요. $x$의 계수가 두 수의 곱의 2배인지 확인해요.`, x: `${f}=0` }, { d: '제곱해서 0이 되는 수는 0뿐이에요.', x: `${term(u)}=0` }, { d: '두 해가 겹친 중근이에요.', x: at(ans) });
      return { ans, sol: s };
    }
    let f, d;
    if (!c) { f = `x(${term(u[0] ? u : v)})`; d = '두 항에 모두 $x$가 있으니 $x$로 묶어요.'; }
    else {
      f = `(${term(u)})(${term(v)})`;
      if (!b) d = `제곱에서 제곱을 뺀 모양이에요. $A^2-B^2=(A+B)(A-B)$를 써요.`;
      else if (a === 1) d = `곱해서 $${c}$, 더해서 $${b}$인 두 수는 $${-u[0]}$, $${-v[0]}$${J(v[0], '이에요', '예요')}.`;
      else d = `$x^2$의 계수 $${a}$는 $${u[1]}\\times${v[1]}$, 상수항은 $${par(-u[0])}\\times${par(-v[0])}$${J(v[0], '으로', '로')} 나눠요. 엇갈려 곱해 더하면 $${u[1]}\\times${par(-v[0])}+${v[1]}\\times${par(-u[0])}=${b}$로 맞아요.`;
    }
    s.push({ d, x: `${f}=0` }, { d: '곱이 0이면 둘 가운데 적어도 하나는 0이에요.', x: (!c ? ['x', term(u[0] ? u : v)] : [term(u), term(v)]).map(t => `${t}=0`).join(OR) }, { d: '하나씩 풀어요.', x: at(ans) });
    return { ans, sol: s };
  }
  function byFormula(A, B, C) {
    const [a, b, c, s] = head(A, B, C), D = b * b - 4 * a * c, [o, i] = rad(D), ans = surd(-b, D, 2 * a), F = (t, u) => `x=\\frac{${t}}{${u}}`;
    s.push({ d: '부호까지 묶어서 $a$, $b$, $c$를 찾아요.', x: `a=${a},\\;b=${b},\\;c=${c}`, nc: 1 },
      { d: '근의 공식에 대입해요. 음수는 괄호로 싸요.', x: F(`-${par(b)}\\pm\\sqrt{${par(b)}^2-4\\times${a}\\times${par(c)}}`, `2\\times${a}`) },
      { d: `근호 안은 $${b * b}${c < 0 ? '+' : '-'}${Math.abs(4 * a * c)}=${D}$${J(D, '이에요', '예요')}.`, x: F(`${-b}\\pm\\sqrt{${D}}`, 2 * a) });
    if (ans.k !== 'rad') { s.push({ d: `$\\sqrt{${D}}=${o}$${J(o, '이라서', '라서')} 근호가 사라져요.`, x: F(`${-b}\\pm${o}`, 2 * a) }, { d: '더한 것과 뺀 것을 따로 계산해요.', x: at(ans) }); }
    else {
      if (o > 1) s.push({ d: `$${D}=${o}^2\\times${i}$이므로 $\\sqrt{${D}}=${o}\\sqrt{${i}}$${J(i, '이에요', '예요')}.`, x: F(`${-b}\\pm${rs(o, i)}`, 2 * a) });
      const g = 2 * a / ans.s; if (g > 1) s.push({ d: `분자의 두 항과 분모를 모두 $${g}$${J(g, '으로', '로')} 나눠요.`, x: at(ans) });
    }
    return { ans, sol: s };
  }
  function byRoot(a, h, k) { // a(x-h)²=k
    const s = [], K = Q(k, a); if (a > 1) s.push({ d: `먼저 양변을 $${a}$${J(a, '으로', '로')} 나눠 제곱만 남겨요.`, x: `(x${sgn(-h)})^2=${qt(K)}` });
    const [o, i] = rad(K[0]); const w = i === 1 ? `${o}` : rs(o, i);
    s.push({ d: '제곱근은 양수와 음수, 두 개예요.', x: `x${sgn(-h)}=\\pm${i === 1 ? o : `\\sqrt{${K[0]}}`}` });
    if (i > 1 && o > 1) s.push({ d: `$${K[0]}=${o}^2\\times${i}$이므로 근호를 간단히 해요.`, x: `x${sgn(-h)}=\\pm${w}` });
    if (i === 1) s.push({ d: `$${sgn(-h)}$${J(h, '을', '를')} 이항해요.`, x: `x=${h}\\pm${w}` });
    const ans = surd(h, K[0], 1); s.push({ d: i === 1 ? '더한 것과 뺀 것을 따로 계산해요.' : `$${sgn(-h)}$${J(h, '을', '를')} 이항하면 끝이에요.`, x: at(ans) });
    return { ans, sol: s };
  }
  function bySquare(p, q) { // x²+2px+q=0
    const T = p * p - q, ans = surd(-p, T, 1), [o, i] = rad(T);
    const s = [{ d: '상수항을 우변으로 이항해요.', x: `x^2${sgn(2 * p)}x=${-q}` }, { d: `$${2 * p}$의 반은 $${p}$, 제곱하면 $${p * p}$${J(p * p, '이에요', '예요')}. 양변에 더해요.`, x: `x^2${sgn(2 * p)}x+${p * p}=${-q}+${p * p}` }, { d: '좌변을 완전제곱식으로 써요.', x: `(x${sgn(p)})^2=${T}` }, { d: '제곱근을 구해요.', x: `x${sgn(p)}=\\pm${i === 1 ? o : `\\sqrt{${T}}`}` }];
    if (i > 1 && o > 1) s.push({ d: `$\\sqrt{${T}}=${o}\\sqrt{${i}}$${J(i, '이에요', '예요')}.`, x: `x${sgn(p)}=\\pm${rs(o, i)}` });
    s.push({ d: `$${sgn(p)}$${J(p, '을', '를')} 이항해요.`, x: at(ans) }); return { ans, sol: s };
  }
  const eq = (a, b, c) => poly(a, b, c) + '=0';
  const rational = (a, b, c) => sq(b * b - 4 * a * c);

  const T = {
    plug: { name: '해를 대입해 모르는 수 찾기', ch: '뜻 알기', lesson: 'what', gen(L) {
      const r = nz(-3 - L, 3 + L), o = nz(-6, 6), b = -(r + o), c = r * o; // k 자리는 b
      return { q: `$x=${r}$${J(r, '이', '가')} 이 이차방정식의 해일 때, $k$의 값을 구하세요.`, tex: `x^2+kx${sgn(c)}=0`, ans: num(b, '', 'k='), test: k => r * r + k * r + c === 0,
        hints: ['해는 등식을 참으로 만드는 수예요. $x$ 자리에 대입해 보세요.', `$${par(r)}^2+${par(r)}k${sgn(c)}=0$이 돼요.`],
        sol: [{ d: `$x$ 자리에 $${r}$${J(r, '을', '를')} 대입해요.`, x: `${par(r)}^2+k\\times${par(r)}${sgn(c)}=0`, nc: 1 }, { d: '수끼리 모아 정리해요.', x: `${r === 1 ? '' : r === -1 ? '-' : r}k=${-(r * r + c)}`, nc: 1 }, { d: `양변을 $${r}$${J(r, '으로', '로')} 나눠요.`, x: `k=${b}`, nc: 1 }] };
    } },
    common: { name: '공통인수로 묶기', ch: '인수분해', lesson: 'cross', gen(L) {
      const a = L === 1 ? rnd(1, 2) : rnd(2, 6), b = L === 1 ? a * nz(-6, 6) : nz(-12, 12); const o = byFactor(a, b, 0), side = L > 1 && rnd(0, 1);
      return { tex: side ? `${a}x^2=${-b === 1 ? '' : -b === -1 ? '-' : -b}x` : eq(a, b, 0), ...o, sol: [...(side ? [{ d: '모두 좌변으로 이항해요. $x$로 나누면 $x=0$을 잃어버려요.', x: eq(a, b, 0) }] : []), ...o.sol], hints: ['두 항에 모두 들어 있는 것이 있나요?', '$x$로 묶으면 (곱셈 모양) = 0이 돼요. $x=0$도 잊지 마세요.'] };
    } },
    factor: { name: '인수분해 (x²의 계수가 1)', ch: '인수분해', lesson: 'pairs', gen(L) {
      const M = [5, 8, 12][L - 1]; let p, q; do { p = nz(-M, M); q = nz(-M, M); } while (p === q || p + q === 0); const b = -(p + q), c = p * q, o = byFactor(1, b, c);
      return { tex: eq(1, b, c), ...o, hints: [`곱해서 $${c}$${J(c, '이', '가')} 되는 두 수의 짝을 적어 보세요.`, c > 0 ? `곱이 양수라 두 수의 부호가 같아요. 합이 $${b}$니까 둘 다 ${b > 0 ? '양수' : '음수'}예요.` : `곱이 음수라 두 수의 부호가 달라요. 합이 $${b}$니까 절댓값이 큰 쪽이 ${b > 0 ? '양수' : '음수'}예요.`] };
    } },
    factor2: { name: '인수분해 (x²의 계수가 1이 아님)', ch: '인수분해', lesson: 'cross', gen(L) {
      let a, b, c, p, q, r, s; do { p = L === 1 ? 1 : rnd(1, 3); q = rnd(2, L + 2); r = nz(-3 - L, 3 + L); s = nz(-3 - L, 3 + L); a = p * q; b = p * s + q * r; c = r * s; } while (!b || gcd(p, r) > 1 || gcd(q, s) > 1 || p * s === q * r);
      return { tex: eq(a, b, c), ...byFactor(a, b, c), hints: [`$${a}$${J(a, '을', '를')} 두 수의 곱으로, $${c}$${J(c, '을', '를')} 두 수의 곱으로 나눠 보세요.`, `엇갈려 곱해서 더한 값이 $${b}$${J(b, '이', '가')} 되는 자리를 찾아요.`] };
    } },
    diff: { name: '제곱의 차', ch: '인수분해', lesson: 'cross', gen(L) {
      const d = L === 1 ? 1 : rnd(2, L + 2); let n; do n = rnd(1, 6 + L); while (gcd(n, d) > 1);
      return { tex: eq(d * d, 0, -n * n), ...byFactor(d * d, 0, -n * n), hints: [`$${d * d}x^2$과 $${n * n}$${J(n * n, '은', '는')} 각각 무엇의 제곱일까요?`.replace('$1x', '$x'), '$A^2-B^2=(A+B)(A-B)$예요.'] };
    } },
    double: { name: '중근', ch: '인수분해', lesson: 'double', gen(L) {
      const d = L === 1 ? 1 : rnd(1, L + 1); let n; do n = nz(-7, 7); while (gcd(n, d) > 1); const m = L === 3 ? rnd(1, 3) : 1;
      return { tex: eq(m * d * d, -2 * m * d * n, m * n * n), ...byFactor(m * d * d, -2 * m * d * n, m * n * n), hints: ['맨 앞과 맨 뒤가 어떤 수의 제곱인지 보세요.', '$A^2\\pm2AB+B^2=(A\\pm B)^2$ 모양이에요.'] };
    } },
    doubleK: { name: '중근이 될 조건', ch: '인수분해', lesson: 'double', gen(L) {
      const p = L === 1 ? rnd(2, 7) * pick([1, -1]) : nz(-10, 10);
      if (L < 3) return { q: '이 이차방정식이 중근을 가질 때, $k$의 값을 구하세요.', tex: `x^2${2 * p < 0 ? '' : '+'}${2 * p}x+k=0`, ans: num(p * p, '', 'k='), test: k => 4 * p * p - 4 * k === 0, hints: ['중근이면 좌변이 완전제곱식이에요.', `$x$의 계수 $${2 * p}$의 반을 제곱해 보세요.`],
        sol: [{ d: `중근이 되려면 좌변이 완전제곱식이어야 해요. $${2 * p}$의 반은 $${p}$${J(p, '이에요', '예요')}.`, x: `x^2${sgn(2 * p)}x+${par(p)}^2=(x${sgn(p)})^2`, nc: 1 }, { d: '반을 제곱한 수가 상수항이에요.', x: `k=${par(p)}^2=${p * p}`, nc: 1 }] };
      const c = rnd(2, 9); return { q: '이 이차방정식이 중근을 가질 때, <b>양수</b> $k$의 값을 구하세요.', tex: `x^2+kx+${c * c}=0`, ans: num(2 * c, '', 'k='), test: k => k > 0 && k * k - 4 * c * c === 0, hints: [`$${c * c}$${J(c * c, '은', '는')} 무엇의 제곱일까요?`, '$b^2-4ac=0$일 때 중근이에요.'],
        sol: [{ d: '중근은 $b^2-4ac=0$일 때 생겨요.', x: `k^2-4\\times1\\times${c * c}=0`, nc: 1 }, { d: '정리해요.', x: `k^2=${4 * c * c}`, nc: 1 }, { d: `$k=\\pm${2 * c}$ 가운데 양수를 골라요.`, x: `k=${2 * c}`, nc: 1 }] };
    } },
    other: { name: '한 근을 알 때 다른 근', ch: '인수분해', lesson: 'given', gen(L) {
      let r, o; do { r = nz(-3 - L, 3 + L); o = nz(-4 - L, 4 + L); } while (r === o || r + o === 0 || r === -1); const b = -(r + o), c = r * o, m = c - b, w = L === 1 ? 0 : L === 2 ? rnd(0, 1) : 2, f = byFactor(1, b, c);
      const tex = [`x^2+kx${sgn(c)}=0`, `x^2${b === 1 ? '+' : b === -1 ? '-' : sgn(b)}x+k=0`, `x^2+kx+${m ? `(k${sgn(m)})` : 'k'}=0`][w], k = [b, c, b][w], R = r === 1 ? '' : r;
      const lines = w === 1 ? [{ d: `$x=${r}$${J(r, '을', '를')} 대입해요.`, x: `${par(r)}^2${sgn(b)}\\times${par(r)}+k=0`, nc: 1 }, { d: '$k$를 구해요.', x: `k=${k}`, nc: 1 }]
        : [{ d: `$x=${r}$${J(r, '을', '를')} 대입해요.`, x: `${par(r)}^2+k\\times${par(r)}${w ? (m ? `+(k${sgn(m)})` : '+k') : sgn(c)}=0`, nc: 1 }, { d: '$k$가 있는 항만 좌변에 남겨요.', x: w ? `${r + 1 === 1 ? '' : r + 1 === -1 ? '-' : r + 1}k=${-(r * r + m)}` : `${r === -1 ? '-' : R}k=${-(r * r + c)}`, nc: 1 }, { d: '$k$를 구해요.', x: `k=${k}`, nc: 1 }];
      return { q: `이 이차방정식의 한 근이 $x=${r}$일 때, 다른 한 근을 구하세요. (단, $k$는 상수)`, tex, ans: num(o, '', 'x='), test: v => v === o, roots: [r, o], eqn: poly(1, b, c) + '=0', hints: [`근은 대입하면 등식이 참이 되는 수예요. $x$ 자리에 $${r}$${J(r, '을', '를')} 대입해 $k$부터 구해요.`, `$k=${k}$${J(k, '이에요', '예요')}. 이 값을 넣은 방정식을 풀어 보세요.`],
        sol: [...lines, { d: `$k=${k}$${J(k, '을', '를')} 넣어 다시 써요.`, x: poly(1, b, c) + '=0' }, ...f.sol, { d: `알려 준 근 $${r}$${J(r, '이', '가')} 아닌 쪽이 답이에요.`, x: `x=${o}`, nc: 1 }] };
    } },
    axc: { name: 'x의 항이 없는 이차방정식', ch: '제곱근', lesson: 'rootk', gen(L) {
      let a, k; do { a = L === 1 ? 1 : L === 2 ? pick([4, 9, 16, 25]) : pick([2, 3, 5, 6, 7, 8]); k = rnd(2, L === 1 ? 30 : 20); } while (gcd(a, k) > 1 || (L === 1 && k > 12 && rad(k)[0] === 1 && !sq(k)));
      const ans = surd(0, a * k, a), s = [{ d: `$${-k}$${J(k, '을', '를')} 우변으로 이항해요.`, x: `${a === 1 ? '' : a}x^2=${k}` }], ra = Math.round(Math.sqrt(a));
      if (a > 1) s.push({ d: `양변을 $${a}$${J(a, '으로', '로')} 나눠요.`, x: `x^2=\\frac{${k}}{${a}}` });
      const [o, i] = rad(k), N = rs(o, i).replace(/\\sqrt\{1\}/, '') || '1';
      if (sq(a)) { s.push({ d: `$x$는 $${a > 1 ? `\\frac{${k}}{${a}}` : k}$의 제곱근이에요.`, x: a > 1 ? `x=\\pm\\frac{\\sqrt{${k}}}{${ra}}` : `x=\\pm\\sqrt{${k}}` }); if (o > 1) s.push({ d: i > 1 ? `$${k}=${o}^2\\times${i}$이므로 근호를 간단히 해요.` : `$${k}=${o}^2$이라서 근호가 없어져요.`, x: at(ans) }); }
      else { const [p, q] = rad(a), g = gcd(o, a); s.push({ d: `$x$는 $\\frac{${k}}{${a}}$의 제곱근이에요.`, x: `x=\\pm\\frac{\\sqrt{${k}}}{\\sqrt{${a}}}` }); if (o > 1 || p > 1) s.push({ d: '근호 안의 제곱수를 밖으로 꺼내요.', x: `x=\\pm\\frac{${N}}{${rs(p, q)}}` }); s.push({ d: `분모와 분자에 $\\sqrt{${q}}$${J(q, '을', '를')} 곱해 분모를 유리화해요.`, x: at(ans) }); }
      return { tex: eq(a, 0, -k), ans, sol: s, hints: ['$x^2$만 좌변에 남겨 보세요.', a > 1 ? `$x^2=\\frac{${k}}{${a}}$${J(k, '이에요', '예요')}. 제곱근은 두 개예요.` : '제곱근은 양수와 음수, 두 개예요.'] };
    } },
    root: { name: '제곱근으로 풀기', ch: '제곱근', lesson: 'rootplus', gen(L) {
      const h = nz(-6, 6), a = L === 1 ? 1 : rnd(2, 5); const k = L === 1 ? pick([4, 9, 16, 25, 2, 3, 5, 6, 7]) : L === 2 ? pick([4, 9, 2, 3, 5, 7, 10]) : pick([8, 12, 18, 20, 24, 27, 28, 45, 50]);
      return { tex: `${a === 1 ? '' : a}(x${sgn(-h)})^2=${a * k}`, ...byRoot(a, h, a * k), hints: [a > 1 ? '제곱 앞에 곱해진 수부터 없애요.' : '괄호를 한 덩어리로 보세요.', '제곱근에는 $\\pm$가 붙어요. 그다음 괄호 안의 수를 이항해요.'] };
    } },
    square: { name: '완전제곱식으로 풀기', ch: '제곱근', lesson: 'complete', gen(L) {
      let p, q, t; do { p = nz(-3 - L, 3 + L); q = nz(-6 * L, 6 * L); t = p * p - q; } while (t < 2 || sq(t) || (L < 3 && rad(t)[0] > 1));
      return { q: '완전제곱식을 만들어 푸세요.', tex: eq(1, 2 * p, q), ...bySquare(p, q), hints: ['상수항을 우변으로 이항하고 시작해요.', `$${2 * p}$의 반을 제곱해서 양변에 더해요.`] };
    } },
    formula: { name: '근의 공식으로 풀기', ch: '근의 공식', lesson: 'use', gen(L) {
      let a, b, c, D; do { a = rnd(1, L + 1); b = nz(-7, 7); c = nz(-5, 5); D = b * b - 4 * a * c; } while (D < 2 || sq(D) || gcd(gcd(a, b), c) > 1 || (L === 1 && b % 2 === 0) || (L === 1 && rad(D)[0] > 1) || (L === 3 && b % 2 !== 0));
      return { tex: eq(a, b, c), ...byFormula(a, b, c), hints: [`$a=${a}$, $b=${b}$, $c=${c}$${J(c, '이에요', '예요')}.`, `근호 안 $b^2-4ac$는 $${D}$${J(D, '이에요', '예요')}.`] };
    } },
    count: { name: '해의 개수', ch: '더 알아보기', lesson: 'count', gen(L) {
      const w = rnd(0, 2); let a, b, c, D; do { a = rnd(1, L + 1); b = nz(-8, 8); c = nz(-9, 9); D = b * b - 4 * a * c; } while (Math.sign(D) + 1 !== w);
      return { q: '서로 다른 실수인 해는 몇 개일까요?', tex: eq(a, b, c), ans: { k: 'count', v: w }, D, hints: ['끝까지 풀지 않아도 돼요. 근호 안만 보면 알 수 있어요.', `$b^2-4ac=${par(b)}^2-4\\times${a}\\times${par(c)}$를 계산해요.`],
        sol: [{ d: '근호 안, $b^2-4ac$를 계산해요.', x: `${par(b)}^2-4\\times${a}\\times${par(c)}=${D}`, nc: 1 }, { d: ['근호 안이 음수예요. 제곱해서 음수가 되는 실수는 없어요.', '근호 안이 0이라 더하든 빼든 같아요. 중근이에요.', '근호 안이 양수라 더한 것과 뺀 것이 서로 달라요.'][w], x: `\\text{해는 }${w}\\text{개}`, nc: 1 }] };
    } },
    expand: { name: '괄호가 있는 이차방정식', ch: '근의 공식', lesson: 'tidy', gen(L) {
      let m, n, k, p, q; do { p = nz(-7, 7); q = nz(-7, 7); m = nz(-5, 5); n = -(p + q) - m; k = m * n - p * q; } while (p === q || !n || !k || Math.abs(k) > 30 || Math.abs(n) > 8 || (L === 1 && k < 0));
      const b = m + n, c = m * n, o = byFactor(1, b, c - k); const f = m === n ? `(x${sgn(m)})^2` : `(x${sgn(m)})(x${sgn(n)})`;
      if (L < 3) return { tex: `${f}=${k}`, ...o, sol: [{ d: '우변이 0이 아니니까 먼저 전개해요.', x: `${poly(1, b, c)}=${k}` }, { d: '모두 좌변으로 이항하여 정리해요.', x: eq(1, b, c - k) }, ...o.sol], hints: ['우변이 0이 아니면 바로 나눌 수 없어요.', '전개한 다음 모두 좌변으로 옮겨 (식) = 0으로 만들어요.'] };
      const j = nz(-4, 4), o2 = byFactor(1, b, c - k), R = poly(0, 1, 0) && `${j === 1 ? '' : j === -1 ? '-' : j}x`; // 우변에 x 항이 있는 꼴
      const b0 = b + j; const m2 = rnd(-4, 4), n2 = b0 - m2, c0 = m2 * n2, e = c0 - (c - k); const br = v => v ? `(x${sgn(v)})` : 'x';
      const left = m2 === n2 ? (m2 ? `${br(m2)}^2` : 'x^2') : m2 && !n2 ? `x${br(m2)}` : `${br(m2)}${br(n2)}`;
      return { tex: `${left}=${R}${e ? sgn(e) : ''}`, ...o2, sol: [{ d: '좌변을 전개해요.', x: `${poly(1, b0, c0)}=${R}${e ? sgn(e) : ''}` }, { d: '모두 좌변으로 이항하여 정리해요.', x: eq(1, b, c - k) }, ...o2.sol], hints: ['먼저 좌변을 전개해요.', '우변의 항을 모두 좌변으로 이항해요. 이항하면 부호가 바뀌어요.'] };
    } },
    frac: { name: '분수와 소수가 있는 이차방정식', ch: '근의 공식', lesson: 'tidy', gen(L) {
      let a, b, c, m; const dec = L > 1 && rnd(0, 1);
      if (dec) { m = 10; do { a = rnd(1, 5); b = nz(-15, 15); c = nz(-15, 15); } while (gcd(gcd(a, b), c) > 1 || !rational(a, b, c)); }
      else { m = L === 1 ? pick([2, 3, 4]) : pick([6, 12]); do { a = rnd(1, 4); b = nz(-9, 9); c = nz(-9, 9); } while (gcd(gcd(a, b), c) > 1 || !rational(a, b, c) || [a, b, c].map(v => Q(v, m)[1]).reduce((x, y) => x * y / gcd(x, y), 1) !== m); }
      const t = (v, x, first) => { const s = v < 0 ? '-' : first ? '' : '+', w = Math.abs(v); if (dec) return s + `${+(w / 10).toFixed(1)}`.replace(/^1$/, x ? '' : '1') + x; const [n, d] = Q(w, m); return s + (d === 1 ? (n === 1 && x ? '' : n) : `\\frac{${n}}{${d}}`) + x; };
      const o = byFactor(a, b, c);
      return { tex: `${t(a, 'x^2', 1)}${t(b, 'x')}${t(c, '')}=0`, ...o, sol: [{ d: dec ? '모든 항에 $10$을 곱해 소수를 없애요.' : `분모의 최소공배수 $${m}$${J(m, '을', '를')} 모든 항에 곱해요.`, x: eq(a, b, c) }, ...o.sol], hints: [dec ? '양변에 10을 곱하면 소수가 사라져요.' : `분모를 모두 없앨 수 있는 수 $${m}$${J(m, '을', '를')} 곱해요.`, '상수항까지 모든 항에 빠짐없이 곱했나요?'] };
    } },
    mix: { name: '방법을 골라 풀기', ch: '근의 공식', lesson: 'choose', gen(L) {
      const t = pick(['common', 'factor', 'factor2', 'diff', 'root', 'axc', 'square', 'formula', 'double']), p = T[t].gen(L);
      return { ...p, q: '알맞은 방법을 골라 푸세요.', hints: [{ common: '두 항에 모두 $x$가 있어요.', factor: '두 수를 찾아 인수분해할 수 있어요.', factor2: '엇갈려 곱해서 인수분해할 수 있어요.', diff: '제곱에서 제곱을 뺀 모양이에요.', axc: '$x$의 항이 없어요. $x^2=k$ 꼴로 바꿔 보세요.', square: '정수로 인수분해되지 않아요. $x$의 계수가 짝수라 완전제곱식을 만들기 좋아요.', root: '이미 (일차식)² 모양이 보여요. 제곱근으로 풀어요.', formula: '정수로 인수분해되지 않아요. 근의 공식을 써요.', double: '완전제곱식인지 확인해 보세요.' }[t], ...p.hints.slice(1)] };
    } },
    number: { name: '수', ch: '활용', lesson: 'word', gen(L) {
      const w = L === 1 ? 0 : L === 2 ? rnd(0, 2) : rnd(1, 3);
      if (w === 0) { const n = rnd(3, 6 + 3 * L), S = n * (n + 1); return word(`연속하는 두 자연수의 곱이 $${S}$일 때, 두 수 가운데 작은 수를 구하세요.`, n, '', '작은 수를 $x$라고 하면 큰 수는 $x+1$이에요.', `x(x+1)=${S}`, [1, 1, -S], '$x$는 자연수예요.', v => v > 0 && v * (v + 1) === S); }
      if (w === 1) { const odd = rnd(0, 1), n = 2 * rnd(2, 6) + odd, S = n * (n + 2); return word(`연속하는 두 ${odd ? '홀수' : '짝수'}(자연수)의 곱이 $${S}$일 때, 두 수 가운데 작은 수를 구하세요.`, n, '', `연속하는 ${odd ? '홀수' : '짝수'}는 2씩 커져요. 작은 수를 $x$라고 하면 큰 수는 $x+2$예요.`, `x(x+2)=${S}`, [1, 2, -S], '$x$는 자연수예요.', v => v > 0 && v % 2 === odd && v * (v + 2) === S); }
      if (w === 2) { let n, r; do { n = rnd(4, 11); r = rnd(1, 6); } while (n - r < 2); const k = n - r, m = n * r; return word(`어떤 자연수를 제곱한 수는 그 수를 $${k}$배 한 수보다 $${m}$만큼 커요. 어떤 자연수를 구하세요.`, n, '', '어떤 자연수를 $x$라고 해요. 큰 쪽에서 작은 쪽을 빼면 차이가 나와요.', `x^2-${k}x=${m}`, [1, -k, -m], '$x$는 자연수예요.', v => v > 0 && v * v === k * v + m); }
      const n = rnd(6, 15), S = n * (n + 1) / 2; return word(`$1$부터 $n$까지의 자연수를 모두 더하면 $\\frac{n(n+1)}{2}$이에요. 합이 $${S}$일 때, $n$의 값을 구하세요.`, n, '', '식에 합을 대입해요. 여기서는 $n$ 대신 $x$로 쓸게요.', `\\frac{x(x+1)}{2}=${S}`, [1, 1, -2 * S], '$n$은 자연수예요.', v => { let t = 0; for (let i = 1; i <= v; i++) t += i; return t === S; });
    } },
    shape: { name: '도형', ch: '활용', lesson: 'word', gen(L) {
      const w = L === 1 ? 0 : rnd(0, L);
      if (w === 0) { const n = rnd(3, 9 + L), k = rnd(2, 6), S = n * (n + k); return word(`가로가 세로보다 $${k}$ cm 더 긴 직사각형의 넓이가 $${S}$ cm²예요. 세로의 길이를 구하세요.`, n, 'cm', `세로를 $x$ cm라고 하면 가로는 $(x+${k})$ cm예요.`, `x(x+${k})=${S}`, [1, k, -S], '길이는 양수예요.', v => v > 0 && v * (v + k) === S); }
      if (w === 1) { const b = rnd(1, 4), n = b + rnd(3, 8), a = rnd(1, 5), S = (n + a) * (n - b); return word(`정사각형의 가로를 $${a}$ cm 늘이고 세로를 $${b}$ cm 줄였더니 넓이가 $${S}$ cm²인 직사각형이 됐어요. 처음 정사각형의 한 변의 길이를 구하세요.`, n, 'cm', `한 변을 $x$ cm라고 하면 가로는 $(x+${a})$ cm, 세로는 $(x-${b})$ cm예요.`, `(x+${a})(x-${b})=${S}`, [1, a - b, -a * b - S], `세로 $x-${b}$도 양수여야 해요.`, v => v > b && (v + a) * (v - b) === S); }
      if (w === 2) { const x = rnd(1, 4), A = rnd(10, 20), B = rnd(7, A - 1), S = (A - x) * (B - x); return word(`가로 $${A}$ m, 세로 $${B}$ m인 직사각형 땅에 폭이 일정한 길을 가로로 하나, 세로로 하나 곧게 냈어요. 길을 뺀 땅의 넓이가 $${S}$ m²일 때, 길의 폭을 구하세요.`, x, 'm', `길을 한쪽 끝으로 밀어 보세요. 남은 땅은 가로 $(${A}-x)$ m, 세로 $(${B}-x)$ m인 직사각형이 돼요.`, `(${A}-x)(${B}-x)=${S}`, [1, -(A + B), A * B - S], `길의 폭은 땅의 세로 $${B}$ m보다 짧아야 해요.`, v => v > 0 && v < B && A * B - A * v - B * v + v * v === S); }
      const n = rnd(5, 12), S = n * (n - 3) / 2; return word(`$n$각형의 대각선은 $\\frac{n(n-3)}{2}$개예요. 대각선이 $${S}$개인 다각형은 몇 각형일까요?`, n, '각형', '식에 대각선의 수를 대입해요. 여기서는 $n$ 대신 $x$로 쓸게요.', `\\frac{x(x-3)}{2}=${S}`, [1, -3, -2 * S], '변의 수는 3 이상인 자연수예요.', v => { let t = 0; for (let i = 0; i < v; i++) for (let j = i + 2; j < v; j++) if (!(i === 0 && j === v - 1)) t++; return t === S; });
    } },
    box: { name: '상자 만들기', ch: '활용', lesson: 'word3', gen(L) {
      const h = rnd(2, 3 + L), n = rnd(3, 6 + 2 * L), x = n + 2 * h, V = h * n * n, lo = 2 * h - n;
      return { q: `정사각형 종이의 네 귀퉁이에서 한 변의 길이가 $${h}$ cm인 정사각형을 잘라 내고 접어서 뚜껑이 없는 상자를 만들었어요. 상자의 부피가 $${V}$ cm³일 때, 처음 종이의 한 변의 길이를 구하세요.`, tex: '', ans: num(x, 'cm'), test: v => v > 2 * h && h * (v - 2 * h) ** 2 === V, roots: [x, lo], eqn: `${h}(x-${2 * h})^2=${V}`,
        hints: [`종이의 한 변을 $x$ cm라고 하면, 밑면의 한 변은 양 끝에서 $${h}$씩 줄어 $(x-${2 * h})$ cm예요.`, `상자의 높이는 $${h}$ cm예요. (밑면의 넓이) × (높이)가 부피예요.`],
        sol: [{ d: `종이의 한 변을 $x$ cm라고 하면 밑면의 한 변은 $(x-${2 * h})$ cm, 높이는 $${h}$ cm예요.`, x: `${h}(x-${2 * h})^2=${V}` }, { d: `양변을 $${h}$${J(h, '으로', '로')} 나눠요.`, x: `(x-${2 * h})^2=${n * n}` }, { d: '제곱근은 두 개예요.', x: `x-${2 * h}=\\pm${n}` }, { d: '따로 계산해요.', x: at(two(Q(x), Q(lo))) }, { d: `종이의 한 변은 $${2 * h}$ cm보다 길어야 해요. 조건에 맞는 것만 답이에요.`, x: `${x}\\text{ cm}`, nc: 1 }] };
    } },
    height: { name: '쏘아 올린 물체', ch: '활용', lesson: 'word2', gen(L) {
      let p, q; do { p = rnd(1, 2 + L); q = rnd(2, 4 + L); } while (q <= p); const v = 5 * (p + q), h = 5 * p * q;
      if (L === 1 && rnd(0, 1)) { const t = p + q, V = 5 * t; return word(`땅에서 초속 $${V}$ m로 똑바로 위로 쏘아 올린 공의 $x$초 뒤 높이가 $(${V}x-5x^2)$ m예요. 공은 몇 초 뒤에 땅에 떨어질까요?`, t, '초', '땅에 떨어지면 높이가 0 m예요.', `${V}x-5x^2=0`, [-5, V, 0], '$x=0$은 쏘아 올린 순간이에요. 떨어지는 건 그 뒤예요.', x => x > 0 && V * x - 5 * x * x === 0); }
      const last = L === 3 && rnd(0, 1);
      return word(`땅에서 초속 $${v}$ m로 똑바로 위로 쏘아 올린 공의 $x$초 뒤 높이가 $(${v}x-5x^2)$ m예요. 공의 높이가 ${last ? '두 번째로' : '처음으로'} $${h}$ m가 되는 것은 몇 초 뒤일까요?`, last ? q : p, '초', '높이를 나타낸 식이 구하는 높이와 같다고 놓아요.', `${v}x-5x^2=${h}`, [-5, v, -h], `올라갈 때 한 번, 내려올 때 한 번 그 높이가 돼요. ${last ? '두 번째는 내려올 때라 큰 값' : '처음은 올라갈 때라 작은 값'}이에요.`, x => v * x - 5 * x * x === h && (last ? x === q : x === p));
    } }
  };
  function word(q, ans, unit, set, e, [a, b, c], why, test) {
    const o = byFactor(a, b, c), n = poly(a, b, c) + '=0';
    return { q, tex: '', ans: num(ans, unit), test, roots: o.ans.v.map(qv), eqn: e, hints: [set, `식은 $${e}$${/\d$/.test(e) ? J(+e.match(/\d+$/)[0], '이에요', '예요') : '예요'}.`],
      sol: [{ d: set, x: e }, ...(n === e ? [] : [{ d: '정리해서 (식) = 0으로 만들어요.', x: n }]), ...o.sol, { d: why + ' 조건에 맞는 것만 답이에요.', x: `${ans}${unit ? `\\text{ ${unit}}` : ''}`, nc: 1 }] };
  }
  App.unit({ id: 'quadratic', types: T });
  App.math = { Q, qv, qt, surd, two, rad, gcd, at, rt };
})();
