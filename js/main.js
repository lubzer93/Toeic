/* Router, navigation, global events, start-up. */
const ROUTES = ['home', 'cards', 'practice', 'tests', 'write', 'errors', 'stats', 'guide', 'scan', 'prefs', 'verbs', 'more'];
const TOPNAV = ['home', 'cards', 'practice', 'tests', 'write', 'errors', 'stats', 'guide', 'more'];
const TABS = ['home', 'cards', 'practice', 'tests', 'more'];
const NAVC = {home: 'var(--ink)', cards: 'var(--amber)', practice: 'var(--red)', tests: 'var(--purple)', write: 'var(--green)', scan: 'var(--blue)', errors: 'var(--red)', stats: 'var(--blue)', guide: 'var(--amber)', prefs: 'var(--ink2)', more: 'var(--ink)'};
const TAB_ICON = {
  home: '<path d="M3.5 10.5 12 4l8.5 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-4v-6h-6v6H5A1.5 1.5 0 0 1 3.5 19z"/>',
  cards: '<rect x="3.5" y="7" width="13" height="13.5" rx="2.5"/><path d="M8 3.5h10a2.5 2.5 0 0 1 2.5 2.5v11"/>',
  practice: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8" fill="currentColor"/>',
  tests: '<rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 3v2h6V3M9 10.5h6M9 14h6M9 17.5h3"/>',
  more: '<circle cx="5.5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="18.5" cy="12" r="1.3" fill="currentColor"/>'
};
function renderNav(cur){
  const nErr = Object.keys(S.errors).length;
  const topCur = TOPNAV.includes(cur) ? cur : cur ? 'more' : '';
  $('#nav').innerHTML = TOPNAV.map(r => `<a href="#${r}" style="--c:${NAVC[r]}" ${r === topCur ? 'aria-current="page"' : ''}><i></i>${r === 'more' ? t('moreNav') : t(r)}${r === 'errors' && nErr ? ` <span class="chip red">${nErr}</span>` : ''}</a>`).join('');
  const tab = TABS.includes(cur) ? cur : cur ? 'more' : '';
  $('#tabbar').innerHTML = TABS.map(r => `<a href="#${r}" ${r === tab ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${TAB_ICON[r]}</svg><span>${r === 'more' ? t('moreNav') : t(r)}</span>${r === 'more' && nErr ? '<i class="badge"></i>' : ''}</a>`).join('');
  $$('.lang button').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === S.lang));
  document.documentElement.lang = S.lang;
  const a = $('#nav a[aria-current]'); if (a) a.scrollIntoView({block: 'nearest', inline: 'nearest'});
}
function route(){
  stopSpeech(); clearInterval(wTimer); document.querySelectorAll('.modal').forEach(m => m.remove());
  saveRun(true);  // an unfinished exercise stays resumable from Home (and Tests for a mock test)
  clearInterval(timerId); R = null; FC = null; VB = null;
  const h = location.hash.slice(1), r = ROUTES.includes(h) ? h : 'home';
  if (!S.onboarded){ renderNav(''); renderOnboarding(); return; }
  renderNav(r === 'verbs' ? 'cards' : r);
  VIEWS[r]();
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);
document.addEventListener('click', e => {
  if (onSessionClick(e)) return;
  const b = e.target.closest('[data-part],[data-cat],[data-goal],[data-test],[data-paper],[data-deck],[data-list],[data-placement],#nav a,#tabbar a');
  if (!b) return;
  if (b.matches('#nav a,#tabbar a') && b.getAttribute('href') === location.hash){ e.preventDefault(); route(); return; }
  if (b.dataset.part) practice(b.dataset.part, b.dataset.k ? {k: +b.dataset.k, n: b.dataset.k === '2' ? 1 : 3, title: PART_NAME('p7') + ' · ' + (b.dataset.k === '2' ? t('multiple') : t('single'))} : {});
  else if (b.dataset.cat){
    const c = b.dataset.cat, part = ['p5', 'p6', 'p7', 'l2', 'l3', 'l4'].find(p => UNITS[p].some(u => u.qids.some(id => Q[id].c === c))) || 'p5';
    practice(part, {cats: [c], title: L(CATS[c].n)});
  }
  else if (b.dataset.goal){
    const g = b.dataset.goal;
    if (g === '#cards') startCards(null);
    else if (g === 'p5') practice('p5');
    else if (g === 'read') practice(Math.random() < 0.4 ? 'p6' : 'p7');
    else if (g === 'listen') practice(['l2', 'l3', 'l4'][Math.floor(Math.random() * 3)]);
    else if (g === 'err') practiceErrors();
  }
  else if (b.dataset.test) startTest(findTest(b.dataset.test));
  else if (b.dataset.paper) printTest(findTest(b.dataset.paper));
  else if (b.dataset.deck) startCards([b.dataset.deck]);
  else if (b.dataset.list) deckList(b.dataset.list);
  else if (b.hasAttribute('data-placement')) startTest(placementTest());
});
$$('.lang button').forEach(b => b.onclick = () => {
  S.lang = b.dataset.lang; save();
  const cur = location.hash.slice(1);
  if (R && !R.result && !R.finished) { renderNav(cur); renderSession(true); }
  else if (FC) { renderNav(cur); renderCard(); }
  else if (VB) { renderNav(cur); renderVerb(); }
  else route();
});
window.addEventListener('afterprint', () => { $('#print').innerHTML = ''; });

load(); syncCustom(); ensureDay();
const hadData = !!localStorage.getItem(KEY);
save();
route();
autoResume();
/* if local storage came back empty, recover the progress from the IndexedDB copy */
(hadData ? Promise.resolve(null) : IDB.get()).then(json => {
  IDB.hold = false;
  if (json){
    try {
      const o = JSON.parse(json);
      if (o && o.profile && o.onboarded){ localStorage.setItem(KEY, json); load(); syncCustom(); route(); toast(t('restoredAuto')); return; }
    } catch (e){}
  }
  save();
});
if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)){
  /* when a new version takes over, reload once so the new design and features appear right away (the exercise in progress is saved and reopens) */
  const hadSW = !!navigator.serviceWorker.controller; let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!hadSW || reloaded) return; reloaded = true; saveRun(); location.reload(); });
  navigator.serviceWorker.register('sw.js', {updateViaCache: 'none'}).then(r => r.update()).catch(() => {});
}
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
