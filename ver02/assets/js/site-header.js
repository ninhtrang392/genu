/* ==========================================================================
   GENU – HEADER + MENU DÙNG CHUNG (ver02)

   Cách dùng: đặt đúng 1 dòng này ở chỗ muốn có header (ngay sau SVG sprite,
   trước <main>), KHÔNG thêm defer/async:

     <script src="assets/js/site-header.js"></script>

   Script chạy ngay lúc trình duyệt đọc tới nó và chèn <header> vào đúng vị trí đó,
   nên header có sẵn trước khi main.js chạy (hiệu ứng intro vẫn hoạt động).

   - Sửa menu: chỉ cần sửa mảng MENU / CTA bên dưới, mọi trang đổi theo.
   - Trang đang mở được tự đánh dấu (aria-current="page") theo tên file trong URL.
     Muốn chỉ định tay (vd. trang con thuộc mục "Hỗ trợ"):
       <script src="assets/js/site-header.js" data-current="ho-tro.html"></script>
   - Trang chủ: logo trỏ về #top (cuộn lên đầu trang); trang khác: logo về index.html.
   - Hành vi: mở/đóng menu trên màn hình hẹp (nút ☰, bấm link, phím Esc, bấm ra ngoài)
     và đổ bóng header khi cuộn (.is-scrolled).
   - Thêm nút "Lên đầu trang" (.back-top) ở góc phải dưới, hiện khi cuộn xuống.
   - Cần các symbol #bot-mini và #i-menu trong SVG sprite của trang; thiếu thì script tự thêm.
   ========================================================================== */
(function () {
  'use strict';

  /* ---------- Cấu hình menu: sửa ở đây ---------- */
  var MENU = [
    { href: 'san-pham.html',      label: 'Sản phẩm' },
    { href: 'hoc-cung-genu.html', label: 'Học cùng Genu' },
    { href: 'ung-dung.html',      label: 'Ứng dụng' },
    { href: 've-chung-toi.html',  label: 'Về chúng tôi' },
    { href: 'ho-tro.html',        label: 'Hỗ trợ' }
  ];
  var CTA = { href: 'dat-truoc.html', label: 'Đăng ký sớm' };
  var HOME = 'index.html';

  var esc = function (s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  };

  /* Tên file của trang hiện tại: "/ver02/san-pham.html?x#y" → "san-pham.html"; "/" → "index.html" */
  function currentPage() {
    var file = decodeURIComponent(location.pathname.split('/').pop() || '');
    return file || HOME;
  }

  /* Tạo HTML header. opts: { current, menuId, logoHref } */
  function html(opts) {
    opts = opts || {};
    var current = opts.current || currentPage();
    var menuId = opts.menuId || 'nav-menu';
    var isHome = current === HOME;
    /* "#top" luôn cuộn về đầu trang (chuẩn HTML), kể cả khi không có phần tử id="top" */
    var logoHref = opts.logoHref || (isHome ? '#top' : HOME);
    var logoLabel = logoHref === '#top' ? 'Genu – về đầu trang' : 'Genu – về trang chủ';
    var cur = function (href) { return href === current ? ' aria-current="page"' : ''; };

    var links = MENU.map(function (m) {
      return '      <li><a href="' + esc(m.href) + '"' + cur(m.href) + '>' + esc(m.label) + '</a></li>';
    }).join('\n');

    return [
      '<header class="site-header" data-intro>',
      '  <nav class="nav" aria-label="Điều hướng chính">',
      '    <a class="logo" href="' + esc(logoHref) + '" aria-label="' + logoLabel + '">',
      '      <svg class="logo-bot" aria-hidden="true"><use href="#bot-mini"/></svg>',
      '      <span>Genu</span>',
      '    </a>',
      '    <ul class="nav-links" id="' + esc(menuId) + '">',
      links,
      '    </ul>',
      '    <div class="nav-end">',
      '      <a class="btn btn-sm btn-sky" href="' + esc(CTA.href) + '"' + cur(CTA.href) + '>' + esc(CTA.label) + '</a>',
      '      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="' + esc(menuId) + '" aria-label="Mở menu">',
      '        <svg class="ic" aria-hidden="true"><use href="#i-menu"/></svg>',
      '      </button>',
      '    </div>',
      '  </nav>',
      '</header>'
    ].join('\n');
  }

  /* Bảo đảm sprite có đủ icon header cần (trang mới quên chép sprite vẫn hiện đúng) */
  var SYMBOLS = {
    'bot-mini': '<symbol id="bot-mini" viewBox="0 0 120 110"><line x1="60" y1="24" x2="60" y2="10" stroke="#23305C" stroke-width="5" stroke-linecap="round"/><circle cx="60" cy="9" r="7" fill="var(--bot, #4FB3FF)" stroke="#23305C" stroke-width="3.5"/><rect x="5" y="46" width="18" height="30" rx="9" fill="var(--bot, #4FB3FF)" stroke="#23305C" stroke-width="4.5"/><rect x="97" y="46" width="18" height="30" rx="9" fill="var(--bot, #4FB3FF)" stroke="#23305C" stroke-width="4.5"/><rect x="14" y="24" width="92" height="78" rx="39" fill="#fff" stroke="#23305C" stroke-width="5"/><rect x="26" y="38" width="68" height="50" rx="25" fill="#1F2A55"/><ellipse cx="47" cy="60" rx="6.5" ry="8.5" fill="#7CF3FF"/><ellipse cx="73" cy="60" rx="6.5" ry="8.5" fill="#7CF3FF"/><path d="M52 73 Q60 80 68 73" fill="none" stroke="#7CF3FF" stroke-width="4" stroke-linecap="round"/></symbol>',
    'i-menu': '<symbol id="i-menu" viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></symbol>'
  };
  function ensureSymbols() {
    var missing = Object.keys(SYMBOLS).filter(function (id) { return !document.getElementById(id); });
    if (!missing.length) return;
    var holder = document.createElement('div');
    holder.innerHTML = '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>' +
      missing.map(function (id) { return SYMBOLS[id]; }).join('') + '</defs></svg>';
    document.body.insertBefore(holder.firstChild, document.body.firstChild);
  }

  /* Hành vi: menu mobile + đổ bóng khi cuộn */
  function bind(header) {
    var toggle = header.querySelector('.nav-toggle');
    var menu = header.querySelector('.nav-links');
    var setMenu = function (open) {
      header.classList.toggle('menu-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Đóng menu' : 'Mở menu');
    };
    toggle.addEventListener('click', function () { setMenu(toggle.getAttribute('aria-expanded') !== 'true'); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && header.classList.contains('menu-open')) { setMenu(false); toggle.focus(); }
    });
    document.addEventListener('click', function (e) {
      if (header.classList.contains('menu-open') && !header.contains(e.target)) setMenu(false);
    });

    if (header.dataset.static === undefined) {
      var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 30); };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }
  }

  /* Nút "Lên đầu trang": góc phải dưới, hiện khi đã cuộn xuống quá BACK_TOP_AFTER px, bấm thì cuộn về đầu trang.
     Gắn vào cuối <body> khi trang đọc xong (để nằm cuối thứ tự phím Tab). Kiểu dáng: .back-top trong style.css */
  var BACK_TOP_AFTER = 600;
  function backToTop() {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'back-top';
    btn.setAttribute('aria-label', 'Lên đầu trang');
    btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
    document.body.appendChild(btn);

    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    btn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
      // Đưa focus về đầu trang (logo) để người dùng bàn phím tiếp tục từ trên cùng
      var logo = document.querySelector('.site-header .logo');
      if (logo) logo.focus({ preventScroll: true });
    });
    var onScroll = function () { btn.classList.toggle('is-visible', window.scrollY > BACK_TOP_AFTER); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* Dùng lại được ở nơi khác (vd. ui-kit.html): GenuHeader.html({...}), GenuHeader.bind(el) */
  window.GenuHeader = { MENU: MENU, CTA: CTA, html: html, bind: bind };

  /* Chèn header vào đúng chỗ đặt thẻ <script> */
  var me = document.currentScript;
  if (!me || me.hasAttribute('data-no-render')) return;
  ensureSymbols();
  me.insertAdjacentHTML('beforebegin', html({
    current: me.getAttribute('data-current') || undefined,
    menuId: me.getAttribute('data-menu-id') || undefined
  }));
  var header = me.previousElementSibling;
  if (me.hasAttribute('data-static')) header.setAttribute('data-static', '');
  bind(header);

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', backToTop);
  else backToTop();
})();
