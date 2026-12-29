/* 풀이장: S펜, 손가락, 마우스로 자유롭게 쓰는 모눈종이.
   펜을 한 번이라도 쓰면 손가락은 종이를 움직이는 데만 쓴다(손바닥 자국 막기). */
const Pad = (() => {
  const root = document.getElementById('pad'), H = 2000, HUE = ['--ink', '--red', '--a'];
  root.innerHTML = `<div class="tools"><button data-c="0" aria-label="검정 펜"><i style="background:var(--ink)"></i></button><button data-c="1" aria-label="빨강 펜"><i style="background:var(--red)"></i></button><button data-c="2" aria-label="파랑 펜"><i style="background:var(--a)"></i></button><button data-e>지우개</button><span class="sp"></span><button data-u>되돌리기</button><button data-x>모두 지우기</button><button data-f hidden>손으로 쓰기</button></div><div class="paper"><canvas></canvas></div>`;
  const q = s => root.querySelector(s), paper = q('.paper'), cv = q('canvas'), g = cv.getContext('2d');
  let notes = {}, key = '', S = [], past = [], color = 0, eraser = false, finger = true, cur = null, id = null, lastPen = 0, dpr = 1;
  const touches = new Map(); let pan = null;
  try { notes = JSON.parse(localStorage.getItem('gil-note') || '{}'); finger = localStorage.getItem('gil-pen') !== '1'; } catch (e) {}
  const save = () => { notes[key] = S; try { localStorage.setItem('gil-note', JSON.stringify(notes)); } catch (e) {} };
  const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  let ink = [];

  const seg = (s, i) => { const p = s.p, a = p[i - 1] || p[i], b = p[i]; g.strokeStyle = ink[s.c]; g.lineWidth = b[2]; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1] + (p.length === 1 ? .01 : 0)); g.stroke(); };
  function redraw() { g.setTransform(dpr, 0, 0, dpr, 0, 0); g.lineCap = g.lineJoin = 'round'; g.clearRect(0, 0, cv.width, cv.height); S.forEach(s => s.p.forEach((_, i) => seg(s, i))); }
  function size() {
    if (root.hidden || !paper.clientWidth) return; dpr = Math.min(window.devicePixelRatio || 1, 2); ink = HUE.map(css);
    const w = Math.ceil(S.reduce((m, s) => s.p.reduce((n, p) => Math.max(n, p[0] + 30), m), paper.clientWidth));
    cv.style.width = w + 'px'; cv.style.height = H + 'px'; cv.width = w * dpr; cv.height = H * dpr; redraw();
  }
  function tools() {
    root.querySelectorAll('[data-c]').forEach(b => b.setAttribute('aria-pressed', !eraser && +b.dataset.c === color)); q('[data-e]').setAttribute('aria-pressed', eraser);
    q('[data-u]').disabled = !past.length; q('[data-u]').style.opacity = past.length ? 1 : .4;
    q('[data-f]').hidden = localStorage.getItem('gil-pen') !== '1'; q('[data-f]').setAttribute('aria-pressed', finger);
  }
  const keep = () => { past.push(S.slice()); if (past.length > 60) past.shift(); };
  const at = e => { const r = cv.getBoundingClientRect(); return [+(e.clientX - r.left).toFixed(1), +(e.clientY - r.top).toFixed(1), e.pointerType === 'pen' ? +(1 + (e.pressure || .3) * 3.4).toFixed(2) : 2.4]; };
  function rub(p) { const n = S.length; S = S.filter(s => !s.p.some((b, i) => { const a = s.p[i - 1] || b, dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0; return Math.hypot(a[0] + t * dx - p[0], a[1] + t * dy - p[1]) < 10; })); if (S.length !== n) redraw(); }

  function begin(e) {
    id = e.pointerId; keep(); const er = eraser || !!(e.buttons & 34); // 펜 옆 단추나 뒤쪽 지우개
    cur = er ? { er } : { c: color, p: [at(e)] };
    if (er) rub(at(e)); else { S.push(cur); seg(cur, 0); }
  }
  function drop() { if (id === null) return; S = past.pop() || S; cur = null; id = null; redraw(); }
  function end() { if (id === null) return; if (cur.er && past.length && past[past.length - 1].length === S.length) past.pop(); cur = null; id = null; save(); tools(); }
  const mid = () => { const t = [...touches.values()]; return [t.reduce((a, b) => a + b[0], 0) / t.length, t.reduce((a, b) => a + b[1], 0) / t.length]; };

  cv.addEventListener('pointerdown', e => {
    e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) {}
    if (e.pointerType === 'touch') {
      if (Date.now() - lastPen < 600) return; // 펜을 쓰는 중에 닿은 손바닥
      touches.set(e.pointerId, [e.clientX, e.clientY]);
      if (finger && touches.size === 1 && id === null) { begin(e); return; }
      if (touches.size > 1) drop(); pan = mid(); return;
    }
    if (e.pointerType === 'pen') { lastPen = Date.now(); touches.clear(); pan = null; drop(); if (localStorage.getItem('gil-pen') !== '1') { localStorage.setItem('gil-pen', '1'); finger = false; tools(); } }
    if (id === null) begin(e);
  });
  cv.addEventListener('pointermove', e => {
    if (e.pointerType === 'pen') lastPen = Date.now();
    if (touches.has(e.pointerId)) { touches.set(e.pointerId, [e.clientX, e.clientY]); if (pan) { const m = mid(); paper.scrollLeft -= m[0] - pan[0]; paper.scrollTop -= m[1] - pan[1]; pan = m; return; } }
    if (e.pointerId !== id) return;
    let list = e.getCoalescedEvents ? e.getCoalescedEvents() : []; if (!list.length) list = [e];
    for (const v of list) { const p = at(v); if (cur.er) { rub(p); continue; } const l = cur.p[cur.p.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) < .8) continue; cur.p.push(p); seg(cur, cur.p.length - 1); }
  });
  const up = e => { touches.delete(e.pointerId); if (touches.size) pan = pan && mid(); else pan = null; if (e.pointerId === id) end(); };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', e => { if (e.pointerId === id) { drop(); tools(); } up(e); });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  root.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if ('c' in d) { color = +d.c; eraser = false; } else if ('e' in d) eraser = !eraser;
    else if ('u' in d) { if (past.length) { S = past.pop(); redraw(); save(); } }
    else if ('x' in d) { if (S.length) { keep(); S = []; redraw(); save(); } }
    else if ('f' in d) finger = !finger;
    tools(); });
  if (window.ResizeObserver) new ResizeObserver(() => { if (id === null) size(); }).observe(paper);

  return {
    page(k, fresh) { key = k; S = fresh ? [] : notes[k] || []; past = []; cur = null; id = null; touches.clear(); pan = null; paper.scrollTop = paper.scrollLeft = 0; if (fresh) save(); size(); tools(); },
    show(on) { root.hidden = !on; if (on) { size(); tools(); } },
    get strokes() { return S; }
  };
})();
