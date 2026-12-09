/* Core: utilities, state, question registry, statistics, adaptivity, daily goals, speech. */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const appEl = $('#app');
const pad = n => String(n).padStart(2, '0');
const dstr = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => dstr(new Date());
const pdate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const x = pdate(s); x.setDate(x.getDate() + n); return dstr(x); };
const daysBetween = (a, b) => Math.round((pdate(b) - pdate(a)) / 864e5);
function hashStr(s){ let h = 2166136261; for (let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed){ let a = (seed >>> 0) || 1; return () => { a ^= a << 13; a >>>= 0; a ^= a >>> 17; a ^= a << 5; a >>>= 0; return a / 4294967296; }; }
function shuffle(arr, r = Math.random){ const a = arr.slice(); for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const round5 = x => Math.round(x / 5) * 5;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const fmtTime = s => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${pad(s % 60)}`; };

/* ---------- state ---------- */
const KEY = 'toeic-coach-v1';
const DEF = () => ({
  v: 1, lang: (navigator.language || 'fr').toLowerCase().startsWith('fr') ? 'fr' : 'en', onboarded: false,
  profile: {level: 'b1', target: 785, exam: '', minutes: 30},
  cards: {}, cardLog: [], irr: {}, custom: [], qs: {}, errors: {}, days: {}, tests: [], log: [], xp: 0, writing: [], paper: {}, placement: null,
  settings: {rate: 1, accent: 'mix', dir: 'en-fr', strictAudio: true, wordLevel: 'auto'}
});
let S = DEF();
function load(){
  try {
    const raw = localStorage.getItem(KEY);
    if (raw){
      const o = JSON.parse(raw), d = DEF();
      S = Object.assign(d, o);
      S.profile = Object.assign(d.profile, o.profile || {});
      S.settings = Object.assign(d.settings, o.settings || {});
    }
  } catch (e){ S = DEF(); }
  if (typeof GEN !== 'undefined'){ GEN.restore(); GEN.prune(); }
}
let saveWarned = false;
function save(){
  S.updated = Date.now();
  const json = JSON.stringify(S);
  try { localStorage.setItem(KEY, json); }
  catch (e){ if (!saveWarned){ saveWarned = true; setTimeout(() => toast(t('saveFail')), 50); } }
  IDB.put(json);
}
/* second copy of the progress in IndexedDB: if local storage is ever emptied, the app restores from it */
const IDB = {
  hold: true, timer: 0, db: null,
  open(){
    if (!this.db) this.db = new Promise((ok, ko) => {
      if (!window.indexedDB) return ko();
      const r = indexedDB.open('toeic-coach', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => ok(r.result); r.onerror = () => ko();
    });
    return this.db;
  },
  put(json){
    if (this.hold) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.open().then(db => db.transaction('kv', 'readwrite').objectStore('kv').put(json, KEY)).catch(() => {}), 800);
  },
  get(){
    return this.open().then(db => new Promise(ok => { const r = db.transaction('kv').objectStore('kv').get(KEY); r.onsuccess = () => ok(r.result || null); r.onerror = () => ok(null); })).catch(() => null);
  }
};

/* ---------- i18n ---------- */
const t = (k, v) => {
  let s = (I18N[S.lang] || {})[k] ?? I18N.fr[k] ?? k;
  if (v) for (const x in v) s = s.split('{' + x + '}').join(v[x]);
  return s;
};
const L = a => Array.isArray(a) ? (S.lang === 'en' ? a[1] : a[0]) : a;

/* ---------- levels ---------- */
const LEVELS = {
  a2: {base: 300, diff: 1.1, range: '< 400', newCards: 0.8, wl: 1},
  b1: {base: 500, diff: 1.6, range: '400–600', newCards: 1, wl: 2},
  b2: {base: 700, diff: 2.1, range: '600–785', newCards: 1.1, wl: 2},
  c1: {base: 850, diff: 2.6, range: '785–900', newCards: 1.2, wl: 3},
  c2: {base: 930, diff: 2.9, range: '900+', newCards: 1.2, wl: 3}
};

/* ---------- registry ---------- */
const Q = {}, SETS = {}, UNITS = {p5: [], p6: [], p7: [], l2: [], l3: [], l4: []};
P5.forEach((it, i) => { const id = 'p5-' + i; Q[id] = {id, part: 'p5', c: it.c, d: it.d, q: it.q, o: it.o, x: it.x}; UNITS.p5.push({id, part: 'p5', qids: [id], d: it.d}); });
P6.forEach((s, i) => {
  const sid = 'p6-' + i;
  const qids = s.q.map((qq, j) => { const id = sid + '-' + j; Q[id] = {id, part: 'p6', c: qq.c, d: 2, q: '', blank: j + 1, o: qq.o, x: qq.x, set: sid}; return id; });
  SETS[sid] = {id: sid, part: 'p6', h: s.h, t: s.t, qids}; UNITS.p6.push({id: sid, part: 'p6', qids, d: 2, set: sid});
});
P7.forEach((s, i) => {
  const sid = 'p7-' + i, d = s.k > 1 ? 3 : 2;
  const qids = s.q.map((qq, j) => { const id = sid + '-' + j; Q[id] = {id, part: 'p7', c: qq.c, d, q: qq.q, o: qq.o, x: qq.x, set: sid}; return id; });
  SETS[sid] = {id: sid, part: 'p7', k: s.k, docs: s.docs, qids}; UNITS.p7.push({id: sid, part: 'p7', qids, d, set: sid});
});
L2.forEach((it, i) => { const id = 'l2-' + i; Q[id] = {id, part: 'l2', c: 'l2', d: 1, q: it.q, o: it.o, x: it.x}; UNITS.l2.push({id, part: 'l2', qids: [id], d: 1}); });
L3.forEach((s, i) => {
  const sid = 'l3-' + i;
  const qids = s.q.map((qq, j) => { const id = sid + '-' + j; Q[id] = {id, part: 'l3', c: 'l34', d: 2, q: qq.q, o: qq.o, x: qq.x, set: sid}; return id; });
  SETS[sid] = {id: sid, part: 'l3', s: s.s, qids}; UNITS.l3.push({id: sid, part: 'l3', qids, d: 2, set: sid});
});
L4.forEach((s, i) => {
  const sid = 'l4-' + i;
  const qids = s.q.map((qq, j) => { const id = sid + '-' + j; Q[id] = {id, part: 'l4', c: 'l34', d: 2, q: qq.q, o: qq.o, x: qq.x, set: sid}; return id; });
  SETS[sid] = {id: sid, part: 'l4', h: s.h, t: s.t, qids}; UNITS.l4.push({id: sid, part: 'l4', qids, d: 2, set: sid});
});
const unitOf = qid => { const q = Q[qid]; if (q.gen) return GEN.unit(GEN.uidOfQ(qid)); return q.set ? UNITS[q.part].find(u => u.set === q.set) : UNITS[q.part].find(u => u.id === qid); };
const isListening = part => part[0] === 'l';
/* display order of options: seeded per question, stable everywhere (screen, print, photo grading) */
function order(q){
  if (q._ord) return q._ord;
  const idx = [...q.o.keys()];
  q._ord = q.o.every(o => /^\[\d\]$/.test(o)) ? idx.sort((a, b) => q.o[a].localeCompare(q.o[b])) : shuffle(idx, rng(hashStr(q.id)));
  return q._ord;
}
const letterOf = (q, oi) => 'ABCD'[order(q).indexOf(oi)];

/* vocabulary registry */
const WORDS = {};
DECKS.forEach(dk => dk.w.forEach((w, i) => { WORDS[dk.id + ':' + i] = {id: dk.id + ':' + i, deck: dk.id, en: w[0], fr: w[1], def: w[2], ex: w[3], lvl: w[4]}; }));
function syncCustom(){
  Object.keys(WORDS).filter(k => k.startsWith('my:')).forEach(k => delete WORDS[k]);
  S.custom.forEach((w, i) => { if (w) WORDS['my:' + i] = {id: 'my:' + i, deck: 'my', en: w.en, fr: w.fr, def: w.def || '', ex: w.ex || '', lvl: 1}; });
}

/* ---------- statistics ---------- */
function bump(k, n = 1){
  const d = ensureDay();
  d[k] = (d[k] || 0) + n;
  checkDayDone();
}
function record(id, choice, ctx){
  const q = Q[id], ok = choice === 0;
  const r = S.qs[id] || (S.qs[id] = {n: 0, ok: 0});
  r.n++; if (ok) r.ok++; r.last = ok; r.t = Date.now();
  S.log.push({id, ok, t: Date.now()});
  if (S.log.length > 900) S.log.splice(0, S.log.length - 900);
  if (!ok) S.errors[id] = {t: Date.now(), c: choice};
  else if (S.errors[id]) delete S.errors[id];
  const g = q.part === 'p5' ? 'p5' : isListening(q.part) ? 'listen' : 'read';
  bump(g);
  if (ctx === 'errors') bump('err');
  S.xp += ok ? 10 : 2;
  save();
  return ok;
}
function catStats(){
  const cs = {};
  for (const id in S.qs){
    const q = Q[id]; if (!q) continue;
    const c = cs[q.c] || (cs[q.c] = {n: 0, ok: 0});
    c.n += S.qs[id].n; c.ok += S.qs[id].ok;
  }
  return cs;
}
function partStats(){
  const ps = {};
  for (const id in S.qs){
    const q = Q[id]; if (!q) continue;
    const p = ps[q.part] || (ps[q.part] = {n: 0, ok: 0});
    p.n += S.qs[id].n; p.ok += S.qs[id].ok;
  }
  return ps;
}
const scaleR = p => clamp(round5(5 + 490 * Math.pow(p, 1.25)), 5, 495);
const scaleL = p => clamp(round5(5 + 490 * Math.pow(p, 1.1)), 5, 495);
function estimate(){
  const acc = a => a.reduce((s, e) => s + (e.ok ? 1 : 0), 0) / a.length;
  const R = S.log.filter(e => /^p[567]/.test(e.id)).slice(-150), Lg = S.log.filter(e => /^l/.test(e.id)).slice(-80);
  let r = R.length >= 20 ? scaleR(acc(R)) : null, l = Lg.length >= 15 ? scaleL(acc(Lg)) : null;
  const recent = S.tests.filter(x => daysBetween(x.date, today()) <= 21);
  const lastR = recent.filter(x => x.r != null).slice(-1)[0], lastL = recent.filter(x => x.l != null).slice(-1)[0];
  if (lastR) r = r == null ? lastR.r : round5((r + lastR.r) / 2);
  if (lastL) l = l == null ? lastL.l : round5((l + lastL.l) / 2);
  const half = round5(LEVELS[S.profile.level].base / 2);
  const total = (r ?? half) + (l ?? half);
  return {r, l, total, guess: r == null || l == null};
}

/* ---------- adaptivity ---------- */
function prefDiff(){
  let p = LEVELS[S.profile.level].diff;
  const rec = S.log.slice(-40);
  if (rec.length >= 15){
    const a = rec.filter(e => e.ok).length / rec.length;
    if (a > 0.85) p += 0.5; else if (a > 0.75) p += 0.2; else if (a < 0.5) p -= 0.5; else if (a < 0.6) p -= 0.2;
  }
  return clamp(p, 1, 3);
}
function pick(part, n, opt = {}){
  const cs = catStats(), pd = prefDiff(), now = Date.now();
  const scored = UNITS[part].map(u => {
    let s = Math.random() * 1.5;
    const rs = u.qids.map(id => S.qs[id]);
    if (!rs.some(Boolean)) s += 3;
    if (rs.some(r => r && r.last === false)) s += 2;
    if (rs.every(r => r && r.last && now - r.t < 3 * 864e5)) s -= 5;
    u.qids.forEach(id => { const c = cs[Q[id].c]; if (c && c.n >= 3) s += (1 - c.ok / c.n) * 3 / u.qids.length; });
    s -= Math.abs(u.d - pd) * 1.5;
    if (opt.cats && !u.qids.some(id => opt.cats.includes(Q[id].c))) s -= 100;
    if (opt.k && SETS[u.set] && (opt.k === 1 ? SETS[u.set].k !== 1 : SETS[u.set].k === 1)) s -= 100;
    return {u, s};
  });
  /* items far from the learner's level only come once the suitable ones run out */
  const fits = u => Math.abs(u.d - pd) <= 1.2;
  const ranked = scored.sort((a, b) => b.s - a.s).filter(x => x.s > -50).map(x => x.u);
  const hand = [...ranked.filter(fits), ...ranked.filter(u => !fits(u))];
  if (!GEN.has(part) || (opt.k && opt.k !== 1)) return hand.slice(0, n);
  /* mix in freshly generated items (never seen before), closest to the learner's level */
  const share = {p5: 0.4, p7: 0.34, l2: 0.5}[part];
  const handSel = hand.slice(0, n - Math.round(n * share)), g = n - handSel.length;
  const cand = GEN.units(part, g * 4, opt).map(u => ({u, s: Math.abs(u.d - pd) + Math.random() * 0.8 + (fits(u) ? 0 : 5)})).sort((a, b) => a.s - b.s).map(x => x.u);
  cand.slice(g).forEach(GEN.drop);
  return shuffle([...handSel, ...cand.slice(0, g)]);
}
function pickFresh(list, n){ // for tests: unseen first, then random
  return list.map(u => ({u, s: (u.qids.some(id => S.qs[id]) ? 0 : 1) + Math.random() * 0.9})).sort((a, b) => b.s - a.s).slice(0, n).map(x => x.u);
}
function weakest(k = 3){
  const cs = catStats();
  return Object.entries(cs).filter(([c, v]) => v.n >= 3 && CATS[c]).map(([c, v]) => ({c, acc: v.ok / v.n, n: v.n})).sort((a, b) => a.acc - b.acc).slice(0, k);
}

/* ---------- daily goals ---------- */
const GOALS = [
  {k: 'cards', color: 'var(--amber)'},
  {k: 'p5', color: 'var(--red)'},
  {k: 'read', color: 'var(--purple)'},
  {k: 'listen', color: 'var(--blue)'},
  {k: 'err', color: 'var(--green)'}
];
function ensureDay(){
  const k = today();
  if (!S.days[k]) S.days[k] = {cards: 0, p5: 0, read: 0, listen: 0, err: 0, errAvail: Object.keys(S.errors).length};
  return S.days[k];
}
function targets(){
  const base = {15: [15, 8, 4, 5, 3], 30: [25, 12, 8, 8, 5], 45: [35, 18, 12, 12, 8], 60: [50, 25, 16, 16, 10]}[S.profile.minutes] || [25, 12, 8, 8, 5];
  const lv = S.profile.level;
  const mul = lv === 'a2' ? [1.2, 1.2, 0.75, 1, 1] : lv === 'b1' ? [1.1, 1.1, 0.9, 1, 1] : lv === 'c1' || lv === 'c2' ? [0.8, 0.8, 1.3, 1.2, 1] : [1, 1, 1, 1, 1];
  const d = ensureDay();
  const o = {};
  GOALS.forEach((g, i) => o[g.k] = Math.max(1, Math.round(base[i] * mul[i])));
  o.err = Math.min(o.err, d.errAvail || 0);
  return o;
}
function dayProgress(){
  const d = ensureDay(), tg = targets();
  let sum = 0, n = 0;
  GOALS.forEach(g => { if (tg[g.k] > 0){ sum += Math.min(1, (d[g.k] || 0) / tg[g.k]); n++; } });
  return n ? sum / n : 1;
}
function checkDayDone(){
  const d = ensureDay();
  if (!d.done && dayProgress() >= 1){ d.done = true; S.xp += 50; setTimeout(() => toast(t('dayDone')), 300); }
}
function streak(){
  let n = 0, k = today();
  if (!(S.days[k] && S.days[k].done)) k = addDays(k, -1);
  while (S.days[k] && S.days[k].done){ n++; k = addDays(k, -1); }
  return n;
}

/* ---------- UI helpers ---------- */
const INFO_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M12 11v5.5M12 7.6v.2"/></svg>';
/* the instruction box shown at the top of every exercise */
function howTo(key, color, extra){
  return `<div class="howto" style="--c:${color || 'var(--blue)'}"><span class="ic">${INFO_SVG}</span><div><b>${t('instruction')}</b><p>${t('ins_' + key)}</p>${extra ? `<p class="sub">${extra}</p>` : ''}</div></div>`;
}
function toast(msg){
  const el = document.createElement('div'); el.className = 'toast'; el.textContent = msg;
  document.body.appendChild(el); setTimeout(() => el.remove(), 2600);
}
function modal(html, bind){
  const m = document.createElement('div'); m.className = 'modal';
  m.innerHTML = `<div role="dialog" aria-modal="true">${html}</div>`;
  document.body.appendChild(m);
  const close = () => m.remove();
  m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) close(); });
  if (bind) bind(m.firstElementChild, close);
  const f = m.querySelector('button,input,textarea,select'); if (f) f.focus();
  return close;
}
function meter(label, pct, color, right){
  return `<div class="meter"><span>${label}</span><div class="bar2" role="img" aria-label="${Math.round(pct * 100)}%"><b style="width:${Math.round(pct * 100)}%;--c:${color}"></b></div><span class="n">${right ?? Math.round(pct * 100) + '%'}</span></div>`;
}

/* ---------- speech synthesis (Listening) ---------- */
const TTS = {ok: 'speechSynthesis' in window, voices: [], stop: null, timer: 0};
function loadVoices(){ if (TTS.ok) TTS.voices = speechSynthesis.getVoices().filter(v => /^en[-_]/i.test(v.lang)); }
if (TTS.ok){ loadVoices(); speechSynthesis.addEventListener ? speechSynthesis.addEventListener('voiceschanged', loadVoices) : (speechSynthesis.onvoiceschanged = loadVoices); }
const FEMALE = /female|woman|samantha|zira|hazel|susan|karen|moira|tessa|libby|sonia|aria|jenny|emma|ava|allison|catherine|natasha|clara|serena|kate|fiona|victoria|olivia|amy|joanna|salli|kimberly|ivy|nicole|michelle|linda|heera|maisie|nancy|ana\b|michelle/i;
const MALE = /\bmale\b|david|mark|george|daniel|alex\b|fred|guy|ryan|christopher|eric|james|thomas|william|brian|matthew|justin|joey|russell|oliver|arthur|liam|rishi|aaron|gordon|ravi|andrew|roger|steffan|connor|william/i;
const vlang = v => v.lang.replace('_', '-').toLowerCase();
function voiceFor(role, seed){
  let pool = TTS.voices;
  if (!pool.length) return null;
  const acc = S.settings.accent;
  if (acc !== 'mix'){ const p = pool.filter(v => vlang(v).startsWith(acc)); if (p.length) pool = p; }
  else {
    const groups = ['en-us', 'en-gb', 'en-au', 'en-ca'].map(a => pool.filter(v => vlang(v).startsWith(a))).filter(g => g.length);
    if (groups.length) pool = groups[seed % groups.length];
  }
  const fem = pool.filter(v => FEMALE.test(v.name)), mal = pool.filter(v => MALE.test(v.name) && !FEMALE.test(v.name));
  if (role === 'W') return fem[0] || pool[0];
  if (role === 'M') return mal[0] || pool.find(v => !fem.includes(v)) || pool[0];
  if (role === 'M2') return mal[1] || mal[0] || pool[1] || pool[0];
  return pool[seed % pool.length];
}
const sentences = txt => txt.replace(/\n+/g, ' ').match(/[^.!?]+[.!?]+["']?|[^.!?]+$/g) || [txt];
/* speak([{text, role, seed} | {pause: ms}], {onend}) */
function speak(segs, opt = {}){
  if (!TTS.ok){ toast(t('noTTS')); return; }
  stopSpeech();
  let i = 0, stopped = false;
  TTS.stop = () => { stopped = true; clearTimeout(TTS.timer); speechSynthesis.cancel(); };
  const next = () => {
    if (stopped) return;
    if (i >= segs.length){ TTS.stop = null; opt.onend && opt.onend(); return; }
    const sg = segs[i++];
    if (sg.pause){ TTS.timer = setTimeout(next, sg.pause); return; }
    const u = new SpeechSynthesisUtterance(sg.text);
    const v = voiceFor(sg.role || 'N', sg.seed || 0);
    if (v){ u.voice = v; u.lang = v.lang; } else u.lang = 'en-US';
    u.rate = S.settings.rate;
    if (sg.role === 'W' && (!v || !FEMALE.test(v.name))) u.pitch = 1.3;
    else if ((sg.role === 'M' || sg.role === 'M2') && v && FEMALE.test(v.name)) u.pitch = 0.75;
    else if (sg.role === 'M2') u.pitch = 0.9;
    u.onend = next; u.onerror = next;
    speechSynthesis.speak(u);
  };
  next();
}
function stopSpeech(){ if (TTS.stop) TTS.stop(); else if (TTS.ok) speechSynthesis.cancel(); TTS.stop = null; }
function unitAudio(u, numbered){
  const seed = hashStr(u.id), segs = [];
  const first = numbered ? R_qnum(u.qids[0]) : 0;
  if (u.part === 'l2'){
    const q = Q[u.qids[0]], ord = order(q), qRole = seed % 2 ? 'W' : 'M', aRole = qRole === 'W' ? 'M' : 'W';
    if (numbered) segs.push({text: 'Number ' + first + '.', role: 'N', seed}, {pause: 400});
    segs.push({text: q.q, role: qRole, seed}, {pause: 700});
    ord.forEach((oi, p) => segs.push({text: 'ABC'[p] + '. ' + q.o[oi], role: aRole, seed}, {pause: 450}));
  } else {
    const s = SETS[u.set];
    if (numbered) segs.push({text: `Questions ${first} through ${first + u.qids.length - 1} refer to the following ${u.part === 'l3' ? 'conversation' : 'talk'}.`, role: 'N', seed}, {pause: 600});
    if (u.part === 'l3') s.s.forEach(([who, line]) => { sentences(line).forEach(x => segs.push({text: x, role: who, seed})); segs.push({pause: 250}); });
    else sentences(s.t).forEach(x => segs.push({text: x, role: seed % 2 ? 'W' : 'M', seed}));
    if (numbered) u.qids.forEach((id, j) => segs.push({pause: 900}, {text: `Number ${first + j}. ${Q[id].q}`, role: 'N', seed}, {pause: 7000}));
  }
  return segs;
}
let R_qnum = () => 0; // set by the session runner (question numbering)

/* ---------- speech recognition (Speaking) ---------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
function listen(onText, onEnd){
  if (!SR) return null;
  const r = new SR(); r.lang = 'en-US'; r.continuous = true; r.interimResults = true;
  let finalText = '';
  r.onresult = e => {
    let interim = '';
    for (let i = e.resultIndex; i < e.results.length; i++){
      if (e.results[i].isFinal) finalText += e.results[i][0].transcript + ' ';
      else interim += e.results[i][0].transcript;
    }
    onText((finalText + interim).trim());
  };
  r.onend = () => onEnd(finalText.trim());
  r.onerror = () => {};
  try { r.start(); } catch (e){ return null; }
  return r;
}
/* word-level comparison: returns {html, score} */
function wordDiff(target, said){
  const norm = s => s.toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').split(/\s+/).filter(Boolean);
  const a = norm(target), b = norm(said);
  const dp = Array.from({length: a.length + 1}, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const hit = new Set(); let i = 0, j = 0;
  while (i < a.length && j < b.length){ if (a[i] === b[j]){ hit.add(i); i++; j++; } else if (dp[i + 1][j] >= dp[i][j + 1]) i++; else j++; }
  const words = target.split(/\s+/).filter(Boolean);
  let k = 0;
  const html = words.map(w => { const n = norm(w); if (!n.length) return esc(w); const ok = hit.has(k); k += n.length; return `<span class="${ok ? 'hit' : 'miss'}">${esc(w)}</span>`; }).join(' ');
  return {html, score: a.length ? hit.size / a.length : 0};
}
