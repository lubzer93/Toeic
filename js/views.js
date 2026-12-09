/* Page views. Each view writes into #app. */
const VIEWS = {};

/* ---------- onboarding ---------- */
function renderOnboarding(){
  const st = {level: S.profile.level, target: S.profile.target, minutes: S.profile.minutes, exam: S.profile.exam, unknown: false};
  const draw = () => {
    appEl.innerHTML = `<div class="band"><h1>${t('welcome')}</h1><p class="muted">${t('welcomeSub')}</p></div>
    <div class="prose" style="max-width:820px">
      <label class="f">${t('yourLevel')}</label>
      <div class="choice" id="lv">${Object.keys(LEVELS).map(k => `<button data-v="${k}" aria-pressed="${!st.unknown && st.level === k}">${t('lvl_' + k)}<small>${LEVELS[k].range} ${t('points')}</small></button>`).join('')}
        <button data-v="?" aria-pressed="${st.unknown}">${t('dontKnowLevel')}<small>${t('placementShort')}</small></button></div>
      <label class="f">${t('targetScore')}</label>
      <div class="choice" id="tg">${[600, 700, 785, 850, 900, 950].map(v => `<button data-v="${v}" aria-pressed="${st.target === v}">${v}<small>${v === 785 ? t('b2Note') : v >= 945 ? 'C1' : ''}</small></button>`).join('')}</div>
      <label class="f" for="ex">${t('examDate')} <span class="muted small">(${t('optional')})</span></label>
      <input type="date" id="ex" value="${esc(st.exam)}" style="max-width:260px">
      <label class="f">${t('dailyTime')}</label>
      <div class="choice" id="mn">${[15, 30, 45, 60].map(v => `<button data-v="${v}" aria-pressed="${st.minutes === v}">${v} min<small>${t('min_' + v)}</small></button>`).join('')}</div>
      <div class="row" style="margin-top:26px"><button class="btn" id="go">${t('start')} →</button></div>
    </div>`;
    $('#lv').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.v === '?') st.unknown = true; else { st.unknown = false; st.level = b.dataset.v; } draw(); };
    $('#tg').onclick = e => { const b = e.target.closest('button'); if (b){ st.target = +b.dataset.v; draw(); } };
    $('#mn').onclick = e => { const b = e.target.closest('button'); if (b){ st.minutes = +b.dataset.v; draw(); } };
    $('#ex').onchange = e => st.exam = e.target.value;
    $('#go').onclick = () => {
      Object.assign(S.profile, {level: st.level, target: st.target, minutes: st.minutes, exam: st.exam});
      S.onboarded = true; save(); renderNav('home');
      if (st.unknown) startTest(placementTest()); else { location.hash = 'home'; route(); }
    };
  };
  draw();
}

/* ---------- home ---------- */
VIEWS.home = () => {
  const e = estimate(), tg = targets(), d = ensureDay(), st = streak();
  const dueN = dueCards().length, newN = Math.max(0, newLimit() - newToday());
  const days = S.profile.exam ? daysBetween(today(), S.profile.exam) : null;
  const weak = weakest(3);
  const goalBtn = {cards: '#cards', p5: 'p5', read: 'read', listen: 'listen', err: 'err'};
  const next = GOALS.find(g => tg[g.k] > 0 && (d[g.k] || 0) < tg[g.k]);
  const progress = Object.keys(S.qs).length + Object.keys(S.cards).length;
  const remind = progress >= 40 && (!S.lastBackup || daysBetween(S.lastBackup, today()) >= 7) && (!S.backupSnooze || S.backupSnooze <= today());
  appEl.innerHTML = `
  <section class="band hero">
    <div class="spread"><div><span class="eyebrow">${t('hello')} 👋</span><h1>${t('lineTo', {n: S.profile.target})}</h1></div><span class="chip">${t('lvl_' + S.profile.level)}</span></div>
    <div class="metro" id="metro" role="img" aria-label="${t('metroAria', {a: e.total, b: S.profile.target})}"></div>
    <div class="stats">
      <div class="stat"><b>${e.total}</b><span>${e.guess ? t('estTotalGuess') : t('estTotal')}</span></div>
      <div class="stat"><b style="color:var(--blue)">${e.l ?? '—'}</b><span>${t('listening')}</span></div>
      <div class="stat"><b style="color:var(--red)">${e.r ?? '—'}</b><span>${t('reading')}</span></div>
      <div class="stat"><b>${st}</b><span>${t('streak')}</span></div>
      ${days != null ? `<div class="stat"><b>${days >= 0 ? days : '—'}</b><span>${t('daysLeft')}</span></div>` : ''}
    </div>
    ${next ? `<div class="next"><span class="small muted">${t('nextStep')}</span><b>${t('goal_' + next.k)}</b><button class="btn" data-goal="${goalBtn[next.k]}">${t('continueBtn')} →</button></div>` : ''}
  </section>
  ${resumeCardsHTML()}
  ${remind ? `<div class="resume" style="--c:var(--green)"><div class="grow"><b>${t('backupTitle')}</b><span class="small muted">${t('backupRemind')}</span></div>
    <div class="row"><button class="btn green" id="bk">${t('backupNow')}</button><button class="btn sm ghost" id="bkl">${t('later')}</button></div></div>` : ''}
  <div class="grid2">
    <section class="band"><div class="spread"><h2>${t('todayGoals')}</h2><span class="chip ${d.done ? 'green' : ''}">${Math.round(dayProgress() * 100)}%</span></div>
      ${GOALS.map(g => {
        const target = tg[g.k], v = d[g.k] || 0, done = target === 0 || v >= target;
        if (g.k === 'err' && target === 0) return `<div class="goal done" style="--c:${g.color}"><span class="name"><i class="dot" style="--c:${g.color}"></i>${t('goal_err')}</span><span class="cnt">${t('noErrorsYet')}</span></div>`;
        return `<div class="goal ${done ? 'done' : ''}" style="--c:${g.color}"><span class="name"><i class="dot" style="--c:${g.color}"></i>${t('goal_' + g.k)}</span>
          <button class="btn sm ${done ? 'ghost' : ''}" data-goal="${goalBtn[g.k]}">${done ? t('more') : t('go')}</button>
          <div class="track"><b style="width:${Math.min(100, v / target * 100)}%"></b></div><span class="cnt">${Math.min(v, target)}/${target}</span></div>`;
      }).join('')}
    </section>
    <section class="band"><h2>${t('forYou')}</h2>
      ${weak.length ? `<p class="muted small">${t('weakIntro')}</p>${weak.map(w => `<div class="spread line"><span>${esc(L(CATS[w.c].n))} <span class="chip red">${Math.round(w.acc * 100)}%</span></span><button class="btn sm ghost" data-cat="${w.c}">${t('train')}</button></div>`).join('')}` : `<p class="muted">${t('noWeakYet')}</p>`}
      <div class="grid" style="margin-top:18px">
        <a class="tile link" href="#cards" style="--c:var(--amber)"><h3>${t('flashcards')}</h3><p class="small muted">${t('cardsDue', {a: dueN, b: newN})}</p></a>
        <a class="tile link" href="#tests" style="--c:var(--purple)"><h3>${t('mockTests')}</h3><p class="small muted">${S.tests.length ? t('lastTest', {s: S.tests[S.tests.length - 1].ok + '/' + S.tests[S.tests.length - 1].n}) : t('noTestYet')}</p></a>
      </div>
      ${!S.placement ? `<p class="small" style="margin-top:16px">${t('placementHint')} <button class="btn sm ghost" data-placement>${t('placement')}</button></p>` : ''}
      <p class="tip"><b>${t('tipOfDay')}</b> ${esc(tipOfDay())}</p>
    </section>
  </div>`;
  drawMetro($('#metro'), e.total, S.profile.target);
  bindResume(VIEWS.home);
  if (remind){
    $('#bk').onclick = () => { downloadBackup(); VIEWS.home(); };
    $('#bkl').onclick = () => { S.backupSnooze = addDays(today(), 3); save(); VIEWS.home(); };
  }
};
function tipOfDay(){
  const tips = Object.values(CATS);
  const c = tips[hashStr(today()) % tips.length];
  return L(c.r);
}
function drawMetro(el, cur, target){
  if (!el) return;
  const draw = () => {
    const W = el.clientWidth, H = el.clientHeight || 170;
    if (!W) return;
    const lo = Math.max(10, Math.floor(Math.min(cur, target - 100) / 50) * 50 - 50), hi = Math.ceil(Math.max(target, cur) / 50) * 50;
    let step = 50; while ((hi - lo) / step > (W < 520 ? 6 : 12)) step *= 2;
    const x = v => 26 + (W - 52) * (v - lo) / (hi - lo), y = H * 0.56;
    let s = `<line x1="${x(lo)}" y1="${y}" x2="${x(hi)}" y2="${y}" stroke="var(--bg3)" stroke-width="12" stroke-linecap="round"/>`;
    s += `<line x1="${x(lo)}" y1="${y}" x2="${x(Math.min(cur, hi))}" y2="${y}" stroke="var(--red)" stroke-width="12" stroke-linecap="round"/>`;
    for (let v = Math.ceil(lo / step) * step; v <= hi; v += step){
      if (Math.abs(v - target) < step / 3) continue;
      s += `<circle cx="${x(v)}" cy="${y}" r="7" fill="var(--bg)" stroke="var(--ink)" stroke-width="3"/><text x="${x(v)}" y="${y + 30}" text-anchor="middle" font-size="13" fill="var(--ink2)">${v}</text>`;
    }
    s += `<circle cx="${x(target)}" cy="${y}" r="14" fill="var(--amber)" stroke="var(--ink)" stroke-width="4"/><text x="${x(target)}" y="${y + 36}" text-anchor="middle" font-size="14" font-weight="800" fill="var(--ink)">${target}</text>`;
    s += `<text x="${Math.min(W - 10, x(target))}" y="${y - 26}" text-anchor="${x(target) > W - 80 ? 'end' : 'middle'}" font-size="13" font-weight="700" fill="var(--ink)">${t('goal')}</text>`;
    const cx = x(Math.min(cur, hi));
    s += `<circle cx="${cx}" cy="${y}" r="17" fill="var(--blue)" stroke="var(--bg)" stroke-width="5"/><circle cx="${cx}" cy="${y}" r="6" fill="var(--bg)"/>`;
    s += `<text x="${clamp(cx, 40, W - 40)}" y="${y - 30}" text-anchor="middle" font-size="14" font-weight="800" fill="var(--blue)">${t('youAreHere')} · ${cur}</text>`;
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${s}</svg>`;
  };
  const ro = new ResizeObserver(draw); ro.observe(el);
}

/* ---------- practice hub ---------- */
VIEWS.practice = () => {
  const ps = partStats(), acc = p => ps[p] ? `${Math.round(ps[p].ok / ps[p].n * 100)}% · ${ps[p].n} ${t('answers')}` : t('notStarted');
  const tile = (p, color, desc) => `<div class="tile" style="--c:${color}"><h3>${PART_NAME(p)}</h3><p class="small muted">${desc}</p><p class="small">${acc(p)}</p><button class="btn sm" data-part="${p}">${t('start')}</button></div>`;
  const gram = ['wf', 'vt', 'vf', 'pv', 'sv', 'pr', 'pp', 'cj', 'rl', 'cp', 'qt', 'cd', 'vc', 'cl'];
  const cs = catStats();
  const bank = Object.keys(Q).filter(id => !Q[id].gen).length;
  appEl.innerHTML = `<h1>${t('practice')}</h1><p class="muted">${t('practiceSub')}</p><p class="small"><span class="chip green">${t('bankInfo', {n: bank, w: Object.keys(WORDS).length})}</span></p>
  <h2 style="color:var(--red)">${t('reading')}</h2>
  <div class="grid">${tile('p5', 'var(--red)', t('desc_p5'))}${tile('p6', 'var(--red)', t('desc_p6'))}
    <div class="tile" style="--c:var(--red)"><h3>${PART_NAME('p7')}</h3><p class="small muted">${t('desc_p7')}</p><p class="small">${acc('p7')}</p><div class="row"><button class="btn sm" data-part="p7" data-k="1">${t('single')}</button><button class="btn sm ghost" data-part="p7" data-k="2">${t('multiple')}</button></div></div></div>
  <h3>${t('targetedGrammar')}</h3><p class="small muted">${t('targetedSub')}</p>
  <div class="row">${gram.map(c => `<button class="btn sm ghost" data-cat="${c}">${esc(L(CATS[c].n))}${cs[c] ? ` · ${Math.round(cs[c].ok / cs[c].n * 100)}%` : ''}</button>`).join('')}<a class="btn sm amber" href="#verbs">${t('vbTitle')} →</a></div>
  <h2 style="color:var(--blue);margin-top:28px">${t('listening')}</h2>
  ${TTS.ok ? '' : `<p class="explain ko">${t('noTTS')}</p>`}
  <div class="grid">${tile('l2', 'var(--blue)', t('desc_l2'))}${tile('l3', 'var(--blue)', t('desc_l3'))}${tile('l4', 'var(--blue)', t('desc_l4'))}
    <div class="tile" style="--c:var(--blue)"><h3>${t('dictation')}</h3><p class="small muted">${t('desc_dict')}</p><button class="btn sm" id="dict">${t('start')}</button></div></div>
  <p class="small muted" style="margin-top:14px">${t('part1Note')}</p>`;
  $('#dict').onclick = dictation;
};
function dictation(){
  const pool = [...L2.map(x => x.q), ...L2.map(x => x.o[0]), ...L4.flatMap(x => sentences(x.t))].filter(s => s.split(' ').length >= 5 && s.split(' ').length <= (prefDiff() < 1.5 ? 12 : 18));
  const fill = q => q.q.replace('___', q.o[0]);
  const pd = prefDiff(), maxW = pd < 1.5 ? 12 : 18;
  const p5s = P5.filter(q => q.d <= pd + 0.6).map(fill).filter(x => x.split(' ').length <= maxW);
  const nextS = () => { const x = Math.random(); if (x < 0.35){ const u = GEN.units('p5', 4).sort((a, b) => Math.abs(a.d - pd) - Math.abs(b.d - pd))[0]; return u ? fill(Q[u.id]) : pool[0]; } return x < 0.6 ? p5s[Math.floor(Math.random() * p5s.length)] : pool[Math.floor(Math.random() * pool.length)]; };
  let cur = nextS(), n = 0, sum = 0;
  const draw = () => {
    appEl.innerHTML = `<div class="qhead"><b>${t('dictation')}</b><span class="small muted">${n ? t('dictAvg', {p: Math.round(sum / n * 100), n}) : ''}</span><a class="btn sm ghost" href="#practice">${t('quit')}</a></div>
    <div class="prose">${howTo('dict', 'var(--blue)')}<div class="audio" id="audio"><button class="btn blue" id="pl">▶ ${t('play')}</button><button class="btn sm ghost" id="slow">🐢 ${t('slow')}</button><span class="wave"><i></i><i></i><i></i><i></i><i></i></span></div>
    <label class="f" for="dt">${t('typeWhat')}</label><textarea id="dt" style="min-height:90px" autocomplete="off" spellcheck="false"></textarea>
    <div class="row" style="margin-top:10px"><button class="btn" id="chk">${t('check')}</button><button class="btn ghost" id="nx">${t('nextSentence')}</button></div><div id="res"></div></div>`;
    const play = rate => { $('#audio').classList.add('playing'); const r0 = S.settings.rate; S.settings.rate = rate; speak([{text: cur, role: 'N', seed: hashStr(cur)}], {onend: () => $('#audio')?.classList.remove('playing')}); S.settings.rate = r0; };
    $('#pl').onclick = () => play(S.settings.rate);
    $('#slow').onclick = () => play(0.7);
    $('#chk').onclick = () => { const d = wordDiff(cur, $('#dt').value); n++; sum += d.score; bump('listen'); save(); $('#res').innerHTML = `<p style="margin-top:14px"><b>${Math.round(d.score * 100)}%</b></p><p class="diff">${d.html}</p>`; };
    $('#nx').onclick = () => { cur = nextS(); draw(); };
  };
  draw();
}

/* ---------- flashcards hub ---------- */
VIEWS.cards = () => {
  syncCustom();
  const allDecks = [...DECKS, ...(S.custom.length ? [{id: 'my', n: [t('myCards'), t('myCards')], w: S.custom}] : [])];
  const due = dueCards().length, nl = Math.max(0, newLimit() - newToday());
  const mastered = id => Object.entries(S.cards).filter(([k, c]) => WORDS[k] && WORDS[k].deck === id && c.b >= 4).length;
  const total = id => Object.values(WORDS).filter(w => w.deck === id).length;
  appEl.innerHTML = `<section class="band"><h1>${t('flashcards')}</h1><p class="muted">${t('cardsSub')}</p><p class="small muted">${t('wordLevelNote')}</p>
    <div class="stats"><div class="stat"><b>${due}</b><span>${t('dueToday')}</span></div><div class="stat"><b>${nl}</b><span>${t('newToday')}</span></div><div class="stat"><b>${Object.values(S.cards).filter(c => c.b >= 4).length}</b><span>${t('mastered')}</span></div></div>
    <div class="row" style="margin-top:16px"><button class="btn amber" id="daily">${t('dailySession')}</button>
      <label class="small">${t('wordLevel')} <select id="wlv" style="width:auto;min-height:38px"><option value="auto">${t('wordAuto', {lv: t('lvl' + wordAuto())})}</option>${[0, 1, 2, 3].map(l => `<option value="${l}" ${String(S.settings.wordLevel) === String(l) ? 'selected' : ''}>${t('lvl' + l)}</option>`).join('')}</select></label>
      <label class="small">${t('direction')} <select id="dir" style="width:auto;min-height:38px">${['en-fr', 'fr-en', 'mix'].map(v => `<option value="${v}" ${S.settings.dir === v ? 'selected' : ''}>${t('dir_' + v)}</option>`).join('')}</select></label></div></section>
  <section class="band" style="--c:var(--amber)"><h2>${t('vbTitle')}</h2><p>${t('vbTile')}</p><div class="row"><a class="btn amber" href="#verbs">${t('vbTitle')} →</a><span class="chip">${irrDue().length} · ${t('dueToday')}</span></div></section>
  <h2>${t('decks')}</h2>
  <div class="grid">${allDecks.map(dk => { const m = mastered(dk.id), n = total(dk.id); return `<div class="tile" style="--c:var(--amber)"><h3>${esc(L(dk.n))}</h3>${dk.w.length && dk.id !== 'my' ? `<span class="small muted">${[...new Set(dk.w.map(w => w[4] ?? 1))].sort().map(l => t('lvl' + l)).join(' · ')}</span>` : ''}${meter(t('mastered'), n ? m / n : 0, 'var(--amber)', `${m}/${n}`)}<div class="row"><button class="btn sm" data-deck="${dk.id}">${t('study')}</button><button class="btn sm ghost" data-list="${dk.id}">${t('list')}</button></div></div>`; }).join('')}</div>
  <h2 style="margin-top:26px">${t('addCard')}</h2>
  <form id="add" class="grid" style="align-items:end"><div><label class="f" for="aen">${t('english')}</label><input type="text" id="aen" required></div><div><label class="f" for="afr">${t('french')}</label><input type="text" id="afr" required></div><div><label class="f" for="aex">${t('example')}</label><input type="text" id="aex"></div><div><button class="btn" type="submit">${t('add')}</button></div></form>
  <div id="lst"></div>`;
  $('#daily').onclick = () => startCards(null);
  $('#dir').onchange = e => { S.settings.dir = e.target.value; save(); };
  $('#wlv').onchange = e => { S.settings.wordLevel = e.target.value; save(); VIEWS.cards(); };
  $('#add').onsubmit = e => { e.preventDefault(); S.custom.push({en: $('#aen').value.trim(), fr: $('#afr').value.trim(), ex: $('#aex').value.trim()}); save(); toast(t('added')); VIEWS.cards(); };
};
function deckList(id){
  syncCustom();
  const ws = Object.values(WORDS).filter(w => w.deck === id);
  $('#lst').innerHTML = `<h2>${t('list')}</h2><input type="text" id="flt" placeholder="${t('search')}" style="max-width:320px"><table class="stack"><thead><tr><th>${t('english')}</th><th>${t('french')}</th><th>${t('example')}</th><th>${t('lvl1').replace(/.*/, S.lang === 'en' ? 'Level' : 'Niveau')}</th><th>${t('status')}</th></tr></thead><tbody id="tb"></tbody></table>`;
  const fill = q => $('#tb').innerHTML = ws.filter(w => !q || (w.en + w.fr).toLowerCase().includes(q)).map(w => { const c = S.cards[w.id]; return `<tr><td><b>${esc(w.en)}</b></td><td>${esc(w.fr)}</td><td class="small muted">${esc(w.ex)}</td><td>${t('lvl' + wlvl(w))}</td><td>${c ? t('box', {b: c.b}) : '—'}</td></tr>`; }).join('');
  fill(''); $('#flt').oninput = e => fill(e.target.value.toLowerCase());
  $('#lst').scrollIntoView({behavior: 'smooth'});
}

/* ---------- tests ---------- */
VIEWS.tests = () => {
  const best = id => { const r = S.tests.filter(x => x.id === id); return r.length ? Math.max(...r.map(x => Math.round(x.ok / x.n * 100))) + '%' : null; };
  const tile = tst => `<div class="tile" style="--c:${tst.kind === 'listening' ? 'var(--blue)' : 'var(--red)'}"><h3>${testTitle(tst)}</h3>
    <p class="small muted">${t('nq', {n: tst.n})}${tst.time ? ' · ' + Math.round(tst.time / 60) + ' min' : ''}</p>${best(tst.id) ? `<span class="chip green">${t('best')}: ${best(tst.id)}</span>` : ''}
    <div class="row"><button class="btn sm" data-test="${tst.id}">${t('online')}</button><button class="btn sm ghost" data-paper="${tst.id}">${t('paperVersion')}</button></div></div>`;
    appEl.innerHTML = `<h1>${t('mockTests')}</h1><p class="muted">${t('testsSub')}</p>
  ${resumeCardsHTML(['exam'])}
  <section class="band" style="margin-top:16px"><h2>${t('fullReading')}</h2><p>${t('fullReadingSub')}</p><div class="row"><button class="btn red" id="full">${t('startOnline')}</button><button class="btn ghost" id="fullp">${t('paperVersion')}</button></div></section>
  <section class="band"><h2>${t('randomTitle')}</h2><p>${t('randomSub')}</p><div class="row"><button class="btn red" data-rand="reading">${t('randomR')}</button><button class="btn blue" data-rand="listening">${t('randomL')}</button><button class="btn ghost" data-randp="reading">${t('randomR')} · ${t('paperVersion')}</button></div></section>
  <h2>${t('readingMinis')}</h2><p class="small muted">${t('readingMinisSub')}</p><div class="grid">${MINI.filter(x => x.kind === 'reading').map(tile).join('')}</div>
  <h2 style="margin-top:26px">${t('listeningMinis')}</h2><p class="small muted">${t('listeningMinisSub')}</p><div class="grid">${MINI.filter(x => x.kind === 'listening').map(tile).join('')}</div>
  <div class="row" style="margin-top:20px"><button class="btn ghost" data-placement>${t('placement')}</button><a class="btn ghost" href="#scan">📷 ${t('gradePhoto')}</a></div>
  <h2 style="margin-top:26px">${t('history')}</h2>
  ${S.tests.length ? `<div class="scroll"><table><thead><tr><th>${t('date')}</th><th>${t('test')}</th><th class="n">${t('score')}</th><th class="n">${t('reading')}</th><th class="n">${t('listening')}</th></tr></thead><tbody>${S.tests.slice().reverse().map(x => `<tr><td class="n" style="text-align:left">${esc(x.date)}</td><td>${esc(x.title)}${x.source === 'paper' ? ' 📄' : ''}</td><td class="n">${x.ok}/${x.n}</td><td class="n">${x.r ?? '—'}</td><td class="n">${x.l ?? '—'}</td></tr>`).join('')}</tbody></table></div>` : `<p class="empty">${t('noTestYet')}</p>`}`;
  document.querySelectorAll('[data-rand]').forEach(b => b.onclick = () => startTest(randomTest(b.dataset.rand)));
  document.querySelectorAll('[data-randp]').forEach(b => b.onclick = () => printTest(randomTest(b.dataset.randp)));
  $('#full').onclick = () => startTest(fullReading());
  $('#fullp').onclick = () => printTest(fullReading());
  bindResume(VIEWS.tests);
};

/* ---------- scan (photo tools) ---------- */
VIEWS.scan = async () => {
  const papers = Object.entries(S.paper).filter(([id]) => !MINI.find(m => m.id === id)).slice(-10);
  appEl.innerHTML = `<h1>${t('photoTools')}</h1><p class="muted">${t('photoSub')}</p>
  ${howTo('scan', 'var(--blue)')}<section class="band"><h2>${t('gradeSheet')}</h2><p class="small">${t('gradeSheetSub')}</p>
    <label class="f" for="tsel">${t('whichTest')}</label>
    <select id="tsel">${MINI.map(m => `<option value="${m.id}">${esc(testTitle(m))} (${m.n} q.)</option>`).join('')}${papers.map(([id, p]) => `<option value="${id}">${esc(testTitle(findTest(id) || {kind: p.kind, full: true}))} — ${esc(p.date)}</option>`).join('')}</select>
    <label class="f" for="sheet">${t('sheetPhoto')}</label><input type="file" id="sheet" accept="image/*" capture="environment">
    <p class="small muted">${t('noPrinter')} <button class="btn sm ghost" id="man">${t('manualEntry')}</button></p>
    <div id="omr" style="margin-top:14px"></div></section>`;
  $('#sheet').onchange = e => { const f = e.target.files[0]; if (!f) return; const test = findTest($('#tsel').value); if (!test){ toast(t('nothing')); return; } gradePhoto(test, f, $('#omr')); };
  $('#man').onclick = () => { const test = findTest($('#tsel').value); if (test) manualSheet(test, $('#omr')); };
};

/* ---------- writing & speaking ---------- */
let WTAB = 'ws', WIDX = {ws: 0, em: 0, es: 0, ra: 0, rq: 0}, wTimer = 0;
VIEWS.write = () => {
  clearInterval(wTimer);
  const tabs = ['ws', 'em', 'es', 'ra', 'rq'];
  appEl.innerHTML = `<h1>${t('write')}</h1><p class="muted">${t('writeSub')}</p>
    <div class="tabs" role="group">${tabs.map(k => `<button data-wtab="${k}" aria-pressed="${WTAB === k}">${t('wt_' + k)}</button>`).join('')}</div><div id="wbody"></div>`;
  $$('[data-wtab]').forEach(b => b.onclick = () => { WTAB = b.dataset.wtab; VIEWS.write(); });
  ({ws: writeSentence, em: writeEmail, es: writeEssay, ra: readAloud, rq: respondQ})[WTAB]($('#wbody'));
};
function wNav(k, n){ return `<div class="row"><button class="btn sm ghost" data-wn="-1">←</button><span class="small muted">${WIDX[k] + 1}/${n}</span><button class="btn sm ghost" data-wn="1">→</button></div>`; }
function bindWNav(box, k, n){ $$('[data-wn]', box).forEach(b => b.onclick = () => { WIDX[k] = (WIDX[k] + (+b.dataset.wn) + n) % n; VIEWS.write(); }); }
const wc = s => (s.trim().match(/\S+/g) || []).length;
/* what you type in a writing task is kept per exercise, so nothing is lost if the app closes */
const DRAFTKEY = 'toeic-coach-drafts';
function bindDrafts(box, k){
  let d = {}; try { d = JSON.parse(localStorage.getItem(DRAFTKEY)) || {}; } catch (e){}
  $$('textarea', box).forEach(ta => {
    const key = k + ':' + WIDX[k] + ':' + ta.id;
    if (d[key] && !ta.value) ta.value = d[key];
    ta.addEventListener('input', () => {
      try { const o = JSON.parse(localStorage.getItem(DRAFTKEY)) || {}; if (ta.value.trim()) o[key] = ta.value; else delete o[key]; localStorage.setItem(DRAFTKEY, JSON.stringify(o)); } catch (e){}
    });
  });
}
const RUB = {
  ws: {max: 3, k: ['rb_ws1', 'rb_ws2', 'rb_ws3', 'rb_ws4']},
  em: {max: 4, k: ['rb_em1', 'rb_em2', 'rb_em3', 'rb_em4', 'rb_em5']},
  es: {max: 5, k: ['rb_es1', 'rb_es2', 'rb_es3', 'rb_es4', 'rb_es5', 'rb_es6']},
  rq: {max: 3, k: ['rb_rq1', 'rb_rq2', 'rb_rq3', 'rb_rq4']}
};
function selfBlock(id){ return `<div class="row" style="margin-top:12px"><button class="btn blue" id="${id}-se">✓ ${t('selfEval')}</button></div><div class="hide" id="${id}-out" style="margin-top:12px"></div>`; }
function bindSelf(box, id, kind, getText){
  const out = $('#' + id + '-out', box), rb = RUB[kind];
  $('#' + id + '-se', box).onclick = () => {
    out.classList.remove('hide');
    out.innerHTML = `<div class="explain"><b>${t('selfEvalTitle')}</b><p class="small muted">${t('selfEvalNote')}</p>
      ${rb.k.map((k, i) => `<label class="row" style="margin:6px 0"><input type="checkbox" data-rb="${i}" style="width:22px;height:22px"> ${t(k)}</label>`).join('')}
      <div class="row" style="margin-top:8px"><button class="btn sm" id="${id}-sc">${t('selfScore')}</button><span id="${id}-res"></span></div></div>`;
    $('#' + id + '-sc', out).onclick = () => {
      const n = $$('[data-rb]', out).filter(c => c.checked).length, sc = Math.round(n / rb.k.length * rb.max);
      $('#' + id + '-res', out).innerHTML = `<b>${t('selfResult', {s: sc, m: rb.max})}</b>`;
      const txt = getText ? getText() : '';
      S.writing.push({d: today(), k: kind, w: wc(txt), s: sc, m: rb.max}); S.xp += 5; save();
    };
  };
}
function startTimer(el, secs){
  clearInterval(wTimer); const end = Date.now() + secs * 1000;
  const upd = () => { const l = (end - Date.now()) / 1000; el.textContent = fmtTime(l); el.classList.toggle('warn', l < 60); if (l <= 0){ clearInterval(wTimer); toast(t('timeUp')); } };
  upd(); wTimer = setInterval(upd, 1000);
}
function writeSentence(box){
  const it = WS[WIDX.ws];
  box.innerHTML = `<div class="spread"><h2>${t('wt_ws')}</h2>${wNav('ws', WS.length)}</div>${howTo('ws', 'var(--green)', t('wsInstr') + ' ' + t('draftSaved'))}
    <div class="doc"><h4>${t('scene')}</h4>${esc(L(it.s))}</div>
    <p style="margin-top:12px">${t('useWords')} ${it.w.map(w => `<span class="chip amber">${esc(w)}</span>`).join(' ')}</p>
    <textarea id="wsT" style="min-height:90px" placeholder="${t('oneSentence')}"></textarea>
    <div class="row" style="margin-top:10px"><button class="btn" id="wsC">${t('check')}</button><button class="btn ghost" id="wsM">${t('showModel')}</button></div><div id="wsR"></div>${selfBlock('ws')}`;
  bindWNav(box, 'ws', WS.length);
  $('#wsC').onclick = () => {
    const v = $('#wsT').value.trim(), low = ' ' + v.toLowerCase().replace(/[^a-z' ]/g, ' ') + ' ';
    const checks = it.w.map(w => ({w, ok: w.split(' ').every(p => new RegExp('\\b' + p.slice(0, Math.max(3, p.length - 2))).test(low))}));
    const oneSent = (v.match(/[.!?](\s|$)/g) || []).length <= 1, long = wc(v) >= 5;
    $('#wsR').innerHTML = `<div class="explain ${checks.every(c => c.ok) && oneSent && long ? '' : 'ko'}">${checks.map(c => `<div>${c.ok ? '✓' : '✗'} ${t('wordUsed', {w: esc(c.w)})}</div>`).join('')}<div>${oneSent ? '✓' : '✗'} ${t('oneSentenceOnly')}</div><div>${long ? '✓' : '✗'} ${t('min5')}</div><p class="small muted" style="margin-top:6px">${t('wsGrammarNote')}</p></div>`;
  };
  $('#wsM').onclick = () => $('#wsR').innerHTML = `<div class="explain"><b>${t('model')}</b><p>${esc(it.m)}</p></div>`;
  bindSelf(box, 'ws', 'ws', () => $('#wsT').value);
  bindDrafts(box, 'ws');
}
function writeEmail(box){
  const it = EM[WIDX.em];
  box.innerHTML = `<div class="spread"><h2>${t('wt_em')}</h2>${wNav('em', EM.length)}</div>${howTo('em', 'var(--green)', t('emInstr') + ' ' + t('draftSaved'))}
    <div class="doc">${esc(it.p)}</div><p style="margin-top:12px"><b>${esc(L(it.task))}</b></p>
    <div class="spread"><span class="small muted" id="emW">0 ${t('words')}</span><div class="row"><span class="timer" id="emTm">10:00</span><button class="btn sm ghost" id="emSt">${t('startTimer')}</button></div></div>
    <textarea id="emT" placeholder="Dear ..."></textarea>
    <div class="row" style="margin-top:10px"><button class="btn ghost" id="emM">${t('showModel')}</button></div><div id="emR"></div>${selfBlock('em')}`;
  bindWNav(box, 'em', EM.length);
  $('#emT').oninput = e => $('#emW').textContent = wc(e.target.value) + ' ' + t('words');
  $('#emSt').onclick = () => startTimer($('#emTm'), 600);
  $('#emM').onclick = () => $('#emR').innerHTML = `<div class="explain"><b>${t('model')}</b><div class="transcript">${esc(it.m)}</div></div>`;
  bindSelf(box, 'em', 'em', () => $('#emT').value);
  bindDrafts(box, 'em'); $('#emT').oninput({target: $('#emT')});
}
function writeEssay(box){
  const it = ES[WIDX.es];
  box.innerHTML = `<div class="spread"><h2>${t('wt_es')}</h2>${wNav('es', ES.length)}</div>${howTo('es', 'var(--green)', t('esInstr') + ' ' + t('draftSaved'))}
    <div class="doc"><h4>${esc(it.f)}</h4>${esc(it.p)}</div>
    <div class="spread" style="margin-top:12px"><span class="small muted" id="esW">0 / 300 ${t('words')}</span><div class="row"><span class="timer" id="esTm">30:00</span><button class="btn sm ghost" id="esSt">${t('startTimer')}</button></div></div>
    <textarea id="esT" style="min-height:300px"></textarea>
    <div class="row" style="margin-top:10px"><button class="btn ghost" id="esM">${t('showStructure')}</button></div><div id="esR"></div>${selfBlock('es')}`;
  bindWNav(box, 'es', ES.length);
  $('#esT').oninput = e => { const n = wc(e.target.value); $('#esW').textContent = n + ' / 300 ' + t('words'); $('#esW').style.color = n >= 300 ? 'var(--green)' : ''; };
  $('#esSt').onclick = () => startTimer($('#esTm'), 1800);
  $('#esM').onclick = () => $('#esR').innerHTML = `<div class="explain"><b>${t('structure')}</b><div class="transcript">${esc(ESMODEL)}</div></div>`;
  bindSelf(box, 'es', 'es', () => $('#esT').value);
  bindDrafts(box, 'es'); $('#esT').oninput({target: $('#esT')});
}
function readAloud(box){
  const txt = RA[WIDX.ra];
  box.innerHTML = `<div class="spread"><h2>${t('wt_ra')}</h2>${wNav('ra', RA.length)}</div>${howTo('ra', 'var(--green)', t('raInstr'))}
    <div class="doc" style="font-size:18px">${esc(txt)}</div>
    <div class="row" style="margin-top:12px"><button class="btn ghost" id="raL">▶ ${t('listenModel')}</button>${SR ? `<button class="btn red" id="raR">● ${t('record')}</button>` : ''}</div>
    ${SR ? '' : `<p class="explain ko small">${t('noSR')}</p>`}<div id="raOut" style="margin-top:12px"></div>`;
  bindWNav(box, 'ra', RA.length);
  $('#raL').onclick = () => speak(sentences(txt).map(s => ({text: s, role: 'W', seed: 1})));
  if (SR){
    let rec = null;
    $('#raR').onclick = () => {
      if (rec){ rec.stop(); return; }
      stopSpeech(); $('#raR').textContent = '■ ' + t('stopRec');
      rec = listen(txt2 => $('#raOut').innerHTML = `<p class="muted">${esc(txt2)}</p>`, said => {
        rec = null; const b = $('#raR'); if (b) b.textContent = '● ' + t('record');
        const d = wordDiff(txt, said);
        $('#raOut').innerHTML = `<p><b>${t('pronScore')}: ${Math.round(d.score * 100)}%</b></p><p class="diff">${d.html}</p><p class="small muted">${t('raNote')}</p>`;
        S.writing.push({d: today(), k: 'ra', w: Math.round(d.score * 100)}); save();
      });
      if (!rec){ toast(t('noSR')); $('#raR').textContent = '● ' + t('record'); }
    };
  }
}
function respondQ(box){
  const it = RQ[WIDX.rq], times = [15, 15, 30];
  box.innerHTML = `<div class="spread"><h2>${t('wt_rq')}</h2>${wNav('rq', RQ.length)}</div>${howTo('rq', 'var(--green)', t('rqInstr') + ' ' + t('draftSaved'))}
    <div class="doc">${esc(L(it.c))}</div>
    ${it.q.map((q, i) => `<div class="q" style="margin-top:16px"><div class="stem"><span class="num">${i + 1}</span>${esc(q)} <span class="chip">${times[i]} s</span></div>
      <div class="row"><button class="btn sm ghost" data-say="${i}">▶ ${t('listen')}</button>${SR ? `<button class="btn sm red" data-rec="${i}">● ${t('answerOral')}</button>` : ''}<span class="timer hide" id="rqt${i}"></span></div>
      <textarea id="rqa${i}" style="min-height:70px;margin-top:8px" placeholder="${t('rqPh')}"></textarea></div>`).join('')}
    ${SR ? '' : `<p class="explain ko small">${t('noSR')}</p>`}
    ${selfBlock('rq')}`;
  bindWNav(box, 'rq', RQ.length);
  $$('[data-say]', box).forEach(b => b.onclick = () => speak([{text: it.q[+b.dataset.say], role: 'M', seed: 2}]));
  $$('[data-rec]', box).forEach(b => b.onclick = () => {
    const i = +b.dataset.rec, ta = $('#rqa' + i), tm = $('#rqt' + i);
    stopSpeech(); tm.classList.remove('hide');
    let left = times[i]; tm.textContent = fmtTime(left);
    const rec = listen(txt => ta.value = txt, said => { ta.value = said; clearInterval(iv); tm.classList.add('hide'); });
    if (!rec){ toast(t('noSR')); return; }
    const iv = setInterval(() => { left--; tm.textContent = fmtTime(left); if (left <= 0){ clearInterval(iv); rec.stop(); } }, 1000);
  });
  bindSelf(box, 'rq', 'rq', null);
  bindDrafts(box, 'rq');
}

/* ---------- errors ---------- */
VIEWS.errors = () => {
  const ids = Object.keys(S.errors).filter(id => Q[id]).sort((a, b) => S.errors[b].t - S.errors[a].t);
  const byPart = {}; ids.forEach(id => byPart[Q[id].part] = (byPart[Q[id].part] || 0) + 1);
  appEl.innerHTML = `<h1>${t('errors')}</h1><p class="muted">${t('errorsSub')}</p>
  ${ids.length ? `<div class="row" style="margin:12px 0 20px"><button class="btn" id="go">${t('reviewMyErrors', {n: ids.length})}</button><button class="btn ghost" id="clr">${t('clearErrors')}</button></div>
    <div class="row">${Object.entries(byPart).map(([p, n]) => `<span class="chip ${isListening(p) ? 'blue' : 'red'}">${PART_NAME(p)} · ${n}</span>`).join('')}</div>
    <div class="scroll"><table class="stack"><thead><tr><th>${t('question')}</th><th>${t('category')}</th><th>${t('yourAnswer')}</th><th>${t('correctAnswer')}</th></tr></thead><tbody>
    ${ids.slice(0, 120).map(id => { const q = Q[id], e = S.errors[id]; return `<tr><td>${esc((q.q || t('blankN', {n: q.blank}) + ' — ' + SETS[q.set].h).slice(0, 110))}</td><td><span class="chip">${esc(L(CATS[q.c].n))}</span></td><td>${e.c >= 0 ? esc(q.o[e.c]) : '—'}</td><td><b>${esc(q.o[0])}</b></td></tr>`; }).join('')}</tbody></table></div>`
  : `<p class="empty">${t('noErrors')}</p>`}`;
  if (ids.length){
    $('#go').onclick = practiceErrors;
    $('#clr').onclick = () => modal(`<h2>${t('clearErrors')}?</h2><p>${t('clearErrorsQ')}</p><div class="row"><button class="btn red" id="ok">${t('confirm')}</button><button class="btn ghost" data-close>${t('cancel')}</button></div>`, (m, close) => m.querySelector('#ok').onclick = () => { S.errors = {}; save(); close(); VIEWS.errors(); });
  }
};

/* ---------- stats ---------- */
VIEWS.stats = () => {
  const e = estimate(), cs = catStats(), ps = partStats();
  const cats = Object.entries(cs).filter(([c]) => CATS[c]).sort((a, b) => a[1].ok / a[1].n - b[1].ok / b[1].n);
  const totalQ = Object.values(S.qs).reduce((a, r) => a + r.n, 0);
  const mastered = Object.values(S.cards).filter(c => c.b >= 4).length;
  const days = S.profile.exam ? daysBetween(today(), S.profile.exam) : null, gap = S.profile.target - e.total;
  const weeks = [];
  for (let w = 11; w >= 0; w--){ const row = []; for (let d = 6; d >= 0; d--){ const k = addDays(today(), -(w * 7 + d)); row.push(k); } weeks.push(row); }
  appEl.innerHTML = `<h1>${t('stats')}</h1>
  <section class="band"><div class="stats">
    <div class="stat"><b>${e.total}</b><span>${e.guess ? t('estTotalGuess') : t('estTotal')}</span></div>
    <div class="stat"><b style="color:var(--blue)">${e.l ?? '—'}</b><span>${t('listening')} /495</span></div>
    <div class="stat"><b style="color:var(--red)">${e.r ?? '—'}</b><span>${t('reading')} /495</span></div>
    <div class="stat"><b>${totalQ}</b><span>${t('questionsDone')}</span></div>
    <div class="stat"><b>${mastered}</b><span>${t('wordsMastered')}</span></div>
    <div class="stat"><b>${S.xp}</b><span>XP</span></div></div>
    <p class="small muted" style="margin-top:10px">${t('scaleNote')}</p></section>
  <section><h2>${t('plan')}</h2><div class="prose">${planText(e, days, gap)}</div></section>
  <div class="grid2" style="margin-top:20px"><section><h2>${t('byCat')}</h2>${cats.length ? cats.map(([c, v]) => meter(esc(L(CATS[c].n)), v.ok / v.n, v.ok / v.n < 0.6 ? 'var(--red)' : v.ok / v.n < 0.8 ? 'var(--amber)' : 'var(--green)')).join('') : `<p class="muted">${t('noData')}</p>`}</section>
  <section><h2>${t('byPart')}</h2>${['p5', 'p6', 'p7', 'l2', 'l3', 'l4'].map(p => ps[p] ? meter(PART_NAME(p), ps[p].ok / ps[p].n, isListening(p) ? 'var(--blue)' : 'var(--red)') : '').join('') || `<p class="muted">${t('noData')}</p>`}
    <h2 style="margin-top:20px">${t('activity')}</h2><div style="display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:4px;max-width:420px">${weeks.map(row => `<div style="display:grid;gap:4px">${row.map(k => { const d = S.days[k]; const v = d ? (d.done ? 1 : Math.min(0.9, (d.cards + d.p5 + d.read + d.listen) / 60)) : 0; return `<i title="${k}" style="display:block;aspect-ratio:1;border-radius:3px;background:${v ? `color-mix(in srgb, var(--green) ${Math.round(25 + v * 75)}%, var(--bg3))` : 'var(--bg3)'}"></i>`; }).join('')}</div>`).join('')}</div></section></div>
  <section style="margin-top:20px"><h2>${t('testCurve')}</h2><div class="fig" id="tc" style="position:relative;min-height:240px"></div></section>`;
  drawTests($('#tc'));
};
function planText(e, days, gap){
  const w = weakest(3).map(x => L(CATS[x.c].n));
  let h = '<ul>';
  if (gap <= 0) h += `<li>${t('planReached')}</li>`;
  else h += `<li>${t('planGap', {g: gap})}</li>`;
  if (days != null && days > 0){
    const perWeek = gap > 0 ? Math.ceil(gap / Math.max(1, days / 7)) : 0;
    h += `<li>${t('planDays', {d: days, w: perWeek})}</li>`;
    if (perWeek > 40 && S.profile.minutes < 60) h += `<li><b>${t('planMore')}</b></li>`;
  }
  h += `<li>${t('planMock')}</li>`;
  if (w.length) h += `<li>${t('planWeak', {w: w.join(', ')})}</li>`;
  if (e.l == null) h += `<li>${t('planListen')}</li>`;
  h += `<li>${S.profile.level === 'a2' || S.profile.level === 'b1' ? t('planLow') : t('planHigh')}</li></ul>`;
  return h;
}
function drawTests(el){
  const data = S.tests.filter(x => x.r != null || x.l != null).slice(-20);
  if (data.length < 2){ el.innerHTML = `<p class="empty">${t('needTwoTests')}</p>`; return; }
  const draw = () => {
    const W = el.clientWidth, H = 240, p = {l: 40, r: 16, t: 14, b: 28};
    if (!W) return;
    const x = i => p.l + (W - p.l - p.r) * i / (data.length - 1), y = v => p.t + (H - p.t - p.b) * (1 - v / 495);
    let s = '';
    [100, 200, 300, 400, 495].forEach(v => s += `<line x1="${p.l}" x2="${W - p.r}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${p.l - 6}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="var(--ink2)">${v}</text>`);
    [['r', 'var(--red)'], ['l', 'var(--blue)']].forEach(([k, c]) => {
      const pts = data.map((d, i) => d[k] != null ? [x(i), y(d[k])] : null).filter(Boolean);
      if (pts.length > 1) s += `<polyline points="${pts.map(q => q.join(',')).join(' ')}" fill="none" stroke="${c}" stroke-width="3" stroke-linejoin="round"/>`;
      pts.forEach(q => s += `<circle cx="${q[0]}" cy="${q[1]}" r="4.5" fill="var(--bg)" stroke="${c}" stroke-width="3"/>`);
    });
    if (W > 520) data.forEach((d, i) => { if (i % Math.ceil(data.length / 6) === 0) s += `<text x="${x(i)}" y="${H - 8}" text-anchor="middle" font-size="11" fill="var(--ink2)">${d.date.slice(5)}</text>`; });
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:${H}px">${s}</svg><p class="small"><span class="dot" style="--c:var(--red)"></span> ${t('reading')} &nbsp; <span class="dot" style="--c:var(--blue)"></span> ${t('listening')}</p>`;
  };
  const ro = new ResizeObserver(draw); ro.observe(el);
}

/* ---------- guide ---------- */
let GTAB = 'exam';
VIEWS.guide = () => {
  const tabs = [...GUIDE.map(g => [g.id, L(g.t)]), ['grammar', t('grammarRules')]];
  appEl.innerHTML = `<h1>${t('guide')}</h1><div class="tabs" role="group">${tabs.map(([k, n]) => `<button data-gtab="${k}" aria-pressed="${GTAB === k}">${esc(n)}</button>`).join('')}</div><div id="gbody" class="prose"></div>`;
  $$('[data-gtab]').forEach(b => b.onclick = () => { GTAB = b.dataset.gtab; VIEWS.guide(); });
  const box = $('#gbody'), g = GUIDE.find(x => x.id === GTAB);
  if (g){ box.innerHTML = L(g.h); return; }
  if (!g && GTAB !== 'grammar') GTAB = 'grammar';
  if (GTAB === 'grammar'){ box.innerHTML = Object.entries(CATS).map(([k, c]) => `<h3>${esc(L(c.n))}</h3><p>${esc(L(c.r))}</p>${k.length === 2 && UNITS.p5.some(u => Q[u.qids[0]].c === k) ? `<button class="btn sm ghost" data-cat="${k}">${t('train')}</button>` : ''}`).join(''); return; }

};

/* ---------- preferences ---------- */
VIEWS.prefs = () => {
  const p = S.profile, st = S.settings;
  appEl.innerHTML = `<h1>${t('prefs')}</h1><div class="prose" style="max-width:820px">
  <h2>${t('profile')}</h2>
  <label class="f">${t('yourLevel')}</label><div class="choice" id="lv">${Object.keys(LEVELS).map(k => `<button data-v="${k}" aria-pressed="${p.level === k}">${t('lvl_' + k)}<small>${LEVELS[k].range}</small></button>`).join('')}</div>
  <div class="grid" style="margin-top:6px"><div><label class="f" for="tg">${t('targetScore')}</label><input type="number" id="tg" min="100" max="990" step="5" value="${p.target}"></div>
  <div><label class="f" for="ex">${t('examDate')}</label><input type="date" id="ex" value="${esc(p.exam)}"></div>
  <div><label class="f" for="mn">${t('dailyTime')}</label><select id="mn">${[15, 30, 45, 60].map(v => `<option value="${v}" ${p.minutes === v ? 'selected' : ''}>${v} min</option>`).join('')}</select></div></div>
  <div class="row" style="margin-top:10px"><button class="btn ghost sm" data-placement>${t('redoPlacement')}</button></div>
  <h2 style="margin-top:28px">${t('audio')}</h2>
  <div class="grid"><div><label class="f" for="ac">${t('accent')}</label><select id="ac">${['mix', 'en-us', 'en-gb', 'en-au', 'en-ca'].map(v => `<option value="${v}" ${st.accent === v ? 'selected' : ''}>${t('acc_' + v)}</option>`).join('')}</select></div>
  <div><label class="f" for="rt">${t('speed')}</label><select id="rt">${[0.8, 0.9, 1, 1.1].map(v => `<option value="${v}" ${st.rate === v ? 'selected' : ''}>×${v}</option>`).join('')}</select></div></div>
  <label class="row" style="margin-top:12px"><input type="checkbox" id="sa" ${st.strictAudio ? 'checked' : ''} style="width:22px;height:22px"> ${t('strictAudio')}</label>
  <div class="row" style="margin-top:10px"><button class="btn sm ghost" id="tv">▶ ${t('testVoices')}</button><span class="small muted">${t('voicesFound', {n: TTS.voices.length})}</span></div>
  <h2 style="margin-top:28px">${t('data')}</h2>
  <p class="small">${t('backupNote')}</p>
  <div class="row"><button class="btn" id="dl">⬇ ${t('backupFile')}</button><label class="btn ghost" for="ul">⬆ ${t('restoreFile')}</label><input type="file" id="ul" accept="application/json,.json,text/plain" class="hide"></div>
  <div class="row" style="margin-top:10px"><button class="btn ghost sm" id="exp">${t('exportData')}</button><button class="btn ghost sm" id="imp">${t('importData')}</button><button class="btn red" id="rst">${t('reset')}</button></div>
  <p class="small muted" style="margin-top:10px">${t('dataNote')}</p></div>`;
  const sv = () => { save(); toast(t('saved')); };
  $('#lv').onclick = e => { const b = e.target.closest('button'); if (b){ p.level = b.dataset.v; sv(); VIEWS.prefs(); } };
  $('#tg').onchange = e => { p.target = clamp(round5(+e.target.value || 785), 100, 990); sv(); };
  $('#ex').onchange = e => { p.exam = e.target.value; sv(); };
  $('#mn').onchange = e => { p.minutes = +e.target.value; sv(); };
  $('#ac').onchange = e => { st.accent = e.target.value; sv(); };
  $('#rt').onchange = e => { st.rate = +e.target.value; sv(); };
  $('#sa').onchange = e => { st.strictAudio = e.target.checked; sv(); };
  $('#tv').onclick = () => speak([{text: 'Hello, welcome to the TOEIC listening section.', role: 'W', seed: 0}, {pause: 300}, {text: 'Thank you. I am ready to start.', role: 'M', seed: 0}]);
  $('#dl').onclick = downloadBackup;
  $('#ul').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const o = JSON.parse(await f.text()); if (!o || !o.profile) throw 0; localStorage.setItem(KEY, JSON.stringify(o)); load(); syncCustom(); toast(t('imported')); route(); } catch (er){ toast(t('importErr')); } };
  $('#exp').onclick = async () => { try { await navigator.clipboard.writeText(JSON.stringify(S)); toast(t('copied')); } catch (er){ modal(`<h2>${t('exportData')}</h2><textarea readonly style="min-height:240px">${esc(JSON.stringify(S))}</textarea><button class="btn" data-close>${t('close')}</button>`); } };
  $('#imp').onclick = () => modal(`<h2>${t('importData')}</h2><p class="small">${t('importNote')}</p><textarea id="ij" style="min-height:200px"></textarea><div class="row" style="margin-top:10px"><button class="btn" id="ok">${t('import')}</button><button class="btn ghost" data-close>${t('cancel')}</button></div>`, (m, close) => m.querySelector('#ok').onclick = () => {
    try { const o = JSON.parse(m.querySelector('#ij').value); if (!o || !o.profile) throw 0; localStorage.setItem(KEY, JSON.stringify(o)); load(); syncCustom(); close(); toast(t('imported')); route(); } catch (er){ toast(t('importErr')); }
  });
  $('#rst').onclick = () => modal(`<h2>${t('reset')}?</h2><p>${t('resetQ')}</p><div class="row"><button class="btn red" id="ok">${t('confirm')}</button><button class="btn ghost" data-close>${t('cancel')}</button></div>`, (m, close) => m.querySelector('#ok').onclick = () => { const lang = S.lang; S = DEF(); S.lang = lang; save(); close(); route(); });
};

function downloadBackup(){
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(S)], {type: 'application/json'}));
  a.download = 'toeic-coach-' + today() + '.json';
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  S.lastBackup = today(); save();
}

/* ---------- more: every section, mainly for the phone tab bar ---------- */
VIEWS.more = () => {
  const items = [['write', 'var(--green)', '✍️'], ['errors', 'var(--red)', '↺'], ['stats', 'var(--blue)', '📈'], ['verbs', 'var(--amber)', '🔤'], ['guide', 'var(--amber)', '📘'], ['scan', 'var(--blue)', '📷'], ['prefs', 'var(--ink2)', '⚙️']];
  const nErr = Object.keys(S.errors).length;
  appEl.innerHTML = `<h1>${t('moreTitle')}</h1>
  <div class="grid">${items.map(([k, c, ic]) => `<a class="tile link" href="#${k}" style="--c:${c}"><span class="tico">${ic}</span><h3>${k === 'verbs' ? t('vbTitle') : t(k)}${k === 'errors' && nErr ? ` <span class="chip red">${nErr}</span>` : ''}</h3><p class="small muted">${t('more_' + k)}</p></a>`).join('')}</div>`;
};
