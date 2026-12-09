/* Router, navigation, global events, start-up. */
const ROUTES = ['home', 'cards', 'practice', 'tests', 'write', 'scan', 'errors', 'stats', 'guide', 'prefs'];
const NAVC = {home: 'var(--ink)', cards: 'var(--amber)', practice: 'var(--red)', tests: 'var(--purple)', write: 'var(--green)', scan: 'var(--blue)', errors: 'var(--red)', stats: 'var(--blue)', guide: 'var(--amber)', prefs: 'var(--ink2)'};
function renderNav(cur){
  $('#nav').innerHTML = ROUTES.map(r => `<a href="#${r}" style="--c:${NAVC[r]}" ${r === cur ? 'aria-current="page"' : ''}><i></i>${t(r)}${r === 'errors' && Object.keys(S.errors).length ? ` <span class="chip red">${Object.keys(S.errors).length}</span>` : ''}</a>`).join('');
  $$('.lang button').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === S.lang));
  document.documentElement.lang = S.lang;
  const a = $('#nav a[aria-current]'); if (a) a.scrollIntoView({block: 'nearest', inline: 'nearest'});
}
function route(){
  stopSpeech(); clearInterval(wTimer); document.querySelectorAll('.modal').forEach(m => m.remove());
  if (R && (R.mode !== 'exam' || R.review || R.result)){ clearInterval(timerId); R = null; }
  else if (R) clearInterval(timerId);  // an unfinished exam stays resumable from the Tests page
  FC = null;
  const h = location.hash.slice(1), r = ROUTES.includes(h) || h === 'verbs' ? h : 'home';
  if (typeof VB !== 'undefined') VB = null;
  if (!S.onboarded){ renderNav(''); renderOnboarding(); return; }
  renderNav(r === 'verbs' ? 'cards' : r);
  VIEWS[r]();
}
window.addEventListener('hashchange', route);
document.addEventListener('click', e => {
  if (onSessionClick(e)) return;
  const b = e.target.closest('[data-part],[data-cat],[data-goal],[data-test],[data-paper],[data-deck],[data-list],[data-placement],#nav a');
  if (!b) return;
  if (b.matches('#nav a') && b.getAttribute('href') === location.hash){ e.preventDefault(); route(); return; }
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
  if (R && !R.result) { renderNav(location.hash.slice(1)); renderSession(true); }
  else if (FC) { renderNav(location.hash.slice(1)); renderCard(); }
  else route();
});
window.addEventListener('afterprint', () => { $('#print').innerHTML = ''; });

load(); syncCustom(); ensureDay(); save();
route();
if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
