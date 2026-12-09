/* Irregular verbs: spaced-repetition drills (type the forms or multiple choice), full table, the 4 families. */
let VB = null;
const IRV = IRR.map(([b, p, pp, fr, lvl], i) => ({id: b, b, p, pp, fr, lvl, i}));
const IRV_BY = Object.fromEntries(IRV.map(v => [v.id, v]));
const vFirst = s => s.split('/')[0];
const fam = v => { const b = v.b, p = vFirst(v.p), pp = vFirst(v.pp); return b === p && p === pp ? 'AAA' : p === pp ? 'ABB' : b === pp ? 'ABA' : 'ABC'; };
const verbMax = () => ({a2: 1, b1: 2, b2: 3, c1: 3, c2: 3})[S.profile.level] || 2;
const normV = s => s.toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, ' ').trim().replace(/^to /, '');
/* "was/were" accepts was, were, "was/were", "was or were"… */
function okForm(input, forms){
  const want = forms.split('/'), got = normV(input).split(/\s*(?:\/|,|\bor\b|\bou\b)\s*/).filter(Boolean);
  return got.length > 0 && got.every(g => want.includes(g));
}
const irrDue = () => IRV.filter(v => S.irr[v.id] && S.irr[v.id].due <= today());
const irrNewToday = () => Object.values(S.irr).filter(c => c.first === today()).length;
const sayVerb = v => speak([{text: `${v.b}. ${vFirst(v.p)}. ${vFirst(v.pp)}.`, role: 'N'}]);
const regEdV = b => /e$/.test(b) ? b + 'd' : /[^aeiou]y$/.test(b) ? b.slice(0, -1) + 'ied' : b + 'ed';

function irrQueue(extra){
  const max = verbMax(), due = shuffle(irrDue()).slice(0, 20);
  const fresh = IRV.filter(v => !S.irr[v.id] && v.lvl <= max).sort((a, b) => a.lvl - b.lvl || a.i - b.i);
  const nNew = extra ? 10 : Math.max(0, 8 - irrNewToday());
  let q = [...due, ...fresh.slice(0, nNew)];
  if (q.length < 10){
    /* nothing left to schedule: free practice on the verbs of your level, least recently seen first */
    const rest = IRV.filter(v => v.lvl <= max && !q.includes(v)).sort((a, b) => ((S.irr[a.id] || {}).t || 0) - ((S.irr[b.id] || {}).t || 0) + (Math.random() - 0.5) * 1e7);
    q = q.concat(rest.slice(0, 10 - q.length));
  }
  return shuffle(q).map(v => v.id);
}
function startVerbs(mode, extra){
  stopSpeech(); R = null; FC = null;
  const queue = irrQueue(extra);
  VB = {mode, queue, idx: 0, ok: 0, ko: 0, seen: new Set(), done: false};
  renderVerb();
}
function gradeVerb(ok){
  const id = VB.queue[VB.idx], c = S.irr[id] || (S.irr[id] = {b: 0, n: 0, ok: 0, first: today()});
  c.n++; c.t = Date.now();
  if (ok){ c.ok++; c.b = Math.min(7, c.b + 1); c.due = addDays(today(), INTERVALS[c.b]); VB.ok++; }
  else { c.b = 1; c.due = today(); VB.ko++; if (!VB.seen.has(id)){ VB.queue.push(id); VB.seen.add(id); } }
  S.xp += ok ? 3 : 1; bump('cards'); save();
  VB.graded = true; saveRun();
}
function verbAnswerHTML(v, ok){
  return `<div class="explain ${ok ? '' : 'ko'}"><b>${ok ? t('correct') : t('vbAnswer')}</b>
    <div style="font-size:22px;font-weight:700;margin:6px 0">${esc(v.b)} – ${esc(v.p)} – ${esc(v.pp)}</div>
    <div>${esc(v.fr)} · <span class="chip">${t('vbFam' + fam(v))}</span></div>
    <div class="row" style="margin-top:10px"><button class="btn sm ghost" id="vsay">🔊 ${t('listen')}</button><button class="btn sm" id="vnext">${t('next')} →</button></div></div>`;
}
function renderVerb(){
  if (!VB) return;
  if (VB.idx >= VB.queue.length){
    appEl.innerHTML = `<div class="band"><h1>${t('vbDone')}</h1><div class="stats"><div class="stat"><b style="color:var(--green)">${VB.ok}</b><span>${t('known')}</span></div><div class="stat"><b style="color:var(--red)">${VB.ko}</b><span>${t('toRelearn')}</span></div></div></div>
      <div class="row"><button class="btn amber" id="vmore">${t('vbMore')}</button><a class="btn ghost" href="#verbs">${t('vbTitle')}</a><a class="btn ghost" href="#home">${t('home')}</a></div>`;
    const m = VB.mode; $('#vmore').onclick = () => startVerbs(m, true); VB = null; putRun('cur', null); return;
  }
  VB.graded = false;
  const v = IRV_BY[VB.queue[VB.idx]], c = S.irr[v.id];
  const head = `<div class="qhead"><b>${t('vbTitle')}</b><div class="progress"><b style="width:${VB.idx / VB.queue.length * 100}%"></b></div><span class="small muted n">${VB.idx + 1}/${VB.queue.length}</span><button class="btn sm ghost" id="vq">${t('quit')}</button></div>
    <div class="row small muted" style="margin-top:10px"><span class="chip ${c ? '' : 'amber'}">${c ? t('box', {b: c.b}) : t('newCard')}</span><span class="chip">${t('lvl' + v.lvl)}</span></div>
    ${howTo(VB.mode === 'type' ? 'vbType' : 'vbMcq', 'var(--amber)')}`;
  const next = () => { VB.idx++; renderVerb(); };
  if (VB.mode === 'type'){
    appEl.innerHTML = `${head}<div class="band" style="max-width:680px">
      <div style="font-size:30px;font-weight:800">to ${esc(v.b)}</div><p class="muted" style="margin-top:4px">${esc(v.fr)}</p>
      <form id="vf" class="grid" style="grid-template-columns:1fr 1fr;align-items:end;margin-top:12px" autocomplete="off">
        <div><label class="f" for="vp">${t('vbPast')}</label><input type="text" id="vp" autocapitalize="off" autocorrect="off" spellcheck="false"></div>
        <div><label class="f" for="vpp">${t('vbPP')}</label><input type="text" id="vpp" autocapitalize="off" autocorrect="off" spellcheck="false"></div>
        <div class="row" style="grid-column:1/-1"><button class="btn" type="submit">${t('check')}</button><button class="btn ghost" type="button" id="vidk">${t('vbIdk')}</button></div>
      </form><div id="vres"></div></div>`;
    $('#vp').focus();
    let done = false;
    const finish = (okP, okPP, gave) => {
      if (done) return; done = true;
      const ok = okP && okPP;
      gradeVerb(ok);
      $('#vp').classList.toggle('ok', okP); $('#vpp').classList.toggle('ok', okPP);
      $('#vp').style.borderColor = okP ? 'var(--green)' : 'var(--red)'; $('#vpp').style.borderColor = okPP ? 'var(--green)' : 'var(--red)';
      $$('#vf input').forEach(i => i.readOnly = true); $$('#vf button').forEach(b => b.disabled = true);
      $('#vres').innerHTML = verbAnswerHTML(v, ok) + (!ok && !gave && (okP || okPP) ? `<p class="small muted">${t('vbHalf')}</p>` : '');
      $('#vsay').onclick = () => sayVerb(v); $('#vnext').onclick = next; $('#vnext').focus();
      if (!ok) sayVerb(v);
    };
    $('#vf').onsubmit = e => { e.preventDefault(); if (!$('#vp').value.trim() && !$('#vpp').value.trim()) return; finish(okForm($('#vp').value, v.p), okForm($('#vpp').value, v.pp)); };
    $('#vidk').onclick = () => finish(false, false, true);
  } else {
    /* multiple choice: ask for the past or the participle */
    const askPP = hashStr(v.id + VB.idx + today()) % 2 === 1, ans = vFirst(askPP ? v.pp : v.p), other = vFirst(askPP ? v.p : v.pp);
    const wrong = [other, v.b, regEdV(v.b), /e$/.test(v.b) ? v.b + 'n' : v.b + 'en', v.b + 'ing'].filter((x, i, a) => x !== ans && !(askPP ? v.pp : v.p).split('/').includes(x) && a.indexOf(x) === i);
    const opts = shuffle([ans, ...wrong.slice(0, 3)]);
    appEl.innerHTML = `${head}<div class="band" style="max-width:680px">
      <div style="font-size:30px;font-weight:800">to ${esc(v.b)}</div><p class="muted" style="margin-top:4px">${esc(v.fr)}</p>
      <p style="font-weight:700;margin-top:12px">${askPP ? t('vbAskPP') : t('vbAskPast')}</p>
      <div id="vopts">${opts.map((o, i) => `<button class="opt" data-o="${esc(o)}"><span class="l">${'ABCD'[i]}</span><span>${esc(o)}</span></button>`).join('')}</div><div id="vres"></div></div>`;
    $$('#vopts .opt').forEach(b => b.onclick = () => {
      if ($('#vopts').dataset.done) return; $('#vopts').dataset.done = 1;
      const ok = b.dataset.o === ans;
      gradeVerb(ok);
      $$('#vopts .opt').forEach(x => { if (x.dataset.o === ans) x.classList.add('ok'); else if (x === b) x.classList.add('ko'); });
      $('#vres').innerHTML = verbAnswerHTML(v, ok);
      $('#vsay').onclick = () => sayVerb(v); $('#vnext').onclick = next; $('#vnext').focus();
      if (!ok) sayVerb(v);
    });
  }
  $('#vq').onclick = () => { VB = null; putRun('cur', null); location.hash = '#verbs'; VIEWS.verbs(); };
  saveRun();
}

VIEWS.verbs = () => {
  VB = null;
  const max = verbMax(), mine = IRV.filter(v => v.lvl <= max);
  const mastered = IRV.filter(v => S.irr[v.id] && S.irr[v.id].b >= 4).length, seen = IRV.filter(v => S.irr[v.id]).length;
  const famEx = {AAA: ['cut', 'put', 'cost'], ABB: ['buy', 'send', 'meet'], ABA: ['come', 'become', 'run'], ABC: ['write', 'take', 'begin']};
  appEl.innerHTML = `<section class="band"><h1>${t('vbTitle')}</h1><p class="muted">${t('vbSub')}</p>
    <div class="stats"><div class="stat"><b>${irrDue().length}</b><span>${t('dueToday')}</span></div><div class="stat"><b>${seen}/${IRV.length}</b><span>${t('vbSeen')}</span></div><div class="stat"><b>${mastered}</b><span>${t('mastered')}</span></div></div>
    <p class="small muted" style="margin-top:12px">${t('vbLevelNote', {n: mine.length, lv: t('lvl' + max)})}</p>
    <div class="row" style="margin-top:12px"><button class="btn amber" id="vtype">✍️ ${t('vbTypeMode')}</button><button class="btn ghost" id="vmcq">${t('vbMcqMode')}</button></div></section>
  <h2>${t('vbFamilies')}</h2><p class="small muted">${t('vbFamNote')}</p>
  <div class="grid">${['AAA', 'ABB', 'ABA', 'ABC'].map(f => `<div class="tile" style="--c:var(--amber)"><h3>${t('vbFam' + f)}</h3><p class="small muted">${t('vbFamD' + f)}</p>
    <p class="small">${famEx[f].map(b => { const v = IRV_BY[b]; return `<b>${v.b}</b> – ${v.p} – ${v.pp}`; }).join('<br>')}</p><span class="chip">${IRV.filter(v => fam(v) === f).length} ${t('vbVerbs')}</span></div>`).join('')}</div>
  <h2 style="margin-top:26px">${t('vbTable')}</h2>
  <div class="row"><input type="text" id="vflt" placeholder="${t('search')}" style="max-width:260px">
    <select id="vlv" style="width:auto">${['all', 1, 2, 3].map(l => `<option value="${l}">${l === 'all' ? t('vbAllLevels') : t('lvl' + l)}</option>`).join('')}</select>
    <select id="vfam" style="width:auto"><option value="all">${t('vbAllFam')}</option>${['AAA', 'ABB', 'ABA', 'ABC'].map(f => `<option value="${f}">${t('vbFam' + f)}</option>`).join('')}</select></div>
  <table class="stack"><thead><tr><th>${t('vbBase')}</th><th>${t('vbPast')}</th><th>${t('vbPP')}</th><th>${t('french')}</th><th>${t('status')}</th><th></th></tr></thead><tbody id="vtb"></tbody></table>`;
  const fill = () => {
    const q = $('#vflt').value.toLowerCase().trim(), lv = $('#vlv').value, f = $('#vfam').value;
    $('#vtb').innerHTML = IRV.filter(v => (lv === 'all' || v.lvl === +lv) && (f === 'all' || fam(v) === f) && (!q || (v.b + ' ' + v.p + ' ' + v.pp + ' ' + v.fr).toLowerCase().includes(q)))
      .map(v => { const c = S.irr[v.id]; return `<tr><td data-l="${t('vbBase')}"><b>${esc(v.b)}</b></td><td data-l="${t('vbPast')}">${esc(v.p)}</td><td data-l="${t('vbPP')}">${esc(v.pp)}</td><td data-l="${t('french')}">${esc(v.fr)}</td><td data-l="${t('status')}">${c ? t('box', {b: c.b}) : '—'}</td><td><button class="btn sm ghost" data-say="${esc(v.id)}" aria-label="${t('listen')}">🔊</button></td></tr>`; }).join('');
    $$('#vtb [data-say]').forEach(b => b.onclick = () => sayVerb(IRV_BY[b.dataset.say]));
  };
  $('#vlv').value = 'all'; fill();
  $('#vflt').oninput = fill; $('#vlv').onchange = fill; $('#vfam').onchange = fill;
  $('#vtype').onclick = () => startVerbs('type');
  $('#vmcq').onclick = () => startVerbs('mcq');
};
