/* Temporary Christmas theme for Ipoh Hydrotech apps.
   Active 2026-12-21 00:00 through 2026-12-28 23:59 Malaysia time (UTC+8).
   ?xmas=1 forces on, ?xmas=0 forces off. Safe to leave in place after the window. */
(function () {
  'use strict';

  var MYT_OFFSET_MS = 8 * 60 * 60 * 1000;
  var START = { y: 2026, m: 12, d: 21, h: 0, min: 0 };
  var END = { y: 2026, m: 12, d: 28, h: 23, min: 59 };
  var BANNER_KEY = 'iht-xmas-banner-dismissed';
  var SNOW_COUNT = 18;

  function malaysiaParts(nowMs) {
    var shifted = new Date((nowMs == null ? Date.now() : nowMs) + MYT_OFFSET_MS);
    return {
      y: shifted.getUTCFullYear(),
      m: shifted.getUTCMonth() + 1,
      d: shifted.getUTCDate(),
      h: shifted.getUTCHours(),
      min: shifted.getUTCMinutes()
    };
  }

  function cmpStamp(a, b) {
    if (a.y !== b.y) return a.y - b.y;
    if (a.m !== b.m) return a.m - b.m;
    if (a.d !== b.d) return a.d - b.d;
    if (a.h !== b.h) return a.h - b.h;
    return a.min - b.min;
  }

  function inXmasWindow(nowMs) {
    var p = malaysiaParts(nowMs);
    return cmpStamp(p, START) >= 0 && cmpStamp(p, END) <= 0;
  }

  function urlOverride() {
    try {
      var v = new URLSearchParams(window.location.search).get('xmas');
      if (v === '1') return true;
      if (v === '0') return false;
    } catch (e) {}
    return null;
  }

  function themeActive() {
    var forced = urlOverride();
    if (forced !== null) return forced;
    return inXmasWindow();
  }

  function malaysiaDateKey() {
    var p = malaysiaParts();
    return p.y + '-' + String(p.m).padStart(2, '0') + '-' + String(p.d).padStart(2, '0');
  }

  function bannerDismissedToday() {
    try {
      return localStorage.getItem(BANNER_KEY) === malaysiaDateKey();
    } catch (e) {
      return false;
    }
  }

  function dismissBannerToday() {
    try {
      localStorage.setItem(BANNER_KEY, malaysiaDateKey());
    } catch (e) {}
  }

  function injectCss() {
    if (document.getElementById('xmas-theme-css')) return;
    var css = document.createElement('style');
    css.id = 'xmas-theme-css';
    css.textContent = [
      'html.xmas-theme .topbar{background:#B3202A!important;border-bottom:2px solid #1E7B45!important;color:#fff}',
      'html.xmas-theme .topbar h1{color:#fff!important}',
      'html.xmas-theme .hamburger-btn{color:#fff}',
      'html.xmas-theme .btn-primary{background:#1E7B45!important;color:#fff}',
      'html.xmas-theme .btn-primary:hover{background:#186338!important}',
      'html.xmas-theme .login-box button{background:#1E7B45}',
      'html.xmas-theme .login-box button:hover{background:#186338}',
      'html.xmas-theme .login-wrap{padding-top:72px}',
      'html.xmas-theme .login-wrap:before{content:"";position:absolute;top:0;left:0;right:0;height:52px;background:#B3202A;border-bottom:2px solid #1E7B45;pointer-events:none}',
      '#xmas-banner{display:flex;align-items:center;justify-content:center;gap:10px;background:#1E7B45;color:#fff;font-size:13px;font-weight:600;padding:7px 12px;line-height:1.3;text-align:center}',
      '#xmas-banner .xmas-banner-text{flex:1;min-width:0}',
      '#xmas-banner .xmas-banner-close{flex-shrink:0;background:transparent;border:none;color:#fff;font-size:18px;line-height:1;cursor:pointer;padding:2px 6px;border-radius:4px}',
      '#xmas-banner .xmas-banner-close:hover{background:rgba(255,255,255,.15)}',
      'html.xmas-theme .login-wrap #xmas-banner{position:absolute;top:54px;left:0;right:0;z-index:2}',
      '#xmas-snow{position:fixed;inset:0;pointer-events:none;z-index:850;overflow:hidden}',
      '#xmas-snow .flake{position:absolute;top:-12px;color:#fff;opacity:.75;user-select:none;will-change:transform;animation-name:xmas-fall;animation-timing-function:linear;animation-iteration-count:infinite}',
      '@keyframes xmas-fall{0%{transform:translate3d(0,-12px,0)}100%{transform:translate3d(var(--drift,12px),110vh,0)}}',
      '@media (max-width:420px){#xmas-banner{font-size:12px;padding:6px 10px}}',
      '@media (prefers-reduced-motion:reduce){#xmas-snow{display:none!important}}'
    ].join('');
    (document.head || document.documentElement).appendChild(css);
  }

  function ensureBanner() {
    var banner = document.getElementById('xmas-banner');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'xmas-banner';
      banner.setAttribute('role', 'status');
      banner.innerHTML = '<span class="xmas-banner-text">🎄 Merry Christmas from Ipoh Hydrotech</span>' +
        '<button type="button" class="xmas-banner-close" aria-label="Dismiss Christmas banner">&times;</button>';
      banner.querySelector('.xmas-banner-close').addEventListener('click', function () {
        dismissBannerToday();
        banner.remove();
      });
    }
    if (bannerDismissedToday()) {
      if (banner.parentNode) banner.remove();
      return;
    }
    placeBanner(banner);
  }

  function placeBanner(banner) {
    var login = document.getElementById('loginWrap');
    var topbar = document.querySelector('.topbar');
    var loginVisible = login && login.classList.contains('show');
    if (loginVisible) {
      if (banner.parentNode !== login) login.insertBefore(banner, login.firstChild);
      return;
    }
    if (topbar && topbar.parentNode) {
      if (banner.previousElementSibling !== topbar) {
        topbar.parentNode.insertBefore(banner, topbar.nextSibling);
      }
    }
  }

  function startSnow() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (document.getElementById('xmas-snow')) return;
    var layer = document.createElement('div');
    layer.id = 'xmas-snow';
    layer.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < SNOW_COUNT; i++) {
      var flake = document.createElement('span');
      flake.className = 'flake';
      flake.textContent = '❄';
      var size = 8 + Math.round(Math.random() * 8);
      var left = Math.random() * 100;
      var duration = 8 + Math.random() * 10;
      var delay = -Math.random() * duration;
      var drift = Math.round((Math.random() * 40) - 20);
      flake.style.left = left + '%';
      flake.style.fontSize = size + 'px';
      flake.style.animationDuration = duration + 's';
      flake.style.animationDelay = delay + 's';
      flake.style.setProperty('--drift', drift + 'px');
      flake.style.opacity = String(0.45 + Math.random() * 0.4);
      layer.appendChild(flake);
    }
    document.body.appendChild(layer);
  }

  function watchLayout() {
    var login = document.getElementById('loginWrap');
    var shell = document.getElementById('appShell');
    var obs = new MutationObserver(function () { ensureBanner(); });
    if (login) obs.observe(login, { attributes: true, attributeFilter: ['class', 'style'] });
    if (shell) obs.observe(shell, { attributes: true, attributeFilter: ['class', 'style'] });
  }

  function boot() {
    if (!themeActive()) return;
    document.documentElement.classList.add('xmas-theme');
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', '#B3202A');
    injectCss();
    ensureBanner();
    startSnow();
    watchLayout();
  }

  injectCss();
  if (themeActive()) document.documentElement.classList.add('xmas-theme');

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
