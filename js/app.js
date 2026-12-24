/* One position drives everything: a step in the script, and how much of it has been read.
   The slide, the scrolling text and the audience window all follow that position. */
const KEYS = { ' ': 'play', ArrowRight: 'next', PageDown: 'next', ArrowLeft: 'back', PageUp: 'back', ArrowUp: 'faster', ArrowDown: 'slower', Home: 'start', End: 'end',
  t: 'prompter', T: 'prompter', m: 'mirror', M: 'mirror', p: 'place', P: 'place', f: 'full', F: 'full', a: 'audience', A: 'audience', '+': 'larger', '=': 'larger', '-': 'smaller', w: 'pop', W: 'pop' };
(async function () {
  const $ = (id) => document.getElementById(id), root = document.documentElement;
  const view = new URLSearchParams(location.search).get('view');
  const audience = view === 'audience', popup = view === 'prompter' && !!opener; // popup: only the teleprompter
  const trusted = (e) => location.protocol === 'file:' || e.origin === location.origin;
  const keep = { wpm: 130, fs: innerWidth < 700 ? 26 : 36, size: 42, mirror: false, top: false, shown: true };
  try { Object.assign(keep, JSON.parse(localStorage.slidesPrompter || '{}')); } catch (e) {}
  if (popup) { keep.shown = true; root.classList.add('only'); document.title = 'Teleprompter'; }
  const save = () => { try { localStorage.slidesPrompter = JSON.stringify(keep); } catch (e) {} };

  let source = $('talk')?.textContent;
  if (!source) {
    try { const r = await fetch('scripts/talk.md'); if (!r.ok) throw r; source = await r.text(); }
    catch (e) {
      root.classList.add('solo', 'audience');
      $('slide').innerHTML = '<p id="problem">The script couldn’t be loaded. Open <b>presentation.html</b> instead, or run <b>npm start</b> in this folder and open the address it prints.</p>';
      return;
    }
  }
  const talk = Talk.parse(source), steps = talk.steps.filter((s) => s.slide < SLIDES.length);
  if (talk.slides.length !== SLIDES.length) console.warn(`The script has ${talk.slides.length} slides, but js/slides.js has ${SLIDES.length}.`);
  const title = (i) => talk.slides[i]?.title || '';

  /* ---------- Slide ---------- */
  let drawn = -1;
  function paint(slide, step) {
    const box = $('slide'), fresh = slide !== drawn;
    if (fresh) { box.innerHTML = slideSVG(slide, title(slide)); drawn = slide; }
    // A script with fewer paragraphs than the slide has steps still ends on the full slide.
    const last = steps.filter((s) => s.slide === slide).length - 1, now = step >= last ? maxStep(slide) : step;
    const apply = () => box.querySelectorAll('[data-from]').forEach((g) => g.classList.toggle('on', now >= +g.dataset.from && now <= +(g.dataset.to ?? 99)));
    if (fresh) { box.classList.add('instant'); apply(); box.getBoundingClientRect(); box.classList.remove('instant'); } else apply();
  }

  /* ---------- Audience window ---------- */
  if (audience) {
    root.classList.add('solo', 'audience'); document.title = 'Slides';
    paint(0, 0);
    addEventListener('message', (e) => { if (trusted(e) && e.source === opener && e.data?.deck === 'at') paint(e.data.slide, e.data.step); });
    const tell = (m) => opener?.postMessage({ deck: 'do', ...m }, '*');
    tell({}); setInterval(() => tell({}), 1000); // says hello again if the main window was reloaded
    addEventListener('keydown', (e) => {
      if (e.key === 'f') return document.documentElement.requestFullscreen?.();
      if (KEYS[e.key]) { e.preventDefault(); tell({ key: e.key, shift: e.shiftKey }); }
    });
    $('stage').onclick = () => tell({ key: 'ArrowRight' });
    return;
  }

  /* ---------- Script ---------- */
  const text = document.createElement('div'), blocks = [];
  const add = (parent, tag, cls, s) => { const el = document.createElement(tag); if (cls) el.className = cls; el.textContent = s; parent.append(el); return el; };
  let slideNo = -1;
  for (const sec of talk.sections) {
    const part = document.createElement('div'); text.append(part);
    if (sec.notes) {
      part.className = 'notes'; add(part, 'h2', '', sec.title);
      sec.blocks.forEach((b) => add(part, 'p', b.type === 'cue' ? 'cue' : '', (b.type === 'item' ? '• ' : '') + b.text));
      continue;
    }
    if (++slideNo >= SLIDES.length) continue;
    let block = null, spoken = false;
    const open = () => { block = document.createElement('div'); block.className = 'step'; part.append(block); blocks.push(block); spoken = false; };
    open();
    const h = add(block, 'h2', '', ''); add(h, 'b', '', `Slide ${slideNo + 1}`); h.append(sec.title);
    for (const b of sec.blocks) { if (spoken) open(); add(block, 'p', b.type === 'cue' ? 'cue' : '', b.text); spoken = b.type !== 'cue'; }
  }
  text.lastElementChild.classList.add('last');
  $('scroll').append(text);
  talk.slides.slice(0, SLIDES.length).forEach((s, i) => $('jump').add(new Option(`${i + 1}. ${s.title}`, i)));

  /* ---------- Position ---------- */
  let at = 0, part = 0, playing = false, last = 0, elapsed = 0, user = 0, frame = 0, shown = -1, lock = null, second = null, tops = [];
  const box = $('scroll'), line = () => box.clientHeight * .3;
  const measure = () => { const base = text.getBoundingClientRect().top; tops = blocks.map((b) => { const r = b.getBoundingClientRect(); return [r.top - base, r.height]; }); };
  const target = () => tops[at][0] + part * tops[at][1] - line() + 6;
  const clock = (t) => { t = Math.max(0, Math.round(t)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
  const send = () => second?.postMessage({ deck: 'at', slide: steps[at].slide, step: steps[at].step }, '*');


  /* ---------- Teleprompter window ----------
     While it is open, that window does the scrolling and keeps the time. This window follows it,
     and passes on the keys. When it closes, this window carries on from the same place. */
  let remote = null, given = false, putBack = false, ignore = 0;
  const state = () => ({ at, part, elapsed, playing, wpm: keep.wpm, fs: keep.fs, mirror: keep.mirror });
  const adopt = (s) => { at = Math.max(0, Math.min(steps.length - 1, s.at)); part = s.part; elapsed = s.elapsed; keep.wpm = s.wpm; keep.fs = s.fs; keep.mirror = s.mirror; };
  let latest = null;
  function report(kind) { if (popup && given) opener?.postMessage({ deck: kind, state: state(), putBack }, '*'); }
  function follow(w, s) { // main window: the teleprompter window is in charge
    const fresh = remote !== w;
    if (fresh) { if (playing) play(false); remote = w; }
    if (s) { latest = s; adopt(s); }
    if (fresh) layout(); else show();
  }
  function dock(visible) { // main window: in charge again
    if (!remote) return;
    const s = latest; remote = null; ignore = performance.now() + 1500; keep.shown = visible;
    if (s) adopt(s);
    layout(); if (s?.playing) play(true);
  }
  let hush; const note = (s) => { $('note').textContent = s; $('note').hidden = false; clearTimeout(hush); hush = setTimeout(() => { $('note').hidden = true; }, 6000); };
  const openView = (name, size) => {
    const u = new URL(location.href); u.searchParams.set('view', name); u.hash = '';
    const w = open(u, name, size); if (!w) note('The browser blocked the new window. Allow pop-ups for this page, then try again.');
    return w;
  };

  function show() {
    const s = steps[at];
    if (shown !== at) {
      blocks[shown]?.classList.remove('now'); blocks[at].classList.add('now'); shown = at;
      if (!popup) paint(s.slide, s.step);
      send(); report('state');
      $('where').textContent = `Slide ${s.slide + 1} / ${SLIDES.length}`; $('count').textContent = `${s.slide + 1} / ${SLIDES.length}`;
      $('upnext').textContent = s.slide + 1 < SLIDES.length ? `Next: ${title(s.slide + 1)}` : 'Last slide';
      $('jump').value = s.slide;
      try { history.replaceState(null, '', `#${s.slide + 1}`); } catch (e) {}
    }
    $('elapsed').textContent = clock(elapsed);
    $('left').textContent = '−' + clock(Talk.secondsLeft(steps, at, part, keep.wpm));
  }
  const run = () => { if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); } };
  function tick(now) {
    frame = 0;
    const dt = Math.min(.25, Math.max(0, now - last) / 1000); last = now;
    const free = now > user; // false while the speaker scrolls by hand
    if (playing) {
      elapsed += dt;
      if (free) {
        part += dt / Talk.seconds(steps[at], keep.wpm);
        while (part >= 1) { if (at === steps.length - 1) { part = 1; play(false); break; } part -= 1; at++; }
      }
      show();
    }
    let moving = false;
    if (keep.shown && !remote && free) {
      const gap = target() - box.scrollTop;
      moving = Math.abs(gap) > 1;
      box.scrollTop += Math.abs(gap) < 3 ? gap : gap * Math.min(1, dt * 9);
      const max = box.scrollHeight - box.clientHeight;
      if ((box.scrollTop <= 0 && gap < 0) || (box.scrollTop >= max - 1 && gap > 0)) moving = false;
    } else if (!free) moving = true;
    if (playing || moving) { frame = requestAnimationFrame(tick); }
  }
  const go = (i, f = 0) => { at = Math.max(0, Math.min(steps.length - 1, i)); part = f; user = 0; show(); run(); };
  const first = (slide) => steps.findIndex((s) => s.slide === slide);
  function play(on) {
    if (on && at === steps.length - 1 && part >= 1) { at = 0; part = 0; elapsed = 0; }
    playing = on; $('play').textContent = on ? 'Pause' : 'Start';
    if (on) { user = 0; navigator.wakeLock?.request('screen').then((l) => { if (playing) lock = l; else l.release(); }).catch(() => {}); run(); }
    else { lock?.release().catch(() => {}); lock = null; }
    show();
  }
  // Scrolling by hand moves the slide too.
  const byHand = () => { user = performance.now() + 200; };
  ['wheel', 'touchstart', 'touchmove'].forEach((n) => box.addEventListener(n, byHand, { passive: true }));
  box.addEventListener('scroll', () => {
    if (performance.now() > user) return;
    user = performance.now() + 200;
    const y = box.scrollTop + line();
    let i = tops.findLastIndex(([top]) => top <= y); if (i < 0) i = 0;
    at = i; part = Math.max(0, Math.min(.98, (y - tops[i][0]) / tops[i][1])); show(); if (playing) run();
  }, { passive: true });

  /* ---------- Layout ---------- */
  function layout() {
    const tall = innerHeight > innerWidth, side = tall ? 'below' : keep.top ? 'top' : 'right';
    ['below', 'top', 'right'].forEach((c) => root.classList.toggle(c, c === side));
    root.classList.toggle('solo', !keep.shown || !!remote); root.classList.toggle('mirrored', keep.mirror);
    root.style.setProperty('--size', keep.size + '%'); root.style.setProperty('--fs', keep.fs + 'px');
    $('mirror').setAttribute('aria-pressed', keep.mirror); $('place').textContent = keep.top ? 'Move to side' : 'Move to top'; $('place').hidden = tall;
    $('split').setAttribute('aria-orientation', side === 'right' ? 'vertical' : 'horizontal'); $('split').setAttribute('aria-valuenow', keep.size);
    $('wpm').textContent = keep.wpm + ' wpm'; save(); settle(); show();
  }
  function settle() { if (!keep.shown || remote) return; const begun = at || part || playing; measure(); if (begun) box.scrollTop = target(); }
  const resize = (percent) => { keep.size = Math.round(Math.max(20, Math.min(75, percent))); layout(); };
  $('split').addEventListener('pointerdown', (e) => {
    $('split').setPointerCapture(e.pointerId);
    const drag = (m) => resize(root.classList.contains('right') ? (1 - m.clientX / innerWidth) * 100 : root.classList.contains('top') ? m.clientY / innerHeight * 100 : (1 - m.clientY / innerHeight) * 100);
    $('split').onpointermove = drag; $('split').onpointerup = $('split').onpointercancel = () => { $('split').onpointermove = null; };
  });
  $('split').addEventListener('keydown', (e) => {
    const d = { ArrowLeft: 3, ArrowDown: root.classList.contains('top') ? 3 : -3, ArrowRight: -3, ArrowUp: root.classList.contains('top') ? -3 : 3 }[e.key];
    if (d) { e.preventDefault(); e.stopPropagation(); resize(keep.size + d); }
  });
  let nap; const wake = () => { root.classList.add('awake'); clearTimeout(nap); nap = setTimeout(() => root.classList.remove('awake'), 2500); };
  addEventListener('pointermove', wake); addEventListener('pointerdown', wake);

  /* ---------- Commands ---------- */
  const DO = {
    play: () => play(!playing), next: () => go(at + 1), back: () => go(at - 1),
    nextSlide: () => { const i = first(steps[at].slide + 1); if (i > 0) go(i); }, backSlide: () => go(first(Math.max(0, steps[at].slide - (steps[at].step ? 0 : 1)))),
    start: () => go(0), end: () => go(steps.length - 1),
    slower: () => { keep.wpm = Math.max(70, keep.wpm - 5); layout(); }, faster: () => { keep.wpm = Math.min(220, keep.wpm + 5); layout(); },
    smaller: () => { keep.fs = Math.max(18, keep.fs - 3); layout(); }, larger: () => { keep.fs = Math.min(90, keep.fs + 3); layout(); },
    mirror: () => { keep.mirror = !keep.mirror; layout(); }, place: () => { keep.top = !keep.top; layout(); },
    prompter: () => { keep.shown = !keep.shown; layout(); if (keep.shown) $('scroll').focus({ preventScroll: true }); else { document.activeElement?.blur(); root.classList.remove('awake'); } },
    more: () => { const x = $('extra'); x.hidden = !x.hidden; $('more').setAttribute('aria-expanded', !x.hidden); settle(); },
    reset: () => { play(false); elapsed = 0; go(0); },
    audience: () => { second = openView('audience', 'width=1280,height=760') || second; },
    pop: () => { // the new window says hello when it is ready, and only then does this one hide the text
      if (popup) { putBack = true; report('bye'); setTimeout(close, 400); } // the main window closes this one when it has taken over
      else if (remote) { const w = remote; dock(true); w.close(); }
      else openView('prompter', 'width=760,height=720');
    },
    full: () => { if (document.fullscreenElement) document.exitFullscreen(); else root.requestFullscreen?.().catch(() => {}); },
  };
  const HERE = ['pop', 'prompter', 'audience', 'full'];
  function act(name) {
    if (popup && ['prompter', 'audience', 'place'].includes(name)) return;
    if (!remote || HERE.includes(name)) return DO[name === 'prompter' && remote ? 'pop' : name]();
    remote.postMessage({ deck: 'act', name }, '*');
  }
  function key(k, shift) {
    const name = KEYS[k]; if (!name) return false;
    act(shift && name === 'next' ? 'nextSlide' : shift && name === 'back' ? 'backSlide' : name); return true;
  }
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-do]'); if (b) act(b.dataset.do); else if (e.target.closest('#stage')) act('next'); });
  $('jump').onchange = (e) => { go(first(+e.target.value)); e.target.blur(); };
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.target.tagName === 'SELECT') return;
    if ((e.key === ' ' || e.key === 'Enter') && e.target.tagName === 'BUTTON') return;
    if (key(e.key, e.shiftKey)) e.preventDefault();
  });
  addEventListener('message', (e) => {
    const d = e.data; if (!d?.deck || !trusted(e) || !e.source || e.source === window) return;
    if (popup) {
      if (e.source !== opener) return;
      if (d.deck === 'take' && !given) { adopt(d.state); given = true; layout(); if (d.state.playing) play(true); report('state'); }
      else if (d.deck === 'act' && DO[d.name]) act(d.name);
      return;
    }
    if (d.deck === 'do') { second = e.source; if (d.key) key(d.key, d.shift); else send(); } // audience window
    else if (d.deck === 'hello') { const s = remote ? latest || state() : state(); e.source.postMessage({ deck: 'take', state: s }, '*'); follow(e.source, s); }
    else if (d.deck === 'state') { if (performance.now() > ignore) follow(e.source, d.state); }
    else if (d.deck === 'bye' && e.source === remote) {
      latest = d.state;
      if (d.putBack) { dock(true); e.source.close(); }
      else setTimeout(() => { if (remote?.closed) dock(false); }, 150); // not when it is only reloading
    }
  });
  if (popup) {
    const hello = () => { if (!given) opener?.postMessage({ deck: 'hello' }, '*'); else report('state'); };
    hello(); setInterval(hello, 1000); // also tells a main window that was reloaded
    addEventListener('pagehide', () => report('bye'));
  } else setInterval(() => { if (remote?.closed) dock(false); }, 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && playing) navigator.wakeLock?.request('screen').then((l) => { lock = l; }).catch(() => {}); });
  addEventListener('resize', layout);

  const from = first(parseInt(location.hash.slice(1), 10) - 1);
  if (from > 0) at = from;
  if (popup) { $('pop').textContent = 'Put back'; $('pop').title = 'Back to the main window (W)'; $('pop').classList.add('strong'); }
  layout();
  document.fonts?.ready.then(settle);
})();
