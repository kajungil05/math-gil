const App = (() => {
  const $ = s => document.querySelector(s), view = $('#view'), dock = $('#dock'), shade = $('#shade'), sheet = $('#sheet');
  const units = [], basics = {}, N = window.Native;
  let store = { done: {}, at: {}, fs: 17 }, update = null, opener = null;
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
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = a => a[rnd(0, a.length - 1)];
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const sgn = n => n < 0 ? `${n}` : `+${n}`;
  const co = n => n === 1 ? '+' : n === -1 ? '-' : sgn(n);
  const poly = (a, b, c) => `${a === 1 ? '' : a === -1 ? '-' : a}x^2${b ? co(b) + 'x' : ''}${c ? sgn(c) : ''}`;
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

  /* ---------- 풀이장 ---------- */
  const wide = matchMedia('(min-width:840px) and (orientation:landscape)');
  function padShow(on) { document.body.classList.toggle('padon', on); const b = $('#padbtn'); if (b) b.setAttribute('aria-pressed', on); Pad.show(on); fit(view); }
  const padBtn = '<button class="link" id="padbtn">풀이장</button>';
  function padFor(k, fresh) { Pad.page(k, fresh); $('#padbtn').onclick = () => { const on = !document.body.classList.contains('padon'); store[wide.matches ? 'padW' : 'padN'] = on; save(); padShow(on); }; padShow(wide.matches ? store.padW !== false : !!store.padN); }
  wide.addEventListener('change', () => { if ($('#padbtn')) padShow(wide.matches ? store.padW !== false : !!store.padN); });

  /* ---------- 화면 ---------- */
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const key = (u, l) => u.id + '/' + l.id;
  function updBox() {
    return update ? `<section class="upd"><h2>새 버전 ${esc(update.versionName)}</h2><ul>${(update.notes || []).map(n => `<li>${esc(n)}</li>`).join('')}</ul><button class="btn" id="upd">지금 업데이트</button><p class="muted" id="updmsg" aria-live="polite"></p></section>` : '';
  }
  function home() {
    view.innerHTML = `<div class="top"><b class="grow">수학 길라잡이</b><button class="link" id="set">설정</button></div>${updBox()}` + units.map(u => {
      const next = u.lessons.find(l => !store.done[key(u, l)]);
      return `<section><div class="hero">${md('$$\\A{a}x^2+\\B{b}x+\\C{c}=0$$')}<h1>${u.title}</h1><p>${u.goal}</p></div>
      ${next ? `<a class="btn" href="#/lesson/${key(u, next)}">${store.at[key(u, next)] ? '이어서 하기' : store.done[key(u, u.lessons[0])] ? '다음 이야기' : '시작하기'}</a>` : `<a class="btn" href="#/practice">연습하러 가기</a>`}
      <ol class="path">${u.lessons.map((l, i) => { const d = store.done[key(u, l)];
        return `<li><a class="${d ? 'done' : l === next ? 'now' : ''}" href="#/lesson/${key(u, l)}"><span class="num">${d ? '✓' : i + 1}</span><span><b>${l.title}</b><small>${l.blurb}${d ? ', 다 봤어요' : ''}</small></span></a></li>`; }).join('')}</ol></section>`; }).join('') +
      '<p class="note">다른 단원은 업데이트로 하나씩 추가돼요.</p>';
    $('#set').onclick = settings; const b = $('#upd'); if (b) b.onclick = () => { $('#updmsg').textContent = '받는 중이에요.'; N.install(update.apk, update.sha256); };
  }
  function settings() {
    open(`<h2 id="sheet-title">설정</h2><p>글자 크기</p><div class="seg">${[[15, '작게'], [17, '보통'], [20, '크게']].map(([v, t]) => `<button data-fs="${v}" aria-pressed="${store.fs === v}">${t}</button>`).join('')}</div>
      <p class="muted" id="ver">${N ? '버전 ' + N.versionName() : '웹에서 보는 중'}</p>${N ? '<button class="btn soft" id="chk">새 버전 확인하기</button>' : ''}<button class="btn" data-close>닫기</button>`);
    sheet.querySelectorAll('[data-fs]').forEach(b => b.onclick = () => { store.fs = +b.dataset.fs; save(); size(); sheet.querySelectorAll('[data-fs]').forEach(x => x.setAttribute('aria-pressed', x === b)); fit(view); });
    const c = $('#chk'); if (c) c.onclick = () => { $('#ver').textContent = '확인하는 중이에요.'; N.check(true); };
  }
  const size = () => document.documentElement.style.setProperty('--fs', store.fs + 'px');

  function lesson(u, l) {
    const k = key(u, l), total = l.blocks.length; let at = Math.min(store.at[k] || 0, total - 1);
    view.innerHTML = `<div class="top"><a class="link" href="#/">목록</a><div class="grow bar" role="progressbar" aria-label="진행"><i></i></div>${padBtn}</div><h1>${l.title}</h1><div id="flow"></div>`;
    const flow = $('#flow'); padFor(k);
    const ready = () => { const last = at === total - 1;
      dock.innerHTML = `<div>${last ? `${l.practice ? `<a class="btn soft" href="#/practice/${u.id}/${l.practice}">연습하기</a>` : ''}<button class="btn" id="go">다 봤어요</button>` : '<button class="btn" id="go">다음</button>'}</div>`;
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
      else if (b.t === 'area') area(el, () => { if (at === i) ready(); });
      else if (last) ready();
      fit(el); if (fresh) el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    }
    for (let i = 0; i <= at; i++) add(i, false);
    if (at) flow.lastChild.scrollIntoView({ block: 'start' });
  }

  function practiceList() {
    view.innerHTML = `<div class="top"><b>연습</b></div><h1>어떤 걸 연습할까요?</h1><p class="muted">문제는 계속 새로 나와요. 틀려도 점수는 깎이지 않아요.</p>` + units.map(u =>
      `<ol class="path">${Object.entries(u.practice).map(([id, p], i) => `<li><a href="#/practice/${u.id}/${id}"><span class="num">${i + 1}</span><span><b>${p.title}</b><small>${u.title}</small></span></a></li>`).join('')}</ol>`).join('');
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
        else { dock.innerHTML = '<div><button class="btn" id="go">다른 문제 풀기</button></div>'; $('#go').onclick = () => practice(u, id); const d = document.createElement('section'); d.className = 'blk new'; d.innerHTML = '<div class="sum"><p>끝까지 풀었어요.</p></div>'; flow.append(d); d.scrollIntoView({ block: 'end' }); } });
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
    view.innerHTML = `<div class="top"><b>공식</b></div><h1>공식 모음</h1><p class="muted">기억이 안 나면 만드는 과정을 다시 보세요.</p>` + units.map(u => u.formulas.map(f =>
      `<section class="fcard"><h2>${f.name}</h2>${tex('\\displaystyle ' + f.tex, 1)}${f.note ? `<p class="muted">${f.note}</p>` : ''}<a class="link" href="#/lesson/${u.id}/${f.lesson}">어떻게 나왔는지 보기</a></section>`).join('')).join('');
  }
  function route() {
    close(); dock.innerHTML = ''; const [, r, uid, id] = (location.hash || '#/').split('/'), u = units.find(x => x.id === uid);
    const l = u && u.lessons.find(x => x.id === id), inner = (r === 'lesson' && l) || (r === 'practice' && u && u.practice[id]);
    document.body.classList.toggle('inner', !!inner); if (!inner) padShow(false); scrollTo(0, 0);
    if (r === 'lesson' && l) lesson(u, l); else if (r === 'practice') inner ? practice(u, id) : practiceList(); else if (r === 'formulas') formulas(); else home();
    document.querySelectorAll('#tabs a').forEach(a => a.getAttribute('href') === '#/' + (r || '') ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    fit(view);
  }
  addEventListener('hashchange', route); addEventListener('resize', () => fit(document.body));

  return {
    tools: { rnd, pick, shuffle, sgn, poly, choices }, tex, md, units, strict: false,
    basics: o => Object.assign(basics, o), hasBasic: k => !!basics[k], unit: u => units.push(u),
    start() { size(); route(); if (document.fonts) document.fonts.ready.then(() => fit(document.body)); if (N) N.check(false); },
    // 안드로이드에서 부르는 함수들
    back() { if (!shade.hidden) { close(); return true; } if (document.body.classList.contains('inner') || !/^(#\/)?$/.test(location.hash)) { location.hash = document.body.classList.contains('inner') && location.hash.startsWith('#/practice') ? '#/practice' : '#/'; return true; } return false; },
    onVersion(t, asked) {
      let v = null; try { v = JSON.parse(t); } catch (e) {}
      const n = asked && $('#ver');
      if (!v) { if (n) n.textContent = '지금은 확인할 수 없어요. 인터넷 연결을 확인하고 다시 눌러 주세요.'; return; }
      if (v.versionCode > N.versionCode()) { update = v; if (n) close(); if (!document.body.classList.contains('inner')) { location.hash = '#/'; home(); fit(view); } }
      else if (n) n.textContent = '지금 버전 ' + N.versionName() + '이 가장 새것이에요.';
    },
    onInstall(m) { const e = $('#updmsg'); if (e) e.textContent = m; }
  };
})();
