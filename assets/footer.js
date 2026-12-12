(function () {
  'use strict';
  var root = '';
  try {
    var s = document.currentScript && document.currentScript.src;
    if (s) root = s.replace(/assets\/footer\.js.*/i, '');
  } catch (e) {}
  var en = location.pathname.indexOf('/en/') === 0 ||
           (document.documentElement.getAttribute('lang') || '').toLowerCase().indexOf('en') === 0;
  var url = root + 'assets/' + (en ? 'footer-en.html' : 'footer.html');
  function insert(html) {
    var frag = document.createRange().createContextualFragment(html);
    var footer = frag.querySelector('#site-footer');
    if (!footer) return;
    var existing = document.querySelectorAll('#site-footer');
    if (existing.length) {
      existing[existing.length - 1].parentElement.replaceChild(footer.cloneNode(true), existing[existing.length - 1]);
      return;
    }
    document.body.appendChild(footer.cloneNode(true));
  }
  function run() {
    fetch(url).then(function (r) { return r.ok ? r.text() : ''; })
      .then(function (h) { if (h) insert(h); }).catch(function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();
