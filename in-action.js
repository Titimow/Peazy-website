/* Peazy in action: interactive tour. Vanilla JS, no dependencies. All data is illustrative. */
(function () {
'use strict';
var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
var nf = function (n, d) { d = d || 0; return Number(n).toLocaleString('en-GB', { minimumFractionDigits: d, maximumFractionDigits: d }); };
var eur = function (n, d) { return (n < 0 ? '−' : '') + '€' + nf(Math.abs(n), d || 0); };
var keur = function (n) { var a = Math.abs(n); return (n < 0 ? '−' : '') + '€' + (a >= 1000 ? nf(a / 1000, 1) + 'k' : nf(a, 0)); };
var pct = function (n, d) { return nf(n, d == null ? 1 : d) + '%'; };
function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function icon(n) { return '<svg class="icon" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; }
function wait(ms) { return new Promise(function (r) { setTimeout(r, reduce ? Math.min(ms, 60) : ms); }); }
var MARK = 'peazy-mark.svg';

/* header offset for sticky chapter nav */
var lastHH = 0;
function setHH() { var h = $('header'); if (!h) return; var v = Math.round(h.getBoundingClientRect().height); if (v !== lastHH) { lastHH = v; document.documentElement.style.setProperty('--hh', v + 'px'); } }
setHH(); window.addEventListener('resize', setHH);

/* chapter scroll spy */
(function () {
  var links = $$('[data-ch]'), map = {};
  links.forEach(function (a) { map[a.getAttribute('data-ch')] = a; });
  if (!('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      links.forEach(function (a) { a.classList.remove('on'); });
      var a = map[e.target.id]; if (!a) return;
      a.classList.add('on');
      /* keep the active chapter visible in the bar on phones, without moving the page */
      var ul = a.closest('ul'); if (ul && ul.scrollWidth > ul.clientWidth) ul.scrollTo({ left: Math.max(0, a.parentNode.offsetLeft - 16), behavior: reduce ? 'auto' : 'smooth' });
    });
  }, { rootMargin: '-35% 0px -60% 0px' });
  Object.keys(map).forEach(function (id) { var s = document.getElementById(id); s && io.observe(s); });
})();

/* generic slider builder */
function sliders(host, specs, onChange) {
  host.innerHTML = '';
  var vals = {};
  specs.forEach(function (s) {
    vals[s.id] = s.val;
    var w = el('div', 'sl');
    var id = 'sl-' + host.id + '-' + s.id;
    w.innerHTML = '<label for="' + id + '">' + s.label + ' <output></output></label><input type="range" id="' + id + '" min="' + s.min + '" max="' + s.max + '" step="' + s.step + '" value="' + s.val + '">';
    var inp = $('input', w), out = $('output', w);
    function upd() { vals[s.id] = parseFloat(inp.value); out.textContent = s.fmt(vals[s.id]); }
    inp.addEventListener('input', function () { upd(); onChange(vals); });
    upd(); host.appendChild(w);
  });
  return vals;
}

/* persistent animated waterfall chart */
function Waterfall(host, opts) {
  opts = opts || {};
  var W = 600, H = opts.h || 260, padT = 26, padB = 44, padL = 6, padR = 6;
  var svgNS = 'http://www.w3.org/2000/svg';
  var svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.setAttribute('class', 'wf'); svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', opts.aria || 'Waterfall chart');
  host.innerHTML = ''; host.appendChild(svg);
  var bars = [], built = 0;
  function mk(tag, attrs) { var e = document.createElementNS(svgNS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); svg.appendChild(e); return e; }
  var axis = mk('line', { 'class': 'ax' });
  var floorL = mk('line', { 'class': 'fl' }), floorT = mk('text', { 'class': 'fl' });
  floorL.style.display = floorT.style.display = 'none';
  function build(n) {
    bars.forEach(function (b) { b.r.remove(); b.v.remove(); b.l.remove(); }); bars = [];
    for (var i = 0; i < n; i++) {
      var r = mk('rect', { rx: 5 }), v = mk('text', { 'class': 'val', 'text-anchor': 'middle' }), l = mk('text', { 'class': 'lbl', 'text-anchor': 'middle' });
      bars.push({ r: r, v: v, l: l });
    }
    built = n;
  }
  function update(items, floorY) {
    if (items.length !== built) build(items.length);
    var run = 0, cum = [];
    items.forEach(function (it) { if (it.total) { run = it.value; cum.push(run); } else { cum.push(run, run + it.value); run += it.value; } });
    var mx = Math.max.apply(null, cum), mn = Math.min.apply(null, cum);
    var zero = opts.truncate ? mn - (mx - mn) * 0.6 : 0, lo = Math.min(zero, mn), hi = Math.max(opts.truncate ? mx : 0, mx);
    run = 0;
    items.forEach(function (it) {
      var a, b;
      if (it.total) { a = zero; b = it.value; run = it.value; } else { a = run; b = run + it.value; run = b; }
      it._a = a; it._b = b;
    });
    var cs = getComputedStyle(host), cv = function (k, d) { return (cs.getPropertyValue(k) || '').trim() || d; };
    var span = (hi - lo) || 1, ph = H - padT - padB;
    var y = function (v) { return padT + (hi - v) / span * ph; };
    var bw = (W - padL - padR) / items.length, w = bw * 0.62;
    axis.setAttribute('x1', padL); axis.setAttribute('x2', W - padR); axis.setAttribute('y1', y(zero)); axis.setAttribute('y2', y(zero));
    items.forEach(function (it, i) {
      var top = y(Math.max(it._a, it._b)), h = Math.max(2, Math.abs(y(it._a) - y(it._b)));
      var b = bars[i], x = padL + i * bw + (bw - w) / 2;
      b.r.setAttribute('x', x); b.r.setAttribute('width', w); b.r.setAttribute('y', top); b.r.setAttribute('height', h);
      b.r.style.y = top + 'px'; b.r.style.height = h + 'px';
      var col = it.total ? (it.end ? cv('--wf-end', '#F6D140') : cv('--wf-tot', '#23194A')) : (it.value >= 0 ? cv('--wf-up', '#9BD3C7') : cv('--wf-dn', '#F1A5B7'));
      var sv = cv('--wf-stroke', '#23194A'), glass = sv === 'match';
      b.r.setAttribute('fill', col); b.r.setAttribute('stroke', glass ? col : sv); b.r.setAttribute('stroke-width', glass ? 2 : it.total ? 2 : 1.5);
      b.r.setAttribute('rx', glass ? 8 : 5); b.r.style.color = col; b.r.classList.toggle('end', !!it.end);
      b.v.setAttribute('x', x + w / 2); b.v.setAttribute('y', top - 7); b.v.textContent = it.text;
      b.l.setAttribute('x', x + w / 2); b.l.setAttribute('y', H - padB + 18);
      var words = it.label.split(' ');
      b.l.innerHTML = words.length > 1 ? '<tspan x="' + (x + w / 2) + '" dy="0">' + words[0] + '</tspan><tspan x="' + (x + w / 2) + '" dy="14">' + words.slice(1).join(' ') + '</tspan>' : words[0];
    });
    if (floorY != null && floorY <= hi && floorY >= lo) {
      floorL.style.display = floorT.style.display = '';
      floorL.setAttribute('x1', padL); floorL.setAttribute('x2', W - padR); floorL.setAttribute('y1', y(floorY)); floorL.setAttribute('y2', y(floorY));
      floorT.setAttribute('x', W - padR); floorT.setAttribute('y', y(floorY) - 6); floorT.setAttribute('text-anchor', 'end'); floorT.textContent = 'cost-based floor price';
    } else { floorL.style.display = floorT.style.display = 'none'; }
  }
  return { update: update };
}

/* =========================================================
   1. HERO FEED
   ========================================================= */
(function () {
  var evs = [
    { i: 'trend', k: 'calc', kl: 'Hard calc', t: 'Index +3.1%', d: '214 contract clauses evaluated, 138 triggered. New price list versions prepared.' },
    { i: 'alert', k: 'calc', kl: 'Hard calc', t: 'Quote Q-2041 flagged', d: '27.4% margin against a 30% floor: 2.6 points under. Routed for approval with a reason.' },
    { i: 'eye', k: 'agent', kl: 'Agent', t: 'Customer off rhythm', d: 'Usually orders every 11 days. Now 26 days quiet, €38k a quarter at stake. Call suggested.' },
    { i: 'badge', k: 'human', kl: 'Human', t: 'Clause confirmed', d: 'Indexation clause extracted from a PDF, checked against your playbook, confirmed by the pricing lead.' },
    { i: 'db', k: 'data', kl: 'Data', t: 'Signed quote pushed to ERP', d: 'One canonical quote object, translated for your ERP. Audit trail attached.' },
    { i: 'chat', k: 'agent', kl: 'Agent', t: 'Rep asks in Gemini', d: '“Can I give Hotel Chain West 12%?” A tile with the corridor and similar deals comes back.' }
  ];
  var host = $('#ia-feed-list'), n = 0;
  function push() {
    var e = evs[n % evs.length]; n++;
    var d = el('div', 'ia-ev', '<span class="ic">' + icon(e.i) + '</span><div><b>' + e.t + '<em class="k-' + e.k + '">' + e.kl + '</em></b><span>' + e.d + '</span></div>');
    host.insertBefore(d, host.firstChild);
    while (host.children.length > 3) host.removeChild(host.lastChild);
  }
  push(); push(); push();
  if (!reduce) setInterval(push, 3600);
})();

/* =========================================================
   2. MAP
   ========================================================= */
var NODES = [
  { id: 'erp', col: 'src', ic: 'db', t: 'Your ERP', s: 'Costs, price lists, sales actuals, stock', tags: ['d'], ph: 'live',
    what: 'Peazy reads from the ERP you already run and writes the final signed price back. It never replaces the ERP and never becomes the system of record for cost.',
    inn: ['Costs, snapshotted at time of use', 'Price lists and customer price levels', 'Sales actuals: volume, revenue, cost', 'Stock and lead times'],
    out: ['Canonical price and quote object, one adapter per ERP'], impact: 'No ERP replacement. One adapter, then live in weeks.' },
  { id: 'files', col: 'src', ic: 'search', t: 'Price lists and contracts', s: 'Excel sheets and PDFs, messy as they are', tags: ['d', 'a'], ph: 'live',
    what: 'The hardest part of onboarding is reconciling messy source files. An agent reads them and proposes a mapping. A person confirms before anything goes live.',
    inn: ['Spreadsheets with odd columns', 'Contract PDFs with indexation clauses'], out: ['Proposed mapping into the price hierarchy', 'Structured clause records with a link to the source page'],
    agent: ['Read and propose, never write and execute', 'Check proposed terms against your own playbook'], impact: 'Turns weeks of data cleaning into a review task.', demo: { t: 'agent', id: 'onboard', l: 'Run onboarding agent' } },
  { id: 'inv', col: 'src', ic: 'bars', t: 'Invoice data', s: 'All Insights needs to start', tags: ['d'], ph: 'live',
    what: 'Invoice lines are enough to start. A Quick Scan builds a first picture within a week, and Insights can be live within weeks.',
    inn: ['Invoice lines by customer, product, date, price, cost'], out: ['The base for margin bridge, peer pricing and signals'], impact: 'First picture of where margin leaked in one week.' },
  { id: 'crm', col: 'src', ic: 'people', t: 'CRM (read only)', s: 'Account attributes and deal context', tags: ['d'], ph: 'road', phl: 'Phase 3',
    what: 'Peazy reads account attributes and deal context to cluster customers and to judge a discount request. It never becomes a CRM.',
    inn: ['Industry, size, account tier', 'Deal stage, competitor presence, history'], out: ['Behavioural customer clusters', 'Context in the approval briefing'], impact: 'Sales and pricing look at the same customer.' },
  { id: 'mkt', col: 'src', ic: 'trend', t: 'Market and index data', s: 'Indices, spot and competitor prices', tags: ['d'], ph: 'road', phl: 'Phase 2',
    what: 'Indexation clauses need live index values, and good price points need to know the market. Index values, spot prices and competitor price points come in as data and are recorded with their time of arrival.',
    inn: ['Index values and spot prices', 'Competitor and market price points'], out: ['Triggers for contract indexation', 'Market context for price corridors'], impact: 'Cost increases reach prices on time, and price points stay in line with the market.' },
  { id: 'voice', col: 'src', ic: 'chat', t: 'Rep calls and voice', s: 'Debriefs, ambient call capture', tags: ['d', 'a'], ph: 'road', phl: 'Phase 6',
    what: 'A rep can talk instead of typing. Speech turns into a draft quote that goes through the same guardrails as any other quote.',
    inn: ['Spoken debrief or live call audio'], out: ['A draft quote, prepared and not sent'], agent: ['Extract customer, product, quantity and discount', 'Escalate anything outside thresholds'], impact: 'Removes the last typing step for reps on the road.', demo: { t: 'agent', id: 'voice', l: 'Run voice quoting' } },

  { id: 'core', col: 'core', cls: 'core', ic: 'lock', t: 'The Peazy brain', s: 'One shared core: price master data, hard maths, agents, immutable audit log', tags: ['c'], ph: 'live',
    what: 'This is the brain. Every module runs on the same core: your price data in one place, connected to your ERP. Nothing is ever overwritten. Every change is a new version with an effective date and a recorded time.',
    inn: ['Costs, price lists, customers, segments'], out: ['The right price for any customer, product and date, with the reason why'],
    calc: ['Configurable hierarchy: inherit or override at each level', 'Bitemporal versions: valid time and transaction time', 'Cost snapshots at time of use'], impact: 'Pricing, sales and leadership finally work from the same numbers.', demo: { t: 'calc', id: 'wf', l: 'Try the price waterfall' } },
  { id: 'insights', col: 'core', cls: 'mod a-insights', ic: 'bars', t: 'Insights', s: 'Module 1 · See where margin leaked, act first', tags: ['c', 'a'], ph: 'live',
    what: 'From looking back to acting first. Insights explains what moved your margin and watches every customer\'s normal pattern, flagging the moment it changes. Management can consult every insight, also in Claude or Gemini. Sales gets an action list and a customer sheet.',
    inn: ['Invoice lines', 'Sales actuals', 'Account attributes'], out: ['Weekly ranked action list', 'Margin bridge and peer view', 'All insights open to management, also in Claude or Gemini'],
    calc: ['PVM bridge: price, volume, mix, cost', 'Customer and product in and out', 'Peer pricing and price realisation'], agent: ['Watches each customer\'s rhythm', 'Writes the why and a suggested next action'],
    impact: 'Part of 2 to 5 pt of price with Quote: active revenue management.', demo: { t: 'calc', id: 'pvm', l: 'Open the margin bridge' }, demo2: { t: 'agent', id: 'signal', l: 'Run the signal watcher' } },
  { id: 'pm', col: 'core', cls: 'mod a-pm', ic: 'gear', t: 'Price management', s: 'Module 2 · Set and keep the right price', tags: ['c', 'a'], ph: 'live',
    what: 'Keeps every price list current as costs and contracts change, so the price you planned is the price your customers get.',
    inn: ['Price levels and rules', 'Index values', 'Contract clauses', 'Customer prices agreed in signed quotes'], out: ['New price list versions', 'Guardrails for contract, spot and project deals'],
    calc: ['Indexation engine: formula, trigger, cap', 'Value ladders indexed to a reference product', 'Tiered rules, such as transport surcharges'], agent: ['Extract clauses from contract PDFs', 'Check terms against the playbook'],
    impact: 'About 1 pt of price: costs passed on in time, lists free of errors.', demo: { t: 'calc', id: 'idx', l: 'Run indexation' }, demo2: { t: 'agent', id: 'contract', l: 'Run clause extraction' } },
  { id: 'quote', col: 'core', cls: 'mod a-quote', ic: 'send', t: 'Quote', s: 'Module 3 · Quote fast, inside the guardrails', tags: ['c', 'a'], ph: 'live',
    what: 'Sales gets the right price while building the quote. Good deals go out the same day and only the exceptions need a second look. Sales sees prices, not margins.',
    inn: ['Guardrails from the core', 'Deal context from CRM', 'Quote history'], out: ['Quotes, approvals, signed prices to the ERP', 'A signed quote that becomes the customer\'s contract price list', 'The agreed price, back in price management as this customer\'s master price'],
    calc: ['Waterfall from list to pocket price', 'Margin floor and corridor per segment', 'Multi-tier approval routing by severity'], agent: ['Approval briefing in plain language', 'Win guidance with provenance'],
    impact: 'Discounts stay under control, deal after deal.', demo: { t: 'calc', id: 'wf', l: 'Try the waterfall' }, demo2: { t: 'agent', id: 'approval', l: 'Run approval briefing' } },
  { id: 'value', col: 'core', cls: 'mod a-value', ic: 'bulb', t: 'Value', s: 'Add-on · Price on value, sell on value', tags: ['c', 'a'], ph: 'road', phl: 'Add-on',
    what: 'For companies that want to move beyond cost-plus. Price on what the offer is worth to the customer, and help sales defend it. The coach advises, the rep decides.',
    inn: ['Value drivers per product', 'Customer and deal context'], out: ['Value-based prices', 'A value story for the rep'],
    calc: ['Value ladders: price steps that follow value', 'Multipliers tied to product attributes'], agent: ['AI-guided setup of the value model (roadmap)', 'Sales coach for value selling (roadmap)'], impact: 'Roadmap. Up to +4 pt of price on top.', demo: { t: 'calc', id: 'ladder', l: 'Climb a value ladder' } },
  { id: 'agents', col: 'core', cls: 'agentlayer', ic: 'bolt', t: 'Agent layer', s: 'Specialised agents on one shared substrate', tags: ['a'], ph: 'live',
    what: 'A crew of specialised agents works on the same price, customer, contract and quote graph. They read what people used to retype, spot what people used to miss and prepare what people used to write. They touch every step from source file to signed price, and all follow one rule: prepare, a person decides.',
    inn: ['Contract PDFs and messy price files', 'Rep calls and debriefs', 'Signals and breaches from the modules', 'Deal context from the CRM'], out: ['Price recommendations with the reason', 'Next best actions per account', 'Approval briefings', 'Price letters and customer communication', 'Answers with provenance in Claude and Gemini', 'Entries in the audit log, including why'],
    agent: ['Onboarding: map messy files into the price hierarchy', 'Contracts: extract clauses, check them against the playbook', 'Indexation: prepare new versions when an index moves', 'Price coach: propose price points that are out of line', 'Approvals: write the briefing, suggest a counter', 'Signals: rank who needs attention and why', 'Voice: turn a debrief into a draft quote', 'Every approval and rejection is a learning signal'],
    impact: 'Every step between source data and signed price gets faster, and nothing slips through.', demo: { t: 'agent', id: 'approval', l: 'Watch an agent work' }, demo2: { t: 'agent', id: 'contract', l: 'Run clause extraction' } },

  { id: 'prices', col: 'out', ic: 'trend', t: 'Optimised price points', s: 'List, target and floor per segment, product and customer', tags: ['c', 'a'], ph: 'live',
    what: 'This is what it is all for. Peazy shows where each price should sit: against peers, against cost, against the market and against value. Prices that are out of line are flagged with the reason and a proposed new point. Then the same governed price flows to every list, quote and contract.',
    inn: ['Peer corridors and price realisation from Insights', 'Cost, index and market moves', 'Value drivers per product'], out: ['Recommended list, target and floor prices', 'Simulated effect before anything goes live', 'New price list versions, ready to approve'],
    calc: ['Peer corridors per segment and product', 'Cost-plus, market or value logic per product family', 'Simulation of volume and margin effect'], agent: ['Price coach proposes corrections with the reason'],
    impact: 'The right price point, then executed correctly everywhere it is used.', demo: { t: 'calc', id: 'pvm', l: 'See what price did to margin' } },
  { id: 'erpout', col: 'out', ic: 'db', t: 'ERP push', s: 'Signed quote and price list versions', tags: ['d'], ph: 'live',
    what: 'The final signed price goes back to the system of execution. Order handling, invoicing and revenue recognition stay in the ERP.',
    inn: ['Signed quotes', 'Approved price list versions'], out: ['Prices in your ERP, translated by one adapter'], impact: 'No double entry between pricing and ERP.' },
  { id: 'docs', col: 'out', ic: 'link', t: 'Branded price lists', s: 'Customer-facing documents', tags: ['d'], ph: 'road', phl: 'Phase 4',
    what: 'Customer-facing price list documents generated from the same governed data, so what the customer sees is what the ERP will invoice. When a signed quote is the agreement, it becomes that customer\'s own contract price list.',
    inn: ['Approved price list versions', 'Signed quotes that act as a contract', 'Value ladder prices'], out: ['Branded price list documents', 'Price increase letters, drafted per customer'], agent: ['Draft the customer letter that explains a price change'], impact: 'No more copy-paste price sheets, and price increases explained well.' },
  { id: 'actions', col: 'out', ic: 'eye', t: 'Next best actions', s: 'Price fixes, offers, renewals, calls, ranked by value', tags: ['a'], ph: 'live',
    what: 'Pricing managers and account managers each get a short list, ranked by what is at stake. No dashboards to dig through. An action can be a price correction, a renewal to prepare, a cross-sell offer, a discount to pull back or a customer to call.',
    inn: ['Signals and price gaps from Insights', 'Recommendations from the agents'], out: ['Ranked actions with owner, value at stake and the reason'], impact: 'Every week the team works on the moves that are worth the most.' },
  { id: 'worklist', col: 'out', ic: 'alert', t: 'Approval worklist', s: 'Exceptions only, with a briefing', tags: ['a'], ph: 'live',
    what: 'Approvers see a prioritised list instead of notifications, each item with customer, segment, requested price against the band and a plain-language briefing.',
    inn: ['Breaches from Quote'], out: ['Approve, counter or reject, with a reason'], impact: 'Approvals by exception, without the ping-pong.' },
  { id: 'sign', col: 'out', ic: 'badge', t: 'E-signature', s: 'DocuSign or a signed PDF upload', tags: ['d'], ph: 'live',
    what: 'Two paths lead to the same signed state: an e-signature webhook, or an uploaded signed PDF. Signed means locked. Only an admin can unlock, and it is logged.',
    inn: ['Quotes ready to sign'], out: ['Signed state and audit record'], impact: 'A signed quote is a locked, auditable fact.' },
  { id: 'assist', col: 'out', ic: 'chat', t: 'Claude and Gemini tiles', s: 'Ask, quote and approve without leaving the chat', tags: ['a'], ph: 'live',
    what: 'Peazy connects to the assistant your company already runs, over MCP. People ask in text or by voice and answers arrive as tiles. Prices still come from Peazy\'s rules.',
    inn: ['Questions from people'], out: ['Tiles: quote, bridge, signals, peer view'], impact: 'Adoption: reps use Peazy because it is where they already work.', demo: { t: 'host', l: 'Open the live demo' } },
  { id: 'reports', col: 'out', ic: 'bars', t: 'Leadership view', s: 'Margin bridge, price realisation, impact tracked', tags: ['c'], ph: 'live',
    what: 'Leadership sees what price did to margin, month by month, and which actions delivered it. Price, volume, mix and cost are split out, so the effect of pricing is measured, not claimed.',
    inn: ['Margin bridge and price realisation', 'Approved actions and their outcome'], out: ['Monthly margin bridge', 'Price realisation against target', 'Impact of every action'], calc: ['PVM bridge: price, volume, mix, cost'], impact: 'Every point of price is measured, not claimed.', demo: { t: 'calc', id: 'pvm', l: 'Open the margin bridge' } }
];
var EDGES = [
  ['erp', 'core', 'costs, price lists', 'd'], ['erp', 'insights', 'sales actuals', 'd'],
  ['files', 'pm', 'clauses, mappings', 'a'], ['files', 'agents', 'PDFs and sheets to read', 'a'],
  ['inv', 'insights', 'invoice lines', 'd'], ['inv', 'core', 'realised prices', 'd'],
  ['crm', 'insights', 'account attributes', 'd'], ['crm', 'quote', 'deal context', 'd'], ['crm', 'value', 'value drivers', 'd'],
  ['mkt', 'pm', 'index values', 'd'], ['mkt', 'insights', 'market price points', 'd'],
  ['voice', 'quote', 'rep debrief', 'a'], ['voice', 'agents', 'speech to draft', 'a'],
  ['insights', 'prices', 'price gaps, corridors', 'c'], ['pm', 'prices', 'new price points', 'c'], ['value', 'prices', 'value-based prices', 'c'],
  ['pm', 'erpout', 'price list versions', 'c'], ['quote', 'erpout', 'signed quote', 'd'], ['pm', 'docs', 'approved versions', 'd'], ['value', 'docs', 'value ladders', 'c'],
  ['insights', 'actions', 'signals', 'a'], ['quote', 'worklist', 'breach + briefing', 'a'], ['quote', 'sign', 'quote to sign', 'd'], ['quote', 'docs', 'customer price list', 'd'], ['quote', 'pm', 'customer master price', 'd'],
  ['insights', 'assist', 'bridge, signals', 'a'], ['quote', 'assist', 'quote tiles', 'a'], ['value', 'assist', 'value story', 'a'],
  ['insights', 'reports', 'margin bridge', 'c'], ['core', 'reports', 'price realisation', 'c'],
  ['agents', 'prices', 'proposed corrections', 'a'], ['agents', 'docs', 'price letters', 'a'], ['agents', 'actions', 'why + next step', 'a'],
  ['agents', 'worklist', 'approval briefings', 'a'], ['agents', 'assist', 'answers with provenance', 'a'], ['agents', 'reports', 'weekly narrative', 'a']
].map(function (e) { return { id: e[0] + '-' + e[1], a: e[0], b: e[1], label: e[2], kind: e[3] }; });
var NODE = {}; NODES.forEach(function (n) { NODE[n.id] = n; });

var SCEN = [
  { id: 'cost', t: 'Costs go up', steps: [
    { n: ['mkt'], e: [], c: 'A raw material index moves +3.1%. The market data provider delivers it.', i: '' },
    { n: ['mkt', 'pm'], e: ['mkt-pm'], c: 'The index arrives in Price management as structured data, with its time of arrival recorded.', i: 'Data' },
    { n: ['pm', 'core'], e: [], c: 'The indexation engine checks every contract clause: 214 evaluated, 138 triggered, caps applied. Hard calculation, no AI guesswork.', i: 'Hard calc' },
    { n: ['core', 'pm'], e: [], c: 'New price list versions are written. The old ones stay, bitemporal. Contracts set to auto-apply go ahead, the rest wait as proposals.', i: 'Nothing overwritten' },
    { n: ['pm', 'erpout'], e: ['pm-erpout'], c: 'Approved versions are pushed to the ERP through the adapter.', i: '≈ 1 pt of price' }] },
  { id: 'optimise', t: 'Prices get optimised', steps: [
    { n: ['inv', 'erp', 'mkt', 'insights'], e: ['inv-insights', 'erp-insights', 'mkt-insights'], c: 'Invoice lines, sales actuals and market price points flow into Insights.', i: 'Data' },
    { n: ['insights'], e: [], c: 'Price realisation and peer corridors are calculated per segment and product. 312 price points sit outside their corridor.', i: 'Hard calc' },
    { n: ['insights', 'agents', 'prices'], e: ['insights-prices', 'agents-prices'], c: 'An agent proposes a new point for each, with the reason: which peers, which cost, which market move.', i: 'Agent' },
    { n: ['pm', 'value', 'prices'], e: ['pm-prices', 'value-prices'], c: 'Price management simulates the effect and applies your rules and value logic. A pricing manager approves.', i: 'Human decides' },
    { n: ['pm', 'erpout', 'docs', 'agents'], e: ['pm-erpout', 'pm-docs', 'agents-docs'], c: 'New versions go to the ERP. Price lists and customer letters are drafted from the same data.', i: 'Executed correctly' },
    { n: ['insights', 'reports', 'actions'], e: ['insights-reports', 'insights-actions'], c: 'The margin bridge tracks what the change delivered, and the team gets the follow-up actions.', i: 'Measured, not claimed' }] },
  { id: 'quote', t: 'A rep builds a quote', steps: [
    { n: ['crm', 'quote'], e: ['crm-quote'], c: 'Deal context flows in from the CRM: renewal, competitor present.', i: 'Data' },
    { n: ['core', 'quote'], e: [], c: 'The core returns the guardrails for this customer and product, and why: inherited from region, last changed in March.', i: 'Traceable' },
    { n: ['quote'], e: [], c: 'The waterfall runs: list, discounts, invoice price, margin. 2.6 points under the floor.', i: 'Hard calc' },
    { n: ['quote', 'worklist', 'agents'], e: ['quote-worklist', 'agents-worklist'], c: 'Only because it breaches, the quote enters the approval worklist. An agent adds a briefing: history, deal context, similar customers.', i: 'Agent' },
    { n: ['quote', 'sign'], e: ['quote-sign'], c: 'Approved, sent, signed. Two paths lead to one locked state.', i: 'Locked + logged' },
    { n: ['quote', 'erpout'], e: ['quote-erpout'], c: 'The signed quote lands in the ERP. The price you agreed is the price that is invoiced.', i: 'Discounts under control' },
    { n: ['quote', 'pm', 'docs'], e: ['quote-pm', 'quote-docs'], c: 'If the quote is the agreement, the price flows back to price management as this customer\'s master price, and becomes their contract price list, in your branding.', i: 'One source' }] },
  { id: 'quiet', t: 'A customer goes quiet', steps: [
    { n: ['inv', 'erp', 'insights'], e: ['inv-insights', 'erp-insights'], c: 'Invoice lines and sales actuals flow into Insights every night.', i: 'Data' },
    { n: ['insights', 'crm'], e: ['crm-insights'], c: 'Account attributes place the customer in a behavioural cluster of similar buyers.', i: 'Data' },
    { n: ['insights'], e: [], c: 'The rhythm is compared with the customer\'s own normal: usually every 11 days, now 26 days quiet.', i: 'Hard calc' },
    { n: ['insights', 'agents'], e: [], c: 'An agent ranks the signal by what is at stake and writes the why and a suggested action.', i: 'Agent' },
    { n: ['insights', 'agents', 'actions', 'assist'], e: ['insights-actions', 'agents-actions', 'agents-assist'], c: 'It lands on the account manager\'s list of next best actions, and can be asked about in Claude or Gemini.', i: 'Act before the quarter is lost' }] },
  { id: 'contract', t: 'A contract arrives', steps: [
    { n: ['files'], e: [], c: 'A contract PDF is uploaded. No retyping.', i: '' },
    { n: ['files', 'agents', 'pm'], e: ['files-agents', 'files-pm'], c: 'An agent extracts the indexation clause: formula, index, cadence, trigger. Each field points to its source page.', i: 'Agent' },
    { n: ['agents', 'pm'], e: [], c: 'It compares the terms with your playbook and flags: this cadence is looser than your standard.', i: 'Agent' },
    { n: ['pm', 'core'], e: [], c: 'A person confirms. Only then is the clause live as structured data in the core, with an audit entry.', i: 'Human decides' },
    { n: ['core', 'pm', 'mkt'], e: ['mkt-pm'], c: 'From now on the clause is watched against the index automatically.', i: 'Margin leaks caught early' }] }
];

var mapState = { sel: 'quote', lens: 'all', scn: null, step: 0, playing: false, timer: null };
var mapEl = $('#ia-map'), svg = $('#map-svg');

function buildMap() {
  NODES.forEach(function (n) {
    var b = el('button', 'mnode ' + (n.cls || ''));
    b.type = 'button'; b.dataset.id = n.id;
    var dots = n.tags.map(function (t) { return '<i class="' + t + '"></i>'; }).join('');
    b.innerHTML = '<span class="ic">' + icon(n.ic) + '</span><span><b>' + n.t + '</b><small>' + n.s + '</small></span><span class="dots" aria-hidden="true">' + dots + '</span>';
    b.addEventListener('click', function () { stopScn(); mapState.sel = n.id; refreshMap(); detail(); if (window.innerWidth <= 900) $('#detail').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); });
    $('#col-' + (n.col === 'core' ? 'core' : n.col)).appendChild(b);
  });
  var sc = $('#scn');
  SCEN.forEach(function (s) {
    var b = el('button', '', '▶ ' + s.t); b.type = 'button'; b.setAttribute('aria-pressed', 'false'); b.dataset.s = s.id;
    b.addEventListener('click', function () { startScn(s.id); });
    sc.appendChild(b);
  });
  $$('#lens button').forEach(function (b) { b.addEventListener('click', function () {
    mapState.lens = b.dataset.lens; $$('#lens button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); refreshMap();
  }); });
  $('#cap-prev').addEventListener('click', function () { pauseScn(); stepScn(-1); });
  $('#cap-next').addEventListener('click', function () { pauseScn(); stepScn(1); });
  $('#cap-play').addEventListener('click', function () { if (mapState.playing) pauseScn(); else { if (mapState.step >= SCEN_BY(mapState.scn).steps.length - 1) mapState.step = -1; playScn(); } });
  detail(); refreshMap();
}
function SCEN_BY(id) { return SCEN.filter(function (s) { return s.id === id; })[0]; }
function nodeEl(id) { return $('.mnode[data-id="' + id + '"]', mapEl); }
function edgeConnected(id) { return EDGES.filter(function (e) { return e.a === id || e.b === id; }); }

function drawEdges() {
  svg.innerHTML = '';
  if (window.innerWidth <= 900) return;
  var wr = mapEl.getBoundingClientRect();
  svg.setAttribute('viewBox', '0 0 ' + wr.width + ' ' + wr.height);
  var placed = [];
  /* two labels can be on screen at once if their edges share a tile or a scenario step */
  var together = function (p, q) {
    if (p.a === q.a || p.a === q.b || p.b === q.a || p.b === q.b) return true;
    return SCEN.some(function (sc) { return sc.steps.some(function (st) { return st.e.indexOf(p.id) >= 0 && st.e.indexOf(q.id) >= 0; }); });
  };
  EDGES.forEach(function (e, idx) {
    var a = nodeEl(e.a), b = nodeEl(e.b); if (!a || !b) return;
    var ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
    var x1 = ra.right - wr.left, y1 = ra.top + ra.height / 2 - wr.top, x2 = rb.left - wr.left, y2 = rb.top + rb.height / 2 - wr.top;
    var loop = NODE[e.a].col === NODE[e.b].col, gl = x1, gr = x2, dx, d;
    if (loop) {
      /* same column: curve out to the right and back in */
      x2 = rb.right - wr.left; var bx = Math.max(x1, x2) + 70, outN = $('.mnode[data-id="prices"]', mapEl);
      gr = outN ? outN.getBoundingClientRect().left - wr.left : bx + 200; dx = 0;
      d = 'M' + x1 + ' ' + y1 + ' C' + bx + ' ' + y1 + ' ' + bx + ' ' + y2 + ' ' + x2 + ' ' + y2;
    } else {
      dx = Math.max(30, (x2 - x1) * 0.55);
      d = 'M' + x1 + ' ' + y1 + ' C' + (x1 + dx) + ' ' + y1 + ' ' + (x2 - dx) + ' ' + y2 + ' ' + x2 + ' ' + y2;
    }
    var kind = e.kind === 'a' ? 'k-agent' : e.kind === 'c' ? 'k-calc' : 'k-data';
    var g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.setAttribute('class', 'edge ' + kind); g.dataset.id = e.id;
    var len = Math.hypot(x2 - x1, y2 - y1), dur = Math.max(2.2, len / 120);
    var html = '<path d="' + d + '"/>';
    if (!reduce) for (var k = 0; k < 2; k++) html += '<circle r="3.6"><animateMotion dur="' + dur.toFixed(2) + 's" begin="-' + ((idx * 0.7 + k * dur / 2) % dur).toFixed(2) + 's" repeatCount="indefinite" path="' + d + '"/></circle>';
    /* label sits where the lines have fanned apart: near the output column, or near the source column */
    var t = NODE[e.b].col === 'out' ? 0.67 : NODE[e.a].col === 'src' ? 0.28 : 0.5, u = 1 - t;
    var lx = u * u * u * x1 + 3 * u * u * t * (x1 + dx) + 3 * u * t * t * (x2 - dx) + t * t * t * x2;
    var ly = u * u * u * y1 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y2;
    if (loop) { lx = gl + 140; ly = (y1 + y2) / 2 + 4; }
    html += '<text x="' + lx.toFixed(1) + '" y="' + (ly - 7).toFixed(1) + '" text-anchor="middle">' + e.label + '</text>';
    g.innerHTML = html; svg.appendChild(g);
    /* keep the label inside the gap between the two columns, never under a tile */
    var tx = g.querySelector('text'), w = tx.getComputedTextLength(), room = gr - gl - 20;
    if (w > room && e.label.indexOf(' ') > 0) {
      /* too wide for the gap: break it over two lines at the space nearest the middle */
      var words = e.label.split(' '), best = 1, bd = 1e9;
      for (var i = 1; i < words.length; i++) { var dd = Math.abs(words.slice(0, i).join(' ').length - words.slice(i).join(' ').length); if (dd < bd) { bd = dd; best = i; } }
      tx.textContent = '';
      [words.slice(0, best).join(' '), words.slice(best).join(' ')].forEach(function (line, j) {
        var ts = document.createElementNS('http://www.w3.org/2000/svg', 'tspan'); ts.textContent = line; ts.setAttribute('dy', j ? '13' : '-6'); tx.appendChild(ts);
      });
      w = 0; $$('tspan', tx).forEach(function (ts) { w = Math.max(w, ts.getComputedTextLength()); });
    }
    if (w > room) tx.style.fontSize = Math.max(8, Math.floor(11 * room / w)) + 'px', w = room;
    var lo = gl + w / 2 + (loop ? 78 : 10), hi = gr - w / 2 - 10, fx = (lo > hi ? (gl + gr) / 2 : Math.min(hi, Math.max(lo, lx))).toFixed(1);
    tx.setAttribute('x', fx); $$('tspan', tx).forEach(function (ts) { ts.setAttribute('x', fx); });
    /* nudge it vertically until it clears the labels already placed */
    var bb = tx.getBBox(), shift = 0, step = bb.height + 4;
    var clash = function (sh) { return placed.some(function (q) { return together(e, q.e) && bb.x < q.x + q.width + 4 && q.x < bb.x + bb.width + 4 && bb.y + sh < q.y + q.height + 2 && q.y < bb.y + sh + bb.height + 2; }); };
    for (var k2 = 0; k2 < 16; k2++) { var sh = (k2 % 2 ? 1 : -1) * Math.ceil(k2 / 2) * step; if (!clash(sh)) { shift = sh; break; } }
    if (shift) tx.setAttribute('transform', 'translate(0 ' + shift.toFixed(1) + ')');
    placed.push({ e: e, x: bb.x, y: bb.y + shift, width: bb.width, height: bb.height });
  });
  refreshMap();
}

function refreshMap() {
  var focusN = null, focusE = null, lit = null;
  if (mapState.scn) {
    var st = SCEN_BY(mapState.scn).steps[mapState.step];
    focusN = {}; lit = {}; focusE = {};
    st.n.forEach(function (x) { focusN[x] = 1; lit[x] = 1; });
    st.e.forEach(function (x) { focusE[x] = 1; var ed = EDGES.filter(function (q) { return q.id === x; })[0]; if (ed) { focusN[ed.a] = 1; focusN[ed.b] = 1; lit[ed.a] = 1; lit[ed.b] = 1; } });
  } else if (mapState.sel) {
    focusN = {}; focusE = {}; focusN[mapState.sel] = 1;
    edgeConnected(mapState.sel).forEach(function (e) { focusE[e.id] = 1; focusN[e.a] = 1; focusN[e.b] = 1; });
  }
  var L = mapState.lens, tagOf = L === 'calc' ? 'c' : L === 'agent' ? 'a' : null;
  $$('.mnode', mapEl).forEach(function (b) {
    var n = NODE[b.dataset.id], dim = false;
    if (tagOf && n.tags.indexOf(tagOf) < 0) dim = true;
    if (focusN && mapState.scn && !focusN[n.id]) dim = true;
    b.classList.toggle('dim', dim);
    b.classList.toggle('sel', !mapState.scn && mapState.sel === n.id);
    b.classList.toggle('lit', !!(lit && lit[n.id]));
  });
  $$('.edge', svg).forEach(function (g) {
    var e = EDGES.filter(function (q) { return q.id === g.dataset.id; })[0];
    var on = !!(focusE && focusE[e.id]), dim = false;
    if (tagOf) { var an = NODE[e.a].tags.indexOf(tagOf) >= 0 && NODE[e.b].tags.indexOf(tagOf) >= 0; if (!an && !on) dim = true; if (tagOf === 'a' && e.kind === 'a') dim = false; if (tagOf === 'c' && e.kind === 'c') dim = false; }
    if (focusE && !on) dim = true;
    g.classList.toggle('on', on); g.classList.toggle('dim', dim);
  });
}

function detail() {
  var n = NODE[mapState.sel], d = $('#detail'); if (!n) return;
  var acc = { insights: '#8B7CF6', pm: '#5EE6C3', quote: '#F6D140', value: '#9BCB4E' }[n.id] || '#8B7CF6';
  d.style.setProperty('--accent', acc);
  var li = function (a) { return a.map(function (x) { return '<li>' + x + '</li>'; }).join(''); };
  var phase = n.ph === 'live' ? '<span class="k live">Core product</span>' : '<span class="k road">' + (n.phl || 'Roadmap') + '</span>';
  var tags = n.tags.map(function (t) { return t === 'c' ? '<span class="k calc">Hard calc</span>' : t === 'a' ? '<span class="k agent">Agentic</span>' : '<span class="k data">Data</span>'; }).join(' ');
  var tries = '';
  [n.demo, n.demo2].forEach(function (x) { if (x) tries += '<button type="button" data-t="' + x.t + '" data-id="' + (x.id || '') + '">' + x.l + ' →</button>'; });
  d.innerHTML = '<div><h3>' + n.t + ' ' + phase + '</h3><div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">' + tags + '</div><p>' + n.what + '</p>' + (tries ? '<div class="try">' + tries + '</div>' : '') + '</div>' +
    '<div><h5>Data in</h5><ul>' + li(n.inn) + '</ul><h5>Data out</h5><ul>' + li(n.out) + '</ul></div>' +
    '<div>' + (n.calc ? '<h5>Hard calculations</h5><ul class="c-calc">' + li(n.calc) + '</ul>' : '') + (n.agent ? '<h5>What the agent does</h5><ul class="c-agent">' + li(n.agent) + '</ul>' : '') + '<h5>Impact</h5><div class="impactline">' + n.impact + '</div></div>';
  $$('.try button', d).forEach(function (b) { b.addEventListener('click', function () { jump(b.dataset.t, b.dataset.id); }); });
}
function jump(t, id) {
  if (t === 'calc') { selectCalc(id); document.getElementById('calc').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); }
  else if (t === 'agent') { selectAgent(id); document.getElementById('agents').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); }
  else document.getElementById('host').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
}

function startScn(id) {
  stopScn(true);
  mapState.scn = id; mapState.step = 0;
  $$('#scn button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.s === id ? 'true' : 'false'); });
  $('#ia-cap').hidden = false; showStep(); playScn();
}
function showStep() {
  var s = SCEN_BY(mapState.scn), st = s.steps[mapState.step];
  $('#cap-n').textContent = mapState.step + 1; $('#cap-t').textContent = st.c;
  var im = $('#cap-i'); im.textContent = st.i; im.style.display = st.i ? '' : 'none';
  refreshMap();
}
function playScn() {
  mapState.playing = true; $('#cap-play').textContent = '❚❚'; $('#cap-play').setAttribute('aria-label', 'Pause');
  clearInterval(mapState.timer);
  mapState.timer = setInterval(function () {
    var s = SCEN_BY(mapState.scn);
    if (mapState.step >= s.steps.length - 1) { pauseScn(); return; }
    mapState.step++; showStep();
  }, 3200);
}
function pauseScn() { mapState.playing = false; clearInterval(mapState.timer); $('#cap-play').textContent = '▶'; $('#cap-play').setAttribute('aria-label', 'Play'); }
function stepScn(d) { var s = SCEN_BY(mapState.scn); mapState.step = Math.max(0, Math.min(s.steps.length - 1, mapState.step + d)); showStep(); }
function stopScn(keepCap) {
  pauseScn(); mapState.scn = null; $$('#scn button').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
  if (!keepCap) $('#ia-cap').hidden = true; refreshMap();
}
buildMap();
(function () { var t; var go = function () { clearTimeout(t); t = setTimeout(drawEdges, 80); }; window.addEventListener('resize', go); window.addEventListener('load', drawEdges);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawEdges); drawEdges(); })();

/* =========================================================
   3. CALC LAB
   ========================================================= */
var calcInit = {};
function selectCalc(id) {
  $$('#ctabs button').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.calc === id ? 'true' : 'false'); });
  $$('.cpanel').forEach(function (p) { p.classList.toggle('on', p.id === 'p-' + id); });
  if (calcInit[id]) calcInit[id]();
}
$$('#ctabs button').forEach(function (b) { b.addEventListener('click', function () { selectCalc(b.dataset.calc); }); });

/* --- waterfall --- */
(function () {
  var wf = Waterfall($('#wf-viz'), { h: 270, aria: 'Price waterfall from list price to margin' });
  var v = sliders($('#wf-ctrl'), [
    { id: 'list', label: 'List price per unit', min: 6, max: 16, step: 0.25, val: 11, fmt: function (x) { return eur(x, 2); } },
    { id: 'qty', label: 'Quantity', min: 50, max: 1500, step: 50, val: 400, fmt: function (x) { return nf(x); } },
    { id: 'd1', label: 'Discount 1 (customer agreement)', min: 0, max: 30, step: 1, val: 10, fmt: function (x) { return x + '%'; } },
    { id: 'd2', label: 'Discount 2 (rep, on top)', min: 0, max: 30, step: 1, val: 10, fmt: function (x) { return x + '%'; } },
    { id: 'reb', label: 'Year-end rebate', min: 0, max: 8, step: 0.5, val: 2, fmt: function (x) { return x + '%'; } },
    { id: 'cost', label: 'Cost per unit (snapshot from ERP)', min: 4, max: 9, step: 0.01, val: 6.47, fmt: function (x) { return eur(x, 2); } },
    { id: 'floor', label: 'Margin floor for this segment', min: 15, max: 45, step: 1, val: 30, fmt: function (x) { return x + '%'; } }
  ], render);
  function render() {
    var inv = v.list * (1 - v.d1 / 100) * (1 - v.d2 / 100), pocket = inv * (1 - v.reb / 100);
    var m = (inv - v.cost) / inv * 100, pm = (pocket - v.cost) / pocket * 100, gap = m - v.floor;
    var minP = v.cost / (1 - v.floor / 100), maxDisc = (1 - minP / v.list) * 100;
    var u = function (x) { return eur(x, 2); };
    wf.update([
      { label: 'List', value: v.list, total: true, text: u(v.list) },
      { label: 'Discount 1', value: -v.list * v.d1 / 100, text: '−' + u(v.list * v.d1 / 100) },
      { label: 'Discount 2', value: -v.list * (1 - v.d1 / 100) * v.d2 / 100, text: '−' + u(v.list * (1 - v.d1 / 100) * v.d2 / 100) },
      { label: 'Invoice price', value: inv, total: true, text: u(inv) },
      { label: 'Rebate', value: -inv * v.reb / 100, text: '−' + u(inv * v.reb / 100) },
      { label: 'Pocket price', value: pocket, total: true, text: u(pocket) },
      { label: 'Cost', value: -v.cost, text: '−' + u(v.cost) },
      { label: 'Pocket margin', value: pocket - v.cost, total: true, end: true, text: u(pocket - v.cost) }
    ], null);
    var ok = gap >= 0;
    var vd = $('#wf-verdict'); vd.className = 'verdict ' + (ok ? 'ok' : 'bad');
    vd.innerHTML = '<span class="big">' + pct(m) + '</span><span>' + (ok ? 'Inside the corridor. No approval needed, the quote can go out today.' : '<b>' + nf(Math.abs(gap), 2) + ' points below the floor.</b> Approval needed on the full quote, with a reason.') + '</span>';
    $('#wf-kv').innerHTML = '<div><small>Quote value</small><b>' + eur(inv * v.qty) + '</b></div><div><small>Margin on invoice</small><b>' + eur((inv - v.cost) * v.qty) + '</b></div><div><small>After rebate</small><b>' + pct(pm) + '</b></div><div><small>Max total discount</small><b>' + pct(maxDisc) + '</b></div>';
    $('#wf-trace').innerHTML = '<b>Why this verdict.</b> Floor of ' + v.floor + '% comes from segment “Laundry · Tier B”, inherited from the Belgium level, last changed 12 March. Invoice price = ' + u(v.list) + ' × (1 − ' + v.d1 + '%) × (1 − ' + v.d2 + '%) = ' + u(inv) + '. Lowest allowed price at this cost: ' + u(minP) + '. Cost is a snapshot from the ERP, read and never edited by Peazy. Rebates are shown, because they are often forgotten.';
  }
  calcInit.wf = render; render();
})();

/* --- PVM --- */
(function () {
  var wf = Waterfall($('#pvm-viz'), { truncate: true, h: 290, aria: 'Margin bridge between two periods' });
  var P = [{ n: 'Premium', q: 50000, p: 20, c: 12 }, { n: 'Standard', q: 100000, p: 10, c: 7 }, { n: 'Economy', q: 75000, p: 6, c: 5 }];
  var v = sliders($('#pvm-ctrl'), [
    { id: 'price', label: 'Average price change', min: -5, max: 10, step: 0.5, val: 2, fmt: function (x) { return (x > 0 ? '+' : '') + x + '%'; } },
    { id: 'cost', label: 'Average cost change', min: -5, max: 12, step: 0.5, val: 4, fmt: function (x) { return (x > 0 ? '+' : '') + x + '%'; } },
    { id: 'vol', label: 'Volume change, like for like', min: -15, max: 20, step: 1, val: 3, fmt: function (x) { return (x > 0 ? '+' : '') + x + '%'; } },
    { id: 'mix', label: 'Mix shift from Premium to Economy', min: 0, max: 40, step: 1, val: 10, fmt: function (x) { return x + '%'; } },
    { id: 'out', label: 'Customers lost (units of Standard)', min: 0, max: 40000, step: 2500, val: 12500, fmt: function (x) { return nf(x); } },
    { id: 'inn', label: 'New customers (units of Premium)', min: 0, max: 30000, step: 1000, val: 9000, fmt: function (x) { return nf(x); } }
  ], render);
  function render() {
    var f = 1 + v.vol / 100, pf = 1 + v.price / 100, cf = 1 + v.cost / 100;
    var q0 = P.map(function (x) { return x.q; }), q1 = P.map(function (x) { return x.q * f; });
    var sh = q1[0] * v.mix / 100; q1[0] -= sh; q1[2] += sh;
    var m0 = P.map(function (x) { return x.p - x.c; });
    var Q0 = q0.reduce(function (a, b) { return a + b; }, 0), Q1 = q1.reduce(function (a, b) { return a + b; }, 0);
    var gm0lfl = 0, i; for (i = 0; i < 3; i++) gm0lfl += q0[i] * m0[i];
    var outM = v.out * m0[1], inM = v.inn * (P[0].p * pf - P[0].c * cf);
    var gmStart = gm0lfl + outM; /* total period 0 includes the customers that leave */
    var avg0 = gm0lfl / Q0, vol = (Q1 - Q0) * avg0, sumq1m0 = 0, price = 0, cost = 0;
    for (i = 0; i < 3; i++) { sumq1m0 += q1[i] * m0[i]; price += q1[i] * P[i].p * (pf - 1); cost -= q1[i] * P[i].c * (cf - 1); }
    var mix = sumq1m0 - Q1 * avg0;
    var gm1lfl = gm0lfl + vol + mix + price + cost, gmEnd = gm1lfl + inM;
    var chk = gmStart - outM + vol + mix + price + cost + inM;
    wf.update([
      { label: 'Margin P0', value: gmStart, total: true, text: keur(gmStart) },
      { label: 'Lost customers', value: -outM, text: keur(-outM) },
      { label: 'Volume', value: vol, text: keur(vol) },
      { label: 'Mix', value: mix, text: keur(mix) },
      { label: 'Price', value: price, text: keur(price) },
      { label: 'Cost', value: cost, text: keur(cost) },
      { label: 'New customers', value: inM, text: keur(inM) },
      { label: 'Margin P1', value: gmEnd, total: true, end: true, text: keur(gmEnd) }
    ]);
    var pass = cost < 0 ? price / -cost * 100 : 100;
    var drivers = [['volume', vol], ['mix', mix], ['price', price], ['cost', cost]].sort(function (a, b) { return Math.abs(b[1]) - Math.abs(a[1]); });
    $('#pvm-kv').innerHTML = '<div><small>Margin change</small><b>' + keur(gmEnd - gmStart) + '</b></div><div><small>Cost pass-through</small><b>' + pct(pass, 0) + '</b></div><div><small>Margin rate P0 → P1</small><b>' + pct(gmStart / revenue0() * 100, 1) + ' → ' + pct(gmEnd / revenue1() * 100, 1) + '</b></div><div><small>Bridge check</small><b>' + (Math.abs(chk - gmEnd) < 0.01 ? 'adds up ✓' : 'error') + '</b></div>';
    function revenue0() { var r = 0; for (var j = 0; j < 3; j++) r += q0[j] * P[j].p; return r + v.out * P[1].p; }
    function revenue1() { var r = 0; for (var j = 0; j < 3; j++) r += q1[j] * P[j].p * pf; return r + v.inn * P[0].p * pf; }
    $('#pvm-trace').innerHTML = '<b>Reading the bridge.</b> The biggest driver is <b>' + drivers[0][0] + '</b> (' + keur(drivers[0][1]) + '). ' + (cost < 0 ? 'Cost rose ' + v.cost + '% and price only ' + v.price + '%: ' + pct(pass, 0) + ' of the cost increase was passed on. ' : '') + 'Lost and new customers are shown separately, so the price, volume, mix and cost effects compare like with like. Mix is the effect of selling more of low-margin products, even when every price holds.';
  }
  calcInit.pvm = render; render();
})();

/* --- indexation --- */
(function () {
  var C = [
    { n: 'Laundry Group North', w: 60, thr: 2, cap: 5, price: 9.20, vol: 48000, auto: true },
    { n: 'Hotel Chain West', w: 40, thr: 3, cap: 4, price: 11.40, vol: 22000, auto: true },
    { n: 'Food Plant Delta', w: 70, thr: 2, cap: 6, price: 7.85, vol: 61000, auto: false },
    { n: 'Hospital Network East', w: 50, thr: 1, cap: 3, price: 13.10, vol: 15000, auto: false },
    { n: 'Spot customer (no clause)', w: 0, thr: 0, cap: 0, price: 10.00, vol: 9000, auto: false }
  ];
  var v = sliders($('#idx-ctrl'), [{ id: 'ix', label: 'Index movement since last review', min: -8, max: 12, step: 0.1, val: 3.1, fmt: function (x) { return (x > 0 ? '+' : '') + nf(x, 1) + '%'; } }], function () { done = false; render(); });
  var done = false, evalRow = -1, applied = {};
  function calc(c) {
    if (!c.w) return { clause: false };
    var eff = c.w / 100 * v.ix, trig = Math.abs(v.ix) >= c.thr, applyPct = trig ? Math.max(-c.cap, Math.min(c.cap, eff)) : 0;
    return { clause: true, eff: eff, trig: trig, applyPct: applyPct, np: c.price * (1 + applyPct / 100), delta: c.price * applyPct / 100 * c.vol };
  }
  function render() {
    var tb = '<tr><th>Customer</th><th class="r">Indexed share</th><th class="r">Trigger</th><th class="r">Cap</th><th class="r">Price</th><th class="r">New price</th><th>Status</th><th>Auto-apply</th></tr>', total = 0, nt = 0;
    C.forEach(function (c, i) {
      var r = calc(c), st = '<span class="k road">Waiting</span>', np = '', ev = (i === evalRow);
      if (!r.clause) { st = '<span class="k human">No clause: amendment workflow</span>'; }
      else if (done || i < evalRow) {
        if (!r.trig) st = '<span class="k data">Below trigger</span>';
        else { nt++; var ap = c.auto || applied[i]; st = ap ? '<span class="k live">Applied · v' + (i + 2) + '</span>' : '<span class="k calc">Proposed</span> <button type="button" class="mini" data-ap="' + i + '">Approve</button>'; if (ap) total += r.delta; }
        np = eur(r.np, 2) + ' <small style="color:var(--soft)">(' + (r.applyPct >= 0 ? '+' : '') + nf(r.applyPct, 2) + '%)</small>';
      }
      tb += '<tr' + (ev ? ' class="ev"' : '') + '><td><b>' + c.n + '</b></td><td class="r">' + (c.w ? c.w + '%' : '–') + '</td><td class="r">' + (c.w ? '±' + c.thr + '%' : '–') + '</td><td class="r">' + (c.w ? c.cap + '%' : '–') + '</td><td class="r">' + eur(c.price, 2) + '</td><td class="r">' + np + '</td><td>' + st + '</td><td>' + (c.w ? '<label class="sw"><input type="checkbox" data-au="' + i + '"' + (c.auto ? ' checked' : '') + ' aria-label="Auto-apply for ' + c.n + '"><i></i></label>' : '') + '</td></tr>';
    });
    $('#idx-tbl').innerHTML = tb;
    $$('#idx-tbl [data-au]').forEach(function (x) { x.addEventListener('change', function () { C[+x.dataset.au].auto = x.checked; render(); }); });
    $$('#idx-tbl [data-ap]').forEach(function (x) { x.addEventListener('click', function () { applied[+x.dataset.ap] = true; render(); }); });
    $('#idx-kv').innerHTML = '<div><small>Contracts triggered</small><b>' + (done ? nt : '–') + ' of ' + C.filter(function (c) { return c.w; }).length + '</b></div><div><small>Applied, annual effect</small><b>' + (done ? eur(total) : '–') + '</b></div><div><small>Index</small><b>' + (v.ix > 0 ? '+' : '') + nf(v.ix, 1) + '%</b></div>';
    $('#idx-trace').innerHTML = '<b>How a clause works.</b> New price = old price × (1 + indexed share × index movement), only if the movement passes the trigger, and never beyond the cap. A new price list version is always created. Contracts set to auto-apply go live and are logged. The others wait as proposals, with the maths attached. Contracts without a clause go to the amendment workflow.';
  }
  $('#idx-run').addEventListener('click', async function () {
    done = false; applied = {};
    for (var i = 0; i < C.length; i++) { evalRow = i; render(); await wait(420); }
    evalRow = C.length; done = true; render();
  });
  calcInit.idx = render; render();
})();

/* --- rules --- */
(function () {
  /* value ladder: each step is indexed to the reference product and justified by what it adds */
  /* steps come from what each segment values and pays for, compared with its next-best alternative */
  var SEGS = {
    inst: { l: 'Installers', alt: 'Next-best alternative: a generic board at about the Standard price.', steps: [['Standard', 100, 'The reference product'], ['Plus', 115, '30% longer lifetime'], ['Premium', 124, 'Moisture resistant'], ['Fire-safe', 132, 'Fire class A2 certified']] },
    proj: { l: 'Industrial projects', alt: 'Next-best alternative: a certified competitor panel, about 10% above Standard.', steps: [['Standard', 100, 'The reference product'], ['Plus', 106, '30% longer lifetime'], ['Premium', 118, 'Moisture resistant'], ['Fire-safe', 150, 'Fire class A2 certified']] }
  };
  var vseg = 'inst', STEPS = SEGS[vseg].steps;
  var GAP = 5;
  var vl = sliders($('#vl-ctrl'), [
    { id: 'base', label: 'Base price, Standard', min: 6, max: 16, step: 0.25, val: 10, fmt: function (x) { return eur(x, 2); } },
    { id: 'disc', label: 'Discount a rep gives on Premium', min: 0, max: 25, step: 1, val: 2, fmt: function (x) { return x + '%'; } }
  ], renderVL);
  var segRow = el('div', 'seg-row', '<span class="seg-l">Segment</span>' + Object.keys(SEGS).map(function (k) { return '<button type="button" class="chip' + (k === vseg ? ' on' : '') + '" data-vseg="' + k + '">' + SEGS[k].l + '</button>'; }).join(''));
  $('#vl-ctrl').insertBefore(segRow, $('#vl-ctrl').firstChild);
  $$('[data-vseg]', segRow).forEach(function (b) { b.addEventListener('click', function () { vseg = b.dataset.vseg; STEPS = SEGS[vseg].steps; $$('[data-vseg]', segRow).forEach(function (x) { x.classList.toggle('on', x === b); }); renderVL(); }); });
  function renderVL() {
    var list = STEPS.map(function (r) { return vl.base * r[1] / 100; });
    var net = list.slice(); net[2] = list[2] * (1 - vl.disc / 100);
    var above = (net[2] / list[1] - 1) * 100, breaks = above < GAP;
    var W = 360, H = 210, top = 34, base = H - 34, bw = 62, gap = (W - 20 - bw * 4) / 3, max = list[3] * 1.06;
    var yv = function (v) { return base - v / max * (base - top); };
    var svgp = '';
    STEPS.forEach(function (r, i) {
      var x = 10 + i * (bw + gap), yl = yv(list[i]), yn = yv(net[i]), bad = i === 2 && breaks, cut = i === 2 && vl.disc > 0;
      var col = bad ? '#FF6B8A' : i === 0 ? '#8B7CF6' : '#F6D140';
      if (cut) svgp += '<rect x="' + x + '" y="' + yl.toFixed(1) + '" width="' + bw + '" height="' + (base - yl).toFixed(1) + '" rx="8" fill="none" stroke="' + col + '" stroke-opacity=".55" stroke-dasharray="4 4"/>';
      svgp += '<rect x="' + x + '" y="' + yn.toFixed(1) + '" width="' + bw + '" height="' + (base - yn).toFixed(1) + '" rx="8" fill="' + col + '" fill-opacity="' + (bad ? .35 : .22) + '" stroke="' + col + '" stroke-width="2"/>';
      svgp += '<text class="lv" x="' + (x + bw / 2) + '" y="' + (Math.min(yl, yn) - 9).toFixed(1) + '" text-anchor="middle">' + eur(net[i], 2) + '</text>';
      svgp += '<text class="lx" x="' + (x + bw / 2) + '" y="' + (yn + 20).toFixed(1) + '" text-anchor="middle">' + r[1] + '</text>';
      svgp += '<text class="ln" x="' + (x + bw / 2) + '" y="' + (base + 20) + '" text-anchor="middle">' + r[0] + '</text>';
    });
    $('#vl-viz').innerHTML = '<svg class="ladder" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Value ladder with four products">' +
      '<line x1="4" x2="' + (W - 4) + '" y1="' + base + '" y2="' + base + '" stroke="rgba(255,255,255,.25)"/>' + svgp + '</svg>' +
      '<p class="vl-alt">' + SEGS[vseg].alt + ' Each step is what this segment pays extra for that feature.</p>' +
      '<table class="ct" style="margin-top:10px"><tr><th>Step</th><th>What it adds</th><th class="r">Index</th><th class="r">Price</th></tr>' +
      STEPS.map(function (r, i) { return '<tr' + (i === 2 && vl.disc ? ' class="ev"' : '') + '><td><b>' + r[0] + '</b></td><td>' + r[2] + '</td><td class="r">' + r[1] + '</td><td class="r"><b>' + eur(net[i], 2) + '</b>' + (i === 2 && vl.disc ? '<small style="display:block;color:var(--mu)">list ' + eur(list[i], 2) + '</small>' : '') + '</td></tr>'; }).join('') + '</table>' +
      '<div class="verdict ' + (breaks ? 'bad' : 'ok') + '" style="margin-top:12px"><span class="big">' + (breaks ? 'Breaks' : 'Holds') + '</span><span>' +
      (breaks ? 'Premium would sell at ' + eur(net[2], 2) + (above < 0 ? ', below Plus at ' + eur(list[1], 2) + '.' : ', only ' + nf(above, 1) + '% above Plus.') + ' The ladder needs at least ' + GAP + '% per step, so this goes to approval with the reason.'
              : 'Every step stays at least ' + GAP + '% above the one below. Change the base and all four prices move together.') + '</span></div>';
  }
  var sc = sliders($('#sc-ctrl'), [{ id: 'ov', label: 'Order value (net)', min: 200, max: 3000, step: 50, val: 800, fmt: function (x) { return eur(x); } }], renderSC);
  var seg = el('div', 'tg', '<span style="font-size:14px;font-weight:600">Segment includes free transport<small style="display:block;font-weight:400;color:var(--muted);font-size:12.5px">An entitlement set by policy, not by the rep</small></span><label class="sw"><input type="checkbox" id="sc-ent" aria-label="Free transport entitlement"><i></i></label>');
  seg.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px';
  $('#sc-ctrl').appendChild(seg); $('#sc-ent').addEventListener('change', renderSC);
  function fee(o, ent) { return ent ? 0 : o < 1000 ? 100 : o < 1500 ? 50 : 0; }
  function renderSC() {
    var ent = $('#sc-ent').checked, f = fee(sc.ov, ent), W = 320, H = 150, x = function (o) { return 34 + (o - 200) / 2800 * (W - 44); }, y = function (a) { return 18 + (100 - a) / 100 * (H - 56); };
    var pts = [[200, 100], [1000, 100], [1000, 50], [1500, 50], [1500, 0], [3000, 0]];
    var line = ent ? 'M' + x(200) + ' ' + y(0) + ' L' + x(3000) + ' ' + y(0) : 'M' + pts.map(function (p) { return x(p[0]) + ' ' + y(p[1]); }).join(' L');
    $('#sc-viz').innerHTML = '<svg class="stair" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Transport surcharge by order value"><line x1="34" x2="' + (W - 10) + '" y1="' + y(0) + '" y2="' + y(0) + '" stroke="rgba(255,255,255,.25)" stroke-width="1.5"/><path d="' + line + '" fill="none" stroke="#F6D140" stroke-width="3" stroke-linejoin="round"/><line x1="' + x(sc.ov) + '" x2="' + x(sc.ov) + '" y1="14" y2="' + y(0) + '" stroke="#8B7CF6" stroke-dasharray="4 4"/><circle cx="' + x(sc.ov) + '" cy="' + y(f) + '" r="7" fill="#F6D140" stroke="#fff" stroke-width="2.5"/><text x="34" y="' + (H - 14) + '">€200</text><text x="' + (W - 10) + '" y="' + (H - 14) + '" text-anchor="end">€3,000</text><text x="30" y="' + (y(100) + 4) + '" text-anchor="end">€100</text><text x="30" y="' + (y(50) + 4) + '" text-anchor="end">€50</text></svg><div class="verdict ' + (f ? 'bad' : 'ok') + '" style="margin-top:8px"><span class="big">' + (f ? eur(f) : 'Free') + '</span><span>' + (ent ? 'Included by segment entitlement.' : f ? 'Surcharge for an order of ' + eur(sc.ov) + '. Under €1,000: €100. €1,000 to €1,500: €50.' : 'Above €1,500: transport is free.') + '</span></div>';
  }
  calcInit.ladder = renderVL; calcInit.rules = renderSC; renderVL(); renderSC();
})();

/* =========================================================
   4. AGENTS
   ========================================================= */
var AG = [
  { id: 'onboard', short: 'Messy file in, proposed mapping out.', n: 'Onboarding reconciliation', ph: 'Phase 1', pitch: 'Reads a messy price list and proposes a mapping into your price hierarchy. A person confirms before it is live.',
    inbox: ['price_list_FINAL_v7_new.xlsx', '1,284 rows · 9 columns · 3 sheets', 'files'],
    steps: [
      { k: 'data', t: 'Read the file', d: 'Parsed 1,284 rows across 3 sheets. Read-only, nothing written.', log: 'Read price_list_FINAL_v7_new.xlsx' },
      { k: 'ai', t: 'Infer the structure', d: 'Header “Gr.” looks like thickness, “Verp.” like packaging quantity, “Kl.” like customer class. Confidence shown per column.', log: 'Proposed column meaning', why: 'column values and neighbours match thickness, pack size and tier patterns' },
      { k: 'ai', t: 'Propose the hierarchy mapping', d: 'Master → country → segment → customer. 1,191 rows matched with high confidence, 93 ambiguous and left for you.', log: 'Proposed mapping for 1,191 rows' },
      { k: 'det', t: 'Validate against ERP products', d: '1,167 exact matches. 24 duplicates and 3 unknown SKUs flagged. Plain matching, no model involved.', log: 'Validated against ERP product master' },
      { k: 'human', t: 'Waiting for you', d: 'Nothing is live until you confirm.', gate: true }],
    gate: { yes: 'Confirm mapping', no: 'Send back for edits', ok: 'Mapping confirmed. 1,191 prices loaded as version 1, valid from today. 93 rows wait for your review.', ko: 'Returned for edits. Nothing was written to the price master.' },
    prov: '<b>Because:</b> column patterns in your own file, 1,167 SKU matches in your ERP, and your existing customer tiers. The agent proposes, you decide.', impact: 'Data reconciliation is the hardest part of onboarding. This is what keeps “live in weeks, not months” realistic.' },
  { id: 'contract', short: 'PDF in, structured clause out.', n: 'Contract clause extraction', ph: 'Phase 2', pitch: 'Turns a contract PDF into a structured indexation clause and checks it against your pricing playbook before signature.',
    inbox: ['Supply_agreement_2026.pdf', '14 pages · scanned, 2 languages', 'files'],
    steps: [
      { k: 'data', t: 'Read the PDF', d: 'Text recognised across 14 pages. The document itself stays in your contract system. Peazy keeps a reference link.', log: 'Read contract PDF' },
      { k: 'ai', t: 'Extract the indexation clause', d: '<code>60%</code> of the price follows the raw material index, reviewed <code>quarterly</code>, trigger <code>±2%</code>, cap <code>+5%</code>. Source: page 9, clause 7.2.', log: 'Extracted clause 7.2', why: 'wording on page 9, clause 7.2' },
      { k: 'det', t: 'Structure it as data', d: 'Saved as a clause record: formula, index, cadence, trigger, cap, linked to the source page.', log: 'Structured clause record' },
      { k: 'ai', t: 'Check against your playbook', d: 'Flag: cadence is looser than your standard terms (monthly). Everything else matches.', log: 'Playbook check: 1 deviation', why: 'your standard terms require monthly review' },
      { k: 'human', t: 'Waiting for the pricing lead', d: 'The clause is not live until a person confirms it.', gate: true }],
    gate: { yes: 'Confirm clause', no: 'Reject and amend', ok: 'Clause confirmed and live. The index is now watched against this contract. Deviation noted for the negotiation.', ko: 'Rejected. An amendment is prepared with your standard cadence.' },
    prov: '<b>Because:</b> page 9, clause 7.2 of the contract, and your own standard terms. Each field links back to its source.', impact: 'Clauses become trackable data, so margin leakage is caught before it happens, not six months later in a spreadsheet.' },
  { id: 'index', short: 'Index moves, prices follow.', n: 'Indexation trigger', ph: 'Phase 2', pitch: 'An index moves. The engine evaluates every clause, prepares new price list versions and applies or proposes them per contract.',
    inbox: ['Raw material index +3.4%', 'Quarterly review · 214 contracts with a clause', 'mkt'],
    steps: [
      { k: 'data', t: 'Index value arrives', d: 'Market data provider delivers +3.4%, recorded with its time of arrival.', log: 'Index +3.4% received' },
      { k: 'det', t: 'Evaluate every clause', d: '214 clauses checked. 138 pass their trigger. 41 are capped. Hard calculation.', log: 'Evaluated 214 clauses' },
      { k: 'det', t: 'Calculate the new prices', d: 'Annual effect of all 138 changes: +€412k. Each price carries its formula.', log: 'Prepared 138 price list versions', why: 'formula and cap per clause' },
      { k: 'data', t: 'Write new versions', d: 'New versions are valid from 1 January. Old versions stay. Nothing is overwritten.', log: 'Wrote versions, bitemporal' },
      { k: 'human', t: 'Waiting for approval', d: '138 proposals prepared.', gate: true }],
    auto: { note: '111 contracts are set to auto-apply: applied and logged. 27 proposals still wait for a person.', yes: 'Approve the 27 remaining', ok: 'All 138 are live. 111 applied automatically inside their guardrails, 27 approved by you. Everything logged.', pending: 27 },
    gate: { yes: 'Approve all 138', no: 'Hold all', ok: '138 new price list versions approved and pushed to the ERP.', ko: 'Held. The versions stay prepared and nothing reaches customers.' },
    prov: '<b>Because:</b> each clause\'s own formula, trigger and cap, plus the index value that arrived at 08:02.', impact: 'About 1 pt of price: costs passed on in time, every time.' },
  { id: 'approval', short: 'Breach in, plain-language briefing out.', n: 'Approval briefing', ph: 'Phase 1', pitch: 'A quote breaches the margin floor. The approver sees why it was requested, what history says and what to do, in plain language.',
    inbox: ['Quote Q-2041', '400 × foam cleaner 20 L · Hotel Chain West', 'quote'],
    steps: [
      { k: 'det', t: 'Check the guardrails', d: 'Margin 27.4% against a 30% floor. 2.6 points under. Approval is required for the whole quote.', log: 'Breach detected: floor −2.6 pts' },
      { k: 'data', t: 'Pull quote history', d: 'Last 5 quotes to this customer: 9 to 12% total discount. This request: 19%.', log: 'Read quote history' },
      { k: 'data', t: 'Read the deal context from CRM', d: 'Renewal in 3 weeks. A competitor quote is in play. Open pipeline €120k.', log: 'Read CRM deal context' },
      { k: 'ai', t: 'Write the briefing', d: '“The rep asks for 19%, well above this customer\'s 9 to 12% history. A competitor is present, which supports some flexibility. Similar customers sit at 12 to 14%. Suggest approve at 14%, or counter at 15.9%, the cost-based floor.”', log: 'Briefing written', why: '5 past quotes, CRM renewal and competitor, 3 comparable customers' },
      { k: 'human', t: 'Waiting for the sales manager', d: 'Approve, counter or reject, with a reason.', gate: true }],
    auto: { note: 'Safe-band auto-approval is on, but this request is 2.6 pts outside the band, so it still goes to a person. Only confident, in-band requests skip the queue.', yes: 'Approve at 14%', ok: 'Approved at 14% total discount. Reason logged. Quote can go to the customer.' },
    gate: { yes: 'Approve at 14%', no: 'Reject, keep list', ok: 'Approved at 14% total discount, 1.1 points above the floor margin. Reason logged and used to refine future guidance.', ko: 'Rejected with reason “deal does not justify margin below floor”. The rep is told why. The reason becomes a learning signal.' },
    prov: '<b>Because:</b> 5 past quotes to this customer, the CRM renewal date and competitor flag, and 3 comparable customers at 12 to 14%.', impact: 'Approvals by exception, decided in context. Discounts stay under control, deal after deal.' },
  { id: 'signal', short: 'Runs nightly, flags who to call.', n: 'Signal watcher', ph: 'Insights', pitch: 'Runs on its own, every night. Learns each customer\'s normal pattern and tells account managers who to call, before the quarter is lost.',
    inbox: ['Nightly run', '2,318 customers · 14 months of invoice lines', 'inv'],
    steps: [
      { k: 'data', t: 'Ingest yesterday\'s invoice lines', d: '4,906 new lines. Joined with CRM account attributes.', log: 'Ingested invoice lines' },
      { k: 'det', t: 'Compare each customer with their own normal', d: 'Order rhythm, product mix, discount trend, price against peers. Plain statistics.', log: 'Compared 2,318 customers' },
      { k: 'det', t: 'Find breaks in the pattern', d: '11 customers moved: 4 overdue orders, 3 mix shifts, 3 creeping discounts, 1 growing faster than peers.', log: '11 pattern breaks found' },
      { k: 'ai', t: 'Rank and explain', d: 'Hospital Network East: 26 days since last order, usually 11. €38k a quarter at stake. Suggested action: call, owner Sam.', log: 'Wrote ranked list with reasons', why: 'own history of 11-day rhythm, peers unchanged' },
      { k: 'human', t: 'Waiting for account managers', d: 'Weekly list ready. Nothing is sent to customers.', gate: true }],
    gate: { yes: 'Create the call tasks', no: 'Dismiss', ok: '11 actions assigned to account managers, ranked by what is at stake. Nobody was contacted automatically.', ko: 'Dismissed. The reason helps tune what counts as a signal.' },
    prov: '<b>Because:</b> the customer\'s own last 14 months, and 23 peers in the same cluster who did not change.', impact: 'Know which customer to call before the quarter is lost. Part of 2 to 5 pt of price with Quote.' },
  { id: 'voice', short: 'Talk in, draft quote out.', n: 'Voice quoting', ph: 'Phase 6', pitch: 'A rep debriefs a call by voice. Peazy drafts the quote within the guardrails. The rep reviews. Nothing is auto-sent.',
    inbox: ['Rep debrief, 38 seconds', '“Just left Hotel Chain West, they want 400 of the foam cleaner…”', 'voice'],
    steps: [
      { k: 'data', t: 'Speech to text', d: '“Just left Hotel Chain West. They want 400 of the 20 litre foam cleaner, they pushed for 10 and 10 off.”', log: 'Transcribed 38 s of audio' },
      { k: 'ai', t: 'Extract intent and entities', d: 'Customer: Hotel Chain West. Product: foam cleaner 20 L. Quantity: 400. Discounts: 10% + 10%.', log: 'Extracted quote intent', why: 'transcript, customer list, product master' },
      { k: 'det', t: 'Map to price data and guardrails', d: 'List price €11.00. Margin 27.4%, floor 30%. 2.6 points under, so escalation is required.', log: 'Mapped to price master, breach found' },
      { k: 'ai', t: 'Draft the quote and approval note', d: 'Draft prepared with the approval note attached. Suggested counter: 15.9% total.', log: 'Drafted quote Q-2042' },
      { k: 'human', t: 'Waiting for the rep', d: 'Draft prepared, not sent. The rep reviews and the approval path runs as usual.', gate: true }],
    gate: { yes: 'Review and send for approval', no: 'Discard draft', ok: 'Draft Q-2042 sent for approval. The voice agent followed the same path as a human quote.', ko: 'Draft discarded. Nothing left Peazy.' },
    prov: '<b>Because:</b> the transcript, your customer and product master, and the same guardrails every other quote uses.', impact: 'Removes the last typing step for reps on the road, without a black box.' }
];
var agState = { id: 'onboard', mode: 'prepare', token: 0 };
var AGK = { data: 'Data', det: 'Hard calc', ai: 'AI reasoning', human: 'Human' };
var AGACT = { data: 'System', det: 'Engine', ai: 'Agent', human: 'You' };

function buildAgents() {
  var list = $('#ag-list');
  AG.forEach(function (a) {
    var b = el('button', 'ag-item', '<small>' + a.ph + '</small><b>' + a.n + '</b><span>' + a.short + '</span>');
    b.type = 'button'; b.dataset.id = a.id; b.addEventListener('click', function () { selectAgent(a.id); }); list.appendChild(b);
  });
  $$('[data-auto]').forEach(function (b) { b.addEventListener('click', function () {
    agState.mode = b.dataset.auto; $$('[data-auto]').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
    $('#auto-note').textContent = agState.mode === 'auto' ? 'Auto-apply works only inside guardrails you configure, per contract or per band. Extraction and voice quoting always need a person.' : 'Default for every agent: prepare an action, log it, let someone with authority trigger it.';
    renderAgent();
  }); });
  renderAgent();
}
function selectAgent(id) { agState.id = id; renderAgent(); }
function logEv(actor, text, why) { var l = $('#ag-log'); if (l.firstChild && !l.firstChild.className && !l.firstChild.dataset.e) l.innerHTML = ''; var d = el('div', '', '<b>' + actor + '</b> ' + text + (why ? '<small>because ' + why + '</small>' : '')); d.dataset.e = 1; l.insertBefore(d, l.firstChild); }
function renderAgent() {
  var a = AG.filter(function (x) { return x.id === agState.id; })[0];
  agState.token++;
  $$('.ag-item').forEach(function (b) { b.classList.toggle('on', b.dataset.id === a.id); });
  $('#ag-log').innerHTML = '<div style="background:none;color:#9D93D4">Run the agent to see events appear here.</div>';
  var c = $('#ag-console');
  c.innerHTML = '<h3>' + a.n + '</h3><p class="pitch">' + a.pitch + '</p><div class="inbox"><span class="ic">' + icon(a.inbox[2] === 'files' ? 'search' : a.inbox[2] === 'mkt' ? 'trend' : a.inbox[2] === 'quote' ? 'send' : a.inbox[2] === 'inv' ? 'bars' : 'chat') + '</span><span><b>' + a.inbox[0] + '</b><small>' + a.inbox[1] + '</small></span></div><div class="steps" id="ag-steps"></div><div id="ag-end"></div><div class="btnrow"><button type="button" class="btn btn-lemon sm" id="ag-run">▶ Run agent</button></div>';
  $('#ag-run').addEventListener('click', function () { runAgent(a); });
}
async function runAgent(a) {
  var tok = ++agState.token, box = $('#ag-steps'), end = $('#ag-end'), btn = $('#ag-run');
  box.innerHTML = ''; end.innerHTML = ''; btn.disabled = true; btn.textContent = 'Running…'; $('#ag-log').innerHTML = '';
  var steps = a.steps.slice();
  if (agState.mode === 'auto' && a.auto) steps.splice(steps.length - 1, 0, { k: 'det', t: 'Autonomy: auto-apply inside guardrails', d: a.auto.note, log: 'Auto-apply rule evaluated' });
  for (var i = 0; i < steps.length; i++) {
    if (tok !== agState.token) return;
    var s = steps[i], row = el('div', 'stp d-' + s.k + ' run', '<span class="nb">' + (i + 1) + '</span><div><h6>' + s.t + ' <span class="k ' + s.k + '">' + AGK[s.k] + '</span></h6><p>' + s.d + '</p></div>');
    box.appendChild(row);
    if (s.gate) { row.classList.remove('run'); await gate(a, row, steps, tok); return; }
    await wait(s.k === 'ai' ? 1500 : 1000);
    if (tok !== agState.token) return;
    row.classList.remove('run'); $('.nb', row).textContent = '✓';
    logEv(AGACT[s.k], s.log, s.why);
  }
}
function gate(a, row, steps, tok) {
  return new Promise(function (resolve) {
    var g = a.gate, au = (agState.mode === 'auto' && a.auto) ? a.auto : null;
    var yes = au && au.yes ? au.yes : g.yes;
    var box = el('div', 'gate', '<button type="button" class="btn btn-lemon" data-y>' + yes + '</button><button type="button" class="btn btn-ghost" data-n>' + g.no + '</button>');
    $('div', row).appendChild(box);
    function fin(ok) {
      if (tok !== agState.token) return resolve();
      box.remove(); $('.nb', row).textContent = '✓';
      var msg = ok ? (au && au.ok ? au.ok : g.ok) : g.ko;
      $('#ag-end').innerHTML = '<div class="outcome ' + (ok ? 'ok' : 'no') + '">' + msg + '</div><div class="prov" style="margin-top:10px">' + a.prov + '</div><p class="ia-note" style="margin-top:10px"><b>Impact:</b> ' + a.impact + '</p>';
      logEv('You', ok ? 'approved: ' + yes.toLowerCase() : 'declined: ' + g.no.toLowerCase(), 'decision and reason are kept as a learning signal');
      var b = $('#ag-run'); b.disabled = false; b.textContent = '↺ Run again'; resolve();
    }
    $('[data-y]', box).addEventListener('click', function () { fin(true); });
    $('[data-n]', box).addEventListener('click', function () { fin(false); });
  });
}
buildAgents();


/* =========================================================
   KNOWLEDGE GRAPH: rendered in 3D by in-action-3d.js
   ========================================================= */
var kgRun = function (q) { if (window.PZ3D) window.PZ3D.kgRun(q); };

/* =========================================================
   5. HOST: CHAT
   ========================================================= */
var chat = { host: 'claude', mode: 'tiles', busy: false, last: null };
var GLYPH = {
  claude: '<svg class="gl" viewBox="0 0 24 24" aria-hidden="true"><g stroke="#C96442" stroke-width="2.6" stroke-linecap="round"><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4"/></g></svg>',
  gemini: '<svg class="gl" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="gg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4285F4"/><stop offset="1" stop-color="#9B72CB"/></linearGradient></defs><path d="M12 2c.6 5.6 4.4 9.4 10 10-5.6.6-9.4 4.4-10 10-.6-5.6-4.4-9.4-10-10 5.6-.6 9.4-4.4 10-10z" fill="url(#gg)"/></svg>'
};
var PROMPTS = [
  { id: 'quote', q: 'Quote 400 foam cleaner 20 L for Hotel Chain West, they want 10% plus 10% off' },
  { id: 'bleed', q: 'Where are we bleeding margin this quarter?' },
  { id: 'call', q: 'Which customers should I call this week?' },
  { id: 'peer', q: 'Is Hotel Chain West priced fairly against similar customers?' }
];
var UNDER = {
  quote: { r: ['Customer and segment from the price master', 'Cost snapshot from the ERP (read only)', 'Guardrails: floor 30%, inherited from Belgium'], c: ['Waterfall: list → invoice → pocket', 'Margin 27.4% against floor 30%'], a: ['Briefing: history, CRM deal context, 3 similar customers'], w: ['Draft quote Q-2041, version 1', 'Audit entry for every action'] },
  bleed: { r: ['Sales actuals for two quarters from the ERP', 'Account attributes from the CRM'], c: ['PVM bridge: volume, mix, price, cost', 'Lost and new customers lifted out first'], a: ['Plain-language explanation of the biggest driver'], w: ['Nothing. Read only.'] },
  call: { r: ['14 months of invoice lines', 'Customer clusters'], c: ['Each customer against their own rhythm', 'Value at stake per signal'], a: ['Ranking and the why', 'Suggested action and owner'], w: ['Call tasks, only if you ask'] },
  peer: { r: ['Prices for 23 customers in the same cluster', 'Win and loss history by discount band'], c: ['Peer corridor: 25th to 75th percentile', 'Position of this customer'], a: ['Explanation with the comparable deals'], w: ['Nothing. Read only.'] }
};
function say(role, html) { var m = el('div', 'msg ' + (role === 'u' ? 'u' : 'a'), html); $('#chat-log').appendChild(m); scrollLog(); return m; }
function scrollLog() { var l = $('#chat-log'); l.scrollTop = l.scrollHeight; }
function tool(msg, name, args, ms) {
  var t = el('span', 'toolchip', '<i></i><img src="' + MARK + '" alt="">' + name + '<span style="opacity:.6;font-weight:400">' + args + '</span>');
  msg.insertBefore(t, null); scrollLog();
  return wait(ms || 650).then(function () { t.classList.add('done'); });
}
async function typeText(msg, html) {
  var p = el('p', '', ''); msg.appendChild(p);
  var words = html.split(' ');
  for (var i = 0; i < words.length; i++) { p.innerHTML += (i ? ' ' : '') + words[i]; if (i % 3 === 0) { scrollLog(); await wait(35); } }
  scrollLog();
}
function tileShell(title, accent, chip) {
  var t = el('div', 'tile'); t.style.setProperty('--accent', accent);
  t.innerHTML = '<div class="tile-h"><img src="' + MARK + '" alt=""><b>' + title + '</b>' + (chip ? '<span class="chipx ' + chip[0] + '">' + chip[1] + '</span>' : '') + '</div><div class="tile-b"></div><div class="tile-f"></div>';
  return t;
}
function lightBrain(parts) {
  $$('.lobe').forEach(function (l) { l.classList.remove('on'); });
  parts.forEach(function (k, i) { setTimeout(function () { var l = $('.lobe[data-l=' + k + ']'); l && l.classList.add('on'); }, reduce ? 0 : 500 * (i + 1)); });
  $('#brain').classList.add('think'); setTimeout(function () { $('#brain').classList.remove('think'); }, reduce ? 0 : 500 * (parts.length + 2));
}
function setUnder(id) {
  var u = UNDER[id], h = '';
  [['Reads', u.r, 'db'], ['Calculates (hard maths)', u.c, 'trend'], ['Agent reasons', u.a, 'bolt'], ['Writes', u.w, 'lock']].forEach(function (g) {
    h += '<div class="u"><b>' + icon(g[2]).replace('class="icon"', 'class="icon" style="width:15px;height:15px"') + g[0] + '</b><ul>' + g[1].map(function (x, i) { return '<li style="animation-delay:' + (i * 120) + 'ms">' + x + '</li>'; }).join('') + '</ul></div>';
  });
  $('#under').innerHTML = h + '<p class="ia-note">The assistant never sets a price. It asks, and Peazy\'s deterministic engine answers.</p>';
}

/* tiles */
function quoteTile(msg) {
  var st = { d1: 10, d2: 10, sent: false }, list = 11, cost = 6.47, floor = 30, qty = 400;
  var t = tileShell('Quote Q-2041 · Hotel Chain West', '#F6D140'); var b = $('.tile-b', t), f = $('.tile-f', t);
  function calc() { var inv = list * (1 - st.d1 / 100) * (1 - st.d2 / 100), m = (inv - cost) / inv * 100; return { inv: inv, m: m, gap: m - floor }; }
  function render() {
    var c = calc(), ok = c.gap >= 0;
    $('.chipx', t) && $('.chipx', t).remove();
    $('.tile-h', t).insertAdjacentHTML('beforeend', '<span class="chipx ' + (ok ? 'ok' : 'warn') + '">' + (ok ? '✓ In range' : '▲ ' + nf(Math.abs(c.gap), 1) + ' pts below floor') + '</span>');
    b.innerHTML = '<div class="qrow"><span>400 × foam cleaner 20 L, list</span><b>' + eur(list, 2) + '</b></div>' +
      '<div class="qrow"><span>Discount 1</span><span class="stepper"><button data-a="d1-" aria-label="Less discount 1">−</button><b>' + st.d1 + '%</b><button data-a="d1+" aria-label="More discount 1">+</button></span></div>' +
      '<div class="qrow"><span>Discount 2</span><span class="stepper"><button data-a="d2-" aria-label="Less discount 2">−</button><b>' + st.d2 + '%</b><button data-a="d2+" aria-label="More discount 2">+</button></span></div>' +
      '<div class="qrow"><span>Invoice price per unit</span><b>' + eur(c.inv, 2) + '</b></div><div class="qrow"><span>Quote value</span><b>' + eur(c.inv * qty) + '</b></div>' +
      '<div class="qrow"><span>Margin (floor ' + floor + '%)</span><b style="color:' + (ok ? 'var(--teal)' : 'var(--red)') + '">' + pct(c.m) + '</b></div>' +
      '<div class="actions">' + (st.sent ? '' : ok ? '<button data-a="send">Send quote</button>' : '<button data-a="req">Request approval</button><button class="g" data-a="floor">Counter at floor price</button>') + '</div>';
    f.innerHTML = '<span>Prepared, not sent. Sales sees prices, not costs.</span><span>Illustrative data</span>';
    $$('[data-a]', b).forEach(function (x) { x.addEventListener('click', function () { act(x.dataset.a); }); });
  }
  function act(a) {
    if (a === 'd1-') st.d1 = Math.max(0, st.d1 - 1); if (a === 'd1+') st.d1 = Math.min(30, st.d1 + 1);
    if (a === 'd2-') st.d2 = Math.max(0, st.d2 - 1); if (a === 'd2+') st.d2 = Math.min(30, st.d2 + 1);
    if (a === 'floor') { st.d1 = 10; st.d2 = 5; while (calc().gap < 0 && st.d2 > 0) st.d2--; }
    if (a === 'req') { st.sent = true; render(); approvalTile(calc()); return; }
    if (a === 'send') { st.sent = true; render(); say('a', '<p>✓ Quote Q-2041 is sent. Inside the guardrails, so no approval was needed. It lands in your ERP once signed.</p>'); }
    else render();
  }
  render(); return t;
}
function approvalTile(c) {
  var m = say('a', ''); var p = el('p', '', 'Sent to <b>Sam, Sales Manager</b> as an exception. Here is what the approver sees:'); m.appendChild(p);
  var t = tileShell('Approval request · Q-2041', '#23194A', ['info', 'Approver view']); var b = $('.tile-b', t), f = $('.tile-f', t);
  var gap = Math.abs(c.gap);
  b.innerHTML = '<div class="qrow"><span>Requested total discount</span><b>19.0%</b></div><div class="qrow"><span>Margin against floor</span><b style="color:var(--red)">' + pct(c.m) + ' vs 30.0%</b></div><div class="qrow"><span>This customer\'s history</span><b>9 to 12%</b></div>' +
    '<div class="brief"><b>Briefing.</b> The rep asks for more than this customer usually gets. A competitor is in play and the renewal is in 3 weeks, which supports some flexibility. Similar customers sit at 12 to 14%. Suggest approve at 14%, or counter at 15.9%, the cost-based floor.</div>' +
    '<div class="actions"><button data-a="yes">Approve at 14%</button><button class="g" data-a="ctr">Counter at 15.9%</button><button class="g" data-a="no">Reject</button></div>';
  f.innerHTML = '<span><b>Because:</b> 5 past quotes, CRM deal context, 3 similar customers.</span><span>Reason is logged</span>';
  m.appendChild(t); scrollLog();
  $$('[data-a]', b).forEach(function (x) { x.addEventListener('click', function () {
    var a = x.dataset.a; $$('[data-a]', b).forEach(function (y) { y.disabled = true; });
    var txt = a === 'yes' ? 'Approved at 14% total discount. The rep is notified, the quote can go out. Decision and reason are in the audit log.' : a === 'ctr' ? 'Countered at 15.9%, exactly at the floor margin. The rep can send it right away.' : 'Rejected. The rep sees the reason and keeps the list price. The reason becomes a learning signal.';
    b.insertAdjacentHTML('beforeend', '<div class="outcome ' + (a === 'no' ? 'no' : 'ok') + '" style="margin-top:10px">' + txt + '</div>'); scrollLog();
  }); });
}
function bleedTile() {
  var t = tileShell('Margin bridge · Q3 to Q4', '#5444AC', ['info', 'Like for like']); var b = $('.tile-b', t), f = $('.tile-f', t);
  var host = el('div'); b.appendChild(host);
  var wf = Waterfall(host, { truncate: true, h: 230, aria: 'Margin bridge' });
  wf.update([{ label: 'Q3', value: 1240, total: true, text: '€1.24M' }, { label: 'Lost', value: -86, text: '−€86k' }, { label: 'Volume', value: 41, text: '+€41k' }, { label: 'Mix', value: -63, text: '−€63k' }, { label: 'Price', value: 74, text: '+€74k' }, { label: 'Cost', value: -168, text: '−€168k' }, { label: 'New', value: 52, text: '+€52k' }, { label: 'Q4', value: 1094, total: true, end: true, text: '€1.09M' }]);
  f.innerHTML = '<span><b>Because:</b> ERP sales actuals, two quarters, 2,318 customers.</span><span>Axis starts above zero. Illustrative data.</span>';
  return t;
}
function callTile(msg) {
  var t = tileShell('Who to call this week', '#7AA23C', ['lem', '4 of 11 shown']); var b = $('.tile-b', t), f = $('.tile-f', t);
  var rows = [['clock', 'Hospital Network East', 'Overdue: 26 days, usually every 11', '−€38k'], ['trend', 'Food Plant Delta', 'Discount creeping up deal after deal', '−€21k'], ['alert', 'Laundry Group North', 'Shifting to lower-margin products', '−€17k'], ['star', 'Hotel Chain West', 'Growing faster than peers, could buy more', '+€29k']];
  b.innerHTML = rows.map(function (r, i) { return '<div class="sig"><span class="ic">' + icon(r[0]) + '</span><span><b>' + r[1] + '</b><small>' + r[2] + '</small></span><em style="' + (r[3][0] === '+' ? 'color:var(--teal)' : '') + '">' + r[3] + '</em><span></span><span class="actions" style="margin:2px 0 0"><button data-i="' + i + '">Prepare call brief</button></span></div>'; }).join('');
  f.innerHTML = '<span>Ranked by what is at stake per quarter. Nobody is contacted automatically.</span><span>Illustrative data</span>';
  $$('[data-i]', b).forEach(function (x) { x.addEventListener('click', function () {
    var r = rows[+x.dataset.i]; x.disabled = true; x.textContent = 'Brief ready ✓';
    say('a', '<p><b>Call brief: ' + r[1] + '.</b> ' + r[2] + '. At stake: ' + r[3].replace('−', '') + ' a quarter. Open with their last order, ask about demand rather than price, and check their cluster: peers have not changed. Owner: you.</p>');
  }); });
  return t;
}
function peerTile() {
  var t = tileShell('Peer view · foam cleaner 20 L', '#23194A', ['ok', 'In the corridor']); var b = $('.tile-b', t), f = $('.tile-f', t);
  var W = 560, lo = 7, hi = 12, x = function (v) { return 20 + (v - lo) / (hi - lo) * (W - 40); }, dots = '', i, seed = 7;
  function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
  for (i = 0; i < 23; i++) { var v = 8.6 + (rnd() + rnd() + rnd() - 1.5) * 1.5; dots += '<circle cx="' + x(v).toFixed(1) + '" cy="' + (62 + (rnd() - .5) * 26).toFixed(1) + '" r="5" fill="#B9B2DA" stroke="#23194A" stroke-width="1.2" opacity=".85"/>'; }
  b.innerHTML = '<svg viewBox="0 0 ' + W + ' 120" class="wf" role="img" aria-label="Peer price spread"><rect x="' + x(8.9) + '" y="34" width="' + (x(10.2) - x(8.9)) + '" height="56" rx="8" fill="#EAF3DC" stroke="#7AA23C" stroke-width="1.5" style="transition:none"/><text x="' + ((x(8.9) + x(10.2)) / 2) + '" y="28" text-anchor="middle" class="lbl" style="font-weight:700;fill:#4A6B1F">peer corridor</text><line x1="20" x2="' + (W - 20) + '" y1="62" y2="62" class="ax"/>' + dots + '<circle cx="' + x(8.91) + '" cy="62" r="10" fill="#F6D140" stroke="#23194A" stroke-width="3"/><text x="' + x(8.91) + '" y="104" text-anchor="middle" class="val">Hotel Chain West €8.91</text><text x="20" y="116" class="lbl">€7</text><text x="' + (W - 20) + '" y="116" text-anchor="end" class="lbl">€12</text></svg>' +
    '<div class="brief">Hotel Chain West pays €8.91 at the low end of its 23 similar customers (€8.90 to €10.20). In the last year, 3 comparable deals at 12% discount were won. A tougher counter is possible without much risk.</div>';
  f.innerHTML = '<span><b>Because:</b> 23 customers in the same behavioural cluster, and win history by discount band.</span><span>Illustrative data</span>';
  return t;
}
var TEXTV = {
  quote: '<p><b>Quote Q-2041:</b> 400 × €11.00 list, 10% + 10% off = €8.91 invoice price, €3,564 total. Margin 27.4% against a 30% floor: <b>2.6 points below</b>. Approval is needed on the whole quote.</p><p>Say “request approval” or “counter at the floor” to continue.</p>',
  bleed: '<p><b>Q4 margin fell €146k</b> to €1.09M. The biggest driver is cost: −€168k. Price recovered only €74k, so 44% of the cost increase was passed on. Mix cost another €63k, and lost customers €86k, partly offset by new customers (+€52k).</p>',
  call: '<p><b>Call these four first:</b></p><ul><li>Hospital Network East: 26 days quiet, usually 11. €38k a quarter at stake.</li><li>Food Plant Delta: discount creeping up. €21k.</li><li>Laundry Group North: shifting to lower-margin products. €17k.</li><li>Hotel Chain West: growing faster than peers. +€29k upside.</li></ul>',
  peer: '<p>Hotel Chain West pays <b>€8.91</b>, the low end of 23 similar customers (€8.90 to €10.20). Three comparable deals at 12% discount were won last year, so a tougher counter looks safe.</p>'
};
var INTRO = {
  quote: 'I\'ll price this against your guardrails.', bleed: 'Let me run the bridge for the last two quarters.', call: 'Checking every customer against their own normal pattern.', peer: 'Comparing against the customer\'s behavioural cluster.'
};
var TEXTLEAD = {
  quote: 'Done. The calculation is below, straight from Peazy\'s rules.', bleed: 'Here is the answer, calculated by Peazy from your ERP actuals.', call: 'Here is your list.', peer: 'Here is the comparison.'
};
async function ask(pid, qtext) {
  if (chat.busy) return; chat.busy = true; chat.last = pid;
  say('u', qtext || PROMPTS.filter(function (p) { return p.id === pid; })[0].q);
  $('#chat-chips').innerHTML = '';
  var m = say('a', ''); await wait(350);
  await typeText(m, INTRO[pid]);
  var tools = { quote: [['peazy.find_customer', '("Hotel Chain West")'], ['peazy.get_guardrails', '(segment, product)'], ['peazy.price_quote', '(400, 10%, 10%)']], bleed: [['peazy.margin_bridge', '(Q3, Q4)'], ['peazy.explain_driver', '(biggest)']], call: [['peazy.get_signals', '(week)'], ['peazy.rank_by_value', '()']], peer: [['peazy.find_customer', '("Hotel Chain West")'], ['peazy.peer_view', '(cluster)']] }[pid];
  setUnder(pid); lightBrain(pid === 'quote' ? ['mem', 'eng', 'agt', 'gov'] : ['mem', 'eng', 'agt']); kgRun({ quote: 'why', bleed: 'index', call: 'call', peer: 'peers' }[pid]);
  for (var i = 0; i < tools.length; i++) await tool(m, tools[i][0], tools[i][1], 600);
  if (chat.mode === 'tiles') {
    var tile = pid === 'quote' ? quoteTile(m) : pid === 'bleed' ? bleedTile() : pid === 'call' ? callTile(m) : peerTile();
    m.appendChild(tile);
    var after = { quote: 'This is a tile: move the discounts and Peazy recalculates. Nothing leaves the chat.', bleed: 'Cost is the biggest driver, and price covered only 44% of it.', call: 'Tap a name to prepare a brief.', peer: 'Read only. Peazy suggests, you decide.' }[pid];
    await typeText(m, after);
  } else { m.insertAdjacentHTML('beforeend', TEXTV[pid]); }
  scrollLog(); chat.busy = false; chips();
}
function chips() {
  var c = $('#chat-chips'); c.innerHTML = '';
  PROMPTS.forEach(function (p) { if (p.id === chat.last) return; var b = el('button', '', p.q); b.type = 'button'; b.addEventListener('click', function () { ask(p.id); }); c.appendChild(b); });
}
function setHost(h) {
  chat.host = h; var c = $('#chat'); c.dataset.host = h;
  $('#host-gl').innerHTML = GLYPH[h]; $('#host-name').textContent = h === 'claude' ? 'Claude' : 'Gemini';
  $('#chat-input').placeholder = h === 'claude' ? 'Message Claude' : 'Ask Gemini';
  $$('#hosts button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.host === h ? 'true' : 'false'); });
  $$('.br-chip[data-bh]').forEach(function (c) { c.classList.toggle('on', c.dataset.bh === h); });
}
$$('#hosts button').forEach(function (b) { b.addEventListener('click', function () { setHost(b.dataset.host); }); });
$$('#rmode button').forEach(function (b) { b.addEventListener('click', function () {
  chat.mode = b.dataset.rm; $$('#rmode button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
  if (!chat.busy && chat.last) { $('#chat-log').innerHTML = ''; var p = chat.last; chat.last = null; ask(p); }
}); });
$('#chat-form').addEventListener('submit', function (e) {
  e.preventDefault(); var v = $('#chat-input').value.trim(); $('#chat-input').value = ''; if (!v) return;
  var l = v.toLowerCase(), pid = /bleed|margin|quarter/.test(l) ? 'bleed' : /call|who|customers should/.test(l) ? 'call' : /peer|fair|similar/.test(l) ? 'peer' : 'quote';
  ask(pid, v);
});
$('#mic').addEventListener('click', async function () {
  if (chat.busy) return; var mic = $('#mic'), inp = $('#chat-input'), words = 'Quote 400 foam cleaner 20 L for Hotel Chain West, they want 10% plus 10% off'.split(' ');
  mic.classList.add('rec'); inp.value = ''; inp.placeholder = 'Listening…';
  for (var i = 0; i < words.length; i++) { inp.value += (i ? ' ' : '') + words[i]; await wait(160); }
  mic.classList.remove('rec'); var q = inp.value; inp.value = ''; setHost(chat.host); ask('quote', '🎙 ' + q);
});
setHost('claude'); chips();
$('#chat-log').appendChild(el('div', 'msg a', '<p style="opacity:.75">Peazy is connected. Ask in text or tap the microphone. Try a suggestion below.</p>'));

/* =========================================================
   6. IMPACT
   ========================================================= */
(function () {
  var rev = $('#im-rev'), mar = $('#im-mar');
  function render() {
    var R = +rev.value, M = +mar.value, base = R * M / 100;
    $('#im-rev-o').textContent = '€' + nf(R) + 'M'; $('#im-mar-o').textContent = nf(M, 1) + '%';
    var mods = {}; $$('[data-mod]').forEach(function (c) { mods[c.dataset.mod] = c.checked; });
    var segs = [
      { k: 'pm', n: 'Price management', sn: 'Price mgmt', lo: 1, hi: 1, col: '#8B7CF6', fg: '#fff' },
      { k: 'iq', n: 'Insights + Quote', sn: 'Insights + Quote', lo: 2, hi: 5, col: '#F6D140', fg: '#23194A' },
      { k: 'va', n: 'Value', sn: 'Value', lo: 0, hi: 4, col: '#7AA23C', fg: '#23194A' }
    ].filter(function (s) { return mods[s.k]; });
    var lo = 0, hi = 0; segs.forEach(function (s) { lo += s.lo; hi += s.hi; });
    var e1 = R * lo / 100, e2 = R * hi / 100;
    $('#im-pct').textContent = base ? (lo === hi ? '+' + nf(e1 / base * 100, 0) + '%' : '+' + nf(e1 / base * 100, 0) + '–' + nf(e2 / base * 100, 0) + '%') : '–';
    var f = function (x) { return '€' + nf(x, 1) + 'M'; };
    $('#im-eur').textContent = segs.length ? (lo === hi ? f(e1) : f(e1) + '–' + f(e2).replace('€', '')) : '–';
    var bar = $('#im-bar'); bar.innerHTML = ''; $('#im-base').textContent = 'EBITDA today ' + f(base) + '. Extra EBITDA from price, by module:';
    segs.forEach(function (s) { var d = el('div', '', s.sn + ' +' + (s.lo === s.hi ? s.hi : s.lo + '–' + s.hi) + ' pt'); var avg = R * (s.lo + s.hi) / 2 / 100; d.style.cssText = 'background:' + s.col + ';color:' + s.fg + ';flex:' + avg + ' 1 0'; bar.appendChild(d); });
    $('#im-cards').innerHTML = segs.map(function (s) { return '<div class="stat"><b>' + s.n + '</b><strong>' + (s.lo === s.hi ? '≈' + s.hi + ' pt' : (s.lo ? s.lo + '–' : 'up to ') + s.hi + ' pt') + '</strong><p>' + (s.k === 'pm' ? 'Costs passed on in time, lists free of errors.' : s.k === 'iq' ? 'Act on customer signals, and keep discounts inside the guardrails.' : 'Capture what your offer is really worth. Comes on top.') + ' Worth ' + (s.lo === s.hi ? f(R * s.hi / 100) : f(R * s.lo / 100) + '–' + f(R * s.hi / 100).replace('€', '')) + '.</p></div>'; }).join('') || '<p class="ia-note">Switch a module on to see its value.</p>';
  }
  rev.addEventListener('input', render); mar.addEventListener('input', render); $$('[data-mod]').forEach(function (c) { c.addEventListener('change', render); });
  render();
})();


/* =========================================================
   FX: reveal on scroll, slider fill, cursor spotlight
   ========================================================= */
(function () {
  function fill(r) { var mn = +r.min || 0, mx = +r.max || 100, v = +r.value; r.style.setProperty('--p', ((v - mn) / ((mx - mn) || 1) * 100).toFixed(1) + '%'); }
  $$('input[type=range]').forEach(fill);
  document.addEventListener('input', function (e) { if (e.target && e.target.type === 'range') fill(e.target); });
  new MutationObserver(function () { $$('input[type=range]').forEach(fill); }).observe(document.body, { childList: true, subtree: true });
  $$('.map,.cpanel,.console,.detail,.kg,.br-core,.imp-ctl,.under').forEach(function (p) {
    p.classList.add('spot');
    p.addEventListener('pointermove', function (e) { var r = p.getBoundingClientRect(); p.style.setProperty('--mx', (e.clientX - r.left) + 'px'); p.style.setProperty('--my', (e.clientY - r.top) + 'px'); });
    p.addEventListener('pointerleave', function () { p.style.setProperty('--my', '-200%'); });
  });
  if (reduce || !('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  $$('main section:not(.ia-hero) .ia-h, .ia-tools, .tabs, .ag, .brain, .host, .imp-grid, .tl').forEach(function (n) { n.classList.add('rv'); io.observe(n); });
})();

})();
