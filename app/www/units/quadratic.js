/* 이차방정식 단원. 색: \A 는 x² 항(a), \B 는 x 항(b), \C 는 상수항(c) */
(function () {
  const { rnd, pick, choices, sgn, poly } = App.tools;
  const pm = (a, b) => `x=${a}\\;\\text{또는}\\;x=${b}`;
  const lin = m => `(x${sgn(m)})`;
  const nz = (lo, hi) => { let n; do n = rnd(lo, hi); while (!n); return n; };

  // 근호 안을 더 줄일 수 없는 수인지(1이 아닌 제곱수로 나누어떨어지지 않는지)
  const free = n => { for (let i = 2; i * i <= n; i++) if (n % (i * i) === 0) return false; return n > 1; };

  App.unit({
    id: 'quadratic', title: '이차방정식', grade: '중3', code: '9수02-20',
    hero: 'ax^2+bx+c=0', goal: '근의 공식을 외우지 않고 직접 만들어 봐요.',
    formulas: [
      { name: '인수분해로 풀기', tex: '(x-p)(x-q)=0\\;\\Rightarrow\\;x=p\\;\\text{또는}\\;x=q', lesson: 'zero' },
      { name: '인수분해 공식', tex: '\\begin{gathered}x^2+(p+q)x+pq=(x+p)(x+q)\\\\A^2\\pm2AB+B^2=(A\\pm B)^2\\\\A^2-B^2=(A+B)(A-B)\\end{gathered}', lesson: 'pairs' },
      { name: '제곱근으로 풀기', tex: '(x-p)^2=k\\;\\Rightarrow\\;x=p\\pm\\sqrt{k}', note: 'k가 0 이상일 때', lesson: 'root' },
      { name: 'x의 항이 없을 때', tex: 'ax^2+c=0\\;\\Rightarrow\\;x^2=-\\frac{c}{a}', note: '우변이 양수면 제곱근 두 개가 해예요.', lesson: 'rootk' },
      { name: '완전제곱식 만들기', tex: 'x^2+\\B{b}x+\\left(\\frac{\\B{b}}{2}\\right)^2=\\left(x+\\frac{\\B{b}}{2}\\right)^2', lesson: 'square' },
      { name: '근의 공식', tex: 'x=\\frac{-\\B{b}\\pm\\sqrt{\\B{b}^2-4\\A{a}\\C{c}}}{2\\A{a}}', note: 'a는 0이 아니고, b²−4ac가 0 이상일 때', lesson: 'derive' },
      { name: '일차항의 계수가 짝수일 때', tex: 'x=\\frac{-b\'\\pm\\sqrt{b\'^2-ac}}{a}', note: 'b = 2b′일 때. 외우지 않아도 근의 공식으로 풀 수 있어요.', lesson: 'even' },
      { name: '해의 개수', tex: '\\begin{gathered}b^2-4ac>0:\\text{ 2개}\\\\b^2-4ac=0:\\text{ 1개(중근)}\\\\b^2-4ac<0:\\text{ 실수인 해 없음}\\end{gathered}', lesson: 'count' }
    ],
    practice: {
      factor: { title: '인수분해로 풀기', drill: 'factor', back: 'factor', make() {
        let m, n; do { m = nz(-6, 6); n = nz(-6, 6); } while (m === n || m + n === 0);
        const b = m + n, c = m * n, two = (p, q) => { const [u, v] = [p, q].sort((x, y) => x - y); return `${u},\\;${v}`; };
        const sol = (p, q) => pm(...[p, q].sort((x, y) => x - y));
        return { tex: poly(1, b, c) + '=0', stages: [
          { q: `곱해서 $\\C{${c}}$, 더해서 $\\B{${b}}$인 두 수는?`, c: choices(two(m, n), [two(-m, -n), two(m, -n), two(m + 1, n - 1), two(m + 1, n + 1)]), hints: [`곱해서 $${c}$가 되는 두 수의 짝을 먼저 적어 보세요.`, c > 0 ? `곱이 양수니까 두 수의 부호가 같아요. 합이 ${b > 0 ? '양수' : '음수'}니까 둘 다 ${b > 0 ? '양수' : '음수'}예요.` : '곱이 음수니까 하나는 양수, 하나는 음수예요.'] },
          { q: `$${lin(m)}${lin(n)}=0$의 해는?`, c: choices(sol(-m, -n), [sol(m, n), sol(-m, n), sol(c, b), sol(-m, -n + 1)]), hints: ['괄호를 하나씩 0으로 만드는 수를 찾아요.', `$x${sgn(m)}=0$이면 $x$는 얼마일까요?`] }
        ] };
      } },
      root: { title: '제곱근으로 풀기', drill: 'root', back: 'sqrt', make() {
        const h = nz(-5, 5), sq = Math.random() < .35, r = rnd(2, 5), k = sq ? r * r : pick([2, 3, 5, 6, 7, 10, 11]);
        const R = sq ? `${r}` : `\\sqrt{${k}}`;
        const ans = p => sq ? pm(p - r, p + r) : `x=${p}\\pm${R}`;
        return { tex: `${lin(-h)}^2=${k}`, stages: [
          { q: `$x${sgn(-h)}$은 무엇일까요?`, c: choices(`\\pm${R}`, [R, `\\pm${k}`, `-${R}`]), hints: [`괄호를 한 덩어리로 보고, 제곱해서 $${k}$가 되는 수를 생각해요.`, '제곱해서 같은 수가 되는 값은 두 개예요.'] },
          { q: `$x${sgn(-h)}=\\pm${R}$이면 $x$는?`, c: choices(ans(h), [ans(-h), sq ? `x=${h + r}` : `x=${h}+${R}`, sq ? pm(-r, r) : `x=\\pm${R}`]), hints: [`$${-h}$${josa(-h)} 우변으로 이항해요. 이항하면 부호가 바뀌어요.`, `양변에 $${h}$${josa(h)} 더하면 좌변에 $x$만 남아요.`] }
        ] };
      } },
      square: { title: '완전제곱식 만들기', drill: 'square', back: 'square', make() {
        let p, k; do { p = pick([-6, -5, -4, -3, -2, 2, 3, 4, 5, 6]); k = rnd(1, 7); } while (!free(p * p + k)); const P = p * p, T = P + k, e = m => `(x${sgn(m)})^2`;
        return { tex: `x^2${sgn(2 * p)}x=${k}`, stages: [
          { q: '정사각형을 만들려면 양변에 얼마를 더할까요?', c: choices(`${P}`, [`${Math.abs(2 * p)}`, `${4 * P}`, `${Math.abs(p)}`, `${P + 1}`]), hints: [`$x$의 계수 $\\B{${2 * p}}$의 반은 얼마일까요?`, `반은 $${p}$예요. 이제 제곱해요.`] },
          { q: `$x^2${sgn(2 * p)}x+${P}$를 완전제곱식으로 쓰면?`, c: choices(e(p), [e(-p), e(2 * p), e(P)]), hints: ['괄호 안에는 반으로 나눈 수가 들어가요. 부호는 그대로예요.'] },
          { q: `그럼 $${e(p)}$의 값은?`, c: choices(`${P + k}`, [`${k}`, `${P}`, `${Math.abs(P - k)}`, `${P + k + 1}`]), hints: ['좌변에 더한 만큼 우변에도 더했나요?', `우변은 $${k}+${P}$예요.`] },
          { q: '그럼 해는?', c: choices(`x=${-p}\\pm\\sqrt{${T}}`, [`x=${p}\\pm\\sqrt{${T}}`, `x=${-p}+\\sqrt{${T}}`, `x=${-p}\\pm${T}`]), hints: [`$x${sgn(p)}=\\pm\\sqrt{${T}}$예요.`, `좌변의 $${sgn(p)}$${josa(p)} 우변으로 이항하면 부호가 바뀌어요.`] }
        ] };
      } },
      formula: { title: '근의 공식 쓰기', drill: 'formula', back: 'minus', make() {
        let a, b, c, D;
        do { a = rnd(1, 3); b = pick([-7, -5, -3, -1, 1, 3, 5, 7]); c = nz(-4, 4); D = b * b - 4 * a * c; } while (!free(D));
        const abc = (x, y, z) => `\\A{a}=${x},\\;\\B{b}=${y},\\;\\C{c}=${z}`, par = n => n < 0 ? `(${n})` : `${n}`;
        const f = (t, d, u) => `x=\\frac{${t}\\pm\\sqrt{${d}}}{${u}}`, D2 = b * b + 4 * a * c;
        return { tex: poly(a, b, c) + '=0', stages: [
          { q: '$\\A{a},\\B{b},\\C{c}$를 찾아 보세요.', c: choices(abc(a, b, c), [abc(a, -b, c), abc(a, b, -c), abc(c, b, a), abc(a, c, b)]), hints: ['부호까지 한 묶음으로 가져와요.', a === 1 ? '$x^2$ 앞에 아무 수도 없으면 1이에요.' : `$x^2$의 계수가 $\\A{a}$예요.`] },
          { q: '$\\B{b}^2-4\\A{a}\\C{c}$의 값은?', c: choices(`${D}`, [`${D2}`, `${b * b - a * c}`, `${-b * b - 4 * a * c}`, `${D + 4}`]), hints: [`$${par(b)}^2-4\\times${a}\\times${par(c)}$를 계산해요.`, `$${par(b)}^2=${b * b}$, $\\;4\\times${a}\\times${par(c)}=${4 * a * c}$예요.`] },
          { q: '공식에 대입하면 해는?', c: choices(f(-b, D, 2 * a), [f(b, D, 2 * a), f(-b, D, a === 1 ? 4 : a), D2 > 1 ? f(-b, D2, 2 * a) : f(b, D, 4 * a), f(-b, D + 4, 2 * a)]), hints: ['$x=\\dfrac{-\\B{b}\\pm\\sqrt{\\B{b}^2-4\\A{a}\\C{c}}}{2\\A{a}}$예요.', `분자의 앞은 $-\\B{b}$라서 $${-b}$, 분모는 $2\\times${a}=${2 * a}$예요.`] }
        ] };
      } }
    }
  });
  function josa(n) { return App.tools.josa(n, '을', '를'); }
})();
