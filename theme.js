/* Linplan — nav state: floating pill at top, wavy hamburger past the hero */
(function () {
  function ready(fn) { document.readyState !== 'loading' ? fn() : document.addEventListener('DOMContentLoaded', fn); }
  ready(function () {
    var nav = document.querySelector('.site-nav');
    if (!nav) return;
    var hero = document.querySelector('.lnhero, .phero, .hero');
    function onScroll() {
      var threshold = hero ? (hero.offsetTop + hero.offsetHeight - 70) : 360;
      if (window.scrollY > threshold) nav.classList.add('past-hero');
      else nav.classList.remove('past-hero');
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();

    /* FAQ アコーディオンのキーボード操作対応（クリックは各ページのインライン JS が処理） */
    document.querySelectorAll('.faq-q').forEach(function (q) {
      q.setAttribute('role', 'button');
      q.setAttribute('tabindex', '0');
      q.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); q.click(); }
      });
    });

    /* current page indicator（PC ピルナビのみ。CTA ボタンは対象外） */
    /* 404.html はどの階層の URL でも表示されるので判定しない（<html data-page="404"> が目印） */
    if (document.documentElement.getAttribute('data-page') === '404') return;
    /* 末尾スラッシュは index.html に正規化して比べる（相談室リンクの href は「blog/」「./」「../blog/」） */
    function norm(path) { return path.replace(/\/$/, '/index.html'); }
    var here = norm(location.pathname);
    nav.querySelectorAll('.site-nav__links a:not(.site-nav__cta)').forEach(function (a) {
      var p = norm(a.pathname);
      var dir = p.slice(0, p.lastIndexOf('/') + 1);
      /* 完全一致、または「blog/ へのリンク × blog/ 配下の記事ページ」のような
         ディレクトリ index への包含一致。ルート index へのリンクは対象外 */
      if (p === '/index.html') return;
      if (p === here || (p.slice(-11) === '/index.html' && here.indexOf(dir) === 0)) {
        a.classList.add('is-current');
        a.setAttribute('aria-current', 'page');
      }
    });
  });
})();
