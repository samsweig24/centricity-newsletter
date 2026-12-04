/* =========================================================================
   CENTRICITY NEWSLETTER - GA4 TRACKING                     tracking.js
   -------------------------------------------------------------------------
   All Google Analytics for the newsletter lives in this one file, so the
   newsletter page can be redesigned and re-uploaded without touching it.

   THE ONLY THING THE PAGE NEEDS - one line, inside <head>:

       <script src="tracking.js"></script>

   and NO other Google Analytics / gtag code. This file loads the Google tag
   itself. If an old copy of the tracking code is still in the page, events
   would be counted twice: open the page with ?debug=1 and the monitor and
   console will warn about it.

   Property: G-565KW6H8JV. Plain JavaScript, no libraries.

   Events
     newsletter_click   every link / button click
                        link_text, link_url (domain + path, no UTM tags),
                        section_name, link_type ("internal" =
                        centricityresearch.com, "external" = any other site,
                        "in_page" = button / same-page jump)
     accordion_open     an expandable row / "View more" is opened or closed:
     accordion_close      section_name, accordion_title
     section_view       a section is >= 50% visible for the first time (or
                        fills >= 50% of the screen, for sections taller than
                        the screen): section_name
     section_time       seconds a section was visible, sent when it leaves
                        view or the tab is hidden / closed: section_name,
                        time_seconds (visits under 1 second are skipped)
     scroll_depth       once each at 25 / 50 / 75 / 100 % of the page:
                        percent, seconds_since_load

   Section names come from the page's data-label attributes (the same names
   as the side navigation), so renaming a section in the design renames it
   in GA4 from then on. Three blocks have no label and are named here:
   "In This Issue", "Send Us a Win" and "Footer".

   Debug: add ?debug=1 to the address to send debug_mode:true (GA4
   DebugView), log every event to the console and show an on-screen monitor.
   Without ?debug=1 nothing visible changes and debug_mode is not sent
   (GA4 treats debug_mode:false the same as true, so it is left out).
   ========================================================================= */
(function () {
  'use strict';
  if (window.__nlTrackingLoaded) return;        /* included twice: run once */
  window.__nlTrackingLoaded = true;

  var GA_ID = 'G-565KW6H8JV';
  var DEBUG = window.__nlDebug = /[?&]debug=1(&|#|$)/.test(location.search);

  /* ---------- Google tag + GA4 config ---------- */
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = function () { window.dataLayer.push(arguments); };
  }
  function configured() {
    for (var i = 0; i < window.dataLayer.length; i++) {
      var x = window.dataLayer[i];
      if (x && x[0] === 'config' && x[1] === GA_ID) return true;
    }
    return false;
  }
  try {
    if (!document.querySelector('script[src*="googletagmanager.com/gtag/js"]')) {
      var tag = document.createElement('script');
      tag.async = true;
      tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
      (document.head || document.documentElement).appendChild(tag);
    }
    if (!configured()) {                          /* never send page_view twice */
      var config = { content_group: 'Newsletter', transport_type: 'beacon' };
      if (DEBUG) config.debug_mode = true;
      window.gtag('js', new Date());
      window.gtag('config', GA_ID, config);
    }
  } catch (e) {}

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }
  ready(function () {
  try {
  var INTERNAL_HOST = /(^|\.)centricityresearch\.com$/i;
  var MIN_SECTION_SECONDS = 1;               /* ignore scroll-throughs */

  /* ---------- helpers ---------- */
  function clean(s, max) {
    return (s || '').replace(/[↗→›»]/g, '')
                    .replace(/\s+/g, ' ').trim().slice(0, max || 100);
  }
  function seconds(ms) { return Math.round(ms / 100) / 10; }
  function now() { return Date.now(); }
  function viewportH() { return window.innerHeight || document.documentElement.clientHeight || 0; }

  /* Old tracking code left in the page would double-count. Detected so the
     debug monitor and console can say so; readers never see anything. */
  var legacy = [];
  Array.prototype.forEach.call(document.scripts, function (s) {
    var t = s.text || '';
    if (/GA-EVENTS-START|GA4 ENGAGEMENT TRACKING|gtag\(\s*['"]config['"]/.test(t)) legacy.push(s);
  });
  var configs = window.dataLayer.filter(function (x) { return x && x[0] === 'config'; }).length;
  var LEGACY_WARNING = (legacy.length || configs > 1)
    ? 'Old Google Analytics code is still in the page. Remove it and keep only <script src="tracking.js"></script>, or events will be counted twice.'
    : '';

  /* ---------- debug monitor (only with ?debug=1) ---------- */
  var panel = null;
  if (DEBUG) {
    if (LEGACY_WARNING) try { console.warn('[GA4] ' + LEGACY_WARNING); } catch (e) {}
    try {
      var tally = {}, count = 0;
      var wrap = document.createElement('div');
      wrap.id = 'nl-monitor';
      wrap.setAttribute('role', 'log');
      wrap.style.cssText = 'position:fixed;right:14px;bottom:14px;width:330px;max-width:calc(100vw - 28px);' +
        'z-index:2147483647;font:12px/1.45 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;' +
        'background:#0d2340;color:#e8eef6;border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,.42);overflow:hidden';
      wrap.innerHTML =
        '<div data-h style="display:flex;align-items:center;gap:8px;padding:10px 12px;background:#102c50;cursor:pointer;user-select:none">' +
          '<strong style="font:600 12px/1.2 ui-sans-serif,system-ui,sans-serif">GA4 tracking monitor</strong>' +
          '<span data-n style="margin-left:auto;opacity:.75">0 events</span>' +
          '<button data-x type="button" style="padding:2px 8px;border:1px solid rgba(255,255,255,.22);border-radius:6px;' +
            'background:transparent;color:#cfe0f3;font:600 11px ui-sans-serif,system-ui,sans-serif;cursor:pointer">Hide</button>' +
        '</div>' +
        '<div data-b><div data-w style="display:none;padding:8px 12px;background:#7a1d24;color:#fff;font:600 11px/1.4 ui-sans-serif,system-ui,sans-serif"></div>' +
        '<div data-s style="padding:8px 12px;border-bottom:1px solid rgba(255,255,255,.1);color:#9fb6d4;font-size:11px">waiting&hellip;</div>' +
        '<div data-l style="max-height:38vh;overflow:auto"></div></div>';
      document.body.appendChild(wrap);
      var elN = wrap.querySelector('[data-n]'), elL = wrap.querySelector('[data-l]'),
          elS = wrap.querySelector('[data-s]'), elB = wrap.querySelector('[data-b]'),
          elW = wrap.querySelector('[data-w]');
      if (LEGACY_WARNING) { elW.textContent = '⚠ ' + LEGACY_WARNING; elW.style.display = ''; }
      wrap.querySelector('[data-h]').onclick = function () { elB.style.display = elB.style.display === 'none' ? '' : 'none'; };
      wrap.querySelector('[data-x]').onclick = function (e) { e.stopPropagation(); wrap.parentNode.removeChild(wrap); };
      var SHOW = ['section_name', 'accordion_title', 'link_text', 'link_type', 'percent', 'time_seconds', 'seconds_since_load'];
      panel = function (name, p) {
        count++; tally[name] = (tally[name] || 0) + 1;
        elN.textContent = count + (count === 1 ? ' event' : ' events');
        var bits = [];
        SHOW.forEach(function (k) { if (p[k] !== undefined && p[k] !== '') bits.push(k + '=' + p[k]); });
        var row = document.createElement('div');
        row.style.cssText = 'padding:6px 12px;border-bottom:1px solid rgba(255,255,255,.055)';
        var a = document.createElement('div'); a.style.cssText = 'color:#7ee2a8;font-weight:600'; a.textContent = name;
        var b = document.createElement('div'); b.style.cssText = 'color:#b9cde6;word-break:break-word'; b.textContent = bits.join(' · ');
        row.appendChild(a); row.appendChild(b);
        elL.insertBefore(row, elL.firstChild);
        while (elL.children.length > 150) elL.removeChild(elL.lastChild);
        elS.textContent = Object.keys(tally).sort().map(function (k) { return k + ' ' + tally[k]; }).join('   ');
      };
    } catch (e) { panel = null; }
  }

  /* ---------- sending ---------- */
  function send(name, params) {
    params = params || {};
    for (var k in params) if (params[k] === undefined || params[k] === '') delete params[k];
    if (DEBUG) {
      params.debug_mode = true;
      try { console.log('[GA4] ' + name, JSON.parse(JSON.stringify(params))); } catch (e) {}
      try { if (panel) panel(name, params); } catch (e) {}
    }
    try { if (typeof window.gtag === 'function') window.gtag('event', name, params); } catch (e) {}
  }

  /* ---------- sections ----------
     Each direct child of the newsletter body that carries data-label (or
     data-section) is a section. "Our Sites" also holds two labelled
     sub-sections ("New to Centricity", "In Our Communities"), so its
     children are split at those markers, matching the side rail. */
  var root = document.querySelector('#content .nv') || document.getElementById('content') || document.body;
  function nameOf(el) { return el.getAttribute('data-section') || el.getAttribute('data-label') || ''; }

  /* names for the blocks the design leaves unlabelled */
  var UNLABELLED = [['issue', 'In This Issue'], ['close', 'Send Us a Win'], ['end', 'Footer']];
  Array.prototype.forEach.call(root.children, function (child) {
    if (nameOf(child)) return;
    UNLABELLED.forEach(function (m) {
      if (child.classList.contains(m[0]) && !nameOf(child)) child.setAttribute('data-section', m[1]);
    });
  });

  var units = [], byName = {};
  function addUnit(name, els) {
    if (!name || !els.length) return;
    var u = byName[name];
    if (!u) { u = byName[name] = { name: name, els: [], inView: false, viewed: false, since: 0 }; units.push(u); }
    els.forEach(function (el) { el.__nlUnit = u; el.__nlVis = 0; el.__nlH = 0; u.els.push(el); });
  }
  Array.prototype.forEach.call(root.children, function (child) {
    var kids = Array.prototype.slice.call(child.children);
    var nested = kids.some(function (k) { return !!nameOf(k); });
    if (!nested) { addUnit(nameOf(child), [child]); return; }
    var cur = { name: nameOf(child), els: [] };
    kids.forEach(function (k) {
      var kn = nameOf(k);
      if (kn) { addUnit(cur.name, cur.els); cur = { name: kn, els: [] }; }
      cur.els.push(k);
    });
    addUnit(cur.name, cur.els);
  });

  function sectionFor(el) {
    for (var n = el; n && n !== document.documentElement; n = n.parentNode) {
      if (n.__nlUnit) return n.__nlUnit.name;
      if (n.id === 'rail') return 'Side Navigation';
      if (n.getAttribute && n.getAttribute('data-section')) return n.getAttribute('data-section');
    }
    return '(none)';
  }

  /* visibility + time per section */
  function stopTimer(u) {
    if (!u.since) return;
    var s = seconds(now() - u.since);
    u.since = 0;
    if (s >= MIN_SECTION_SECONDS) send('section_time', { section_name: u.name, time_seconds: s });
  }
  function startTimer(u) {
    if (document.hidden) return;
    if (!u.viewed) { u.viewed = true; send('section_view', { section_name: u.name }); }
    if (!u.since) u.since = now();
  }
  function evaluate(u) {
    var vis = 0, total = 0;
    u.els.forEach(function (el) { vis += el.__nlVis; total += el.__nlH; });
    var inView = vis > 0 && total > 0 && vis >= 0.5 * Math.min(total, viewportH());
    if (inView === u.inView) return;
    u.inView = inView;
    if (inView) startTimer(u); else stopTimer(u);
  }
  if (typeof window.IntersectionObserver === 'function' && units.length) {
    var steps = []; for (var i = 0; i <= 50; i++) steps.push(i / 50);
    var io = new IntersectionObserver(function (entries) {
      var touched = [];
      entries.forEach(function (en) {
        var el = en.target;
        el.__nlVis = en.isIntersecting ? en.intersectionRect.height : 0;
        el.__nlH = en.boundingClientRect.height;
        if (touched.indexOf(el.__nlUnit) < 0) touched.push(el.__nlUnit);
      });
      touched.forEach(evaluate);
    }, { threshold: steps });
    units.forEach(function (u) { u.els.forEach(function (el) { io.observe(el); }); });
  }
  function pauseAll() { units.forEach(stopTimer); }
  function resumeAll() { units.forEach(function (u) { if (u.inView) startTimer(u); }); }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) pauseAll(); else resumeAll();
  });
  window.addEventListener('pagehide', pauseAll);
  window.addEventListener('pageshow', function (e) { if (e.persisted) resumeAll(); });

  /* ---------- accordions ----------
     Every expandable control in the newsletter is a <button aria-expanded>
     toggled by the page's own click handlers. The state is read before the
     click (capture phase) and again after those handlers have run, so only a
     real change is reported, with the right direction. */
  var TOGGLES = '#content [aria-expanded]';
  function titleOf(b) {
    if (b.__nlTitle) return b.__nlTitle;
    function pick(sel, scope) { var x = (scope || b).querySelector(sel); return x ? clean(x.textContent) : ''; }
    var card = b.closest('.uc');
    var t = clean(b.getAttribute('aria-label')) ||
            pick('.accn') ||                       /* CEO / CMO note rows      */
            pick('.ov') ||                         /* performance / CRE rows   */
            (card ? pick('.utitle', card) : '') || /* study card "View more"   */
            clean(b.textContent, 80);              /* "Read the rest" etc.     */
    return (b.__nlTitle = t);
  }
  Array.prototype.forEach.call(document.querySelectorAll(TOGGLES), titleOf); /* cache before any label changes */
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest(TOGGLES);
    if (!b) return;
    var before = b.getAttribute('aria-expanded');
    setTimeout(function () {
      var after = b.getAttribute('aria-expanded');
      if (after === before) return;
      send(after === 'true' ? 'accordion_open' : 'accordion_close',
           { section_name: sectionFor(b), accordion_title: titleOf(b) });
    }, 0);
  }, true);

  /* ---------- link and button clicks ---------- */
  function linkInfo(el) {
    if (el.tagName !== 'A') return { url: undefined, type: 'in_page' };
    var raw = el.getAttribute('href') || '';
    var href = el.href || raw;
    if (raw.charAt(0) === '#' ||
        (el.hostname === location.hostname && el.pathname === location.pathname && el.hash)) {
      return { url: raw, type: 'in_page' };
    }
    /* Always domain + path, without the query string (UTM tags etc.), so every
       link reports the same way and stays under GA4's 100-character limit. */
    var web = /^https?:$/i.test(el.protocol);
    var url = (web ? (el.protocol + '//' + el.host + el.pathname) : href.split('?')[0]).slice(0, 100);
    var type = web && INTERNAL_HOST.test(el.hostname) ? 'internal' : 'external';
    return { url: url, type: type };
  }
  function onClick(e) {
    if (e.type === 'auxclick' && e.button !== 1) return;   /* middle-click = open in new tab */
    var t = e.target;
    if (!t || !t.closest || t.closest('#nl-monitor')) return;
    var el = t.closest('a[href], button, [role="button"], input[type="submit"], input[type="button"]');
    if (!el) return;
    if (el.matches(TOGGLES)) return;                      /* reported as accordion_* */
    var info = linkInfo(el);
    var lbl = el.querySelector && el.querySelector('.lbl');  /* side-rail dot */
    send('newsletter_click', {
      link_text: clean(lbl ? lbl.textContent : (el.textContent || el.value || el.getAttribute('aria-label'))),
      link_url: info.url,
      section_name: sectionFor(el),
      link_type: info.type,
      transport_type: 'beacon'
    });
  }
  document.addEventListener('click', onClick, true);
  document.addEventListener('auxclick', onClick, true);

  /* ---------- scroll depth ---------- */
  var MARKS = [25, 50, 75, 100], hit = {}, ticking = false;
  function depth() {
    ticking = false;
    var d = document.documentElement;
    var H = Math.max(d.scrollHeight, document.body ? document.body.scrollHeight : 0);
    var bottom = (window.pageYOffset || d.scrollTop || 0) + viewportH();
    var pct = H > 0 ? (bottom / H) * 100 : 100;
    if (bottom >= H - 2) pct = 100;
    MARKS.forEach(function (m) {
      if (!hit[m] && pct >= m) {
        hit[m] = true;
        send('scroll_depth', { percent: m, seconds_since_load: seconds(window.performance ? performance.now() : 0) });
      }
    });
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(depth); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  window.addEventListener('load', depth);
  depth();
  } catch (err) { if (DEBUG) try { console.error('[GA4] tracking error', err); } catch (e) {} }
  });
})();
