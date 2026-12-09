/* Question generators: endless, never-identical TOEIC-style items built from word banks.
   Every item is deterministic from its id (type + seed), so statistics, the error log and paper tests keep working.
   Ids: p5g_<type>_<seed> (Part 5), p7g_<type>_<seed>-<j> (Part 7), l2g_<i>_<seed> (Part 2). Option 0 is always correct. */
const GEN = (() => {
  const pk = (r, a) => a[Math.floor(r() * a.length)];
  const pkn = (r, a, n) => shuffle(a, r).slice(0, n);
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const money = n => '$' + n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const uniq = a => a.filter((x, i) => a.indexOf(x) === i);

  /* ---------- shared word banks ---------- */
  const MEN = ['Tanaka', 'Okafor', 'Rossi', 'Novak', 'Becker', 'Dubois', 'Kim', 'Haddad', 'Silva', 'Murphy', 'Chen', 'Patel', 'Larsen', 'Moreno', 'Ahmed', 'Brennan'];
  const WOMEN = ['Lopez', 'Nguyen', 'Schmidt', 'Moreau', 'Kowalski', 'Ito', 'Garcia', 'Walsh', 'Andersen', 'Costa', 'Rahman', 'Fischer', 'Park', 'Dawson', 'Varga', 'Sato'];
  const FIRST_M = ['David', 'Kenji', 'Marco', 'Samuel', 'Omar', 'Lucas', 'Daniel', 'Ravi', 'Thomas', 'Hugo'];
  const FIRST_W = ['Anna', 'Grace', 'Maria', 'Leila', 'Sophie', 'Yuki', 'Elena', 'Priya', 'Clara', 'Nadia'];
  const person = r => { const m = r() < 0.5; return {name: (m ? 'Mr. ' : 'Ms. ') + pk(r, m ? MEN : WOMEN), m}; };
  const fullName = r => { const m = r() < 0.5; return pk(r, m ? FIRST_M : FIRST_W) + ' ' + pk(r, m ? MEN : WOMEN); };
  const COMP = ['Brightline Logistics', 'Harbor Foods', 'Norvale Pharmaceuticals', 'Peakview Hotels', 'Corsa Motors', 'Lumen Electronics', 'Greenfield Bank', 'Atlas Engineering', 'Bluewave Telecom', 'Maple Furniture', 'Stellar Airlines', 'Orchid Cosmetics', 'Redwood Publishing', 'Summit Insurance', 'Crestline Software', 'Ridgeway Construction', 'Silverline Media', 'Kestrel Consulting', 'Northgate Retail', 'Vantage Medical Supplies'];
  const CITY = ['Toronto', 'Singapore', 'Melbourne', 'Dublin', 'Chicago', 'Osaka', 'Lisbon', 'Vancouver', 'Denver', 'Auckland', 'Seoul', 'Boston'];
  const DEPT = ['accounting', 'marketing', 'human resources', 'IT', 'sales', 'legal', 'customer service', 'purchasing', 'research and development', 'shipping'];
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

  /* ---------- verbs (tenses, conditionals, adverbs) ---------- */
  const V = [
    ['review', 'reviews', 'reviewed', 'reviewed', 'reviewing', ['the quarterly budget', 'the new contract', 'the job applications', 'the safety procedures']],
    ['prepare', 'prepares', 'prepared', 'prepared', 'preparing', ['the annual report', 'the training materials', 'a detailed proposal', 'the conference agenda']],
    ['submit', 'submits', 'submitted', 'submitted', 'submitting', ['the expense reports', 'the final design', 'the project budget', 'the grant application']],
    ['approve', 'approves', 'approved', 'approved', 'approving', ['the marketing plan', 'the new hiring policy', 'the travel request', 'the revised floor plan']],
    ['complete', 'completes', 'completed', 'completed', 'completing', ['the safety inspection', 'the software upgrade', 'the customer survey', 'the inventory count']],
    ['organize', 'organizes', 'organized', 'organized', 'organizing', ['the product launch', 'the year-end party', 'the training workshop', 'the client visit']],
    ['update', 'updates', 'updated', 'updated', 'updating', ['the client database', 'the employee handbook', 'the company Web site', 'the price list']],
    ['negotiate', 'negotiates', 'negotiated', 'negotiated', 'negotiating', ['a new supply contract', 'the rental agreement', 'the terms of the merger']],
    ['present', 'presents', 'presented', 'presented', 'presenting', ['the sales figures', 'the new strategy', 'the survey results', 'the redesigned logo']],
    ['analyze', 'analyzes', 'analyzed', 'analyzed', 'analyzing', ['the customer feedback', 'the market data', 'the production costs']],
    ['send', 'sends', 'sent', 'sent', 'sending', ['the invoices', 'the revised schedule', 'the meeting minutes', 'the signed contracts']],
    ['write', 'writes', 'wrote', 'written', 'writing', ['the press release', 'the user manual', 'a reply to the client', 'the project summary']],
    ['choose', 'chooses', 'chose', 'chosen', 'choosing', ['a new supplier', 'the venue for the conference', 'the winning design']],
    ['begin', 'begins', 'began', 'begun', 'beginning', ['the recruitment process', 'the second phase of the project', 'the annual audit']],
    ['meet', 'meets', 'met', 'met', 'meeting', ['the new investors', 'the regional managers', 'the clients from ' + 'Seoul']],
    ['lead', 'leads', 'led', 'led', 'leading', ['the negotiations', 'the training session', 'the weekly team meeting']],
    ['inspect', 'inspects', 'inspected', 'inspected', 'inspecting', ['the new warehouse', 'the delivery vehicles', 'the factory equipment']],
    ['launch', 'launches', 'launched', 'launched', 'launching', ['the advertising campaign', 'the mobile application', 'the new product line']],
    ['hire', 'hires', 'hired', 'hired', 'hiring', ['two new accountants', 'a project coordinator', 'several seasonal workers']],
    ['renew', 'renews', 'renewed', 'renewed', 'renewing', ['the lease on the office', 'the maintenance contract', 'the software licenses']]
  ];
  const subject = r => {
    const x = r();
    if (x < 0.62){ const p = person(r); return {s: p.name, pl: false, p}; }
    if (x < 0.8) return {s: pk(r, ['the committee', 'the finance director', 'our sales team', 'the project manager']), pl: false};
    return {s: pk(r, ['the supervisors', 'the interns', 'our consultants', 'the department heads']), pl: true};
  };
  const forms = (v, pl) => ({
    pres: pl ? v[0] : v[1], past: v[2], pp: v[3], ing: v[4], base: v[0],
    has: (pl ? 'have ' : 'has ') + v[3], be: (pl ? 'are ' : 'is ') + v[4], will: 'will ' + v[0],
    willHave: 'will have ' + v[3], had: 'had ' + v[3], would: 'would ' + v[0], wouldHave: 'would have ' + v[3]
  });
  const TENSE = {
    past: {m: ['Yesterday', 'Last Tuesday', 'Two weeks ago', 'Last month', 'Earlier this morning', 'In 2023'], d: 1, ok: 'past', o: ['has', 'will', 'pres'],
      x: m => [`« ${m} » situe l'action à un moment passé et terminé → prétérit. Le present perfect (has/have + participe) est impossible avec un repère passé précis.`, `'${m}' places the action at a finished past time → past simple. The present perfect can't be used with a specific past time marker.`]},
    perf: {m: ['Since January', 'Since the merger', 'Over the past three years', 'Since last spring', 'For the past six months'], d: 2, ok: 'has', o: ['past', 'will', 'be'],
      x: m => [`« ${m} » relie le passé au présent → present perfect : has/have + participe passé.`, `'${m}' links the past to the present → present perfect: has/have + past participle.`]},
    fut: {m: ['Next Monday', 'Tomorrow afternoon', 'Later this month', 'Next quarter', 'At the end of next week'], d: 1, ok: 'will', o: ['past', 'has', 'ing'],
      x: m => [`« ${m} » indique le futur → will + base verbale. Une forme en -ing seule n'est jamais un verbe conjugué.`, `'${m}' points to the future → will + base form. An -ing form alone is never a finite verb.`]},
    now: {m: ['At the moment', 'Right now', 'At present'], d: 1, ok: 'be', o: ['past', 'willHave', 'ing'],
      x: m => [`« ${m} » → action en cours au moment où l'on parle : be (is/are) + -ing.`, `'${m}' → action in progress now: be (is/are) + -ing.`]},
    fperf: {m: ['By the end of next week', 'By next Friday', 'By the time the auditors arrive next month', 'By the end of the year'], d: 3, ok: 'willHave', o: ['has', 'past', 'had'],
      x: m => [`« ${m} » = une action qui sera terminée avant un moment futur → futur antérieur : will have + participe passé.`, `'${m}' = an action finished before a future moment → future perfect: will have + past participle.`]},
    pperf: {m: ['By the time the director arrived', 'By the time the auditors arrived last week', 'By the time the shipment was delivered'], d: 3, ok: 'had', o: ['has', 'willHave', 'pres'],
      x: m => [`« ${m} » (passé) : l'action s'est produite AVANT ce moment passé → past perfect : had + participe passé.`, `'${m}' (past): the action happened BEFORE that past moment → past perfect: had + past participle.`]}
  };
  function gTense(r){
    const k = pk(r, Object.keys(TENSE)), T = TENSE[k], v = pk(r, V), sj = subject(r), f = forms(v, sj.pl), m = pk(r, T.m);
    const opts = uniq([f[T.ok], ...T.o.map(o => f[o])]);
    if (opts.length < 4) opts.push(f.ing === opts[0] ? f.pp : f.ing);
    return {c: 'vt', d: T.d, q: `${m}, ${sj.s} ___ ${pk(r, v[5])}.`, o: uniq(opts).slice(0, 4), x: T.x(m)};
  }
  const COND = {
    c1: {if: ['the supplier delivers the parts on time', 'the client approves the budget', 'the board agrees to the proposal', 'the new software works as expected', 'the weather is good'], tail: ['next week', 'tomorrow', 'on Monday'], ok: 'will', o: ['would', 'wouldHave', 'past'], d: 2,
      x: ['Conditionnel de type 1 : If + présent → will + base verbale.', 'First conditional: If + present simple → will + base form.']},
    c2: {if: ['the department had more staff', 'the company had a larger budget', 'the deadline were not so close', 'the office were closer to the station'], tail: ['much faster', 'personally', 'more often'], ok: 'would', o: ['will', 'wouldHave', 'has'], d: 2,
      x: ['Conditionnel de type 2 (hypothèse) : If + prétérit → would + base verbale.', 'Second conditional (hypothesis): If + past simple → would + base form.']},
    c3: {if: ['the documents had arrived earlier', 'the manager had approved the request sooner', 'the printer had not broken down', 'the train had not been delayed'], tail: ['last week', 'on time', 'before the deadline'], ok: 'wouldHave', o: ['will', 'would', 'had'], d: 3,
      x: ['Conditionnel de type 3 (passé irréel) : If + past perfect → would have + participe passé.', 'Third conditional (unreal past): If + past perfect → would have + past participle.']}
  };
  function gCond(r){
    const k = pk(r, Object.keys(COND)), C = COND[k], v = pk(r, V), sj = subject(r), f = forms(v, sj.pl);
    let cl = pk(r, C.if), q;
    if (k === 'c3' && r() < 0.35){ // inversion: Had the documents arrived earlier, ...
      const m = cl.match(/^(.*?) had (not )?(.*)$/);
      q = `Had ${m[1]} ${m[2] || ''}${m[3]}, ${sj.s} ___ ${pk(r, v[5])} ${pk(r, C.tail)}.`;
    } else q = `If ${cl}, ${sj.s} ___ ${pk(r, v[5])} ${pk(r, C.tail)}.`;
    return {c: 'cd', d: C.d, q: q.replace(/\s+/g, ' '), o: uniq([f[C.ok], ...C.o.map(o => f[o])]), x: C.x};
  }

  /* ---------- word forms ---------- */
  const FAM = [
    {a: 'reliable', av: 'reliably', n: 'reliability', v: 'rely', nA: ['service', 'suppliers', 'delivery network'], nB: ['service', 'delivery network', 'equipment'], adv: ['The backup generator has performed ___ for over ten years.', 'The new delivery vans have operated ___ since they were purchased.'], vb: ['Many small businesses ___ on our payroll services.']},
    {a: 'productive', av: 'productively', n: 'productivity', v: 'produce', nA: ['meeting', 'workforce', 'partnership'], nB: ['staff', 'factory', 'new assembly line'], adv: ['The team worked ___ throughout the busy season.'], vb: ['The new plant will ___ more than 2,000 units a day.']},
    {a: 'competitive', av: 'competitively', n: 'competitiveness', v: 'compete', nA: ['prices', 'salaries', 'rates'], nB: ['prices', 'products'], adv: ['Our new laptops are ___ priced for students.'], vb: ['Small firms often find it difficult to ___ with large retailers.']},
    {a: 'creative', av: 'creatively', n: 'creativity', v: 'create', nA: ['ideas', 'design team', 'solutions'], nB: ['design team', 'advertisements'], adv: ['The designers solved the packaging problem ___.'], vb: ['The new factory is expected to ___ 300 jobs in the region.']},
    {a: 'attractive', av: 'attractively', n: 'attractiveness', v: 'attract', nA: ['offer', 'benefits package', 'location'], nB: ['offer', 'new store location'], adv: ['The products were ___ displayed near the entrance.'], vb: ['The spring sale is designed to ___ new customers.']},
    {a: 'responsive', av: 'responsively', n: 'responsiveness', v: 'respond', nA: ['customer service team', 'support staff'], nB: ['support staff', 'customer service team'], adv: [], vb: ['Please ___ to the online survey by Friday.', 'Our agents ___ to most e-mails within an hour.']},
    {a: 'successful', av: 'successfully', n: 'success', v: 'succeed', nA: ['launch', 'campaign', 'candidates'], nB: ['marketing campaign', 'product launch'], adv: ['The engineers ___ completed the installation ahead of schedule.', 'The two companies ___ negotiated a new agreement.'], vb: ['To ___ in this market, we must lower our costs.']},
    {a: 'consistent', av: 'consistently', n: 'consistency', v: 'consist', nA: ['quality', 'results', 'service'], nB: ['service', 'products'], adv: ['Sales at the downtown branch have ___ exceeded expectations.'], vb: ['The training program will ___ of three one-day workshops.']},
    {a: 'persuasive', av: 'persuasively', n: 'persuasiveness', v: 'persuade', nA: ['argument', 'presentation', 'speaker'], nB: ['presentation', 'arguments'], adv: ['The director argued ___ for a larger marketing budget.'], vb: ['The sales team hopes to ___ the client to sign a longer contract.']},
    {a: 'adaptable', av: 'adaptably', n: 'adaptability', v: 'adapt', nA: ['employees', 'software', 'workspace'], nB: ['software', 'staff'], adv: [], vb: ['The company had to ___ its strategy to the new regulations.']},
    {a: 'simple', av: 'simply', n: 'simplicity', v: 'simplify', nA: ['design', 'procedure', 'instructions'], nB: ['design', 'ordering process'], adv: [], vb: ['The new form will ___ the reimbursement process.']},
    {a: 'clear', av: 'clearly', n: 'clarity', v: 'clarify', nA: ['instructions', 'explanation', 'guidelines'], nB: ['instructions', 'user manual'], adv: ['The safety rules are ___ posted at every entrance.', 'Please write your name ___ on the form.'], vb: ['Could you ___ the terms of the agreement before we sign?']},
    {a: 'strong', av: 'strongly', n: 'strength', v: 'strengthen', nA: ['brand', 'sales', 'performance'], nB: ['brand', 'balance sheet'], adv: ['The board ___ recommends approving the merger.'], vb: ['The partnership will ___ our position in the Asian market.']},
    {a: 'wide', av: 'widely', n: 'width', v: 'widen', nA: ['selection', 'range of products', 'variety of dishes'], nB: [], adv: ['The new software is ___ used in the banking industry.'], vb: ['The city plans to ___ the road near the factory.']},
    {a: 'effective', av: 'effectively', n: 'effectiveness', v: null, n2: 'effect', nA: ['strategy', 'solution', 'training program'], nB: ['training program', 'advertising campaign'], adv: ['The new manager communicates very ___ with her team.']},
    {a: 'efficient', av: 'efficiently', n: 'efficiency', v: null, n2: 'efficiencies', nA: ['system', 'process', 'use of resources'], nB: ['warehouse', 'production line'], adv: ['The new scheduling tool helps staff manage their time more ___.']},
    {a: 'convenient', av: 'conveniently', n: 'convenience', v: null, n2: 'conveniences', nA: ['location', 'payment options', 'opening hours'], nB: ['online booking system', 'new payment options'], adv: ['The hotel is ___ located near the convention center.']},
    {a: 'accessible', av: 'accessibly', n: 'accessibility', v: 'access', nA: ['location', 'format', 'entrance'], nB: ['new building', 'Web site'], adv: [], vb: ['Employees can ___ the database from home.']},
    {a: 'profitable', av: 'profitably', n: 'profitability', v: null, n2: 'profits', nA: ['quarter', 'business', 'product line'], nB: ['company', 'retail division'], adv: ['The firm has operated ___ since 2015.']},
    {a: 'careful', av: 'carefully', n: 'care', v: null, n2: 'carefulness', nA: ['planning', 'review', 'preparation'], nB: [], adv: ['Please read the terms and conditions ___ before signing.', 'The movers wrapped the furniture ___.']},
    {a: 'additional', av: 'additionally', n: 'addition', v: 'add', nA: ['information', 'staff', 'costs'], nB: [], adv: [], vb: ['The chef plans to ___ several vegetarian dishes to the menu.']},
    {a: 'extensive', av: 'extensively', n: 'extension', v: 'extend', nA: ['experience', 'research', 'renovations'], nB: [], adv: ['The candidate has traveled ___ throughout Asia.'], vb: ['The store will ___ its opening hours during the holidays.']},
    {a: 'decisive', av: 'decisively', n: 'decision', v: 'decide', nA: ['action', 'leadership'], nB: [], adv: ['The CEO acted ___ to reduce costs.'], vb: ['The committee will ___ on the new logo next week.']},
    {a: 'expressive', av: 'expressly', n: 'expression', v: 'express', nA: [], nB: [], adv: ['Smoking is ___ prohibited inside the building.'], vb: ['Many customers ___ interest in the new model.']}
  ];
  function gForm(r){
    const f = pk(r, FAM), slots = [];
    if (f.nA.length) slots.push('adj'); if (f.nB.length) slots.push('noun'); if (f.adv && f.adv.length) slots.push('adv'); if (f.v && f.vb) slots.push('verb');
    const s = pk(r, slots), C = pk(r, COMP), p = person(r), fourth = f.v || f.n2;
    if (s === 'adj'){
      const N = pk(r, f.nA);
      const q = pk(r, [`${C} is known for its ___ ${N}.`, `Customers often mention our ___ ${N} in their reviews.`, `${p.name} praised the ___ ${N} during the meeting.`, `The report highlights the ___ ${N} of ${C}.`]);
      return {c: 'wf', d: 1, q, o: [f.a, f.av, f.n, fourth], x: [`Devant un nom (« ${N} »), il faut un adjectif : ${f.a}.`, `Before a noun ('${N}'), we need an adjective: ${f.a}.`]};
    }
    if (s === 'noun'){
      const N = pk(r, f.nB);
      const q = pk(r, [`Customers have praised the ___ of ${C}'s ${N}.`, `${p.name} was impressed by the ___ of the ${N}.`, `The survey measured the ___ of the ${N}.`]);
      return {c: 'wf', d: 2, q, o: [f.n, f.a, f.av, f.v || 'more ' + f.a], x: [`Entre « the » et « of », il faut un nom : ${f.n}.`, `Between 'the' and 'of', we need a noun: ${f.n}.`]};
    }
    if (s === 'adv'){
      const q = pk(r, f.adv).replace('The director', p.name);
      return {c: 'wf', d: 2, q, o: [f.av, f.a, f.n, fourth], x: [`Le mot modifie un verbe ou un participe : il faut l'adverbe en -ly : ${f.av}.`, `The word modifies a verb or a participle, so we need the -ly adverb: ${f.av}.`]};
    }
    return {c: 'wf', d: 1, q: pk(r, f.vb), o: [f.v, f.n, f.a, f.av], x: [`Après « to », un modal (will, can, could…) ou à l'impératif, il faut la base verbale : ${f.v}.`, `After 'to', a modal (will, can, could…) or in the imperative, use the base form of the verb: ${f.v}.`]};
  }
  const ADVS = [['carefully', 'careful', 'care', 'carefulness'], ['quickly', 'quick', 'quickness', 'quicken'], ['efficiently', 'efficient', 'efficiency', 'efficiencies'], ['thoroughly', 'thorough', 'thoroughness', 'more thorough'], ['promptly', 'prompt', 'promptness', 'prompting'], ['accurately', 'accurate', 'accuracy', 'accurateness'], ['successfully', 'successful', 'success', 'succeed'], ['diligently', 'diligent', 'diligence', 'more diligent']];
  function gAdv(r){
    const v = pk(r, V), p = person(r), a = pk(r, ADVS), obj = pk(r, v[5]);
    const q = r() < 0.5 ? `${p.name} ${v[2]} ${obj} ___ ${pk(r, ['yesterday', 'last week', 'before the deadline', 'this morning'])}.` : `${p.name} ___ ${v[2]} ${obj} before leaving for ${pk(r, CITY)}.`;
    return {c: 'wf', d: 1, q, o: a, x: [`Le mot qualifie le verbe « ${v[2]} » (comment l'action est faite) → adverbe : ${a[0]}.`, `The word describes how the action '${v[2]}' was done → adverb: ${a[0]}.`]};
  }

  /* ---------- prepositions of time ---------- */
  const EVENTS = ['the training session', "the annual shareholders' meeting", 'the product launch', 'the job fair', 'the board meeting', 'the press conference', 'the staff orientation', 'the charity dinner'];
  const PREP = {
    on: {f: r => `${cap(pk(r, EVENTS))} is scheduled to take place ___ ${pk(r, ['Monday', 'March 14', 'Friday afternoon', 'the first day of the conference', 'July 2'])}.`, o: ['on', 'in', 'at', 'since'], x: ['« on » + jour, date ou partie d\'un jour précis (on Monday, on March 14, on Friday afternoon).', "'on' + a day, a date or part of a specific day (on Monday, on March 14, on Friday afternoon)."]},
    in: {f: r => `${cap(pk(r, EVENTS))} is scheduled to take place ___ ${pk(r, ['April', '2027', 'the second quarter', 'the morning', 'the spring'])}.`, o: ['in', 'on', 'at', 'since'], x: ['« in » + mois, année, saison, trimestre ou moment de la journée (in April, in 2027, in the morning).', "'in' + month, year, season, quarter or part of the day (in April, in 2027, in the morning)."]},
    at: {f: r => `${cap(pk(r, EVENTS))} will begin ___ ${pk(r, ['9:30 A.M.', 'noon', '2 P.M. sharp', 'the end of the day'])}.`, o: ['at', 'on', 'in', 'during'], x: ['« at » + heure précise ou moment ponctuel (at 9:30, at noon, at the end of the day).', "'at' + clock time or a precise point (at 9:30, at noon, at the end of the day)."]},
    by: {f: r => `All ${pk(r, ['expense reports', 'registration forms', 'project proposals', 'vacation requests', 'timesheets'])} must be submitted ___ ${pk(r, ['Friday', 'the end of the month', '5 P.M. on Thursday', 'next Wednesday'])}.`, o: ['by', 'until', 'since', 'during'], x: ['« by » = au plus tard (date limite pour une action ponctuelle : submit, finish, send). « until » = jusqu\'à (action qui dure).', "'by' = no later than (a deadline for a one-time action: submit, finish, send). 'until' = up to (a continuing action)."]},
    until: {f: r => `The ${pk(r, ['main lobby', 'staff cafeteria', 'parking garage', 'fitness center', 'east entrance'])} will remain closed ___ ${pk(r, ['next Monday', 'further notice', 'the end of the month', 'the renovation is complete'])}.`, o: ['until', 'by', 'since', 'during'], x: ['« remain closed » est une situation qui dure → « until » (jusqu\'à). « by » marque une date limite pour une action ponctuelle.', "'remain closed' is an ongoing state → 'until'. 'by' is a deadline for a one-time action."]},
    during: {f: r => `Mobile phones must be switched off ___ ${pk(r, ['the presentation', 'the safety training', 'the interview', 'the performance', 'the flight'])}.`, o: ['during', 'while', 'since', 'among'], x: ['« during » + nom (pendant le/la…). « while » est une conjonction : il faut un sujet + verbe après.', "'during' + noun. 'while' is a conjunction: it must be followed by a subject + verb."]},
    for: {f: r => `The ${pk(r, ['delivery', 'flight to ' + pk(r, CITY), 'opening of the new store', 'board meeting'])} has been delayed ___ ${pk(r, ['two days', 'three hours', 'several weeks', 'about a month'])}.`, o: ['for', 'since', 'during', 'while'], x: ['« for » + durée (for two days). « since » + point de départ (since Monday).', "'for' + a length of time (for two days). 'since' + a starting point (since Monday)."]},
    since: {f: r => `${person(r).name} has worked in the ${pk(r, DEPT)} department ___ ${pk(r, ['2018', 'last spring', 'the merger', 'the company opened its Lisbon office'])}.`, o: ['since', 'for', 'during', 'while'], x: ['Present perfect + point de départ dans le passé → « since ». « for » serait suivi d\'une durée.', "Present perfect + a starting point in the past → 'since'. 'for' would need a length of time."]}
  };
  function gPrep(r){ const k = pk(r, Object.keys(PREP)), P = PREP[k]; return {c: 'pp', d: k === 'by' || k === 'until' || k === 'during' ? 2 : 1, q: P.f(r), o: P.o, x: P.x}; }

  /* ---------- pronouns ---------- */
  function gPron(r){
    const p = person(r), m = p.m, k = pk(r, ['poss', 'obj', 'refl', 'subj', 'plPoss', 'plRefl']);
    const P = m ? {s: 'he', o: 'him', p: 'his', r: 'himself', pp: 'his'} : {s: 'she', o: 'her', p: 'her', r: 'herself', pp: 'hers'};
    if (k === 'poss') return {c: 'pr', d: 1, q: `${p.name} ${pk(r, ['asked ___ assistant to book a flight to ' + pk(r, CITY), 'left ___ laptop in the meeting room', 'will present ___ proposal to the board on Monday', 'updated ___ contact information on the company Web site'])}.`, o: [P.p, P.o === P.p ? P.pp : P.o, P.s, P.r], x: ['Devant un nom (assistant, laptop, proposal…), il faut un déterminant possessif : his / her.', 'Before a noun (assistant, laptop, proposal…), we need a possessive adjective: his / her.']};
    if (k === 'obj') return {c: 'pr', d: 1, q: pk(r, [`${p.name}'s clients usually call ___ directly.`, `If you have questions about the schedule, please contact ${p.name} or send ___ an e-mail.`, `The board congratulated ${p.name} and gave ___ a bonus.`]), o: [P.o, m ? 'his' : 'hers', P.s, P.r], x: ['Après un verbe (call, send, give), il faut un pronom complément : him / her.', 'After a verb (call, send, give), we need an object pronoun: him / her.']};
    if (k === 'refl') return {c: 'pr', d: 2, q: `${p.name} ${pk(r, ['prepared the entire presentation', 'repaired the printer', 'designed the new logo', 'organized the whole event'])} by ___.`, o: [P.r, P.o, m ? 'his' : 'hers', P.s], x: ['« by + pronom réfléchi » = tout seul, sans aide : by himself / by herself.', "'by + reflexive pronoun' = alone, without help: by himself / by herself."]};
    if (k === 'subj') return {c: 'pr', d: 2, q: `Although ___ joined the company only last year, ${p.name} already manages a team of ${pk(r, ['ten', 'twelve', 'fifteen'])}.`, o: [P.s, P.o, m ? 'his' : 'hers', P.r], x: ['La proposition « ___ joined the company » a besoin d\'un sujet : he / she.', "The clause '___ joined the company' needs a subject pronoun: he / she."]};
    if (k === 'plPoss') return {c: 'pr', d: 1, q: `The ${pk(r, ['interns', 'new employees', 'consultants', 'engineers'])} will present ___ ${pk(r, ['research findings', 'final report', 'recommendations'])} on ${pk(r, DAYS)}.`, o: ['their', 'them', 'they', 'themselves'], x: ['Devant un nom, déterminant possessif pluriel : their.', 'Before a noun, plural possessive adjective: their.']};
    return {c: 'pr', d: 2, q: `The ${pk(r, ['new employees', 'workshop participants', 'visiting engineers'])} introduced ___ at the start of the meeting.`, o: ['themselves', 'them', 'their', 'they'], x: ['Le sujet et l\'objet sont les mêmes personnes → pronom réfléchi : themselves.', 'Subject and object are the same people → reflexive pronoun: themselves.']};
  }

  /* ---------- comparatives ---------- */
  const ADJ = {high: ['higher', 'highest'], strong: ['stronger', 'strongest'], fast: ['faster', 'fastest'], quiet: ['quieter', 'quietest'], busy: ['busier', 'busiest'], large: ['larger', 'largest'], light: ['lighter', 'lightest'], cheap: ['cheaper', 'cheapest'], bright: ['brighter', 'brightest'], low: ['lower', 'lowest'], early: ['earlier', 'earliest']};
  const LONG = {impressive: 'impressively', reliable: 'reliably', efficient: 'efficiently', profitable: 'profitably', popular: 'popularly', expensive: 'expensively', convenient: 'conveniently', powerful: 'powerfully', affordable: 'affordably', durable: 'durably', spacious: 'spaciously', comfortable: 'comfortably'};
  const CMP = [
    {s: "This year's sales figures", pl: 1, a: ['high', 'strong', 'impressive'], other: "last year's", sup: "in the company's history"},
    {s: 'The new printer', a: ['fast', 'quiet', 'reliable', 'efficient'], other: 'the old one', sup: 'of all the models we tested'},
    {s: 'The downtown branch', a: ['busy', 'large', 'profitable', 'popular'], other: 'the suburban branch', sup: 'in the region'},
    {s: 'The express delivery option', a: ['fast', 'expensive', 'convenient'], other: 'standard shipping', sup: 'of all our shipping options'},
    {s: 'Our latest laptop', a: ['light', 'powerful', 'affordable', 'durable'], other: 'the previous model', sup: 'in its category'},
    {s: 'The new office', a: ['spacious', 'bright', 'quiet', 'comfortable'], other: 'the old one', sup: 'in the building'},
    {s: 'Train tickets', pl: 1, a: ['cheap', 'convenient', 'expensive'], other: 'plane tickets', sup: 'this time of year'},
    {s: 'Production costs', pl: 1, a: ['low'], other: 'expected', sup: 'in a decade'},
    {s: 'The morning flight', a: ['early', 'cheap', 'convenient', 'popular'], other: 'the evening flight', sup: 'of the day'}
  ];
  function gComp(r){
    const c = pk(r, CMP), a = pk(r, c.a), be = c.pl ? 'are' : 'is', short = ADJ[a];
    const pos = a, comp = short ? short[0] : 'more ' + a, sup = short ? short[1] : 'most ' + a, odd = short ? 'more ' + short[0] : LONG[a];
    const k = pk(r, ['comp', 'comp', 'sup', 'eq']);
    if (k === 'comp') return {c: 'cp', d: 1, q: `${c.s} ${be} ___ than ${c.other}.`, o: [comp, pos, sup, odd], x: [`« than » → comparatif : ${comp}${short ? ' (adjectif court : -er)' : ' (adjectif long : more + adjectif)'}.`, `'than' → comparative: ${comp}${short ? ' (short adjective: -er)' : ' (long adjective: more + adjective)'}.`]};
    if (k === 'sup') return {c: 'cp', d: 2, q: `${c.s} ${be} the ___ ${c.sup}.`, o: [sup, comp, pos, odd], x: [`« the … ${c.sup} » → superlatif : the ${sup}.`, `'the … ${c.sup}' → superlative: the ${sup}.`]};
    return {c: 'cp', d: 2, q: `${c.s} ${be} as ___ as ${c.other}.`, o: [pos, comp, sup, odd], x: ['« as … as » (égalité) encadre l\'adjectif à sa forme simple.', "'as … as' (equality) takes the plain form of the adjective."]};
  }

  /* ---------- subject-verb agreement ---------- */
  const SV = [
    ['The list of approved suppliers', 1, ['___ available on the company intranet.', '___ been updated.']], ['The cost of the repairs', 1, ['___ higher than expected.', '___ increased since the last estimate.']],
    ['The quality of our products', 1, ['___ improved significantly.', '___ our main priority.']], ['The number of applicants', 1, ['___ increased since last year.', '___ higher than expected.']],
    ['One of the new printers', 1, ['___ out of order.', '___ already been repaired.']], ['Each of the candidates', 1, ['___ been invited to a second interview.', '___ required to bring a portfolio.']],
    ['Every employee in the sales department', 1, ['___ expected to attend the workshop.', '___ received the new guidelines.']], ['The schedule for the training sessions', 1, ['___ posted on the bulletin board.', '___ been changed.']],
    ['Neither of the proposals', 1, ['___ been approved yet.', '___ within our budget.']], ['Information about the new benefits', 1, ['___ available from human resources.', '___ been sent to all staff.']],
    ['The results of the survey', 0, ['___ been sent to the director.', '___ expected next week.']], ['The members of the committee', 0, ['___ meeting on Thursday.', '___ approved the new budget.']],
    ['A number of employees', 0, ['___ asked for flexible hours.', '___ working from home today.']], ['The prices of most items', 0, ['___ expected to rise next month.', '___ increased slightly.']],
    ['The new regulations on recycling', 0, ['___ been explained to all staff.', '___ effective immediately.']], ['Several of the documents', 0, ['___ missing a signature.', '___ been returned to the client.']]
  ];
  function gSV(r){
    let s, pl, pred;
    if (r() < 0.3){
      const a = person(r), b = person(r);
      if (r() < 0.5){ s = `${a.name}, along with ${a.m ? 'his' : 'her'} assistants,`; pl = 0; } else { s = `Both ${a.name} and ${b.name.replace(a.name, 'Mr. Becker')}`; pl = 1; }
      pred = pk(r, ['___ attending the trade fair in ' + pk(r, CITY) + '.', '___ been asked to review the proposal.']);
    } else { const it = pk(r, SV); s = it[0]; pl = it[1]; pred = pk(r, it[2]); }
    const isHave = /^___ (been|increased|improved|asked|approved|received|already)/.test(pred);
    const o = isHave ? (pl ? ['have', 'has', 'having', 'to have'] : ['has', 'have', 'having', 'to have']) : (pl ? ['are', 'is', 'be', 'being'] : ['is', 'are', 'be', 'being']);
    return {c: 'sv', d: 2, q: s + ' ' + pred, o, x: [`Le vrai sujet est ${pl ? 'pluriel' : 'singulier'} (${s.replace(/,$/, '')}) : le verbe s'accorde avec lui, pas avec le nom qui le suit (of…, along with…) → ${o[0]}.`, `The real subject is ${pl ? 'plural' : 'singular'} (${s.replace(/,$/, '')}): the verb agrees with it, not with the noun after 'of…' or 'along with…' → ${o[0]}.`]};
  }

  /* ---------- relative pronouns ---------- */
  function gRel(r){
    const k = pk(r, ['who', 'which', 'whose', 'where', 'whose2']), C = pk(r, COMP);
    if (k === 'who') return {c: 'rl', d: 1, q: `The ${pk(r, ['candidate', 'consultant', 'engineer', 'sales representative', 'technician'])} ___ ${pk(r, ['was hired last week', 'visited our office yesterday', 'repaired the elevator'])} ${pk(r, ['will start on Monday', 'works for ' + C, 'has been asked to return'])}.`, o: ['who', 'which', 'whose', 'what'], x: ['Antécédent = une personne, sujet du verbe qui suit → who.', 'The antecedent is a person and subject of the next verb → who.']};
    if (k === 'which') return {c: 'rl', d: 1, q: `The ${pk(r, ['laptop', 'printer', 'office chairs', 'catalog', 'package'])} ___ you ordered last week ${pk(r, ['has been shipped', 'will arrive tomorrow', 'is out of stock'])}.`.replace('office chairs ___ you ordered last week has been shipped', 'office chairs ___ you ordered last week have been shipped').replace('office chairs ___ you ordered last week is', 'office chairs ___ you ordered last week are'), o: ['which', 'who', 'whose', 'where'], x: ['Antécédent = une chose → which (ou that).', 'The antecedent is a thing → which (or that).']};
    if (k === 'whose') return {c: 'rl', d: 2, q: `The employee ___ ${pk(r, ['proposal', 'design', 'report', 'idea'])} was selected will receive a bonus.`, o: ['whose', 'who', 'which', 'whom'], x: ['« ___ proposal » : possession (la proposition DE l\'employé) → whose + nom.', "'___ proposal': possession (the employee's proposal) → whose + noun."]};
    if (k === 'whose2') return {c: 'rl', d: 3, q: `${C}, ___ headquarters ${pk(r, ['are', 'have long been'])} in ${pk(r, CITY)}, has opened a new branch.`, o: ['whose', 'which', 'where', 'who'], x: ['« ___ headquarters » = le siège DE l\'entreprise → whose + nom.', "'___ headquarters' = the company's headquarters → whose + noun."]};
    return {c: 'rl', d: 2, q: `The ${pk(r, ['hotel', 'convention center', 'restaurant', 'building'])} ___ ${pk(r, ['the conference', 'the awards dinner', 'the job fair'])} will be held is near ${pk(r, ['the airport', 'the train station', 'the city center'])}.`, o: ['where', 'which', 'who', 'whose'], x: ['Antécédent = un lieu + proposition complète (the conference will be held) → where.', 'The antecedent is a place followed by a complete clause → where.']};
  }

  /* ---------- connectors ---------- */
  const CAUSE = [
    ['the flight was delayed', 'the flight delay', 'the meeting started an hour late'], ['demand for the product increased', 'the increase in demand', 'the factory hired more workers'],
    ['the main road was closed', 'the road closure', 'several deliveries arrived late'], ['the software was being updated', 'the software update', 'the system was unavailable for an hour'],
    ['the weather was bad', 'the bad weather', 'the outdoor concert was canceled'], ['the budget was reduced', 'the budget cuts', 'several projects were postponed'],
    ['our main supplier went out of business', 'the loss of our main supplier', 'production slowed down'], ['sales rose sharply', 'the sharp rise in sales', 'all employees received a bonus'],
    ['the printer was broken', 'the broken printer', 'the handouts were not ready'], ['the speaker was ill', "the speaker's illness", 'the seminar was rescheduled']
  ];
  const CONTRA = [
    ['the budget was limited', 'the limited budget', 'the event was a great success'], ['it rained all day', 'the rain', 'the outdoor festival attracted many visitors'],
    ['the product was expensive', 'its high price', 'it sold out within a week'], ['the deadline was very tight', 'the tight deadline', 'the team finished the project on time'],
    ['the company lost two major clients', 'the loss of two major clients', 'its profits increased'], ['the store opened only last month', 'its recent opening', 'it already has many regular customers'],
    ['the instructions were clear', 'the clear instructions', 'many users made mistakes'], ['the roads were icy', 'the icy roads', 'all the deliveries were made on time'],
    ['the hotel was fully booked', 'the high demand for rooms', 'the manager found a room for the guest'], ['the training was optional', 'the voluntary nature of the training', 'almost every employee attended']
  ];
  function gConj(r){
    const cause = r() < 0.5, it = pk(r, cause ? CAUSE : CONTRA), np = r() < 0.5, front = r() < 0.6;
    const ans = cause ? (np ? 'due to' : 'because') : (np ? 'despite' : 'although');
    const others = ['because', 'although', 'despite', 'due to'].filter(x => x !== ans);
    const part = np ? it[1] : it[0];
    const q = front ? `___ ${part}, ${it[2]}.` : `${cap(it[2])} ___ ${part}.`;
    const o = [ans, ...others].map(x => front ? cap(x) : x);
    const x = [
      `Le lien logique est ${cause ? 'une cause' : 'une opposition'}, et il est suivi ${np ? "d'un groupe nominal (pas de verbe)" : "d'une proposition (sujet + verbe)"} → ${ans}. ${np ? '(because / although sont suivis d\'une proposition.)' : '(despite / due to sont suivis d\'un nom.)'}`,
      `The logical link is ${cause ? 'cause' : 'contrast'}, followed by ${np ? 'a noun phrase (no verb)' : 'a clause (subject + verb)'} → ${ans}. ${np ? '(because / although need a clause.)' : '(despite / due to need a noun phrase.)'}`];
    return {c: 'cj', d: np ? 2 : 1, q: q.replace(/^___ /, '___ '), o, x};
  }

  /* ---------- quantifiers ---------- */
  function gQuant(r){
    const k = pk(r, ['many', 'much', 'each', 'all', 'few', 'little']);
    const cnt = ['applications', 'complaints', 'orders', 'visitors', 'questions', 'résumés'], unc = ['information', 'equipment', 'furniture', 'feedback', 'advice'];
    if (k === 'many') return {c: 'qt', d: 1, q: `How ___ ${pk(r, cnt)} did the ${pk(r, DEPT)} team receive last month?`, o: ['many', 'much', 'every', 'little'], x: ['Nom dénombrable au pluriel → how many.', 'Plural countable noun → how many.']};
    if (k === 'much') { const n = pk(r, unc); return {c: 'qt', d: 2, q: `How ___ ${n} did the ${pk(r, DEPT)} team receive last month?`, o: ['much', 'many', 'every', 'few'], x: [`« ${n} » est indénombrable en anglais (pas de -s) → how much.`, `'${n}' is uncountable in English (no -s) → how much.`]}; }
    if (k === 'each') return {c: 'qt', d: 1, q: `___ ${pk(r, ['employee', 'visitor', 'participant', 'applicant'])} must ${pk(r, ['wear an ID badge', 'sign in at the front desk', 'complete the online form'])}.`, o: ['Each', 'All', 'Both', 'Several'], x: ['Nom singulier → each (ou every). All / both / several demandent un pluriel.', 'Singular noun → each (or every). All / both / several need a plural noun.']};
    if (k === 'all') return {c: 'qt', d: 1, q: `___ ${pk(r, ['employees', 'visitors', 'participants', 'applicants'])} must ${pk(r, ['wear an ID badge', 'sign in at the front desk', 'complete the online form'])}.`, o: ['All', 'Each', 'Every', 'Much'], x: ['Nom pluriel → all. Each / every demandent un singulier, much un indénombrable.', 'Plural noun → all. Each / every need a singular noun, much an uncountable one.']};
    if (k === 'few') return {c: 'qt', d: 2, q: `Very ___ ${pk(r, ['customers', 'guests', 'users'])} complained about the new ${pk(r, ['design', 'prices', 'menu', 'layout'])}.`, o: ['few', 'little', 'much', 'any'], x: ['Nom dénombrable pluriel → (very) few. « little » s\'emploie avec un indénombrable.', "Plural countable noun → (very) few. 'little' goes with uncountable nouns."]};
    return {c: 'qt', d: 2, q: `Very ___ ${pk(r, unc)} was available before the ${pk(r, ['product launch', 'merger', 'meeting'])}.`, o: ['little', 'few', 'many', 'several'], x: ['Nom indénombrable (verbe au singulier « was ») → (very) little.', "Uncountable noun (singular verb 'was') → (very) little."]};
  }

  /* ---------- vocabulary in context (from the flashcard decks) ---------- */
  let VOC = null;
  function vocPool(){
    if (VOC) return VOC;
    VOC = [];
    DECKS.forEach(dk => dk.w.forEach((w, i) => {
      const re = new RegExp('\\b' + w[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i');
      if (w[3] && re.test(w[3]) && w[3].split(' ').length >= 7 && !/[()\/]/.test(w[0])) VOC.push({deck: dk.id, i, w, re});
    }));
    return VOC;
  }
  function gVoc(r){
    const P = vocPool(), it = pk(r, P), same = P.filter(x => x.deck === it.deck && x !== it && !it.re.test(x.w[0]) && !x.re.test(it.w[3]) && x.w[0].split(' ').length === it.w[0].split(' ').length);
    const pool = same.length >= 3 ? same : P.filter(x => x !== it);
    const d = pkn(r, pool, 3).map(x => x.w[0]);
    const m = it.w[3].match(it.re)[0];
    return {c: 'vc', d: Math.max(1, Math.min(3, it.w[4] ?? 2)), q: it.w[3].replace(it.re, '___'), o: [m, ...d.map(x => /^[A-Z]/.test(m) ? cap(x) : x)], x: [`${it.w[0]} = ${it.w[1]} (${it.w[2]}).`, `${it.w[0]}: ${it.w[2]}.`]};
  }

  /* irregular verbs: [base, past sentence, participle sentence] ({p} = a person, {c} = a company) */
  const IVS = [
    ['send', '{p} ___ the signed contract to the client yesterday.', 'The invoices have already been ___ to the accounting department.'],
    ['write', '{p} ___ the press release last night.', 'The user manual was ___ by our technical team.'],
    ['buy', '{c} ___ three new delivery trucks last month.', 'The tickets for the conference have already been ___.'],
    ['sell', 'Last winter, the store ___ all of its coats in two weeks.', 'More than ten thousand copies have been ___ since January.'],
    ['choose', 'The committee ___ a new logo at last Monday\'s meeting.', 'The venue for the conference has not been ___ yet.'],
    ['begin', 'The renovation work ___ two weeks ago.', 'The recruitment process has already ___.'],
    ['take', '{p} ___ the train to the airport yesterday morning.', 'The decision was ___ after a long discussion.'],
    ['give', 'The director ___ a short speech at the opening ceremony last year.', 'All new employees are ___ a laptop on their first day.'],
    ['speak', '{p} ___ to the clients about the delay yesterday.', 'Spanish and Portuguese are ___ at our São Paulo office.'],
    ['bring', '{p} ___ some samples to the meeting last Friday.', 'The problem was ___ to the manager\'s attention last week.'],
    ['build', '{c} ___ its first factory in 1998.', 'The new warehouse was ___ in less than a year.'],
    ['make', '{p} ___ several changes to the schedule yesterday.', 'The final decision will be ___ by the board.'],
    ['find', 'Yesterday, the technician quickly ___ the cause of the problem.', 'The missing files were ___ in the storage room.'],
    ['lose', '{c} ___ two important clients last year.', 'Several packages were ___ during the move.'],
    ['pay', '{p} ___ the hotel bill with a company credit card last night.', 'All invoices must be ___ within thirty days.'],
    ['spend', 'Yesterday, the marketing team ___ the whole morning on the new campaign.', 'Most of the budget has already been ___.'],
    ['meet', '{p} ___ the new investors at the airport last night.', 'The sales target was ___ two weeks before the deadline.'],
    ['leave', '{p} ___ the office early yesterday to catch a flight.', 'A message was ___ at the front desk for you.'],
    ['tell', '{p} ___ the team about the new policy last Monday.', 'Employees were ___ to arrive early on Friday.'],
    ['know', "At yesterday's meeting, nobody ___ the answer to the client's question.", 'The company is well ___ for its excellent service.'],
    ['grow', 'Sales ___ by 15 percent last quarter.', 'Our customer base has ___ steadily since 2020.'],
    ['rise', 'Fuel prices ___ sharply last month.', 'The number of online orders has ___ every year.'],
    ['fall', 'Profits ___ slightly last summer.', 'Sales have ___ since the competitor opened a store nearby.'],
    ['hold', 'The company ___ its annual meeting in Lisbon last year.', 'The workshop will be ___ in Room 204.'],
    ['lead', '{p} ___ the negotiations with the supplier last week.', 'The project is ___ by an experienced engineer.'],
    ['teach', '{p} ___ a training session on the new software yesterday.', 'The course is ___ by two experts from the industry.'],
    ['forget', 'Last week, {p} ___ to sign the delivery form.', 'The password was ___, so it had to be reset.'],
    ['break', 'One of the printers ___ down two hours ago.', 'The window was ___ during the storm.'],
    ['draw', 'Last month, the architect ___ the first plans in two days.', 'The winners will be ___ at random on Friday.'],
    ['withdraw', '{c} ___ its offer at the last minute yesterday.', 'The product has been ___ from the market.'],
    ['oversee', 'Last spring, {p} ___ the installation of the new equipment.', 'The project will be ___ by the regional director.'],
    ['undertake', '{c} ___ a major restructuring last year.', 'A full review of our procedures has been ___.']
  ];
  const irrForms = b => (window.IRR || []).find(v => v[0] === b);
  const regEd = b => /e$/.test(b) ? b + 'd' : /[^aeiou]y$/.test(b) ? b.slice(0, -1) + 'ied' : b + 'ed';
  const PASS = /\b(been|was|were|are|is|be)( well)? ___/;
  function gIrr(r){
    const [b, s1, s2] = pk(r, IVS), f = irrForms(b); if (!f) return gTense(r);
    const pp = r() < 0.5, ans = (pp ? f[2] : f[1]).split('/')[0], other = (pp ? f[1] : f[2]).split('/')[0];
    const q = (pp ? s2 : s1).replace('{p}', person(r).name).replace('{c}', pk(r, COMP));
    const o = uniq([ans, other, b, regEd(b), b + 'ing'].filter((x, i) => i === 0 || x !== ans)).slice(0, 4);
    const fr = pp ? `Après ${PASS.test(q) ? 'be (voix passive)' : 'have (present perfect)'}, il faut le participe passé : ${ans}.` : 'Action terminée dans le passé : il faut le prétérit (past simple).';
    const en = pp ? `After ${PASS.test(q) ? 'be (passive voice)' : 'have (present perfect)'}, use the past participle: ${ans}.` : 'A finished past action needs the past simple.';
    return {c: 'vt', d: f[4] >= 3 ? 3 : 2, q, o, x: [`${fr} Verbe irrégulier : ${b} → ${f[1]} → ${f[2]} (${f[3]}).`, `${en} Irregular verb: ${b} → ${f[1]} → ${f[2]}.`]};
  }

  const P5T = {vt: gTense, cd: gCond, wf: gForm, wa: gAdv, pp: gPrep, pr: gPron, cp: gComp, sv: gSV, rl: gRel, cj: gConj, qt: gQuant, vc: gVoc, iv: gIrr};
  const P5W = {vt: 3, cd: 1, wf: 3, wa: 1.5, pp: 2, pr: 1.5, cp: 1.5, sv: 1.2, rl: 1.2, cj: 2, qt: 1.2, vc: 3, iv: 1.5};
  const P5CAT = {vt: 'vt', cd: 'cd', wf: 'wf', wa: 'wf', pp: 'pp', pr: 'pr', cp: 'cp', sv: 'sv', rl: 'rl', cj: 'cj', qt: 'qt', vc: 'vc', iv: 'vt'};

  /* ---------- Part 7 generated documents ---------- */
  const ITEMS = [['Printer paper (box of 10 reams)', 32], ['Black toner cartridge', 89], ['Ergonomic office chair', 245], ['LED desk lamp', 38], ['Whiteboard markers (pack of 12)', 14], ['Steel filing cabinet', 180], ['Wireless keyboard', 55], ['Conference speakerphone', 310], ['Paper shredder', 129], ['Adjustable laptop stand', 42], ['Label printer', 96], ['Coffee machine', 420]];
  const dateStr = (mi, d) => `${MONTHS[mi % 12]} ${d}`;
  function p7Invoice(r){
    const C = pk(r, COMP.filter(c => /Supplies|Furniture|Electronics|Retail|Logistics/.test(c))) || 'Northgate Retail';
    const cust = fullName(r), C2 = pk(r, COMP.filter(c => c !== C));
    const items = pkn(r, ITEMS, 3), q = shuffle([1 + Math.floor(r() * 3), 4 + Math.floor(r() * 3), 8 + Math.floor(r() * 5)], r);
    const lines = items.map((it, i) => ({name: it[0], q: q[i], u: it[1], t: q[i] * it[1]}));
    const sub = lines.reduce((a, l) => a + l.t, 0), free = sub >= 500, ship = free ? 0 : 25, total = sub + ship;
    const mi = Math.floor(r() * 12), d = 1 + Math.floor(r() * 20), no = 40000 + Math.floor(r() * 59999);
    const due = dateStr(mi + 1, d), ord = dateStr(mi, d);
    const doc = `${C.toUpperCase()} — INVOICE\nInvoice no. ${no}        Date: ${ord}\nBill to: ${cust}, ${C2}\n\n` + lines.map(l => `• ${l.name} — ${l.q} × ${money(l.u)} = ${money(l.t)}`).join('\n') +
      `\n\nSubtotal: ${money(sub)}\nShipping: ${free ? 'FREE (orders over $500)' : money(25)}\nTOTAL DUE: ${money(total)}\n\nPayment is due by ${due}. Orders are delivered within three business days. Questions? Call our billing team at 555-0148.`;
    const big = lines.slice().sort((a, b) => b.q - a.q)[0], other = ITEMS.find(it => !items.includes(it))[0];
    const wrongTotals = uniq([money(free ? sub + 25 : sub), money(total + lines[0].u), money(total - lines[2].t), money(total + 50), money(total - 25)]).filter(x => x !== money(total)).slice(0, 3);
    return {k: 1, docs: [{h: 'Invoice', t: doc}], q: [
      {c: 'detail', q: 'What is the total amount due?', o: [money(total), ...wrongTotals], x: [`Ligne « TOTAL DUE » : ${money(total)} (sous-total ${money(sub)} + livraison ${free ? 'gratuite' : '$25'}).`, `'TOTAL DUE' line: ${money(total)} (subtotal ${money(sub)} + ${free ? 'free' : '$25'} shipping).`]},
      {c: 'detail', q: 'Which item was ordered in the greatest quantity?', o: [big.name, ...lines.filter(l => l !== big).map(l => l.name), other], x: [`${big.name} : ${big.q} unités, la plus grande quantité.`, `${big.name}: ${big.q} units, the largest quantity.`]},
      {c: 'detail', q: 'By when must the invoice be paid?', o: [due, ord, dateStr(mi + 2, d), dateStr(mi + 1, d + 3)], x: [`« Payment is due by ${due} ». ${ord} est la date de la facture.`, `'Payment is due by ${due}'. ${ord} is the invoice date.`]},
      {c: 'infer', q: 'What is indicated about the shipping?', o: [free ? 'It was provided at no charge.' : 'It added $25 to the bill.', free ? 'It added $25 to the bill.' : 'It was provided at no charge.', 'It will take about two weeks.', 'It must be paid separately.'], x: [free ? 'Commande de plus de 500 $ → « Shipping: FREE ».' : 'Commande de moins de 500 $ → livraison facturée 25 $.', free ? "Order over $500 → 'Shipping: FREE'." : 'Order under $500 → $25 shipping charge.']}
    ]};
  }
  const TALKS = ['Building Customer Loyalty Online', 'Smarter Inventory Management', 'Pricing Strategies for Small Retailers', 'Social Media Advertising on a Budget', 'Designing Welcoming Store Layouts', 'Training Seasonal Staff', 'Reducing Packaging Waste', 'Mobile Payment Trends', 'Negotiating With Suppliers', 'Data-Driven Marketing'];
  function p7Schedule(r){
    const city = pk(r, CITY), sessions = pkn(r, TALKS, 5), rooms = pkn(r, ['Room A', 'Room B', 'Room 204', 'Main Hall', 'Room C', 'Harbor Room', 'Room 310'], 6);
    const times = ['9:00 A.M.', '10:15 A.M.', '11:30 A.M.', '1:30 P.M.', '3:00 P.M.'], comps = pkn(r, COMP, 5), sp = sessions.map(() => fullName(r));
    const mi = Math.floor(r() * 12), d = 3 + Math.floor(r() * 20);
    const moved = Math.floor(r() * 5);
    const doc = `${city} Retail Innovation Forum — ${dateStr(mi, d)}\n\n` + sessions.map((s, i) => `${times[i]}  "${s}" — ${sp[i]}, ${comps[i]} (${rooms[i]})` + (i === 2 ? '\n12:30 P.M.  Lunch (Garden Terrace)' : '')).join('\n') +
      `\n\nPlease note: ${sp[moved]}'s session has been moved to ${rooms[5]} because more participants than expected have registered.`;
    const a = Math.floor(r() * 5), b = (moved + 1 + Math.floor(r() * 4)) % 5, c = Math.floor(r() * 5);
    return {k: 1, docs: [{h: 'Schedule', t: doc}], q: [
      {c: 'detail', q: `What time does ${sp[a]}'s session begin?`, o: [times[a], ...times.filter((_, i) => i !== a).slice(0, 3)], x: [`Ligne de ${sp[a]} : ${times[a]}.`, `${sp[a]}'s line: ${times[a]}.`]},
      {c: 'detail', q: `Where will the session "${sessions[moved]}" take place?`, o: [rooms[5], rooms[moved], rooms[(moved + 1) % 5], 'Garden Terrace'], x: [`Piège : la salle prévue (${rooms[moved]}) a changé ; la note finale indique ${rooms[5]}.`, `Trap: the original room (${rooms[moved]}) changed; the final note says ${rooms[5]}.`]},
      {c: 'detail', q: `Who works for ${comps[b]}?`, o: [sp[b], ...sp.filter((_, i) => i !== b).slice(0, 3)], x: [`${sp[b]}, ${comps[b]}.`, `${sp[b]}, ${comps[b]}.`]},
      {c: 'infer', q: 'Why was a session moved?', o: ['More people signed up than anticipated.', 'The speaker arrived late.', 'A room was being repaired.', 'The lunch break was extended.'], x: ['« more participants than expected have registered » = plus d\'inscrits que prévu (paraphrase).', "'more participants than expected have registered' is paraphrased."]},
      {c: 'detail', q: `What will participants most likely do at 12:30 P.M.?`, o: ['Have a meal', 'Attend a workshop', 'Register for the event', 'Take a tour of a store'], x: ['« 12:30 P.M. Lunch » → prendre un repas.', "'12:30 P.M. Lunch' → have a meal."]}
    ].slice(0, c % 2 ? 4 : 5)};
  }
  const JOBS = [['Sales Associate', 'retail'], ['Accounting Clerk', 'finance'], ['Customer Service Representative', 'customer support'], ['Warehouse Supervisor', 'logistics'], ['Marketing Coordinator', 'marketing'], ['Junior Web Developer', 'software development'], ['Front Desk Agent', 'hospitality'], ['Office Administrator', 'office management']];
  const BEN = [['health insurance', 'Health insurance'], ['paid vacation', 'Paid vacation'], ['a monthly transportation allowance', 'A transportation allowance'], ['flexible working hours', 'Flexible working hours'], ['an employee discount', 'An employee discount'], ['free on-site parking', 'Free parking'], ['a yearly performance bonus', 'A yearly bonus'], ['free language classes', 'Language classes']];
  function p7Job(r){
    const j = pk(r, JOBS), C = pk(r, COMP), city = pk(r, CITY), yrs = 1 + Math.floor(r() * 4), lang = pk(r, ['Spanish', 'Japanese', 'French', 'Korean', 'German']);
    const ben = pkn(r, BEN, 4), shown = ben.slice(0, 3), notB = ben[3], dom = C.toLowerCase().split(' ')[0];
    const meth = Math.floor(r() * 3), mi = Math.floor(r() * 12), d = 5 + Math.floor(r() * 20);
    const how = [`send a résumé and cover letter to jobs@${dom}.com`, `complete the application form at www.${dom}.com/careers`, `bring a résumé in person to our ${city} office, 48 King Street, any weekday between 9 A.M. and 4 P.M.`][meth];
    const doc = `${C} is looking for a ${j[0]} to join our ${city} team.\n\nRequirements:\n• At least ${yrs} year${yrs > 1 ? 's' : ''} of experience in ${j[1]}\n• Excellent communication skills\n• Knowledge of ${lang} is an advantage\n\nWe offer ${shown[0][0]}, ${shown[1][0]}, and ${shown[2][0]}.\n\nTo apply, ${how}. Applications must be received by ${dateStr(mi, d)}. Only selected candidates will be contacted for an interview.`;
    const methods = ['By sending an e-mail', 'By filling out a form online', 'By visiting an office', 'By calling the manager'];
    return {k: 1, docs: [{h: 'Job advertisement', t: doc}], q: [
      {c: 'detail', q: 'What is a requirement for the position?', o: [`Experience in ${j[1]}`, `A degree in ${pk(r, ['engineering', 'law', 'medicine'])}`, `At least ${yrs + 4} years of management experience`, "A valid driver's license"], x: [`« At least ${yrs} year(s) of experience in ${j[1]} » est exigé. La langue (${lang}) est seulement un atout.`, `'At least ${yrs} year(s) of experience in ${j[1]}' is required; ${lang} is only an advantage.`]},
      {c: 'detail', q: 'How should candidates apply?', o: [methods[meth], ...methods.filter((_, i) => i !== meth)], x: [`« To apply, ${how} ».`, `'To apply, ${how}'.`]},
      {c: 'not', q: 'What is NOT mentioned as a benefit?', o: [notB[1], ...shown.map(b => b[1])], x: [`Avantages cités : ${shown.map(b => b[0]).join(', ')}. « ${notB[0]} » n'apparaît pas.`, `Benefits listed: ${shown.map(b => b[0]).join(', ')}. '${notB[0]}' is not mentioned.`]},
      {c: 'infer', q: `What is suggested about knowledge of ${lang}?`, o: ['It is helpful but not required.', 'It is required for all applicants.', 'It will be taught during training.', 'It is tested during the interview.'], x: ['« is an advantage » = un atout, pas une obligation.', "'is an advantage' = helpful, not mandatory."]}
    ]};
  }
  function p7Notice(r){
    const fac = pk(r, [['staff cafeteria', 'the coffee bar on the ground floor'], ['fitness center', 'the partner gym on Elm Street (free with your badge)'], ['main parking garage', 'the temporary lot on Pine Avenue'], ['employee library', 'the online document portal'], ['second-floor kitchen', 'the kitchen on the fourth floor']]);
    const reasons = ['renovation work', 'the installation of new equipment', 'a scheduled safety inspection', 'repairs to the floor'], why = pk(r, reasons);
    const len = pk(r, [[0, 4, 'Five days'], [0, 2, 'Three days'], [1, 1, 'One day'], [0, 1, 'Two days']]);
    const mi = Math.floor(r() * 12), d = 2 + Math.floor(r() * 18), contact = fullName(r), ext = 200 + Math.floor(r() * 700);
    const span = len[0] === len[1] - 0 && len[2] === 'One day' ? `on ${DAYS[1]}, ${dateStr(mi, d)}` : `from ${DAYS[len[0]]}, ${dateStr(mi, d)}, to ${DAYS[len[1]]}, ${dateStr(mi, d + len[1] - len[0])}`;
    const ask = pk(r, [['remove any personal items from the area by the day before', 'Clear out their belongings'], ['register online if they plan to use the alternative', 'Sign up in advance'], ['avoid the area, even after hours', 'Stay away from the area']]);
    const doc = `NOTICE TO ALL EMPLOYEES\n\nThe ${fac[0]} will be closed ${span} due to ${why}. During this time, please use ${fac[1]}. We ask employees to ${ask[0]}.\n\nWe apologize for the inconvenience. If you have any questions, please contact ${contact} in Facilities at extension ${ext}.`;
    return {k: 1, docs: [{h: 'Notice', t: doc}], q: [
      {c: 'main', q: 'What is the purpose of the notice?', o: [`To announce a temporary closure`, 'To introduce a new employee', 'To request feedback on a service', 'To announce a change in working hours'], x: [`« The ${fac[0]} will be closed… » : annonce d'une fermeture temporaire.`, `'The ${fac[0]} will be closed…': a temporary closure is announced.`]},
      {c: 'detail', q: `Why will the ${fac[0]} be closed?`, o: [cap(why), ...reasons.filter(x => x !== why).map(cap)], x: [`« due to ${why} ».`, `'due to ${why}'.`]},
      {c: 'detail', q: 'How long will the closure last?', o: [len[2], ...['One day', 'Two days', 'Three days', 'Five days', 'One week'].filter(x => x !== len[2]).slice(0, 3)], x: [`Fermeture ${span.replace('from', 'du').replace('to', 'au')} : ${len[2].toLowerCase()}.`, `Closed ${span}: ${len[2].toLowerCase()}.`]},
      {c: 'detail', q: 'What are employees asked to do?', o: [ask[1], ...['Clear out their belongings', 'Sign up in advance', 'Stay away from the area', 'Work from home'].filter(x => x !== ask[1]).slice(0, 3)], x: [`« We ask employees to ${ask[0]} » (paraphrase).`, `'We ask employees to ${ask[0]}' (paraphrased).`]},
      {c: 'detail', q: 'Who should employees contact with questions?', o: [contact, fullName(r), fullName(r), fullName(r)], x: [`« please contact ${contact} in Facilities ».`, `'please contact ${contact} in Facilities'.`]}
    ].filter((q, i, a) => uniq(q.o).length === q.o.length)};
  }
  const P7T = {inv: p7Invoice, sch: p7Schedule, job: p7Job, not: p7Notice};

  /* ---------- Part 2 with dynamic distractors ---------- */
  const OFF = {
    when: ['Next Tuesday, I think.', 'At three o\'clock.', 'Not until the end of the month.'], where: ['In the main conference room.', 'On the second floor.', 'At the front desk.'],
    who: ['Ms. Rossi from accounting.', 'The new sales manager.', 'Someone from the IT department.'], why: ['Because the flight was canceled.', 'To meet the new clients.', 'Because of the heavy traffic.'],
    how: ['By express mail.', 'About twenty minutes by taxi.', 'Through the company Web site.'], yn: ['Yes, I sent it this morning.', 'No, not yet.', 'Yes, it was very helpful.'],
    what: ['Mostly technical questions.', 'A new marketing strategy.', 'The quarterly sales figures.'], num: ['About fifty dollars.', 'Three hundred units.', 'Twice a week.']
  };
  function l2Gen(i, r){
    const it = L2X[i], type = it[0], pool = Object.keys(OFF).filter(k => k !== type && !(['yn', 'sug', 'choice'].includes(type) && k === 'yn') && !((type === 'num' && k === 'when') || (type === 'when' && k === 'num')));
    const off = pk(r, OFF[pk(r, pool)]), ok = pk(r, it[2]);
    const o = uniq([ok, it[3], off, pk(r, OFF[pk(r, pool)])]).slice(0, 3);
    const tip = {when: ['« When » → un moment.', "'When' → a time."], where: ['« Where » → un lieu.', "'Where' → a place."], who: ['« Who » → une personne ou un service.', "'Who' → a person or department."], why: ['« Why » → une raison (Because / To + verbe).', "'Why' → a reason (Because / To + verb)."], how: ['« How » → une manière, un moyen ou une durée.', "'How' → a manner, means or duration."], yn: ['Question fermée : la bonne réponse peut être indirecte, sans « yes/no ».', 'Yes/no question: the right answer may be indirect, without yes/no.'], what: ['« What » → une chose / une information précise.', "'What' → a thing or specific information."], num: ['« How much / many / often » → une quantité, un prix ou une fréquence.', "'How much / many / often' → a quantity, price or frequency."], sug: ['Suggestion / demande : on accepte, refuse ou propose autre chose.', 'Suggestion / request: accept, decline or offer an alternative.'], choice: ['Question à choix (A or B) : on choisit, ou on répond « either / neither ».', "Choice question (A or B): pick one, or answer 'either / neither'."]}[type] || ['', ''];
    return {q: it[1], o: o.length === 3 ? o : [ok, it[3], OFF.where[0]], x: [`${tip[0]} Piège : « ${it[3]} » reprend un mot de la question sans y répondre.`, `${tip[1]} Trap: '${it[3]}' repeats a word from the question without answering it.`]};
  }

  /* ---------- registry ---------- */
  const seed = () => 1 + Math.floor(Math.random() * 2e9);
  function regP5(id){
    if (Q[id]) return Q[id];
    const [, type, sd] = id.split('_'), g = P5T[type]; if (!g) return null;
    const it = g(rng(+sd));
    Q[id] = {id, part: 'p5', c: it.c, d: it.d, q: it.q, o: it.o, x: it.x, gen: true};
    return Q[id];
  }
  function regP7(sid){
    if (SETS[sid]) return SETS[sid];
    const [, type, sd] = sid.split('_'), g = P7T[type]; if (!g) return null;
    const s = g(rng(+sd));
    s.q = s.q.filter(q => uniq(q.o).length === q.o.length);
    const qids = s.q.map((qq, j) => { const id = sid + '-' + j; Q[id] = {id, part: 'p7', c: qq.c, d: 2, q: qq.q, o: qq.o, x: qq.x, set: sid, gen: true}; return id; });
    SETS[sid] = {id: sid, part: 'p7', k: 1, docs: s.docs, qids, gen: true};
    return SETS[sid];
  }
  function regL2(id){
    if (Q[id]) return Q[id];
    const [, i, sd] = id.split('_'); if (!L2X[+i]) return null;
    const it = l2Gen(+i, rng(+sd));
    Q[id] = {id, part: 'l2', c: 'l2', d: 1, q: it.q, o: it.o, x: it.x, gen: true};
    return Q[id];
  }
  function unit(uid){
    if (uid.startsWith('p5g_')){ const q = regP5(uid); return q && {id: uid, part: 'p5', qids: [uid], d: q.d, gen: true}; }
    if (uid.startsWith('p7g_')){ const s = regP7(uid); return s && {id: uid, part: 'p7', qids: s.qids, d: 2, set: uid, gen: true}; }
    if (uid.startsWith('l2g_')){ const q = regL2(uid); return q && {id: uid, part: 'l2', qids: [uid], d: 1, gen: true}; }
    return null;
  }
  const uidOfQ = qid => qid.startsWith('p7g_') ? qid.replace(/-\d+$/, '') : qid;
  function make(part, cats){
    if (part === 'p5'){
      let types = Object.keys(P5T);
      if (cats) types = types.filter(k => cats.includes(P5CAT[k]));
      if (!types.length) return null;
      const tot = types.reduce((a, k) => a + P5W[k], 0); let x = Math.random() * tot, k = types[0];
      for (const tk of types){ x -= P5W[tk]; if (x <= 0){ k = tk; break; } }
      return unit(`p5g_${k}_${seed()}`);
    }
    if (part === 'p7'){
      if (cats && !cats.some(c => ['main', 'detail', 'infer', 'not'].includes(c))) return null;
      return unit(`p7g_${pk(Math.random, Object.keys(P7T))}_${seed()}`);
    }
    if (part === 'l2') return unit(`l2g_${Math.floor(Math.random() * L2X.length)}_${seed()}`);
    return null;
  }
  function units(part, n, opt = {}){
    const out = [];
    for (let i = 0; i < n; i++){ const u = make(part, opt.cats); if (u) out.push(u); }
    return out;
  }
  function restore(){
    const ids = new Set([...Object.keys(S.qs), ...Object.keys(S.errors), ...S.log.map(e => e.id)]);
    ids.forEach(id => { try { if (id.startsWith('p5g_')) regP5(id); else if (id.startsWith('p7g_')) regP7(uidOfQ(id)); else if (id.startsWith('l2g_')) regL2(id); } catch (e){} });
  }
  /* keep storage small: forget old correct answers on generated items */
  function prune(){
    const g = Object.keys(S.qs).filter(id => /^(p5g|p7g|l2g)_/.test(id) && !S.errors[id]);
    if (g.length > 2500) g.sort((a, b) => (S.qs[a].t || 0) - (S.qs[b].t || 0)).slice(0, g.length - 2000).forEach(id => delete S.qs[id]);
  }
  const has = part => part === 'p5' || part === 'p7' || part === 'l2';
  /* forget a generated unit that was created but not used */
  function drop(u){ if (!u || !u.gen) return; u.qids.forEach(id => { if (!S.qs[id] && !S.errors[id]) delete Q[id]; }); if (u.set && !u.qids.some(id => Q[id])) delete SETS[u.set]; }
  return {units, unit, uidOfQ, restore, prune, has, drop, types: Object.keys(P5T)};
})();
