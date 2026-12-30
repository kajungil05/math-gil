const App = (() => {
  const $ = s => document.querySelector(s), view = $('#view'), dock = $('#dock'), shade = $('#shade'), sheet = $('#sheet');
  const units = [], basics = {}, N = window.Native;
  let store = { done: {}, at: {}, fs: 17, wrong: [], stat: {}, auto: true }, update = null, updMsg = '', opener = null;
  try { Object.assign(store, JSON.parse(localStorage.getItem('gil') || '{}')); } catch (e) {}
  const save = () => { try { localStorage.setItem('gil', JSON.stringify(store)); } catch (e) {} };

  /* ---------- 수식 ---------- */
  const macros = { '\\A': '\\htmlClass{tA}{#1}', '\\B': '\\htmlClass{tB}{#1}', '\\C': '\\htmlClass{tC}{#1}' };
  const tex = (s, d) => katex.renderToString(s, { displayMode: false, macros: { ...macros }, strict: false, trust: true, throwOnError: !!App.strict })
    .replace(/^/, d ? '<span class="dm">' : '').replace(/$/, d ? '</span>' : '');
  const md = h => h.replace(/\$\$([\s\S]+?)\$\$/g, (_, s) => tex('\\displaystyle ' + s, 1)).replace(/\$([^$]+?)\$/g, (_, s) => tex(s));
  function fit(root) { // 화면보다 긴 수식은 줄여서 한눈에 보이게
    root.querySelectorAll('.dm,.opt').forEach(e => { const k = e.querySelector('.katex'); if (!k) return; k.style.fontSize = '';
      const pad = parseFloat(getComputedStyle(e).paddingLeft) * 2, w = e.clientWidth - pad, r = k.getBoundingClientRect().width;
      if (w > 0 && r > w) k.style.fontSize = parseFloat(getComputedStyle(k).fontSize) * w / r * .98 + 'px'; });
  }

  /* ---------- 단원 파일이 쓰는 도구 ---------- */
  let rand = Math.random; // 씨앗을 주면 같은 문제가 다시 나온다
  const rnd = (a, b) => a + Math.floor(rand() * (b - a + 1));
  const pick = a => a[rnd(0, a.length - 1)];
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const sgn = n => n < 0 ? `${n}` : `+${n}`;
  const co = n => n === 1 ? '+' : n === -1 ? '-' : sgn(n);
  const poly = (a, b, c) => `${a === 1 ? '' : a === -1 ? '-' : a}x^2${b ? co(b) + 'x' : ''}${c ? sgn(c) : ''}`;
  const josa = (n, a, b) => { const d = Math.abs(n) % 10; return ([0, 1, 3, 6, 7, 8].includes(d) && !(a === '으로' && [1, 7, 8].includes(d))) ? a : b; }; // 받침 있는 수면 a
  function make(u, t, l, s) { let x = s >>> 0; rand = () => { x = x + 0x6D2B79F5 | 0; let v = Math.imul(x ^ x >>> 15, 1 | x); v = v + Math.imul(v ^ v >>> 7, 61 | v) ^ v; return ((v ^ v >>> 14) >>> 0) / 4294967296; }; try { return u.types[t].gen(l); } finally { rand = Math.random; } }
  const choices = (ans, wrong) => shuffle([ans, ...[...new Set(wrong)].filter(w => w !== ans).slice(0, 3)]).map(h => ({ h: `$${h}$`, ok: h === ans }));

  /* ---------- 아래에서 올라오는 창 ---------- */
  function open(html) { opener = document.activeElement; sheet.innerHTML = html; shade.hidden = false; fit(sheet); sheet.focus(); sheet.scrollTop = 0; }
  function close() { shade.hidden = true; if (opener && opener.isConnected) opener.focus({ preventScroll: true }); }
  shade.addEventListener('click', e => { if (e.target === shade || e.target.closest('[data-close]')) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !shade.hidden) close(); });
  const backBtn = k => k ? `<button class="back" data-back="${k}">${basics[k].title}, 다시 볼래요</button>` : '';
  document.addEventListener('click', e => { const b = e.target.closest('[data-back]'); if (!b) return; const x = basics[b.dataset.back];
    open(`<h2 id="sheet-title">${x.title} <span class="muted">${x.grade}</span></h2>${md(x.html)}<button class="btn" data-close>하던 곳으로 돌아가기</button>`); });

  /* ---------- 묻고 답하기 ---------- */
  function ask(el, q, onRight) {
    const cs = q.c;
    el.innerHTML = `<p>${md(q.q)}</p><div class="opts">${cs.map((c, i) => `<button class="opt" data-i="${i}">${md(c.h)}</button>`).join('')}</div><div aria-live="polite"></div>${backBtn(q.back)}`;
    const box = el.querySelector('.opts'), msg = el.querySelector('[aria-live]');
    const right = i => { box.children[i].classList.add('ok'); box.classList.add('end'); [...box.children].forEach(b => b.disabled = true); };
    box.addEventListener('click', e => { const b = e.target.closest('.opt'); if (!b || b.disabled) return; const c = cs[b.dataset.i];
      if (c.ok) { right(+b.dataset.i); msg.innerHTML = `<div class="say ok">${md(c.ok === true ? '맞아요.' : c.ok)}</div>`; onRight(); }
      else { b.classList.add('no'); b.disabled = true; msg.innerHTML = `<div class="say no">${md(c.no || '아직이에요. 힌트를 보고 다시 골라 볼까요?')}</div>`; }
      fit(msg); });
    return { solved() { const i = cs.findIndex(c => c.ok); right(i); if (cs[i].ok !== true) msg.innerHTML = `<div class="say ok">${md(cs[i].ok)}</div>`; } };
  }

  /* ---------- 넓이 그림 ---------- */
  const steps = [
    ['$x^2$은 정사각형, $\\B{6}x$는 가로가 $\\B{6}$인 직사각형이에요.', '반으로 나누기'],
    ['가로가 3인 조각 두 개가 됐어요. 하나를 아래로 옮겨요.', '아래로 옮기기'],
    ['거의 정사각형인데 귀퉁이가 비었어요. 크기는 $3\\times3=9$예요.', '귀퉁이 채우기'],
    ['한 변이 $x+3$인 정사각형이 됐어요. $x^2+\\B{6}x+9=(x+3)^2$', '처음부터 다시 보기']];
  function area(el, onEnd) {
    let s = 0; el.className += ' area';
    el.innerHTML = `<svg viewBox="0 0 250 215" role="img" aria-label="x제곱 더하기 6x를 정사각형으로 만드는 그림"><rect x="22" y="24" width="120" height="120" fill="var(--a-bg)" stroke="var(--a)" stroke-width="2"/><text x="82" y="90">x²</text>
      <g class="h1"><rect width="42" height="120" fill="var(--b-bg)" stroke="var(--b)" stroke-width="2"/></g><g class="h2"><rect width="42" height="120" fill="var(--b-bg)" stroke="var(--b)" stroke-width="2"/></g>
      <rect class="hole" x="142" y="144" width="42" height="42" fill="var(--mark)" stroke="var(--ink)" stroke-width="2"/><text class="nine" x="163" y="170">9</text>
      <text x="82" y="16">x</text><text x="11" y="88">x</text><text class="six" x="184" y="16">6</text><text class="t1" x="163" y="16">3</text><text class="t2" x="205" y="16">3</text><text class="t3" x="11" y="170">3</text>
      <text class="m1" x="184" y="90">6x</text><text class="m2" x="163" y="90">3x</text><text class="m3" y="0">3x</text></svg><p aria-live="polite"></p><button class="btn soft"></button>`;
    const q = c => el.querySelector(c), op = (c, v) => q(c).style.opacity = v ? 1 : 0;
    const draw = () => {
      q('.h1').style.transform = 'translate(142px,24px)'; q('.h2').style.transform = s < 2 ? `translate(184px,24px)` : 'translate(142px,144px) rotate(90deg)';
      q('.m3').style.transform = s < 2 ? 'translate(205px,90px)' : 'translate(82px,170px)';
      op('.six', !s); op('.m1', !s); op('.t1', s); op('.m2', s); op('.m3', s); op('.t2', s === 1); op('.t3', s > 1); op('.nine', s > 2);
      const h = q('.hole'); h.style.opacity = s > 1 ? 1 : 0; h.style.fillOpacity = s > 2 ? 1 : 0; h.setAttribute('stroke-dasharray', s > 2 ? '' : '5 4');
      q('p').innerHTML = md(steps[s][0]); q('.btn').textContent = steps[s][1]; if (s === 3) onEnd(); };
    q('.btn').onclick = () => { s = (s + 1) % 4; draw(); }; draw();
  }

  /* ---------- 만져 보는 블록 ---------- */
  const say = (k, h) => `<div class="say ${k}">${md(h)}</div>`;
  const par = n => n < 0 ? `(${n})` : `${n}`;
  const W = {
    area: (el, b, end) => area(el, end),
    /* 넓이 표: 가로 top, 세로 left, 칸을 누르면 곱이 나온다 */
    grid(el, b, end) {
      const n = b.top.length; let left = b.cells.length; const col = b.w || b.top.map(() => 1);
      el.innerHTML = `${md(b.h)}<div class="gridm" style="grid-template-columns:auto ${col.map(x => x + 'fr').join(' ')}"><span></span>${b.top.map(t => `<b>${tex(t)}</b>`).join('')}${b.left.map((l, i) => `<b>${tex(l)}</b>` + b.top.map((t, j) => `<button data-i="${i * n + j}" aria-label="넓이 보기" class="g${(i + j) % 3}">?</button>`).join('')).join('')}</div><div aria-live="polite"><p class="muted">칸을 하나씩 눌러 보세요.</p></div>`;
      const m = el.lastChild; el.querySelector('.gridm').onclick = e => { const o = e.target.closest('button'); if (!o || o.disabled) return; o.disabled = true; o.innerHTML = tex(b.cells[o.dataset.i]); if (!--left) { m.innerHTML = say('ok', b.end); fit(m); end(); } };
    },
    /* 근호 값 좁혀 가기 */
    squeeze(el, b, end) {
      let lo = 0, p = 0; el.innerHTML = `${md(b.h)}<div class="pair lab"><div class="v"></div><div class="opts num"></div></div><div aria-live="polite"></div>`; const f = x => +x.toFixed(6), m = el.lastChild;
      const draw = () => { const st = 10 ** -p, top = p ? 10 : 4; el.querySelector('.v').innerHTML = p ? tex(`\\displaystyle ${f(lo)}<\\sqrt{${b.n}}<${f(lo + st * 10)}`, 1) : tex(`\\displaystyle \\sqrt{${b.n}}`, 1);
        el.querySelector('.num').innerHTML = Array.from({ length: top }, (_, i) => f(lo + i * st)).map(x => `<button class="opt" data-x="${x}">${tex(`${x}`)}<small>${tex(`${x}^2=${f(x * x)}`)}</small></button>`).join(''); };
      el.querySelector('.num').onclick = e => { const o = e.target.closest('.opt'); if (!o) return; const x = +o.dataset.x, st = 10 ** -p; if (x * x < b.n && (x + st) ** 2 > b.n) { lo = x; m.innerHTML = say('ok', `$${f(x * x)}<${b.n}<${f(f(x + st) ** 2)}$이므로 $${x}<\\sqrt{${b.n}}<${f(x + st)}$이에요.`.replace(/\$이에요/, '$임을 알 수 있어요')); if (++p === b.p) { el.querySelector('.pair').remove(); end(); } else draw(); } else { o.classList.add('no'); m.innerHTML = say('no', x * x > b.n ? `제곱하면 $${b.n}$보다 커요. 더 작은 수를 골라요.` : `다음 칸의 수도 제곱하면 아직 $${b.n}$보다 작아요. 더 큰 수를 골라요.`); } fit(el); }; draw();
    },
    /* 직각삼각형의 빗변을 수직선으로 돌려 내리기. o: 중심, w: 가로, u: 세로, d: 방향 */
    arc(el, b, end) {
      const r = Math.hypot(b.w, b.u), X = x => 160 + (x - b.mid) * 40, y0 = 108, d = b.d || 1, ang = Math.atan2(b.u, b.w); let on = 0; const x0 = X(b.o);
      el.innerHTML = `${md(b.h)}<div class="pair lab"><svg viewBox="0 0 320 140" role="img" aria-label="수직선 위에 그린 직각삼각형">${Array.from({ length: 9 }, (_, i) => b.mid - 4 + i).map(n => `<path d="M${X(n)} 8V${y0}" stroke="var(--line)"/>${n > b.mid - 4 && n < b.mid + 4 ? `<text x="${X(n)}" y="128">${n < 0 ? '−' + -n : n}</text>` : ''}`).join('')}${[1, 2].map(k => `<path d="M0 ${y0 - 40 * k}H320" stroke="var(--line)"/>`).join('')}<path d="M0 ${y0}H320" stroke="var(--ink)" stroke-width="1.5"/>
        <path d="M${x0} ${y0}h${40 * b.w * d}v${-40 * b.u}z" fill="var(--b-bg)" stroke="var(--b)" stroke-width="1.5"/><path class="arcp" d="M${x0 + 40 * b.w * d} ${y0 - 40 * b.u}A${40 * r} ${40 * r} 0 0 ${d > 0 ? 1 : 0} ${x0 + 40 * r * d} ${y0}" fill="none" stroke="var(--a)" stroke-width="2" stroke-dasharray="5 4"/><path class="hyp" d="M0 0H${40 * r}" stroke="var(--a)" stroke-width="3.5"/><circle class="pt" cx="${x0 + 40 * r * d}" cy="${y0}" r="6" fill="var(--a)"/></svg><button class="btn soft">빗변을 수직선으로 내리기</button></div><div aria-live="polite"></div>`;
      const h = el.querySelector('.hyp'), bt = el.querySelector('.btn'), draw = () => { h.style.transform = `translate(${x0}px,${y0}px) scaleX(${d}) rotate(${on ? 0 : -ang}rad)`; el.querySelector('.arcp').style.opacity = el.querySelector('.pt').style.opacity = on; }; draw();
      bt.onclick = () => { on = 1; draw(); bt.remove(); el.lastChild.innerHTML = say('ok', b.end); fit(el); end(); };
    },
    /* 제곱근표 읽기 */
    table(el, b, end) {
      el.innerHTML = `${md(b.h)}<table class="rt"><tr><th>수</th>${b.cols.map(c => `<th>${c}</th>`).join('')}</tr>${b.rows.map(r => `<tr><th>${r.toFixed(1)}</th>${b.cols.map(c => { const n = +(r + c / 100).toFixed(2); return `<td><button data-n="${n}">${Math.sqrt(n).toFixed(3)}</button></td>`; }).join('')}</tr>`).join('')}</table><div aria-live="polite"></div>`;
      el.querySelector('table').onclick = e => { const o = e.target.closest('button'); if (!o) return; const n = +o.dataset.n; if (n === b.n) { o.classList.add('ok'); el.lastChild.innerHTML = say('ok', `맞아요. $\\sqrt{${b.n.toFixed(2)}}$의 값은 $${Math.sqrt(n).toFixed(3)}$이에요.`.replace(/([2459])\$이에요/, '$1$예요')); end(); } else { o.classList.add('no'); el.lastChild.innerHTML = say('no', `그 칸은 $\\sqrt{${n.toFixed(2)}}$의 값이에요.`); } };
    },
    steps(el, b, end, all) {
      let n = 0; el.innerHTML = `<div class="pair"><h3>${md(b.d)}</h3>${tex('\\displaystyle ' + b.x, 1)}<ol class="sol"></ol><button class="btn soft">다음 줄 보기</button>${backBtn(b.back)}</div>`;
      const ol = el.querySelector('ol'), bt = el.querySelector('.btn');
      const next = () => { ol.insertAdjacentHTML('beforeend', solLine(b.lines[n++])); fit(ol); if (n === b.lines.length) { bt.remove(); end(); } };
      bt.onclick = next; if (all) while (n < b.lines.length) next();
    },
    spot(el, b, end) {
      el.classList.add('ask'); el.innerHTML = `<p>${b.q}</p><div class="opts">${b.lines.map((l, i) => `<button class="opt" data-i="${i}">${tex('\\displaystyle ' + l)}</button>`).join('')}</div><div aria-live="polite"></div>`;
      const m = el.lastChild; el.querySelector('.opts').onclick = e => { const o = e.target.closest('.opt'); if (!o || o.disabled) return; const i = +o.dataset.i;
        if (i === b.wrong) { el.querySelectorAll('.opt').forEach(x => x.disabled = true); o.classList.add('bad'); m.innerHTML = say('ok', '<p><b>찾았어요.</b></p>' + b.why); end(); }
        else m.innerHTML = say('no', i < b.wrong ? '이 줄까지는 맞아요. 그다음을 보세요.' : '이 줄보다 앞에서 먼저 틀렸어요.'); fit(m); };
    },
    pairs(el, b, end) {
      const ps = []; for (let m = 1; m * m <= Math.abs(b.c); m++) if (b.c % m === 0) { ps.push([m, b.c / m]); if (m !== b.c / m || b.c < 0) ps.push([-m, -b.c / m]); }
      el.innerHTML = `${md(b.h)}<div class="grid2">${ps.map((p, i) => `<button class="opt" data-i="${i}">${tex(`${par(p[0])}\\times${par(p[1])}`)}<small></small></button>`).join('')}</div><div aria-live="polite"></div>`;
      el.querySelector('.grid2').onclick = e => { const o = e.target.closest('.opt'); if (!o) return; const [m, n] = ps[o.dataset.i], s = m + n; o.querySelector('small').innerHTML = `합 ${tex(`${s}`)}`;
        if (s === b.b) { o.classList.add('ok'); el.lastChild.innerHTML = say('ok', `찾았어요. $${m}$${josa(m, '과', '와')} $${n}$이니까 $(x${sgn(m)})(x${sgn(n)})$${josa(1, '이에요', '예요')}.`.replace('$이니까', josa(n, '$이니까', '$니까'))); end(); }
        else { o.classList.add('no'); el.lastChild.innerHTML = say('no', `합이 $${s}$${josa(s, '이에요', '예요')}. 우리가 찾는 합은 $${b.b}$${josa(b.b, '이에요', '예요')}.`); } };
    },
    cross(el, b, end) {
      el.innerHTML = `${md(b.h)}<div class="grid2">${b.opts.map(([p, r, q, s], i) => `<button class="opt cross" data-i="${i}" aria-label="${p}, ${r}, ${q}, ${s}"><svg viewBox="0 0 150 90"><path d="M42 24L108 66M42 66L108 24" stroke="var(--sub)" stroke-width="1.5"/><text x="28" y="30" class="tA">${p}</text><text x="28" y="72" class="tA">${q}</text><text x="122" y="30" class="tC">${r}</text><text x="122" y="72" class="tC">${s}</text></svg><small></small></button>`).join('')}</div><div aria-live="polite"></div>`;
      el.querySelector('.grid2').onclick = e => { const o = e.target.closest('.opt'); if (!o) return; const [p, r, q, s] = b.opts[o.dataset.i], v = p * s + q * r; o.querySelector('small').innerHTML = tex(`${p}\\times${s}+${q}\\times${r}=${v}`); fit(el);
        if (v === b.b) { o.classList.add('ok'); el.lastChild.innerHTML = say('ok', `맞아요. 같은 줄끼리 읽어서 $(${p === 1 ? '' : p}x${sgn(r)})(${q === 1 ? '' : q}x${sgn(s)})$${josa(1, '이에요', '예요')}.`); end(); } else { o.classList.add('no'); el.lastChild.innerHTML = say('no', `$${v}$${josa(v, '이', '가')} 나왔어요. 상수항의 자리를 바꿔 볼까요?`); } fit(el); };
    },
    plug(el, b, end) {
      const [A, B, C] = b.f, f = x => A * x * x + B * x + C, sols = []; for (let x = b.from; x <= b.to; x++) if (!f(x)) sols.push(x); const got = new Set();
      el.innerHTML = `${md(b.h)}<div class="pair lab">${tex(`\\displaystyle ${poly(A, B, C)}`, 1)}<div class="v"></div><input type="range" min="${b.from}" max="${b.to}" step="1" value="${b.from}" aria-label="x에 넣을 수"><p class="muted" aria-live="polite"></p></div>`;
      const r = el.querySelector('input'), draw = () => { const x = +r.value, v = f(x); if (!v) got.add(x);
        el.querySelector('.v').innerHTML = tex(`\\displaystyle x=${x}:\\;${A === 1 ? '' : A + '\\times'}${par(x)}^2${B < 0 ? '-' : '+'}${Math.abs(B)}\\times${par(x)}${sgn(C)}=${v ? v : `\\htmlClass{hit}{0}`}`, 1);
        el.querySelector('p.muted').textContent = got.size ? `찾은 해: ${[...got].sort((a, b) => a - b).join(', ')}` : '아직 못 찾았어요. 손잡이를 움직여 보세요.'; fit(el); if (got.size === sols.length) end(); }; r.oninput = draw; draw();
    },
    line(el, b, end) {
      const seen = new Set(); el.innerHTML = `${md(b.h)}<div class="pair lab"><div class="v"></div><svg viewBox="0 0 320 70" role="img" aria-label="수직선 위의 해"><line x1="8" x2="312" y1="42" y2="42" stroke="var(--ink)" stroke-width="1.5"/>${[-2, -1, 0, 1, 2, 3, 4, 5, 6].map(n => `<line x1="${40 + (n + 1) * 40 - 20}" x2="${40 + (n + 1) * 40 - 20}" y1="38" y2="46" stroke="var(--sub)"/><text x="${40 + (n + 1) * 40 - 20}" y="62">${n < 0 ? '−' + -n : n}</text>`).slice(1, 8).join('')}<circle r="8" cy="42" class="r1" fill="var(--a)"/><circle r="8" cy="42" class="r2" fill="var(--b)"/></svg><p class="cnt" aria-live="polite"></p><label class="muted">c 바꾸기<input type="range" min="-5" max="8" step="1" value="-5"></label></div>`;
      const r = el.querySelector('input'), draw = () => { const c = +r.value, D = 16 - 4 * c, n = D > 0 ? 2 : D ? 0 : 1, q = D < 0 ? 0 : Math.sqrt(D) / 2; seen.add(n);
        el.querySelector('.v').innerHTML = tex(`\\displaystyle ${poly(1, -4, 0)}${c < 0 ? '-' : '+'}\\C{${Math.abs(c)}}=0`, 1) + tex(`b^2-4ac=16-4\\times${par(c)}=${D}`, 1);
        ['.r1', '.r2'].forEach((k, i) => { const e = el.querySelector(k); e.setAttribute('cx', 20 + (2 + (i ? q : -q) + 1) * 40); e.style.opacity = D < 0 ? 0 : 1; });
        el.querySelector('.cnt').innerHTML = `<b>${['실수인 해가 없어요', '해가 1개예요(중근)', '해가 2개예요'][n]}</b> <span class="muted">${seen.size < 3 ? `세 경우 가운데 ${seen.size}가지를 봤어요` : '세 경우를 모두 봤어요'}</span>`; fit(el); if (seen.size === 3) end(); }; r.oninput = draw; draw();
    }
  };
  const solLine = l => `<li><p>${md(l.d)}</p>${l.x ? tex('\\displaystyle ' + l.x, 1) : ''}</li>`;

  /* ---------- 풀이장 ---------- */
  const wide = matchMedia('(min-width:840px) and (orientation:landscape)');
  function padShow(on) { document.body.classList.toggle('padon', on); const b = $('#padbtn'); if (b) b.setAttribute('aria-pressed', on); Pad.show(on); fit(view); }
  const padBtn = '<button class="link" id="padbtn">풀이장</button>';
  function padFor(k, fresh) { Pad.page(k, fresh); $('#padbtn').onclick = () => { const on = !document.body.classList.contains('padon'); store[wide.matches ? 'padW' : 'padN'] = on; save(); padShow(on); }; padShow(wide.matches ? store.padW !== false : !!store.padN); }
  wide.addEventListener('change', () => { if ($('#padbtn')) padShow(wide.matches ? store.padW !== false : !!store.padN); });

  /* ---------- 화면 ---------- */
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  /* 지금 보는 단원. 배우기, 문제, 공식 화면이 함께 쓴다 */
  const cur = () => units.find(u => u.id === store.unit) || units.find(u => Object.keys(store.done).concat(Object.keys(store.at)).some(k => k.startsWith(u.id + '/'))) || units[0];
  const unitBar = () => units.length < 2 ? '' : `<div class="seg units" role="group" aria-label="단원">${units.map(u => `<button data-unit="${u.id}" aria-pressed="${u === cur()}">${u.tab || u.title}</button>`).join('')}</div>`;
  document.addEventListener('click', e => { const b = e.target.closest('[data-unit]'); if (!b) return; store.unit = b.dataset.unit; save(); route(); });
  const key = (u, l) => u.id + '/' + l.id;
  function updBox() {
    return update ? `<section class="upd"><h2>새 버전 ${esc(update.versionName)}</h2><ul>${(update.notes || []).map(n => `<li>${esc(n)}</li>`).join('')}</ul><button class="btn" id="upd">지금 업데이트</button><p class="muted" id="updmsg" aria-live="polite">${updMsg}</p></section>` : '';
  }
  const fig = '<svg class="fig" viewBox="0 0 120 120" aria-hidden="true"><rect width="80" height="80" rx="5" fill="#86b4ff"/><rect x="86" width="34" height="80" rx="5" fill="#ffa264"/><rect y="86" width="80" height="34" rx="5" fill="#ffa264"/><rect x="86" y="86" width="34" height="34" rx="5" fill="#ffd95a"/></svg>';
  function home() {
    const jump = N && store.ver && store.ver !== N.versionCode(); if (N) { store.ver = N.versionCode(); save(); }
    view.innerHTML = `<div class="top"><b class="grow">수학 길라잡이</b><button class="link" id="set">설정</button></div>${updBox()}${jump ? `<p class="say ok">새 버전 ${esc(N.versionName())}으로 바뀌었어요.</p>` : ''}${unitBar()}` + [cur()].map(u => {
      const next = u.lessons.find(l => !store.done[key(u, l)]), n = u.lessons.filter(l => store.done[key(u, l)]).length, chs = [...new Set(u.lessons.map(l => l.ch))]; let i = 0;
      return `<section><div class="hero">${md('$$' + u.hero + '$$')}<div><h1>${u.title}</h1><p>${u.goal}</p></div>${fig}<div class="cta">
      ${next ? `<a class="btn" href="#/lesson/${key(u, next)}">${n || store.at[key(u, next)] ? '이어서: ' + next.title : '처음부터 시작하기'}</a>` : `<a class="btn" href="#/make">문제 풀러 가기</a>`}<a class="btn line" href="#/check/${u.id}">${n ? '다시 진단하기' : '어디부터 할지 찾아보기'}</a></div></div>
      <p class="muted prog">${u.lessons.length}개 가운데 ${n}개를 봤어요</p>
      <div class="chs">${chs.map(c => `<section><h2>${c}</h2><ol class="path">${u.lessons.filter(l => l.ch === c).map(l => { i++; const d = store.done[key(u, l)];
        return `<li><a class="${d ? 'done' : l === next ? 'now' : ''}" href="#/lesson/${key(u, l)}"><span class="num">${d ? '✓' : i}</span><span><b>${l.title}</b><small>${l.blurb}</small></span></a></li>`; }).join('')}</ol></section>`).join('')}</div></section>`; }).join('') +
      '<p class="note">새 단원은 업데이트로 추가돼요.</p>';
    $('#set').onclick = settings; const b = $('#upd'); if (b) b.onclick = () => { $('#updmsg').textContent = '받는 중이에요.'; N.install(update.apk, update.sha256); };
  }
  /* 진단: 몇 문제로 시작할 곳을 찾는다 */
  function check(u) {
    let i = 0; const miss = [];
    view.innerHTML = `<div class="top"><a class="link" href="#/">그만하기</a><div class="grow bar"><i></i></div></div><div id="flow"></div>`;
    const flow = $('#flow'); (function next() {
      view.querySelector('.bar i').style.transform = `scaleX(${i / u.check.length})`;
      if (i === u.check.length) {
        const ls = miss.filter(q => q.to).map(q => u.lessons.find(l => l.id === q.to)), bs = miss.filter(q => q.back);
        const first = bs.length && !ls.length ? u.lessons[0] : ls[0];
        flow.innerHTML = `<h1>${miss.length ? '여기부터 보면 좋아요' : '기초가 탄탄해요'}</h1>${bs.length ? `<h2 class="gap">먼저 짧게 복습하기</h2>${bs.map(q => backBtn(q.back)).join('<br>')}` : ''}<div class="gap"><a class="btn" href="#/${first ? `lesson/${u.id}/${first.id}` : 'make'}">${first ? first.title : '문제 풀러 가기'}</a></div><p class="muted gap">${miss.length ? `${u.check.length}문제 가운데 ${u.check.length - miss.length}문제를 맞혔어요. 몰랐던 곳을 찾은 게 오늘의 수확이에요.` : '모두 맞혔어요. 문제를 풀면서 빈 곳을 찾아보세요.'}</p>`; return; }
      const q = u.check[i], cs = shuffle(q.c); flow.innerHTML = `<section class="blk ask new"><p>${md(q.q)}</p><div class="opts">${cs.map((c, j) => `<button class="opt" data-j="${j}">${md(c.h)}</button>`).join('')}<button class="opt idk" data-j="-1">잘 모르겠어요</button></div></section>`; fit(flow);
      flow.querySelector('.opts').onclick = e => { const o = e.target.closest('.opt'); if (!o) return; const c = cs[o.dataset.j]; if (!c || !c.ok) miss.push(q); i++; next(); }; })();
  }
  function settings() {
    open(`<h2 id="sheet-title">설정</h2><p>글자 크기</p><div class="seg">${[[15, '작게'], [17, '보통'], [20, '크게']].map(([v, t]) => `<button data-fs="${v}" aria-pressed="${store.fs === v}">${t}</button>`).join('')}</div>
      <p class="muted" id="ver">${N ? '버전 ' + N.versionName() : '웹에서 보는 중'}</p>${N ? '<button class="btn soft" id="chk">새 버전 확인하기</button><p class="gap">자동 업데이트</p><div class="seg"><button data-au="1" aria-pressed="' + !!store.auto + '">켜기</button><button data-au="" aria-pressed="' + !store.auto + '">끄기</button></div><p class="muted">켜 두면 새 버전을 미리 받고, 앱을 닫을 때 설치해요.</p>' : ''}<button class="btn" data-close>닫기</button>`);
    sheet.querySelectorAll('[data-fs]').forEach(b => b.onclick = () => { store.fs = +b.dataset.fs; save(); size(); sheet.querySelectorAll('[data-fs]').forEach(x => x.setAttribute('aria-pressed', x === b)); fit(view); });
    sheet.querySelectorAll('[data-au]').forEach(b => b.onclick = () => { store.auto = !!b.dataset.au; save(); N.auto(store.auto); sheet.querySelectorAll('[data-au]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
    const c = $('#chk'); if (c) c.onclick = () => { $('#ver').textContent = '확인하는 중이에요.'; N.check(true); };
  }
  const size = () => document.documentElement.style.setProperty('--fs', store.fs + 'px');

  function lesson(u, l) {
    store.unit = u.id; save();
    const k = key(u, l), total = l.blocks.length; let at = Math.min(store.at[k] || 0, total - 1);
    view.innerHTML = `<div class="top"><a class="link" href="#/">목록</a><div class="grow bar" role="progressbar" aria-label="진행"><i></i></div>${padBtn}</div><h1>${l.title}</h1><div id="flow"></div>`;
    const flow = $('#flow'); padFor(k);
    const ready = () => { const last = at === total - 1;
      dock.innerHTML = `<div>${last ? `${l.practice || l.drill ? `<a class="btn soft" href="#/${l.practice ? 'practice' : 'drill'}/${u.id}/${l.practice || l.drill}">연습하기</a>` : ''}<button class="btn" id="go">다 봤어요</button>` : '<button class="btn" id="go">다음</button>'}</div>`;
      $('#go').onclick = () => { if (last) { finish(); location.hash = '#/'; } else { at++; store.at[k] = at; save(); add(at, true); } };
      if (last) { finish(); } };
    const finish = () => { store.done[k] = 1; delete store.at[k]; save(); };
    function add(i, fresh) {
      const b = l.blocks[i], el = document.createElement('section'); el.className = 'blk' + (fresh ? ' new' : ''); flow.append(el);
      view.querySelector('.bar i').style.transform = `scaleX(${(i + 1) / total})`; view.querySelector('.bar').setAttribute('aria-valuenow', Math.round((i + 1) / total * 100));
      dock.innerHTML = '';
      if (b.t === 'say') el.innerHTML = md(b.h) + backBtn(b.back);
      if (b.t === 'sum') el.innerHTML = `<div class="sum">${md(b.h)}</div>`;
      if (b.t === 'pair') { el.innerHTML = `<div class="pair${b.fin ? ' fin' : ''}"><h3>${md(b.d)}</h3><div class="row"><span>숫자</span>${tex('\\displaystyle ' + b.n, 1)}</div><div class="row"><span>문자</span>${tex('\\displaystyle ' + b.s, 1)}</div>${b.why ? '<button class="back why">계산을 자세히 볼래요</button>' : backBtn(b.back)}</div>`;
        const w = el.querySelector('.why'); if (w) w.onclick = () => open(`<h2 id="sheet-title">${md(b.d)}</h2>${md(b.why)}${backBtn(b.back)}<button class="btn" data-close>하던 곳으로 돌아가기</button>`); }
      const last = i === at;
      if (b.t === 'ask') { if (!b.mix) b.mix = shuffle(b.c); const a = ask(el, { ...b, c: b.mix }, ready); el.classList.add('ask'); if (!last) a.solved(); }
      else if (W[b.t]) W[b.t](el, b, () => { if (at === i && !$('#go')) ready(); }, !last);
      else if (last) ready();
      fit(el); if (fresh) el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    }
    for (let i = 0; i <= at; i++) add(i, false);
    if (at) flow.lastChild.scrollIntoView({ block: 'start' });
  }

  const LV = ['쉬움', '보통', '도전'];
  function practiceList() {
    const st = store.set, left = st && st.items.some(x => !x.st);
    view.innerHTML = `<div class="top"><b>문제</b></div>${unitBar()}<h1>문제는 얼마든지 새로 만들 수 있어요</h1>
      <div class="acts"><a class="btn" href="#/make">새 문제 만들기</a>${left ? `<a class="btn soft" href="#/set">풀던 문제 이어서 풀기 (${st.items.filter(x => x.st).length}/${st.items.length})</a>` : ''}${store.wrong.length ? `<a class="btn soft" href="#/again">다시 풀 문제 ${store.wrong.length}개</a>` : ''}</div>
      <h2 class="gap">한 단계씩 도움받으며 풀기</h2><p class="muted">단계마다 고르고, 막히면 힌트를 봐요.</p>` + [cur()].map(u =>
      `<ol class="path">${Object.entries(u.practice).map(([id, p], i) => `<li><a href="#/practice/${u.id}/${id}"><span class="num">${i + 1}</span><span><b>${p.title}</b><small>${u.title}</small></span></a></li>`).join('')}</ol>`).join('');
  }
  const seed = () => Math.floor(Math.random() * 2 ** 31);
  const weak = t => { const h = store.stat[t] || []; return h.length > 2 && h.filter(x => x === 'o').length / h.length < .5; };
  function newSet(u, types, l, n) { const order = []; while (order.length < n) order.push(...shuffle(types)); store.set = { u: u.id, i: 0, items: order.slice(0, n).map(t => ({ t, l, s: seed() })) }; save(); if (location.hash === '#/set') route(); else location.hash = '#/set'; }
  function maker() {
    const u = cur(), o = Object.assign({ t: [], l: 1, n: 5 }, store.mk); o.t = o.t.filter(t => u.types[t]); const chs = [...new Set(Object.values(u.types).map(t => t.ch))];
    view.innerHTML = `<div class="top"><a class="link" href="#/practice">목록</a></div>${unitBar()}<h1>문제 만들기</h1>
      <h2 class="gap">난이도</h2><div class="seg" id="lv">${LV.map((t, i) => `<button data-v="${i + 1}">${t}</button>`).join('')}</div><h2>문제 수</h2><div class="seg" id="cn">${[5, 10, 20].map(v => `<button data-v="${v}">${v}개</button>`).join('')}</div>
      <h2>유형</h2><p class="muted">고르지 않으면 골고루 나와요.</p>${chs.map(c => `<h3 class="ch">${c}</h3><div class="chips">${Object.entries(u.types).filter(([, t]) => t.ch === c).map(([k, t]) => `<button data-t="${k}">${t.name}${weak(k) ? ' <small>자주 틀려요</small>' : ''}</button>`).join('')}</div>`).join('')}`;
    const draw = () => { view.querySelectorAll('#lv button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === o.l)); view.querySelectorAll('#cn button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === o.n)); view.querySelectorAll('[data-t]').forEach(b => b.setAttribute('aria-pressed', o.t.includes(b.dataset.t))); $('#go').textContent = `${o.t.length ? `${o.t.length}가지 유형에서` : '골고루'} ${o.n}문제 만들기`; };
    dock.innerHTML = '<div><button class="btn" id="go"></button></div>'; draw();
    view.onclick = e => { const b = e.target.closest('button'); if (!b || location.hash !== '#/make') return; if (b.dataset.t) o.t = o.t.includes(b.dataset.t) ? o.t.filter(x => x !== b.dataset.t) : [...o.t, b.dataset.t]; else if (b.parentNode.id === 'lv') o.l = +b.dataset.v; else if (b.parentNode.id === 'cn') o.n = +b.dataset.v; draw(); };
    $('#go').onclick = () => { store.mk = o; newSet(u, o.t.length ? o.t : Object.keys(u.types), o.l, o.n); };
  }

  /* 답 확인: 맞았는지와, 틀렸다면 어디를 볼지 알려 준다. inp = {k, v:[값 글자들]} */
  const near = (a, b) => Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(a));
  const same = (a, b) => a.length === b.length && a.every(x => b.some(y => near(x, y))) && b.every(x => a.some(y => near(x, y)));
  const frac = t => { const m = /^(-?\d+)(?:\/(\d+))?$/.exec(t || ''); return m && m[2] !== '0' && !/^0\d/.test(m[2] || '') ? [+m[1], +(m[2] || 1)] : null; };
  function roots(a) { if (a.k !== 'rad') return a.v.map(App.math.qv); return [1, -1].map(s => (a.p + s * a.q * Math.sqrt(a.r)) / a.s); }
  const slots = f => f.flatMap(x => typeof x === 'string' ? [] : x.over ? [...slots(x.over), ...slots(x.under)] : [x]); // 답 틀에서 빈칸만 모으기
  function judge(p, inp) {
    const M = App.math, A = p.ans;
    if (A.k === 'pick') return +inp.v[0] === A.v ? { ok: 1 } : { m: p.miss || '' };
    if (A.k === 'cells') { const cs = slots(A.f), t = inp.v.map((x, i) => x === '' && cs[i].d ? cs[i].d : x), f = t.map(frac); if (f.some((x, i) => !x || (x[1] > 1 && !cs[i].fr))) return { bad: `빈칸을 모두 채워 주세요.${cs.some(c => c.fr) ? ' 분수는 3/2처럼 써요.' : ''}` };
      const o = p.check(f.map(([n, d]) => n / d)); return o === true ? { ok: 1 } : o && typeof o === 'object' ? o : { m: '' }; }
    if (A.k === 'count') return +inp.v[0] === A.v ? { ok: 1 } : { m: '근호 안 $b^2-4ac$의 부호를 다시 확인해 보세요.' };
    let xs, simp = '';
    if (inp.k === 'rad') {
      const [a, b, c, d] = inp.v, int = /^-?\d+$/, P = a || '0', B = b || '1', S = d || '1'; if (![P, B, c, S].every(t => int.test(t || '')) || +c < 0 || +S === 0 || +B === 0) return { bad: '빈칸을 정수로 채워 주세요. 근호 안은 꼭 있어야 해요.' };
      xs = [1, -1].map(s => (+P + s * +B * Math.sqrt(+c)) / +S); if (near(xs[0], xs[1])) xs.pop(); const [o] = M.rad(+c || 1); if (o > 1 || M.gcd(M.gcd(+P, +B), +S) > 1 || +S < 0) simp = 1;
    } else { const f = inp.v.map(frac); if (f.some(v => !v)) return { bad: '빈칸을 채워 주세요. 분수는 3/2처럼 써요.' }; xs = f.map(M.qv); if (f.some(([n, d]) => M.gcd(n, d) > 1 && d > 1)) simp = 1; }
    const ts = roots(A); if (same(xs, ts)) return { ok: 1, m: simp ? '맞았어요. 더 간단히 쓰면 아래와 같아요.' : '' };
    if (A.k === 'num') { if (p.roots && p.roots.some(r => near(r, xs[0]))) return { m: '방정식의 해는 맞아요. 그런데 문제에서 물은 것에 맞는지 다시 읽어 보세요.' }; return { m: near(-xs[0], ts[0]) ? '크기는 맞아요. 부호를 다시 확인해 보세요.' : '' }; }
    if (same(xs.map(x => -x), ts)) return { m: '부호가 반대예요. 처음 식에 넣어서 0이 되는지 확인해 보세요.' };
    const hit = xs.filter(x => ts.some(t => near(x, t))).length;
    if (hit) return { m: xs.length < ts.length ? '찾은 해는 맞아요. 그런데 해가 하나 더 있어요.' : '하나는 맞았어요. 다른 하나를 처음 식에 넣어 보세요.' };
    if ([2, 3, 4, 5, .5, 1 / 3, .25, .2].some(k => same(xs.map(x => x * k), ts))) return { m: '거의 다 왔어요. 나누는 수(분모)를 다시 확인해 보세요.' };
    if (A.k === 'rad' && inp.k !== 'rad') return { m: '이 문제의 해는 정수나 분수로 떨어지지 않아요. “±√ 꼴”로 써 보세요.' };
    return { m: '' };
  }
  function answerBox(el, p, submit) {
    const A = p.ans, C = tex; if (A.k === 'count' || A.k === 'pick') { let v = ''; el.innerHTML = `<div class="${A.k === 'pick' ? 'opts' : 'seg big'}">${(A.o || ['없어요', '1개', '2개']).map((t, i) => `<button${A.k === 'pick' ? ' class="opt"' : ''} data-v="${i}">${md(t)}</button>`).join('')}</div>`; el.onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; v = b.dataset.v; el.querySelectorAll('[data-v]').forEach(x => x.setAttribute('aria-pressed', x === b)); }; return { get: () => v === '' ? null : { k: A.k, v: [v] } }; }
    const cs = A.k === 'cells' ? slots(A.f) : null;
    let k = cs ? 'cells' : A.k === 'num' ? 'num' : 'two', cur = 0; const n = { num: 1, two: 2, one: 1, rad: 4, cells: cs && cs.length }, v = { cells: cs && cs.map(() => ''), num: [''], two: ['', ''], one: [''], rad: ['', '', '', ''] };
    const show = t => { const f = /^([-+]?)(\d+)\/(\d+)$/.exec(t); return t ? C(f ? `${f[1]}\\frac{${f[2]}}{${f[3]}}` : t.replace('/', '\\,/\\,')) : ''; };
    const box = (i, l, ph = '') => `<button class="cell${i === cur ? ' on' : ''}" data-c="${i}" aria-label="${l}">${show(cs && cs[i].s && /^\d/.test(v[k][i]) ? '+' + v[k][i] : v[k][i]) || `<span>${ph}</span>`}</button>`;
    let at = 0; const lay = f => f.map(x => typeof x === 'string' ? C(x) : x.over ? `<span class="fr"><span>${lay(x.over)}</span><span>${lay(x.under)}</span></span>` : box(at, `${at + 1}번째 칸`, (at++, x.s ? '±' : x.d || ''))).join('');
    function draw() {
      at = 0; el.innerHTML = `${k === 'num' || cs ? '' : `<div class="seg" role="group" aria-label="해의 모양">${[['two', '해 2개'], ['one', '중근'], ['rad', '±√ 꼴']].map(([x, t]) => `<button data-k="${x}" aria-pressed="${x === k}">${t}</button>`).join('')}</div>`}
        <div class="ans${cs ? ' tight' : ''}">${cs ? lay(A.f) : k === 'num' ? `${A.label ? C(A.label) : ''}${box(0, '답')}${A.unit ? `<b>${A.unit}</b>` : ''}` : k === 'one' ? C('x=') + box(0, '중근') : k === 'two' ? `${C('x=')}${box(0, '한 해')}<b>또는</b>${C('x=')}${box(1, '다른 해')}` : `${C('x=')}<span class="fr"><span>${box(0, '앞의 수', '0')}${C('\\pm')}${box(1, '근호 앞의 수', '1')}${C('\\surd')}${box(2, '근호 안의 수')}</span><span>${box(3, '분모', '1')}</span></span>`}</div>
        ${cs && cs.some(c => c.s) ? '<p class="muted hintline">±가 적힌 칸에는 부호까지 써요. 양수를 쓰면 +가 저절로 붙어요.</p>' : ''}<div class="keys">${['1', '2', '3', '4', '5', '−', '⌫', '6', '7', '8', '9', '0', '/', '다음칸'].map(t => `<button data-n="${t}"${t === '⌫' ? ' aria-label="지우기"' : ''}>${t === '다음칸' ? '다음' : t}</button>`).join('')}</div>`;
    }
    const press = t => { let x = v[k][cur]; if (t === '⌫') x = x.slice(0, -1); else if (t === '다음칸') { cur = (cur + 1) % n[k]; draw(); return; } else if (t === '−') x = x.startsWith('-') ? x.slice(1) : '-' + x; else if (t === '/') { if (k !== 'rad' && (!cs || cs[cur].fr) && /\d$/.test(x) && !x.includes('/')) x += '/'; } else if (x.replace(/\D/g, '').length < 6) x += t; v[k][cur] = x; draw(); };
    el.onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.k) { k = d.k; cur = 0; draw(); } else if (d.c) { cur = +d.c; draw(); } else if (d.n) press(d.n); };
    App.key = e => { if (!el.isConnected || !shade.hidden) return; const t = /^\d$/.test(e.key) ? e.key : { '-': '−', '/': '/', Backspace: '⌫', Tab: '다음칸' }[e.key]; if (t) { e.preventDefault(); press(t); } else if (e.key === 'Enter' && !e.target.closest('#dock,.cell,.keys')) submit(); };
    draw(); return { get: () => ({ k, v: v[k] }) };
  }
  const probHtml = p => `${p.q ? `<p class="${p.tex ? '' : 'long'}">${md(p.q)}</p>` : ''}${p.tex ? tex('\\displaystyle ' + p.tex, 1) : ''}`;
  const ansTex = p => p.ans.k === 'cells' ? p.ans.tex : p.ans.k === 'count' ? `\\text{${['실수인 해가 없어요', '1개(중근)', '2개'][p.ans.v]}}` : p.ans.k === 'num' ? `${p.ans.label || ''}${App.math.qt(p.ans.v[0])}${p.ans.unit ? `\\text{ ${p.ans.unit}}` : ''}` : App.math.at(p.ans);

  /* 문제 하나를 풀고 채점한다. nav: 끝난 뒤 아래에 놓을 단추들 */
  function solve(u, it, title, backTo, nav) {
    const T = u.types[it.t], p = make(u, it.t, it.l, it.s); let hint = 0, wrong = 0, over = false; const mode = location.hash;
    view.innerHTML = `<div class="top"><a class="link" href="${backTo}">목록</a><b class="grow">${title}</b>${padBtn}</div><p class="muted">${T.name}, ${LV[it.l - 1]}</p><div class="prob${p.tex ? '' : ' free'}">${probHtml(p)}</div><section class="blk" id="ans"></section><div id="fb" aria-live="polite"></div><div id="hs"></div>`;
    scrollTo(0, 0); padFor('p', true); const fb = $('#fb'), hs = $('#hs');
    const box = answerBox($('#ans'), p, () => grade());
    const note = st => { it.st = st; const h = store.stat[it.t] = (store.stat[it.t] || []).concat(st).slice(-6); if (st !== 'o' && !store.wrong.some(w => w.s === it.s && w.t === it.t)) { store.wrong.unshift({ u: u.id, t: it.t, l: it.l, s: it.s }); store.wrong.length = Math.min(store.wrong.length, 60); } if (st === 'o' && it.again) store.wrong = store.wrong.filter(w => !(w.s === it.s && w.t === it.t)); save(); };
    function finish(st, m) {
      over = true; note(st); $('#ans').remove(); hs.innerHTML = '';
      fb.innerHTML = `${st === 'x' ? '' : say('ok', m || (st === 'o' ? '맞았어요!' : '맞았어요. 고쳐서 맞힌 게 더 오래 남아요.'))}<div class="pair gap"><h3>답</h3>${p.ans.k === 'pick' ? `<p>${md(p.ans.o[p.ans.v])}</p>` : tex('\\displaystyle ' + ansTex(p), 1)}</div><h2 class="gap">풀이</h2><ol class="sol">${p.sol.map(solLine).join('')}</ol><a class="link" href="#/lesson/${u.id}/${T.lesson}">이 내용 다시 배우기</a>`;
      dock.innerHTML = `<div>${nav.map((b, i) => `<button class="btn${i === nav.length - 1 ? '' : ' soft'}" data-i="${i}">${b[0]}</button>`).join('')}</div>`; dock.onclick = e => { const b = e.target.closest('[data-i]'); if (b) nav[b.dataset.i][1](); }; fit(view); fb.scrollIntoView({ block: 'start' });
    }
    function grade() {
      if (over) return; const inp = box.get(); if (!inp) { fb.innerHTML = say('hint', '답을 골라 주세요.'); return; } const r = judge(p, inp);
      if (r.bad) { fb.innerHTML = say('hint', r.bad); } else if (r.ok) finish(wrong || hint ? 'h' : 'o', r.m); else { wrong++; fb.innerHTML = say('no', r.m || '아직 아니에요. 힌트를 보거나 풀이장에 한 줄씩 다시 써 보세요.'); } fit(fb); if (!over) fb.scrollIntoView({ block: 'center' });
    }
    dock.innerHTML = '<div><button class="btn soft" id="hint">힌트 보기</button><button class="btn" id="go">채점하기</button></div>'; dock.onclick = null; $('#go').onclick = grade;
    $('#hint').onclick = () => { if (hint < p.hints.length) { hs.insertAdjacentHTML('beforeend', say('hint', p.hints[hint++])); if (hint === p.hints.length) $('#hint').textContent = '답과 풀이 보기'; fit(hs); hs.lastChild.scrollIntoView({ block: 'center' }); } else finish('x'); };
    fit(view);
  }
  function runSet() {
    const st = store.set; if (!st) { location.replace('#/make'); return; } const u = units.find(x => x.id === st.u) || units[0]; st.items = st.items.filter(x => u.types[x.t]);
    if (st.i >= st.items.length) return result(u, st);
    const it = st.items[st.i], go = () => { st.i++; save(); route(); }; if (it.st) return go();
    solve(u, it, `${st.i + 1} / ${st.items.length}`, '#/practice', [['비슷한 문제 더', () => { st.items.splice(st.i + 1, 0, { t: it.t, l: it.l, s: seed() }); go(); }], [st.i + 1 < st.items.length ? '다음 문제' : '결과 보기', go]]);
  }
  function result(u, st) {
    const c = k => st.items.filter(x => x.st === k).length, bad = st.items.filter(x => x.st !== 'o'), ts = [...new Set(bad.map(x => x.t))]; document.body.classList.remove('padon'); padShow(false);
    view.innerHTML = `<div class="top"><a class="link" href="#/practice">목록</a></div><h1>${st.items.length}문제를 다 풀었어요</h1><ul class="tally"><li><b>${c('o')}</b>혼자 힘으로</li><li><b>${c('h')}</b>고치거나 힌트로</li><li><b>${c('x')}</b>풀이를 봤어요</li></ul>${ts.length ? `<h2 class="gap">한 번 더 보면 좋은 곳</h2><ol class="path">${ts.map(t => `<li><a href="#/lesson/${u.id}/${u.types[t].lesson}"><span><b>${u.lessons.find(l => l.id === u.types[t].lesson).title}</b><small>${u.types[t].name}</small></span></a></li>`).join('')}</ol>` : '<p>모두 혼자 힘으로 풀었어요. 난이도를 올려 볼까요?</p>'}`;
    dock.innerHTML = `<div>${ts.length ? '<button class="btn soft" id="re">이 유형만 더</button>' : ''}<button class="btn" id="go">새 문제 만들기</button></div>`; dock.onclick = null; $('#go').onclick = () => { store.unit = u.id; save(); location.hash = '#/make'; }; if (ts.length) $('#re').onclick = () => newSet(u, ts, st.items[0].l, 5);
  }
  function again() {
    const w = store.wrong.find(x => units.some(u => u.id === x.u && u.types[x.t])); if (!w) { view.innerHTML = '<div class="top"><a class="link" href="#/practice">목록</a></div><h1>다시 풀 문제가 없어요</h1><p class="muted">틀리거나 도움받은 문제가 여기에 모여요. 혼자 힘으로 맞히면 사라져요.</p>'; return; }
    const u = units.find(x => x.id === w.u), later = () => { store.wrong = store.wrong.filter(x => x !== w && !(x.s === w.s && x.t === w.t)).concat(store.wrong.some(x => x.s === w.s && x.t === w.t) ? [{ u: w.u, t: w.t, l: w.l, s: w.s }] : []); save(); route(); };
    solve(u, { ...w, again: 1 }, `다시 풀기, ${store.wrong.length}개 남음`, '#/practice', [['다음 문제', later]]);
  }
  function practice(u, id) {
    const p = u.practice[id], pr = p.make(); let s = 0;
    view.innerHTML = `<div class="top"><a class="link" href="#/practice">목록</a><b class="grow">${p.title}</b>${padBtn}</div><div class="prob">${tex('\\displaystyle ' + pr.tex, 1)}</div><div id="flow"></div>`;
    scrollTo(0, 0);
    const flow = $('#flow'); padFor('p', true);
    function stage() {
      const st = pr.stages[s], el = document.createElement('section'); let h = 0; el.className = 'blk ask' + (s ? ' new' : ''); flow.append(el);
      ask(el, st, () => { hints.remove(); s++;
        if (s < pr.stages.length) stage();
        else { dock.innerHTML = '<div><button class="btn" id="go">다른 문제 풀기</button></div>'; $('#go').onclick = () => practice(u, id); const d = document.createElement('section'); d.className = 'blk new'; d.innerHTML = `<div class="sum"><p>끝까지 풀었어요. 이제 도움 없이 풀어 볼까요?</p></div><a class="link" href="#/drill/${u.id}/${p.drill}">답을 직접 써서 풀기</a>`; flow.append(d); d.scrollIntoView({ block: 'end' }); } });
      const hints = document.createElement('div'); hints.setAttribute('aria-live', 'polite'); el.append(hints);
      dock.innerHTML = `<div><button class="btn soft" data-back="${p.back}">개념 보기</button><button class="btn" id="hint">힌트 보기</button></div>`;
      $('#hint').onclick = () => { if (h < st.hints.length) { hints.insertAdjacentHTML('beforeend', `<div class="say hint">${md(st.hints[h++])}</div>`); if (h === st.hints.length) $('#hint').textContent = '답 보기'; }
        else { const i = st.c.findIndex(c => c.ok); el.querySelectorAll('.opt')[i].click(); return; }
        hints.lastChild.scrollIntoView({ block: 'center' }); fit(hints); };
      fit(el); if (s) el.scrollIntoView({ block: 'center' });
    }
    stage(); fit(view);
  }
  function formulas() {
    view.innerHTML = `<div class="top"><b>공식</b></div>${unitBar()}<h1>공식 모음</h1><p class="muted">기억이 안 나면 만드는 과정을 다시 보세요.</p>` + [cur()].map(u => u.formulas.map(f =>
      `<section class="fcard"><h2>${f.name}</h2>${tex('\\displaystyle ' + f.tex, 1)}${f.note ? `<p class="muted">${f.note}</p>` : ''}<a class="link" href="#/lesson/${u.id}/${f.lesson}">어떻게 나왔는지 보기</a></section>`).join('')).join('');
  }
  function route() {
    close(); dock.innerHTML = ''; dock.onclick = null; view.onclick = null; App.key = null; const [, r, uid, id] = (location.hash || '#/').split('/'), u = units.find(x => x.id === uid);
    const l = u && r === 'lesson' && u.lessons.find(x => x.id === id), pr = u && r === 'practice' && u.practice[id];
    if (r === 'drill' && u && u.types[id]) { store.set = { u: u.id, i: 0, items: [1, 1, 2, 2, 3].map(l => ({ t: id, l, s: seed() })) }; save(); location.replace('#/set'); return; }
    const page = l ? () => lesson(u, l) : pr ? () => practice(u, id) : { practice: practiceList, formulas, make: maker, set: runSet, again, check: u && (() => check(u)) }[r] || home;
    const inner = l || pr || ['make', 'set', 'again', 'check'].includes(r); document.body.classList.toggle('inner', !!inner); if (!inner || r === 'make' || r === 'check') padShow(false); scrollTo(0, 0); page();
    document.querySelectorAll('#tabs a').forEach(a => a.getAttribute('href') === '#/' + (r || '') ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    fit(view);
  }
  document.addEventListener('keydown', e => { if (App.key) App.key(e); });
  addEventListener('hashchange', route); addEventListener('resize', () => fit(document.body));

  return {
    tools: { rnd, pick, shuffle, sgn, poly, choices, josa, slots }, make, judge, tex, md, units, strict: false,
    basics: o => Object.assign(basics, o), hasBasic: k => !!basics[k], unit(u) { const o = units.find(x => x.id === u.id); if (o) Object.assign(o, u); else units.push(u); },
    start() { size(); route(); if (document.fonts) document.fonts.addEventListener('loadingdone', () => fit(document.body)); if (N) { N.auto(!!store.auto); N.check(false); } },
    // 안드로이드에서 부르는 함수들
    back() { if (!shade.hidden) { close(); return true; } if (document.body.classList.contains('inner') || !/^(#\/)?$/.test(location.hash)) { location.hash = document.body.classList.contains('inner') && /^#\/(practice|make|set|again)/.test(location.hash) ? '#/practice' : '#/'; return true; } return false; },
    onVersion(t, asked) {
      let v = null; try { v = JSON.parse(t); } catch (e) {}
      const n = asked && $('#ver');
      if (!v) { if (n) n.textContent = '지금은 확인할 수 없어요. 인터넷 연결을 확인하고 다시 눌러 주세요.'; return; }
      if (v.versionCode > N.versionCode()) { update = v; if (store.auto) N.prefetch(v.apk, v.sha256); if (n) close(); if (!document.body.classList.contains('inner')) { location.hash = '#/'; home(); fit(view); } }
      else if (n) n.textContent = '지금 버전 ' + N.versionName() + '이 가장 새것이에요.';
    },
    onInstall(m) { updMsg = m; const e = $('#updmsg'); if (e) e.textContent = m; }
  };
})();
