/* Sessions: question runner (practice / exam / review), mock tests, paper tests + photo grading, flashcards, AI explanations. */
let R = null;          // active question session
let FC = null;         // active flashcard session
let timerId = 0;
const PART_NAME = p => t('part_' + p);

/* ---------- mock test catalogue ---------- */
const MINI = (() => {
  /* tests 1-8 (Reading) and 1-4 (Listening) keep their original content: built only from the first content bank */
  const base = {p5: 160, p6: 16, p7: 28, l3: 10, l4: 10};
  const r = rng(20261208), p5 = shuffle(UNITS.p5.slice(0, base.p5), r), p7o = UNITS.p7.slice(0, base.p7);
  const singles = p7o.filter(u => SETS[u.set].k === 1), multis = p7o.filter(u => SETS[u.set].k > 1);
  const out = [];
  for (let k = 0; k < 8; k++){
    const units = [...p5.slice(k * 15, k * 15 + 15), UNITS.p6[2 * k], UNITS.p6[2 * k + 1], ...singles.filter((_, i) => i % 8 === k), multis[k]].filter(Boolean);
    const n = units.reduce((a, u) => a + u.qids.length, 0);
    out.push({id: 'r' + (k + 1), kind: 'reading', units, n, time: Math.round(n * 0.75) * 60});
  }
  /* tests 9-12: new hand-written content + fixed generated items (same seeds, so the test never changes) */
  const p5n = shuffle(UNITS.p5.slice(base.p5), rng(20261209)), p6n = UNITS.p6.slice(base.p6), p7n = UNITS.p7.slice(base.p7);
  const sn = p7n.filter(u => SETS[u.set].k === 1), mn = p7n.filter(u => SETS[u.set].k > 1);
  for (let k = 0; k < 4; k++){
    const gen5 = [0, 1, 2].map(j => GEN.unit('p5g_' + GEN.types[(k * 3 + j) % GEN.types.length] + '_' + (7000 + k * 10 + j)));
    const gen7 = [GEN.unit('p7g_' + ['inv', 'sch', 'job', 'not'][k] + '_' + (9100 + k))];
    const units = [...p5n.slice(k * 15, k * 15 + 15), ...gen5, ...p6n.slice(k * 3, k * 3 + 3), ...sn.filter((_, i) => i % 4 === k), ...gen7, ...mn.slice(k * 2, k * 2 + 2)].filter(Boolean);
    const n = units.reduce((a, u) => a + u.qids.length, 0);
    out.push({id: 'r' + (k + 9), kind: 'reading', units, n, time: Math.round(n * 0.75) * 60});
  }
  for (let k = 0; k < 4; k++){
    const units = [...UNITS.l2.slice(k * 9, k * 9 + 9), UNITS.l3[2 * k], UNITS.l3[2 * k + 1], UNITS.l4[2 * k], UNITS.l4[2 * k + 1]].filter(Boolean);
    out.push({id: 'l' + (k + 1), kind: 'listening', units, n: units.reduce((a, u) => a + u.qids.length, 0), time: 0});
  }
  for (let k = 0; k < 4; k++){
    const l2 = Array.from({length: 9}, (_, j) => GEN.unit('l2g_' + ((k * 9 + j) % L2X.length) + '_' + (5000 + k * 20 + j)));
    const l3 = [0, 1, 2].map(j => UNITS.l3[base.l3 + k * 3 + j]), l4 = [0, 1, 2].map(j => UNITS.l4[base.l4 + k * 3 + j]);
    const units = [...l2, ...l3, ...l4].filter(Boolean);
    out.push({id: 'l' + (k + 5), kind: 'listening', units, n: units.reduce((a, u) => a + u.qids.length, 0), time: 0});
  }
  return out;
})();
function fullReading(){
  const singles = shuffle([...pickFresh(UNITS.p7.filter(u => SETS[u.set].k === 1), 18), ...GEN.units('p7', 3)]);
  const p7 = [], dbl = pickFresh(UNITS.p7.filter(u => SETS[u.set].k === 2), 2), tri = pickFresh(UNITS.p7.filter(u => SETS[u.set].k === 3), 3);
  let n = 0; for (const u of singles){ if (n >= 29) break; p7.push(u); n += u.qids.length; }
  const units = [...shuffle([...pickFresh(UNITS.p5, 20), ...GEN.units('p5', 10)]), ...pickFresh(UNITS.p6, 4), ...p7, ...dbl, ...tri];
  const total = units.reduce((a, u) => a + u.qids.length, 0);
  return {id: 'full-' + Date.now().toString(36), kind: 'reading', full: true, units, n: total, time: 75 * 60};
}
function randomTest(kind){
  let units;
  if (kind === 'listening') units = [...shuffle([...pickFresh(UNITS.l2, 4), ...GEN.units('l2', 6)]), ...pickFresh(UNITS.l3, 3), ...pickFresh(UNITS.l4, 2)];
  else units = [...shuffle([...pickFresh(UNITS.p5, 8), ...GEN.units('p5', 9)]), ...pickFresh(UNITS.p6, 2), ...shuffle([...pickFresh(UNITS.p7.filter(u => SETS[u.set].k === 1), 2), ...GEN.units('p7', 1)]), ...pickFresh(UNITS.p7.filter(u => SETS[u.set].k > 1), 1)];
  const n = units.reduce((a, u) => a + u.qids.length, 0);
  return {id: 'rx' + (kind === 'listening' ? 'l' : 'r') + Date.now().toString(36), kind, rand: true, units, n, time: kind === 'listening' ? 0 : Math.round(n * 0.75) * 60};
}
function placementTest(){
  const by = d => shuffle(UNITS.p5.filter(u => u.d === d)).slice(0, d === 3 ? 6 : 7);
  const units = [...by(1), ...by(2), ...by(3), pickFresh(UNITS.p7.filter(u => SETS[u.set].k === 1), 1)[0]];
  return {id: 'placement', kind: 'placement', units, n: units.reduce((a, u) => a + u.qids.length, 0), time: 0};
}
const testTitle = tst => tst.kind === 'placement' ? t('placement') : tst.rand ? t(tst.kind === 'listening' ? 'randomL' : 'randomR') : tst.full ? t('fullReading') : tst.kind === 'listening' ? t('miniL', {n: tst.id.slice(1)}) : t('miniR', {n: tst.id.slice(1)});
function findTest(id){
  const m = MINI.find(x => x.id === id); if (m) return m;
  const p = S.paper[id]; if (!p) return null;
  const units = p.units.map(uid => GEN.unit(uid) || [...UNITS.p5, ...UNITS.p6, ...UNITS.p7, ...UNITS.l2, ...UNITS.l3, ...UNITS.l4].find(u => u.id === uid)).filter(Boolean);
  const rand = id.startsWith('rx'), n = units.reduce((a, u) => a + u.qids.length, 0);
  return {id, kind: p.kind, full: !rand, rand, units, n, time: rand ? Math.round(n * 0.75) * 60 : 75 * 60};
}

/* ---------- runner ---------- */
function startSession(o){
  stopSpeech(); clearInterval(timerId); FC = null;
  R = Object.assign({idx: 0, answers: {}, plays: {}, start: Date.now(), mode: 'practice'}, o);
  R.qlist = R.units.flatMap(u => u.qids);
  R_qnum = id => R.qlist.indexOf(id) + 1;
  if (R.time){ R.end = Date.now() + R.time * 1000; timerId = setInterval(tick, 1000); }
  renderSession(); window.scrollTo(0, 0);
}
function tick(){
  if (!R || !R.end){ clearInterval(timerId); return; }
  const left = (R.end - Date.now()) / 1000, el = $('#timer');
  if (el){ el.textContent = fmtTime(left); el.classList.toggle('warn', left < 300); }
  if (left <= 0){ clearInterval(timerId); toast(t('timeUp')); finishExam(); }
  else if (Math.round(left) % 5 === 0) saveRun();
}
const unitAnswered = u => u.qids.every(id => R.answers[id] !== undefined);
function renderSession(keepScroll){
  const y = window.scrollY, u = R.units[R.idx], exam = R.mode === 'exam' && !R.review;
  const done = R.qlist.filter(id => R.answers[id] !== undefined).length;
  let h = `<div class="qhead"><div><b>${esc(R.title)}</b>${R.title.startsWith(PART_NAME(u.part)) ? '' : ` <span class="muted small">· ${PART_NAME(u.part)}</span>`}</div>
    <div class="progress" aria-label="${done}/${R.qlist.length}"><b style="width:${done / R.qlist.length * 100}%"></b></div>
    <span class="small muted n">${exam ? done + '/' + R.qlist.length : (R.idx + 1) + '/' + R.units.length}</span>
    ${R.end ? `<span class="timer" id="timer">${fmtTime((R.end - Date.now()) / 1000)}</span>` : ''}
    <button class="btn sm ghost" data-act="quit">${t('quit')}</button></div>`;
  if (exam){
    h += `<details class="small"><summary>${t('palette')}</summary><div class="palette">${R.qlist.map((id, i) => {
      const ui = R.units.findIndex(x => x.qids.includes(id));
      return `<button data-jump="${ui}" class="${R.answers[id] !== undefined ? 'ans' : ''} ${ui === R.idx ? 'cur' : ''}">${i + 1}</button>`; }).join('')}</div></details>`;
  }
  const color = isListening(u.part) ? 'var(--blue)' : 'var(--red)';
  const note = R.review ? t('ins_review') : R.test && R.test.kind === 'placement' ? t('ins_placement')
    : exam ? t('ins_exam') + (isListening(u.part) && S.settings.strictAudio ? ' ' + t('ins_strict') : '') : t('ins_practice');
  h += howTo(u.part, color, note);
  h += unitHTML(u, R.review);
  const last = R.idx === R.units.length - 1;
  h += `<div class="spread" style="margin-top:22px">`;
  h += exam || R.review ? `<button class="btn ghost" data-act="prev" ${R.idx === 0 ? 'disabled' : ''}>← ${t('prev')}</button>` : '<span></span>';
  if (exam) h += `<div class="row">${!last ? `<button class="btn" data-act="next">${t('next')} →</button>` : ''}<button class="btn ${last ? '' : 'ghost'}" data-act="submit">${t('submit')}</button></div>`;
  else if (R.review) h += !last ? `<button class="btn" data-act="next">${t('next')} →</button>` : `<button class="btn" data-act="results">${t('backResults')}</button>`;
  else h += `<button class="btn" data-act="${last ? 'finish' : 'next'}" ${unitAnswered(u) ? '' : 'disabled'}>${last ? t('finish') : t('next') + ' →'}</button>`;
  h += `</div>`;
  appEl.innerHTML = h;
  if (keepScroll) window.scrollTo(0, y);
  saveRun();
}

/* ---------- keep the current exercise across reloads, app switches and navigation ----------
   two slots: 'exam' (a mock test) and 'cur' (practice, flashcards or verbs), so a test is never lost by doing something else */
const RUNKEY = 'toeic-coach-run';
const runs = () => { try { return JSON.parse(localStorage.getItem(RUNKEY)) || {}; } catch (e){ return {}; } };
function putRun(slot, o){
  const r = runs();
  if (o) r[slot] = Object.assign(o, {t: Date.now()}); else delete r[slot];
  try { localStorage.setItem(RUNKEY, JSON.stringify(r)); } catch (e){}
}
const rSlot = () => R.mode === 'exam' ? 'exam' : 'cur';
const unitById = id => GEN.unit(id) || (UNITS[id.split('-')[0]] || []).find(u => u.id === id);
const againFn = d => !d ? null : d.e ? practiceErrors : () => practice(d.p, d.opt);
function saveRun(parked){
  if (R){
    if (R.result || R.review || R.finished || R.source === 'paper') return;
    putRun(rSlot(), {k: 'R', parked, mode: R.mode, ctx: R.ctx, title: R.title, back: R.back, idx: R.idx, answers: R.answers, plays: R.plays, start: R.start,
      left: R.end ? Math.max(1, (R.end - Date.now()) / 1000) : 0, units: R.units.map(u => [u.id, u.qids]), again: R.againD || null,
      test: R.test ? {id: R.test.id, kind: R.test.kind, full: R.test.full, rand: R.test.rand, n: R.test.n, time: R.test.time} : null});
  } else if (FC){
    const idx = FC.idx + (FC.busy ? 1 : 0);
    putRun('cur', idx < FC.queue.length ? {k: 'FC', parked, queue: FC.queue, idx, ok: FC.ok, ko: FC.ko, seen: [...FC.seen], decks: FC.decks} : null);
  } else if (typeof VB !== 'undefined' && VB){
    const idx = VB.idx + (VB.graded ? 1 : 0);
    putRun('cur', idx < VB.queue.length ? {k: 'VB', parked, mode: VB.mode, queue: VB.queue, idx, ok: VB.ok, ko: VB.ko, seen: [...VB.seen]} : null);
  }
}
function resumeRun(slot){
  const o = runs()[slot]; if (!o) return false;
  try {
    stopSpeech(); clearInterval(timerId); R = null; FC = null; VB = null;
    if (o.k === 'R'){
      const units = o.units.map(([id, qids]) => { const u = unitById(id); return u && Object.assign({}, u, {qids}); }).filter(Boolean);
      if (!units.length || units.some(u => u.qids.some(id => !Q[id]))) throw 0;
      R = {mode: o.mode, ctx: o.ctx, title: o.title, back: o.back, idx: clamp(o.idx, 0, units.length - 1), answers: o.answers || {}, plays: o.plays || {}, start: o.start,
        units, test: o.test ? Object.assign({}, o.test, {units}) : null, againD: o.again, again: againFn(o.again)};
      R.qlist = units.flatMap(u => u.qids);
      R_qnum = id => R.qlist.indexOf(id) + 1;
      if (o.left){ R.end = Date.now() + o.left * 1000; timerId = setInterval(tick, 1000); }
      renderSession();
    } else if (o.k === 'FC'){
      const queue = o.queue.filter(id => WORDS[id]); if (o.idx >= queue.length) throw 0;
      FC = {queue, idx: o.idx, ok: o.ok, ko: o.ko, seen: new Set(o.seen), decks: o.decks, flipped: false};
      renderCard();
    } else if (o.k === 'VB'){
      const queue = o.queue.filter(id => IRV_BY[id]); if (o.idx >= queue.length) throw 0;
      VB = {mode: o.mode, queue, idx: o.idx, ok: o.ok, ko: o.ko, seen: new Set(o.seen), done: false};
      renderVerb();
    } else throw 0;
    window.scrollTo(0, 0);
    return true;
  } catch (e){ putRun(slot, null); return false; }
}
/* short description of a saved run, for the "resume" cards */
function runInfo(slot){
  const o = runs()[slot]; if (!o) return null;
  if (o.k === 'R'){
    const n = o.units.reduce((a, u) => a + u[1].length, 0), done = Object.keys(o.answers || {}).length;
    return {title: o.title, sub: o.mode === 'exam' ? t('resumeQ', {a: Math.min(n, done + 1), b: n}) + (o.left ? ' · ' + fmtTime(o.left) : '') : t('resumeQ', {a: o.idx + 1, b: o.units.length}),
      pct: o.mode === 'exam' ? done / n : o.idx / o.units.length, color: o.mode === 'exam' ? 'var(--purple)' : 'var(--red)', exam: o.mode === 'exam'};
  }
  return {title: o.k === 'FC' ? t('flashcards') : t('vbTitle'), sub: t('resumeCard', {a: o.idx + 1, b: o.queue.length}), pct: o.idx / o.queue.length, color: 'var(--amber)'};
}
function resumeCardsHTML(slots = ['exam', 'cur']){
  return slots.map(slot => {
    const i = runInfo(slot); if (!i) return '';
    return `<div class="resume" style="--c:${i.color}"><div class="grow"><span class="small muted">${i.exam ? t('inProgressExam') : t('inProgressPractice')}</span><b>${esc(i.title)}</b>
      <div class="progress"><b style="width:${Math.round(i.pct * 100)}%;background:var(--c)"></b></div><span class="small muted">${i.sub}</span></div>
      <div class="row"><button class="btn" data-resume="${slot}">${t('resume')} →</button><button class="btn sm ghost" data-discard="${slot}">${t('discard')}</button></div></div>`;
  }).join('');
}
function bindResume(onDiscard){
  $$('[data-resume]').forEach(b => b.onclick = () => { if (!resumeRun(b.dataset.resume)){ toast(t('nothing')); onDiscard(); } });
  $$('[data-discard]').forEach(b => b.onclick = () => { putRun(b.dataset.discard, null); onDiscard(); });
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') saveRun(); });
/* at launch: reopen the exercise that was on screen when the app was closed (less than 12 h ago) */
function autoResume(){
  const rs = runs(), best = ['exam', 'cur'].filter(k => rs[k] && !rs[k].parked && Date.now() - rs[k].t < 12 * 3600e3).sort((a, b) => rs[b].t - rs[a].t)[0];
  if (best && S.onboarded && resumeRun(best)) toast(t('resumeAuto'));
}
window.addEventListener('pagehide', () => saveRun());
function qStem(q, n){
  if (q.part === 'p5') return esc(q.q).replace('___', `<span class="blank">${n}</span>`);
  if (q.part === 'p6') return t('blankN', {n});
  return esc(q.q);
}
function qHTML(id, review){
  const q = Q[id], ord = order(q), a = R.answers[id], n = R_qnum(id);
  const rev = review || (R.mode !== 'exam' && a !== undefined);
  const hideTxt = q.part === 'l2' && !rev;
  let h = `<div class="q" id="q-${id}"><div class="stem"><span class="num">${n}</span>${hideTxt ? `<span class="muted">${t('l2Prompt')}</span>` : qStem(q, n)}</div><div class="opts">`;
  ord.forEach((oi, p) => {
    let cls = '';
    if (rev){ if (oi === 0) cls = 'ok'; else if (a === oi) cls = 'ko'; }
    else if (a === oi) cls = 'sel';
    h += `<button class="opt ${cls}" data-q="${id}" data-o="${oi}" ${rev ? 'disabled' : ''} aria-label="${'ABCD'[p]}"><span class="l">${'ABCD'[p]}</span><span>${hideTxt ? '' : esc(q.o[oi])}</span></button>`;
  });
  h += `</div>`;
  if (rev) h += explainHTML(q, a);
  return h + `</div>`;
}
function explainHTML(q, a){
  const ok = a === 0, cat = CATS[q.c];
  const head = ok ? t('correct') : a === undefined || a === -1 ? t('noAnswer', {l: letterOf(q, 0)}) : t('incorrect', {l: letterOf(q, 0), y: letterOf(q, a)});
  return `<div class="explain ${ok ? '' : 'ko'}"><b>${head}</b><p style="margin:6px 0 0">${esc(L(q.x))}</p>
    ${cat ? `<div class="rule"><b>${esc(L(cat.n))}</b> — ${esc(L(cat.r))}</div>` : ''}</div>`;
}
function audioHTML(u, review){
  const strict = R.mode === 'exam' && S.settings.strictAudio && !review;
  const used = R.plays[u.id] || 0, disabled = strict && used >= 1;
  let h = `<div class="audio" id="audio"><button class="btn blue" data-play="${u.id}" ${disabled ? 'disabled' : ''}>▶ ${used ? t('replay') : t('play')}</button><button class="btn sm ghost" data-act="stop">■ ${t('stop')}</button>
    <span class="wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
    <span class="small muted">${strict ? t('strictNote') : t('ttsNote')}</span></div>`;
  if (!TTS.ok) h += `<p class="explain ko">${t('noTTS')}</p>`;
  return h;
}
function transcriptHTML(u){
  if (u.part === 'l2'){ const q = Q[u.qids[0]]; return `<div class="transcript"><b>${t('transcript')}</b>\n${esc(q.q)}\n${order(q).map((oi, p) => 'ABC'[p] + '. ' + esc(q.o[oi])).join('\n')}</div>`; }
  const s = SETS[u.set];
  const txt = u.part === 'l3' ? s.s.map(([w, l]) => `${w === 'W' ? t('woman') : w === 'M2' ? t('man2') : t('man')}: ${l}`).join('\n') : s.t;
  return `<details class="transcript" ${unitAnswered(u) && R.mode !== 'exam' ? '' : ''}><summary><b>${t('transcript')}</b></summary>${esc(txt)}</details>`;
}
function unitHTML(u, review){
  const qs = u.qids.map(id => qHTML(id, review)).join('');
  const showT = review || (R.mode !== 'exam' && unitAnswered(u));
  if (isListening(u.part)){
    return `<div class="study single"><div>${audioHTML(u, review)}${showT ? transcriptHTML(u) : ''}${qs}</div></div>`;
  }
  if (u.part === 'p5') return `<div class="study single"><div>${qs}</div></div>`;
  const s = SETS[u.set];
  let docs;
  if (u.part === 'p6'){
    const txt = esc(s.t).replace(/\{(\d)\}/g, (m, k) => {
      const id = s.qids[k - 1], a = R.answers[id], n = R_qnum(id);
      const lab = a !== undefined && a !== -1 ? `${n} · ${esc(Q[id].o[a].length > 26 ? letterOf(Q[id], a) : Q[id].o[a])}` : `(${n})`;
      return `<span class="blank">${lab}</span>`;
    });
    docs = `<div class="doc"><h4>${esc(s.h)}</h4>${txt}</div>`;
  } else docs = s.docs.map(d => `<div class="doc"><h4>${esc(d.h)}</h4>${esc(d.t)}</div>`).join('');
  return `<div class="study"><div class="docs">${docs}</div><div>${qs}</div></div>`;
}
function onSessionClick(e){
  const b = e.target.closest('button,summary'); if (!b || !R) return false;
  if (b.dataset.q){
    const id = b.dataset.q, oi = +b.dataset.o;
    if (R.mode === 'exam'){ R.answers[id] = oi; renderSession(true); }
    else if (R.answers[id] === undefined){
      R.answers[id] = oi; record(id, oi, R.ctx);
      renderSession(true);
      const ex = $('#q-' + id + ' .explain'); if (ex && ex.getBoundingClientRect().bottom > innerHeight) ex.scrollIntoView({behavior: 'smooth', block: 'nearest'});
    }
    return true;
  }
  if (b.dataset.play){ playUnit(R.units[R.idx]); return true; }
  if (b.dataset.jump !== undefined){ stopSpeech(); R.idx = +b.dataset.jump; renderSession(); return true; }
  const act = b.dataset.act;
  if (!act) return false;
  if (act === 'stop'){ stopSpeech(); $('#audio')?.classList.remove('playing'); }
  else if (act === 'next'){ stopSpeech(); R.idx = Math.min(R.units.length - 1, R.idx + 1); renderSession(); window.scrollTo(0, 0); }
  else if (act === 'prev'){ stopSpeech(); R.idx = Math.max(0, R.idx - 1); renderSession(); window.scrollTo(0, 0); }
  else if (act === 'finish') finishPractice();
  else if (act === 'submit'){
    const left = R.qlist.filter(id => R.answers[id] === undefined).length;
    if (left) modal(`<h2>${t('submitQ')}</h2><p>${t('unanswered', {n: left})}</p><div class="row"><button class="btn" id="go">${t('submit')}</button><button class="btn ghost" data-close>${t('cancel')}</button></div>`, (m, close) => m.querySelector('#go').onclick = () => { close(); finishExam(); });
    else finishExam();
  }
  else if (act === 'results') showResults(R.result);
  else if (act === 'quit'){
    stopSpeech();
    if (R.mode === 'exam' && !R.review && R.source !== 'paper') modal(`<h2>${t('quitQ')}</h2><p>${t('quitExam')}</p><div class="row"><button class="btn" id="go">${t('quit')}</button><button class="btn red" id="drop">${t('discard')}</button><button class="btn ghost" data-close>${t('cancel')}</button></div>`, (m, close) => {
      m.querySelector('#go').onclick = () => { close(); saveRun(true); clearInterval(timerId); R = null; location.hash = '#tests'; route(); };
      m.querySelector('#drop').onclick = () => { close(); putRun('exam', null); clearInterval(timerId); R = null; location.hash = '#tests'; route(); };
    });
    else { const back = R.back; if (!R.review && !R.result) putRun(rSlot(), null); clearInterval(timerId); R = null; back ? (location.hash = back, route()) : route(); }
  }
  else return false;
  return true;
}
function playUnit(u){
  if (!TTS.ok){ toast(t('noTTS')); return; }
  R.plays[u.id] = (R.plays[u.id] || 0) + 1;
  const strict = R.mode === 'exam' && S.settings.strictAudio;
  speak(unitAudio(u, false), {onend: () => { $('#audio')?.classList.remove('playing'); }});
  if (strict) $$('[data-play]').forEach(b => b.disabled = true);
  $('#audio')?.classList.add('playing');
}
function finishPractice(){
  stopSpeech(); putRun('cur', null); R.finished = true;
  const ids = R.qlist, ok = ids.filter(id => R.answers[id] === 0).length;
  const wrong = ids.filter(id => R.answers[id] !== 0);
  const cats = {}; wrong.forEach(id => { const c = Q[id].c; cats[c] = (cats[c] || 0) + 1; });
  const again = R.again;
  appEl.innerHTML = `<div class="band"><h1>${t('sessionDone')}</h1>
    <div class="stats"><div class="stat"><b>${ok}/${ids.length}</b><span>${t('correctAnswers')}</span></div><div class="stat"><b>${Math.round(ok / ids.length * 100)}%</b><span>${t('accuracy')}</span></div><div class="stat"><b>${fmtTime((Date.now() - R.start) / 1000)}</b><span>${t('duration')}</span></div></div></div>
    ${wrong.length ? `<h2>${t('toReview')}</h2>${Object.entries(cats).map(([c, n]) => `<span class="chip red">${esc(L(CATS[c].n))} × ${n}</span>`).join(' ')}` : `<p>${t('perfect')}</p>`}
    <div class="row" style="margin-top:20px">${again ? `<button class="btn" id="again">${t('again')}</button>` : ''}<button class="btn ghost" id="rev">${t('reviewSession')}</button><a class="btn ghost" href="#home">${t('home')}</a></div>`;
  const prev = R;
  if (again) $('#again').onclick = again;
  $('#rev').onclick = () => { R = prev; R.review = true; R.idx = 0; R.mode = 'practice'; renderSession(); };
}
function finishExam(){
  stopSpeech(); clearInterval(timerId); putRun('exam', null);
  const res = gradeAnswers(R.test, R.answers, R.source || 'online', (Date.now() - R.start) / 1000);
  R.result = res;
  if (R.test.kind === 'placement') return finishPlacement(res);
  showResults(res);
}
function gradeAnswers(test, answers, source, dur){
  const parts = {};
  test.units.forEach(u => u.qids.forEach(id => {
    const a = answers[id]; record(id, a === undefined ? -1 : a, 'test');
    const p = parts[u.part] || (parts[u.part] = [0, 0]); p[1]++; if (a === 0) p[0]++;
  }));
  const sum = ks => ks.reduce((a, k) => [a[0] + (parts[k]?.[0] || 0), a[1] + (parts[k]?.[1] || 0)], [0, 0]);
  const rd = sum(['p5', 'p6', 'p7']), ls = sum(['l2', 'l3', 'l4']);
  const res = {id: test.id, title: testTitle(test), date: today(), source, dur: Math.round(dur || 0), parts,
    ok: rd[0] + ls[0], n: rd[1] + ls[1], r: rd[1] ? scaleR(rd[0] / rd[1]) : null, l: ls[1] ? scaleL(ls[0] / ls[1]) : null};
  if (test.kind !== 'placement'){ S.tests.push(res); save(); }
  return res;
}
function showResults(res){
  const cats = {};
  R.qlist.forEach(id => { const q = Q[id], c = cats[q.c] || (cats[q.c] = [0, 0]); c[1]++; if (R.answers[id] === 0) c[0]++; });
  appEl.innerHTML = `<div class="band"><p class="muted">${esc(res.title)} · ${res.source === 'paper' ? t('paperVersion') : t('online')}</p><h1>${t('yourScore')}: ${res.ok}/${res.n}</h1>
    <div class="stats">
      ${res.r != null ? `<div class="stat"><b>${res.r}</b><span>${t('estReading')}</span></div>` : ''}
      ${res.l != null ? `<div class="stat"><b>${res.l}</b><span>${t('estListening')}</span></div>` : ''}
      <div class="stat"><b>${Math.round(res.ok / res.n * 100)}%</b><span>${t('accuracy')}</span></div>
      ${res.dur ? `<div class="stat"><b>${fmtTime(res.dur)}</b><span>${t('duration')}</span></div>` : ''}
    </div><p class="small muted" style="margin-top:10px">${t('scaleNote')}</p></div>
    <div class="grid2"><div><h2>${t('byPart')}</h2>${Object.entries(res.parts).map(([p, [o, n]]) => meter(PART_NAME(p), o / n, isListening(p) ? 'var(--blue)' : 'var(--red)', `${o}/${n}`)).join('')}</div>
    <div><h2>${t('byCat')}</h2>${Object.entries(cats).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]).map(([c, [o, n]]) => meter(esc(L(CATS[c].n)), o / n, o / n < 0.6 ? 'var(--red)' : o / n < 0.8 ? 'var(--amber)' : 'var(--green)', `${o}/${n}`)).join('')}</div></div>
    <div class="row" style="margin-top:20px"><button class="btn" id="rev">${t('reviewAnswers')}</button><button class="btn ghost" id="revErr">${t('reviewErrors')}</button><a class="btn ghost" href="#tests">${t('backTests')}</a></div>`;
  const prev = R;
  $('#rev').onclick = () => { R = prev; R.review = true; R.idx = 0; renderSession(); window.scrollTo(0, 0); };
  $('#revErr').onclick = () => {
    const units = prev.units.map(u => Object.assign({}, u, {qids: u.qids.filter(id => prev.answers[id] !== 0)})).filter(u => u.qids.length);
    if (!units.length){ toast(t('perfect')); return; }
    R = Object.assign({}, prev, {units, review: true, idx: 0}); R.qlist = units.flatMap(u => u.qids);
    renderSession(); window.scrollTo(0, 0);
  };
}
function finishPlacement(res){
  let w = 0, tot = 0;
  R.qlist.forEach(id => { const d = Q[id].d; tot += d; if (R.answers[id] === 0) w += d; });
  const p = w / tot, lv = p < 0.3 ? 'a2' : p < 0.5 ? 'b1' : p < 0.7 ? 'b2' : p < 0.85 ? 'c1' : 'c2';
  S.profile.level = lv; S.placement = {date: today(), p}; save();
  appEl.innerHTML = `<div class="band"><h1>${t('placementDone')}</h1><p>${t('placementRes', {p: Math.round(p * 100)})}</p>
    <div class="stats"><div class="stat"><b>${t('lvl_' + lv)}</b><span>${t('estRange')}: ${LEVELS[lv].range}</span></div></div></div>
    <p>${t('placementNext')}</p><div class="row"><a class="btn" href="#home">${t('startTraining')}</a><button class="btn ghost" id="rev">${t('reviewAnswers')}</button></div>`;
  const prev = R;
  $('#rev').onclick = () => { R = prev; R.review = true; R.idx = 0; renderSession(); };
}

/* practice launchers */
function practice(part, opt = {}){
  const n = {p5: 10, p6: 2, p7: 3, l2: 10, l3: 2, l4: 2}[part];
  const units = pick(part, opt.n || n, opt);
  if (!units.length){ toast(t('nothing')); return; }
  startSession({mode: 'practice', units, title: opt.title || PART_NAME(part), again: () => practice(part, opt), againD: {p: part, opt}, back: '#practice'});
}
function practiceErrors(){
  const ids = Object.keys(S.errors).filter(id => Q[id]);
  if (!ids.length){ toast(t('noErrors')); return; }
  const groups = {};
  ids.forEach(id => { const u = unitOf(id); (groups[u.id] || (groups[u.id] = Object.assign({}, u, {qids: []}))).qids.push(id); });
  const units = shuffle(Object.values(groups)).slice(0, 12);
  units.forEach(u => u.qids.sort());
  startSession({mode: 'practice', ctx: 'errors', units, title: t('errorReview'), again: practiceErrors, againD: {e: 1}, back: '#errors'});
}
function startTest(test){
  startSession({mode: 'exam', test, units: test.units, title: testTitle(test), time: test.time, back: '#tests'});
}

/* ---------- paper tests ---------- */
function printTest(test){
  S.paper[test.id] = {kind: test.kind, units: test.units.map(u => u.id), date: today()}; save();
  R_qnum = (() => { const ql = test.units.flatMap(u => u.qids); return id => ql.indexOf(id) + 1; })();
  const title = testTitle(test);
  let h = `<h1>${esc(title)}</h1><p>${t('paperIntro', {n: test.n})}${test.time ? ' · ' + Math.round(test.time / 60) + ' min' : ''}</p>`;
  let lastPart = '';
  test.units.forEach(u => {
    if (u.part !== lastPart){ h += `<h2>${PART_NAME(u.part)}</h2>`; lastPart = u.part; }
    if (u.part === 'p6'){
      const s = SETS[u.set];
      h += `<div class="pdoc">${esc(s.t).replace(/\{(\d)\}/g, (m, k) => ` ___(${R_qnum(s.qids[k - 1])})___ `)}</div>`;
    } else if (u.part === 'p7') h += SETS[u.set].docs.map(d => `<div class="pdoc"><b>${esc(d.h)}</b>\n${esc(d.t)}</div>`).join('');
    else if (u.part === 'l3' || u.part === 'l4') h += `<p><i>${t('paperListen')}</i></p>`;
    u.qids.forEach(id => {
      const q = Q[id], n = R_qnum(id);
      if (q.part === 'l2'){ h += `<div class="pq"><b>${n}.</b> ${t('markAnswer')} (A) (B) (C)</div>`; return; }
      const stem = q.part === 'p5' ? esc(q.q) : q.part === 'p6' ? t('blankN', {n}) : esc(q.q);
      h += `<div class="pq"><b>${n}.</b> ${stem}<br>${order(q).map((oi, p) => `(${'ABCD'[p]}) ${esc(q.o[oi])}`).join('&nbsp;&nbsp; ')}</div>`;
    });
  });
  h += `<div class="sheet">${OMR.sheetSVG(title, test.n, 'ID: ' + test.id)}</div>`;
  $('#print').innerHTML = h;
  const listening = test.kind === 'listening';
  modal(`<h2>${t('paperVersion')}</h2><ol class="prose"><li>${t('paperStep1')}</li><li>${t('paperStep2')}</li>${listening ? `<li>${t('paperStep3L')}</li>` : ''}<li>${t('paperStep4')}</li></ol>
    <p class="small muted">${t('printNote')}</p>
    <div class="row"><button class="btn" id="pr">🖨 ${t('print')}</button>${listening ? `<button class="btn blue" id="aud">▶ ${t('playAll')}</button><button class="btn ghost" id="st">■ ${t('stop')}</button>` : ''}<a class="btn ghost" href="#scan" data-close>${t('gradePhoto')}</a><button class="btn ghost" data-close>${t('close')}</button></div>`,
    m => {
      m.querySelector('#pr').onclick = () => { try { window.print(); } catch (e){ toast(t('printBlocked')); } };
      if (listening){
        m.querySelector('#aud').onclick = () => speak(test.units.flatMap(u => [...unitAudio(u, true), {pause: 1500}]));
        m.querySelector('#st').onclick = stopSpeech;
      }
    });
}
async function gradePhoto(test, file, box){
  box.innerHTML = `<p>${t('readingPhoto')}</p>`;
  let res;
  try { res = await OMR.read(file, test.n); }
  catch (e){
    box.innerHTML = `<div class="explain ko"><b>${t('omrFail')}</b><p>${t('omrTips')}</p><button class="btn sm" id="manual">${t('manualEntry')}</button></div>`;
    $('#manual').onclick = () => manualSheet(test, box);
    return;
  }
  reviewSheet(test, res.answers, res.flags, box, res.preview);
}
function manualSheet(test, box){
  const n = test.units.flatMap(u => u.qids).length;
  reviewSheet(test, Array(n).fill(-1), Array(n).fill('ok'), box, null);
}
function reviewSheet(test, pos, flags, box, preview){
  const ql = test.units.flatMap(u => u.qids);
  const flagged = flags.filter(f => f !== 'ok').length;
  const draw = () => ql.map((id, i) => `<div class="${flags[i] || ''}"><span>${i + 1}</span>${'ABCD'.slice(0, Q[id].o.length).split('').map((l, j) => `<button data-i="${i}" data-j="${j}" aria-pressed="${pos[i] === j}">${l}</button>`).join('')}</div>`).join('');
  box.innerHTML = `${preview ? `<img class="preview" src="${preview}" alt="${t('detected')}">` : ''}
    <p><b>${t('omrRead', {n: ql.length})}</b> ${flagged ? `<span class="chip amber">${t('omrCheck', {n: flagged})}</span>` : ''}</p>
    <p class="small muted">${t('omrEdit')}</p><div class="omr-grid" id="og">${draw()}</div>
    <button class="btn green" id="grade">${t('gradeNow')}</button>`;
  $('#og').onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i, j = +b.dataset.j; pos[i] = pos[i] === j ? -1 : j; flags[i] = 'ok'; $('#og').innerHTML = draw(); };
  $('#grade').onclick = () => {
    const answers = {};
    ql.forEach((id, i) => { if (pos[i] >= 0 && pos[i] < Q[id].o.length) answers[id] = order(Q[id])[pos[i]]; });
    R = {mode: 'exam', test, units: test.units, answers, plays: {}, idx: 0, title: testTitle(test), source: 'paper', start: Date.now(), back: '#tests'};
    R.qlist = ql; R_qnum = id => ql.indexOf(id) + 1;
    const res = gradeAnswers(test, answers, 'paper', 0);
    R.result = res; showResults(res); window.scrollTo(0, 0);
  };
}

/* ---------- flashcards ---------- */
const INTERVALS = [0, 1, 2, 4, 7, 15, 30, 60];
const dueCards = (decks) => Object.entries(S.cards).filter(([id, c]) => WORDS[id] && c.due <= today() && (!decks || decks.includes(WORDS[id].deck))).map(([id]) => id);
/* word levels: 0 basics, 1 essential, 2 intermediate, 3 advanced */
const WLV = {a2: 0, b1: 1, b2: 2, c1: 3, c2: 3};
const cardAcc = () => { const h = (S.cardLog || []).slice(-30); return h.length >= 20 ? h.reduce((a, b) => a + b, 0) / h.length : null; };
function wordAuto(){
  let w = WLV[S.profile.level] ?? 1; const a = cardAcc();
  if (a !== null){ if (a < 0.6) w--; else if (a > 0.9 && S.cardLog.length >= 30) w++; }
  return clamp(w, 0, 3);
}
const wordTarget = () => S.settings.wordLevel === 'auto' || S.settings.wordLevel == null ? wordAuto() : +S.settings.wordLevel;
const wlvl = w => w.lvl ?? 1;
function newCards(decks, n){
  const tg = wordTarget();
  const cand = Object.values(WORDS).filter(w => !S.cards[w.id] && (!decks || decks.includes(w.deck)));
  /* daily session: only words around the learner's level; a chosen deck: everything, easiest suitable words first */
  const near = decks ? cand : cand.filter(w => Math.abs(wlvl(w) - tg) <= 1);
  return (near.length ? near : cand).map(w => ({id: w.id, s: -Math.abs(wlvl(w) - tg) * 2 + (wlvl(w) < tg ? 0.5 : 0) + Math.random()}))
    .sort((a, b) => b.s - a.s).slice(0, n).map(x => x.id);
}
const newLimit = () => { const a = cardAcc(); return Math.round(({15: 6, 30: 10, 45: 14, 60: 18}[S.profile.minutes] || 10) * LEVELS[S.profile.level].newCards * (a !== null && a < 0.6 ? 0.6 : 1)); };
function newToday(){ return Object.values(S.cards).filter(c => c.first === today()).length; }
function startCards(decks){
  stopSpeech(); R = null;
  const due = shuffle(dueCards(decks)), fresh = newCards(decks, decks ? 15 : Math.max(0, newLimit() - newToday()));
  const queue = [...due.slice(0, 60), ...fresh];
  if (!queue.length){ toast(t('noCards')); return; }
  FC = {queue: shuffle(queue), idx: 0, ok: 0, ko: 0, seen: new Set(), decks, flipped: false};
  renderCard();
}
function cardFace(w, front){
  const dir = S.settings.dir === 'mix' ? (hashStr(w.id + today()) % 2 ? 'en-fr' : 'fr-en') : S.settings.dir;
  const enSide = `<div class="w">${esc(w.en)}</div>${w.ex ? `<div class="ex">“${esc(w.ex)}”</div>` : ''}`;
  const frSide = `<div class="w">${esc(S.lang === 'en' && w.def ? w.def : w.fr)}</div>`;
  const backDetail = `<div class="def">${esc(w.fr)}</div>${w.def ? `<div class="def muted">${esc(w.def)}</div>` : ''}${w.ex ? `<div class="ex">“${esc(w.ex)}”</div>` : ''}`;
  if (dir === 'en-fr') return front ? enSide : `<div class="w">${esc(w.fr)}</div>${w.def ? `<div class="def muted">${esc(w.def)}</div>` : ''}`;
  return front ? frSide : `<div class="w">${esc(w.en)}</div>${backDetail}`;
}
function renderCard(){
  if (!FC) return;
  if (FC.idx >= FC.queue.length){
    appEl.innerHTML = `<div class="band"><h1>${t('cardsDone')}</h1><div class="stats"><div class="stat"><b style="color:var(--green)">${FC.ok}</b><span>${t('known')}</span></div><div class="stat"><b style="color:var(--red)">${FC.ko}</b><span>${t('toRelearn')}</span></div></div></div>
      <div class="row"><button class="btn" id="more">${t('moreCards')}</button><a class="btn ghost" href="#home">${t('home')}</a></div>`;
    const decks = FC.decks; $('#more').onclick = () => startCards(decks); FC = null; putRun('cur', null); return;
  }
  const w = WORDS[FC.queue[FC.idx]], c = S.cards[w.id];
  FC.flipped = false;
  appEl.innerHTML = `<div class="qhead"><b>${t('flashcards')}</b><div class="progress"><b style="width:${FC.idx / FC.queue.length * 100}%"></b></div><span class="small muted n">${FC.idx + 1}/${FC.queue.length}</span><button class="btn sm ghost" id="fcq">${t('quit')}</button></div>
  ${howTo('cards', 'var(--amber)')}
  <div class="fc-wrap">
    <div class="row small muted"><span class="chip ${c ? '' : 'amber'}">${c ? t('box', {b: c.b}) : t('newCard')}</span><span class="chip">${t('lvl' + wlvl(w))}</span><span>${esc(L((DECKS.find(d => d.id === w.deck) || {n: [t('myCards'), t('myCards')]}).n))}</span></div>
    <div class="fc-stage"><div class="fc-under"></div><div class="fc" id="fc" tabindex="0" aria-label="${t('flipHint')}">
      <span class="stamp yes">${t('know')}</span><span class="stamp no">${t('dontKnow')}</span>
      <div class="fc-in"><div class="fc-face">${cardFace(w, true)}<span class="small muted">${t('tapFlip')}</span></div><div class="fc-face fc-back">${cardFace(w, false)}</div></div>
    </div></div>
    <div class="fc-btns"><button class="round no" id="fno" aria-label="${t('dontKnow')}">✗</button><button class="round flip" id="fflip" aria-label="${t('flip')}">⟲</button><button class="round flip" id="fsay" aria-label="${t('listen')}">🔊</button><button class="round yes" id="fyes" aria-label="${t('know')}">✓</button></div>
    <p class="small muted kbd-hint"><span class="kbd">←</span> <span class="kbd">→</span> <span class="kbd">${t('space')}</span></p>
  </div>`;
  const el = $('#fc');
  const flip = () => { FC.flipped = !FC.flipped; el.classList.toggle('flip', FC.flipped); };
  $('#fflip').onclick = flip;
  $('#fyes').onclick = () => answerCard(true);
  $('#fno').onclick = () => answerCard(false);
  $('#fsay').onclick = () => speak([{text: w.en, role: 'N', seed: 0}]);
  $('#fcq').onclick = () => { FC = null; putRun('cur', null); route(); };
  saveRun();
  let x0 = null, dx = 0, moved = false;
  el.addEventListener('pointerdown', e => { x0 = e.clientX; dx = 0; moved = false; el.setPointerCapture(e.pointerId); el.classList.add('drag'); el.style.transition = 'none'; });
  el.addEventListener('pointermove', e => {
    if (x0 === null) return; dx = e.clientX - x0; if (Math.abs(dx) > 6) moved = true;
    el.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`;
    el.querySelector('.stamp.yes').style.opacity = clamp(dx / 100, 0, 1);
    el.querySelector('.stamp.no').style.opacity = clamp(-dx / 100, 0, 1);
  });
  const end = () => {
    if (x0 === null) return; x0 = null; el.classList.remove('drag'); el.style.transition = 'transform .25s';
    if (Math.abs(dx) > 100) answerCard(dx > 0);
    else { el.style.transform = ''; $$('.stamp', el).forEach(s => s.style.opacity = 0); if (!moved) flip(); }
  };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
}
function answerCard(ok){
  if (!FC || FC.busy) return;
  FC.busy = true;
  const id = FC.queue[FC.idx], el = $('#fc');
  const c = S.cards[id] || (S.cards[id] = {b: 0, n: 0, ok: 0, first: today()});
  if (c.n > 0 && c.first !== today()){ (S.cardLog = S.cardLog || []).push(ok ? 1 : 0); if (S.cardLog.length > 60) S.cardLog.shift(); }
  c.n++;
  if (ok){ c.ok++; c.b = Math.min(7, c.b + 1); c.due = addDays(today(), INTERVALS[c.b]); FC.ok++; }
  else { c.b = 1; c.due = today(); FC.ko++; if (!FC.seen.has(id)){ FC.queue.push(id); FC.seen.add(id); } }
  S.xp += ok ? 3 : 1;
  bump('cards'); save(); saveRun();
  if (el){ el.style.transition = 'transform .3s, opacity .3s'; el.style.transform = `translateX(${ok ? 600 : -600}px) rotate(${ok ? 25 : -25}deg)`; el.style.opacity = 0; }
  setTimeout(() => { if (!FC) return; FC.busy = false; FC.idx++; renderCard(); }, 260);
}
document.addEventListener('keydown', e => {
  if (!FC || e.target.matches('input,textarea,select')) return;
  if (e.key === 'ArrowRight'){ e.preventDefault(); answerCard(true); }
  else if (e.key === 'ArrowLeft'){ e.preventDefault(); answerCard(false); }
  else if (e.key === ' ' || e.key === 'Enter'){ e.preventDefault(); const el = $('#fc'); if (el){ FC.flipped = !FC.flipped; el.classList.toggle('flip', FC.flipped); } }
});
