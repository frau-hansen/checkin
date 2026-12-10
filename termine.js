/* Dopamin Club – Terminliste für die Homepage (frauhansen.de/workshops)
   Eingebunden über das Code-Widget: <script src="https://checkin.frauhansen.de/termine.js"></script>
   Daten: öffentliche Termine aus dem Google Script (keine Kundendaten). */
(function () {
  var CSS = [
    '.dc-cal { font-family: inherit; color: #000; letter-spacing: .05em; max-width: 1920px; margin: 0 auto; }',
    '.dc-cal * { box-sizing: border-box; }',
    '.dc-filter { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 24px; }',
    '.dc-filter button { font: inherit; font-size: 13px; text-transform: uppercase; letter-spacing: .1em; padding: 10px 16px;',
    'min-height: 40px; background: #fff; color: #000; border: 1px solid #000; border-radius: 0; cursor: pointer; }',
    '.dc-filter button.on { background: #000; color: #fff; }',
    '.dc-list { border-bottom: 1px solid #000; }',
    '.dc-row { display: grid; grid-template-columns: 110px 1fr auto; align-items: center; gap: 24px;',
    'padding: 18px 0; border-top: 1px solid #000; }',
    '.dc-date { line-height: 1.1; }',
    '.dc-day { font-size: 13px; text-transform: uppercase; letter-spacing: .1em; }',
    '.dc-num { font-size: 26px; }',
    '.dc-name { font-size: 14px; text-transform: uppercase; letter-spacing: .05em; }',
    '.dc-time { font-size: 14px; margin-top: 4px; }',
    '.dc-btn, .dc-sold { display: inline-flex; align-items: center; justify-content: center; min-width: 180px; height: 56px;',
    'padding: 0 20px; font-size: 14px; text-transform: uppercase; letter-spacing: .1em; text-decoration: none; border: 1px solid #000; }',
    '.dc-btn { background: #000; color: #fff !important; }',
    '.dc-btn:hover { background: #ffdcb5; color: #000 !important; }',
    '.dc-sold { background: #fcbb84; color: #000; }',
    '.dc-row.is-sold .dc-name, .dc-row.is-sold .dc-time, .dc-row.is-sold .dc-date { color: #999; }',
    '.dc-msg { padding: 18px 0; border-top: 1px solid #000; font-size: 14px; }',
    '.dc-more { text-align: center; margin-top: 24px; }',
    '.dc-more button { font: inherit; font-size: 14px; text-transform: uppercase; letter-spacing: .1em; height: 56px; padding: 0 28px;',
    'background: #fff; color: #000; border: 1px solid #000; border-radius: 0; cursor: pointer; }',
    '.dc-more button:hover { background: #ffdcb5; }',
    '.dc-foot { margin-top: 20px; font-size: 14px; }',
    '.dc-foot a { color: #000; text-transform: uppercase; border-bottom: 1px solid #000; text-decoration: none; }',
    '.dc-foot a:hover { color: #c8c8c8; border-color: #c8c8c8; }',
    '@media (max-width: 767.98px) {',
    '.dc-row { grid-template-columns: 72px 1fr; gap: 6px 16px; padding: 16px 0; }',
    '.dc-action { grid-column: 1 / -1; }',
    '.dc-btn, .dc-sold { width: 100%; }',
    '.dc-num { font-size: 22px; }',
    '}'
  ].join(' ');
  if (!document.getElementById('dc-cal-css')) {
    var st = document.createElement('style'); st.id = 'dc-cal-css'; st.textContent = CSS; document.head.appendChild(st);
  }
  var API = 'https://script.google.com/macros/s/AKfycbw66Qz1-D4YGMBy3mjJ0r6evTZWcTRV4xCZkCFk51l4mQas2C3CWhWwdn9DClhTxAxKqw/exec?events';
  var PAGE = 8;                   
  var DAYS = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  var data = null, loading = false, failed = false;
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function time(d) { return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function shortName(n) { var t = n.split(' '); if (t[0].toUpperCase() === 'JESIN') t.shift(); if (t.length > 1 && t[t.length - 1].toLowerCase() === 'workshop') t.pop(); return t.join(' '); }
  /* Ein Widget-Bereich (#dc-cal) bef&uuml;llen. Plenty (Vue) kann den Bereich nach dem Laden ersetzen,
     daher wird jeder neue Bereich erkannt und erneut bef&uuml;llt. */
  function mount(root) {
    if (root.getAttribute('data-dc') === 'ok') return;
    root.setAttribute('data-dc', 'ok');
    var q = function (c) { return root.querySelector('.' + c); };
    var filter = '', shown = PAGE;
    if (failed) { q('dc-list').innerHTML = '<div class="dc-msg">Die Termine konnten gerade nicht geladen werden. Bitte versuche es sp&auml;ter noch einmal.</div>'; return; }
    if (!data) return;  
    var all = data.events || [];
    function render() {
      var list = all.filter(function (e) { return !filter || e.name === filter; });
      if (!list.length) { q('dc-list').innerHTML = '<div class="dc-msg">Aktuell sind keine Termine geplant. Schau bald wieder vorbei!</div>'; q('dc-more').hidden = true; return; }
      q('dc-list').innerHTML = list.slice(0, shown).map(function (e) {
        var s = new Date(e.start), en = new Date(e.end);
        var action = e.soldOut ? '<span class="dc-sold">Ausgebucht</span>'
                               : '<a class="dc-btn" href="' + esc(e.url) + '">Platz buchen</a>';
        return '<div class="dc-row' + (e.soldOut ? ' is-sold' : '') + '">' +
          '<div class="dc-date"><div class="dc-day">' + DAYS[s.getDay()] + '</div><div class="dc-num">' + pad(s.getDate()) + '.' + pad(s.getMonth() + 1) + '.</div></div>' +
          '<div><div class="dc-name">' + esc(e.name) + '</div><div class="dc-time">' + time(s) + ' &ndash; ' + time(en) + ' Uhr</div></div>' +
          '<div class="dc-action">' + action + '</div></div>';
      }).join('');
      q('dc-more').hidden = list.length <= shown;
    }
    var names = [];
    all.forEach(function (e) { if (names.indexOf(e.name) < 0) names.push(e.name); });
    if (names.length > 1) {
      q('dc-filter').innerHTML = ['<button type="button" data-f="" class="on">Alle</button>'].concat(names.map(function (n) {
        return '<button type="button" data-f="' + esc(n) + '">' + esc(shortName(n)) + '</button>';
      })).join('');
      q('dc-filter').onclick = function (ev) {
        var b = ev.target.closest('button'); if (!b) return;
        filter = b.getAttribute('data-f'); shown = PAGE;
        [].forEach.call(q('dc-filter').children, function (x) { x.classList.toggle('on', x === b); });
        render();
      };
    }
    q('dc-more').querySelector('button').onclick = function () { shown += PAGE; render(); };
    if (data.subscribe) { q('dc-foot').querySelector('a').href = data.subscribe.replace(/^https:/, 'webcal:'); q('dc-foot').hidden = false; }
    render();
  }
  function mountAll() {
    [].forEach.call(document.querySelectorAll('.dc-cal'), mount);
  }
  function load() {
    if (loading || data) return;
    loading = true;
    fetch(API).then(function (r) { return r.json(); })
      .then(function (j) { data = j; })
      .catch(function () { failed = true; })
      .then(function () {
        [].forEach.call(document.querySelectorAll('.dc-cal'), function (r) { r.removeAttribute('data-dc'); });
        mountAll();
      });
  }
  function start() {
    load(); mountAll();
    if (window.MutationObserver) {
      new MutationObserver(function () { if (document.querySelector('.dc-cal:not([data-dc])')) mountAll(); })
        .observe(document.body, { childList: true, subtree: true });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
