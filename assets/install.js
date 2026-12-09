/* Course Hub: "Install the app" card (Overview, phones and tablets only) and a footer link to the full steps.
   Configured by data attributes on the <script> tag:
   data-root    container that is re-rendered by the hub (watched for changes)
   data-after   element inside the root after which the card is placed (optional: otherwise at the top of the root)
   data-home    regular expression for the hash of the Overview or Home view
   data-footer  element in the footer where the "Install as an app" link is added
   Nothing is sent anywhere. "Not now" is remembered in this browser only. */
(function () {
  'use strict';
  var me = document.currentScript || document.querySelector('script[data-root]');
  var C = {
    root: me.getAttribute('data-root') || '#app',
    after: me.getAttribute('data-after') || '',
    home: new RegExp(me.getAttribute('data-home') || '^(|Overview)$', 'i'),
    footer: me.getAttribute('data-footer') || 'footer'
  };
  var tc = (document.querySelector('meta[name="theme-color"]') || {}).content || '#284B96';
  var KEY = 'hub-install-dismissed';

  var T = {
    en: {
      title: 'Use the Course Hub as an app',
      lead: 'Add it to your home screen: it opens full screen, like an app, and keeps working without a connection once you have opened it.',
      install: 'Install the app', steps: 'Show me how', notnow: 'Not now', link: 'Install as an app', close: 'Close',
      ios: 'iPhone or iPad', android: 'Android', desktop: 'Computer (Chrome or Edge)',
      iosSteps: ['Open the Course Hub in Safari.', 'Tap the Share button (the square with an arrow pointing up).', 'Scroll down and tap “Add to Home Screen”.', 'Tap “Add”. The Course Hub icon appears on your home screen.'],
      androidSteps: ['Open the Course Hub in Chrome.', 'Tap “Install”, or open the menu (three dots) and tap “Install app” or “Add to Home screen”.', 'Confirm. The icon appears with your other apps.'],
      desktopSteps: ['Click the install icon at the right end of the address bar, then “Install”.'],
      done: 'The Course Hub is installed on this device.'
    },
    fr: {
      title: 'Utilisez l’espace du cours comme une application',
      lead: 'Ajoutez-le à votre écran d’accueil : il s’ouvre en plein écran, comme une application, et reste disponible sans connexion une fois ouvert.',
      install: 'Installer l’application', steps: 'Voir comment faire', notnow: 'Plus tard', link: 'Installer comme application', close: 'Fermer',
      ios: 'iPhone ou iPad', android: 'Android', desktop: 'Ordinateur (Chrome ou Edge)',
      iosSteps: ['Ouvrez l’espace du cours dans Safari.', 'Touchez le bouton Partager (le carré avec une flèche vers le haut).', 'Faites défiler et touchez « Sur l’écran d’accueil ».', 'Touchez « Ajouter ». L’icône de l’espace du cours apparaît sur votre écran d’accueil.'],
      androidSteps: ['Ouvrez l’espace du cours dans Chrome.', 'Touchez « Installer », ou ouvrez le menu (trois points) et touchez « Installer l’application » ou « Ajouter à l’écran d’accueil ».', 'Confirmez. L’icône apparaît avec vos autres applications.'],
      desktopSteps: ['Cliquez sur l’icône d’installation à droite de la barre d’adresse, puis sur « Installer ».'],
      done: 'L’espace du cours est installé sur cet appareil.'
    }
  };
  function lang() { return (document.documentElement.lang || 'en').slice(0, 2) === 'fr' ? 'fr' : 'en'; }
  function t() { return T[lang()]; }
  function fr(s) { return lang() === 'fr' ? s.replace(/ ([:;!?»])/g, ' $1').replace(/« /g, '« ') : s; }

  var ua = navigator.userAgent || '';
  var isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isAndroid = /Android/i.test(ua);
  var isMobile = isIOS || isAndroid;
  function standalone() { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; }
  function dismissed() { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } }
  function dismiss() { try { localStorage.setItem(KEY, '1'); } catch (e) {} }

  var deferred = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; refresh(); });
  window.addEventListener('appinstalled', function () { deferred = null; refresh(); });

  /* ---------- styles (use the hub's theme colour) ---------- */
  var css = '' +
    '.hub-install{display:flex;gap:16px;align-items:flex-start;background:#fff;border:1px solid rgba(0,0,0,.1);border-left:5px solid ' + tc + ';border-radius:12px;padding:16px 18px;margin:0 0 18px;box-shadow:0 2px 10px rgba(0,0,0,.05);color:#2B2A29;font-size:15px;line-height:1.5}' +
    '.hub-install img{width:56px;height:56px;border-radius:13px;flex:none}' +
    '.hub-install h2{font-size:18px;margin:0 0 4px;color:' + tc + ';text-transform:none;letter-spacing:0}' +
    '.hub-install p{margin:0 0 10px}' +
    '.hub-install ol{margin:0 0 10px;padding-left:20px}.hub-install li{margin:3px 0}' +
    '.hub-install .hi-btns{display:flex;gap:10px;flex-wrap:wrap;align-items:center}' +
    '.hi-btn{background:' + tc + ';color:#fff;border:0;border-radius:999px;padding:9px 16px;font:inherit;font-weight:700;cursor:pointer}' +
    '.hi-link{background:none;border:0;padding:0;font:inherit;color:inherit;text-decoration:underline;cursor:pointer}' +
    '.hub-install-dlg{border:0;border-radius:14px;padding:0;max-width:min(560px,94vw);width:100%;box-shadow:0 20px 60px rgba(0,0,0,.3);color:#2B2A29}' +
    '.hub-install-dlg::backdrop{background:rgba(0,0,0,.45)}' +
    '.hub-install-dlg .hd{background:' + tc + ';color:#fff;padding:16px 20px;display:flex;gap:12px;align-items:center}' +
    '.hub-install-dlg .hd img{width:44px;height:44px;border-radius:10px}.hub-install-dlg .hd h2{margin:0;font-size:19px;color:#fff;text-transform:none;letter-spacing:0}' +
    '.hub-install-dlg .bd{padding:16px 20px 20px;font-size:15px;line-height:1.5}.hub-install-dlg h3{font-size:16px;margin:14px 0 4px;color:' + tc + '}' +
    '.hub-install-dlg ol{margin:0;padding-left:20px}.hub-install-dlg li{margin:3px 0}' +
    '.hub-install-dlg .ft{display:flex;justify-content:flex-end;gap:10px;margin-top:16px}' +
    '.hi-footer{display:inline-block;margin-top:6px}' +
    '@media(max-width:480px){.hub-install{flex-direction:column;gap:10px}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function list(a) { return '<ol>' + a.map(function (x) { return '<li>' + esc(fr(x)) + '</li>'; }).join('') + '</ol>'; }
  var ICON = 'assets/icon-192.png';

  /* ---------- full steps dialog ---------- */
  function openSteps() {
    var L = t(), d = document.getElementById('hub-install-dlg');
    if (!d) { d = document.createElement('dialog'); d.id = 'hub-install-dlg'; d.className = 'hub-install-dlg'; document.body.appendChild(d); }
    d.setAttribute('lang', lang());
    d.innerHTML = '<div class="hd"><img src="' + ICON + '" alt=""><h2>' + esc(fr(L.title)) + '</h2></div><div class="bd"><p>' + esc(fr(L.lead)) + '</p>' +
      (standalone() ? '<p><strong>' + esc(fr(L.done)) + '</strong></p>' : '') +
      '<h3>' + esc(L.ios) + '</h3>' + list(L.iosSteps) + '<h3>' + esc(L.android) + '</h3>' + list(L.androidSteps) + '<h3>' + esc(L.desktop) + '</h3>' + list(L.desktopSteps) +
      '<div class="ft">' + (deferred ? '<button type="button" class="hi-btn" data-hi="install">' + esc(fr(L.install)) + '</button>' : '') + '<button type="button" class="hi-btn" data-hi="close">' + esc(L.close) + '</button></div></div>';
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
  }
  function install() { if (!deferred) { openSteps(); return; } deferred.prompt(); deferred.userChoice.then(function () { deferred = null; refresh(); }); }

  /* ---------- card on the Overview or Home view ---------- */
  function onHome() { var h = decodeURIComponent((location.hash || '').slice(1)).split('?')[0]; return C.home.test(h); }
  function card() {
    var L = t(), steps = isIOS ? L.iosSteps : L.androidSteps;
    var el = document.createElement('aside'); el.className = 'hub-install'; el.id = 'hub-install'; el.setAttribute('role', 'note'); el.setAttribute('data-lang', lang());
    el.innerHTML = '<img src="' + ICON + '" alt=""><div><h2>' + esc(fr(L.title)) + '</h2><p>' + esc(fr(L.lead)) + '</p>' +
      (deferred ? '' : list(steps)) +
      '<div class="hi-btns">' + (deferred ? '<button type="button" class="hi-btn" data-hi="install">' + esc(fr(L.install)) + '</button><button type="button" class="hi-link" data-hi="steps">' + esc(fr(L.steps)) + '</button>' : '') +
      '<button type="button" class="hi-link" data-hi="notnow">' + esc(L.notnow) + '</button></div></div>';
    return el;
  }
  function placeCard() {
    var root = document.querySelector(C.root), old = document.getElementById('hub-install');
    var want = isMobile && !standalone() && !dismissed() && onHome() && root;
    if (!want) { if (old) old.remove(); return; }
    if (old && old.getAttribute('data-lang') === lang() && root.contains(old) && !!old.querySelector('[data-hi="install"]') === !!deferred) return;
    if (old) old.remove();
    var el = card(), after = C.after ? root.querySelector(C.after) : null;
    if (after) {
      var box = document.createElement('div'); box.className = 'wrap'; box.id = 'hub-install-box'; box.style.marginTop = '18px';
      var prev = document.getElementById('hub-install-box'); if (prev) prev.remove();
      box.appendChild(el); after.parentNode.insertBefore(box, after.nextSibling);
      if (!C.after.match(/hero/)) { box.className = ''; box.style.marginTop = C.after === '.page-head' ? '0' : '18px'; }
    } else root.insertBefore(el, root.firstChild);
  }
  /* ---------- footer link ---------- */
  function placeFooter() {
    var f = document.querySelector(C.footer); if (!f) return;
    var old = f.querySelector('.hi-footer');
    if (old && old.getAttribute('data-lang') === lang()) return;
    if (old) old.remove();
    var p = document.createElement('p'); p.className = 'hi-footer'; p.setAttribute('data-lang', lang());
    p.innerHTML = '<button type="button" class="hi-link" data-hi="steps">' + esc(fr(t().link)) + '</button>';
    f.appendChild(p);
  }
  var busy = false;
  function refresh() { if (busy) return; busy = true; try { placeCard(); placeFooter(); } finally { busy = false; } }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-hi]'); if (!b) return;
    var a = b.getAttribute('data-hi');
    if (a === 'install') install();
    else if (a === 'steps') openSteps();
    else if (a === 'close') { var d = document.getElementById('hub-install-dlg'); if (d) { if (d.close) d.close(); else d.removeAttribute('open'); } }
    else if (a === 'notnow') { dismiss(); refresh(); }
  });
  window.addEventListener('hashchange', function () { setTimeout(refresh, 0); });
  var mo = new MutationObserver(function () { refresh(); });
  function start() {
    refresh();
    [C.root, C.footer, 'html'].forEach(function (s) {
      var n = s === 'html' ? document.documentElement : document.querySelector(s);
      if (n && s === C.footer && n.closest) n = n.closest('footer') || n;
      if (n) mo.observe(n, s === 'html' ? { attributes: true, attributeFilter: ['lang'] } : { childList: true, subtree: s !== C.root ? true : false });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
