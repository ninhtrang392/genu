/* ==========================================================================
   GENU – Trang Ứng dụng cho bố mẹ: hiệu ứng riêng (GSAP 3 + ScrollTrigger)
   - Mở đầu: tag "Sắp ra mắt" bật lên + chấm lan toả, điện thoại nghiêng theo chuột,
     thẻ thông báo lần lượt đổi nội dung
   - "Vì sao có ứng dụng": hai thẻ so sánh Trước đây / Với Genu lần lượt trượt vào
   - "Ứng dụng dùng để làm gì": demo 4 chức năng, bấm nút để đổi màn hình điện thoại và mô tả
   Phần dùng chung (header, tiêu đề, reveal, điện thoại bật lên, phiếu đăng ký) nằm ở main.js.
   ========================================================================== */
(function () {
  'use strict';

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ======================================================================
     DEMO "ỨNG DỤNG DÙNG ĐỂ LÀM GÌ": bấm nút chức năng → đổi màn hình điện thoại + mô tả
     Phần chuyển tab chạy được cả khi không có GSAP; có GSAP thì thêm hiệu ứng và tự chuyển.
     ====================================================================== */
  const demo = $('.demo');
  if (demo) {
    const AUTO = 6; // giây mỗi chức năng khi tự chuyển
    const tabs = $$('.demo-tab', demo);
    const screens = $$('.demo-screen', demo);
    const infos = $$('.demo-info-item', demo);
    const anim = !!window.gsap && !reduce;
    let cur = 0, swap = null, timer = null, autoOn = anim;

    // Nội dung trong màn hình lần lượt hiện: các khối trượt lên, cột/thanh tiến độ "lớn dần", ô icon bật lên
    const enter = (screen) => {
      const tl = gsap.timeline();
      tl.fromTo($$('[data-in]', screen), { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.45, stagger: 0.06, ease: 'power2.out' });
      const bars = $$('.dm-bar i', screen), progs = $$('.dm-prog i', screen), star = $('.dm-wallet-n .ic', screen);
      const pops = $$('.dm-kpi-ic, .dm-medal-ic, .dm-menu-ic', screen);
      if (bars.length) tl.fromTo(bars, { scaleY: 0 }, { scaleY: 1, duration: 0.6, stagger: 0.05, ease: 'back.out(2.2)' }, 0.25);
      if (progs.length) tl.fromTo(progs, { scaleX: 0 }, { scaleX: (i, el) => parseFloat(getComputedStyle(el.parentNode).getPropertyValue('--v')) || 0.5, duration: 0.8, stagger: 0.1, ease: 'power3.out' }, 0.35);
      if (pops.length) tl.fromTo(pops, { scale: 0.4, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.5, stagger: 0.05, ease: 'back.out(2.6)' }, 0.3);
      if (star) tl.fromTo(star, { scale: 0, rotate: -120 }, { scale: 1, rotate: 0, duration: 0.8, ease: 'elastic.out(1, 0.5)' }, 0.25);
      return tl;
    };

    // Vạch tiến độ trên nút đang chọn; chạy hết thì sang chức năng kế tiếp
    const startAuto = () => {
      if (timer) timer.kill();
      gsap.set(tabs.map((t) => $('i', t)), { scaleX: 0 });
      if (!autoOn) return;
      timer = gsap.fromTo($('i', tabs[cur]), { scaleX: 0 }, { scaleX: 1, duration: AUTO, ease: 'none', onComplete: () => show((cur + 1) % tabs.length) });
    };

    const show = (i, byUser) => {
      if (byUser && anim) autoOn = false; // người dùng đã tự chọn → thôi tự chuyển
      if (i === cur) { if (anim) startAuto(); return; }
      const dir = i > cur ? 1 : -1, prev = cur;
      cur = i;
      tabs.forEach((t, k) => { t.classList.toggle('is-active', k === i); t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
      infos.forEach((el, k) => el.classList.toggle('is-active', k === i));
      if (!anim) { screens.forEach((el, k) => el.classList.toggle('is-active', k === i)); return; }

      if (swap) swap.progress(1); // đang chuyển dở thì cho xong ngay
      const out = screens[prev], inn = screens[i];
      inn.classList.add('is-active');
      swap = gsap.timeline()
        .to(out, { xPercent: -28 * dir, autoAlpha: 0, duration: 0.3, ease: 'power2.in', onComplete: () => { out.classList.remove('is-active'); gsap.set(out, { clearProps: 'all' }); } })
        .fromTo(inn, { xPercent: 28 * dir, autoAlpha: 0 }, { xPercent: 0, autoAlpha: 1, duration: 0.45, ease: 'power3.out' }, 0.18)
        .add(enter(inn), 0.3);
      gsap.fromTo(infos[i].children, { y: 22, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.5, stagger: 0.08, ease: 'power3.out', overwrite: true });
      gsap.fromTo('.demo-phone', { rotate: 2.5 * dir }, { rotate: 0, duration: 0.9, ease: 'elastic.out(1, 0.5)', overwrite: true });
      startAuto();
    };

    tabs.forEach((t, i) => {
      t.addEventListener('click', () => show(i, true));
      // Bàn phím: mũi tên trái/phải, Home, End để đổi chức năng
      t.addEventListener('keydown', (e) => {
        const n = tabs.length;
        const to = e.key === 'ArrowRight' ? (i + 1) % n : e.key === 'ArrowLeft' ? (i - 1 + n) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1;
        if (to < 0) return;
        e.preventDefault(); show(to, true); tabs[to].focus();
      });
    });

    if (anim && window.ScrollTrigger) {
      gsap.registerPlugin(ScrollTrigger);
      // Lần đầu cuộn tới: điện thoại bật lên, nội dung màn hình đầu tiên chạy vào
      gsap.timeline({ scrollTrigger: { trigger: '.demo-stage', start: 'top 78%', once: true } })
        .fromTo('.demo-blob', { scale: 0 }, { scale: 1, duration: 1, ease: 'elastic.out(1, 0.6)' })
        .fromTo('.demo-phone', { y: 120, rotate: 8, autoAlpha: 0 }, { y: 0, rotate: 0, autoAlpha: 1, duration: 0.9, ease: 'back.out(1.4)' }, 0.1)
        .add(enter(screens[0]), 0.5);
      // Chỉ tự chuyển khi mục đang nằm trong màn hình và chuột không rê trên demo
      let inView = false, hover = false;
      const sync = () => { if (timer) timer.paused(!inView || hover); };
      ScrollTrigger.create({ trigger: demo, start: 'top 75%', end: 'bottom 25%', onToggle: (self) => { inView = self.isActive; if (inView && !timer) startAuto(); sync(); } });
      demo.addEventListener('pointerenter', () => { hover = true; sync(); });
      demo.addEventListener('pointerleave', () => { hover = false; sync(); });
    }
  }

  // Không có GSAP hoặc người dùng muốn giảm chuyển động → trang hiển thị tĩnh
  if (!window.gsap || reduce) return;
  if (window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

  /* ======================================================================
     1. MỞ ĐẦU
     ====================================================================== */
  // Tag "Sắp ra mắt": bật lên, chấm tròn có vòng lan toả lặp lại
  if ($('.soon-tag')) {
    gsap.from('.soon-tag', { scale: 0, rotate: -10, duration: 0.6, delay: 0.45, ease: 'back.out(2)', clearProps: 'transform' });
    gsap.fromTo('.soon-dot i', { scale: 1, opacity: 0.5 }, { scale: 3, opacity: 0, duration: 1.5, ease: 'power1.out', repeat: -1, repeatDelay: 0.3 });
  }

  // Điện thoại nghiêng nhẹ theo con trỏ chuột
  const hero = $('.app-hero');
  const phone = hero && $('.phone', hero);
  if (phone && finePointer) {
    gsap.set(phone, { transformPerspective: 900 });
    const rotX = gsap.quickTo(phone, 'rotationX', { duration: 0.6, ease: 'power3' });
    const rotY = gsap.quickTo(phone, 'rotationY', { duration: 0.6, ease: 'power3' });
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      rotY(((e.clientX - r.left) / r.width - 0.5) * 16);
      rotX(-((e.clientY - r.top) / r.height - 0.5) * 12);
    });
    hero.addEventListener('pointerleave', () => { rotX(0); rotY(0); });
  }

  // Thẻ thông báo cạnh điện thoại: lần lượt đổi nội dung (thêm/sửa câu ở mảng NOTES)
  const note = hero && $('.notify p', hero);
  if (note) {
    const NOTES = [
      '<b>Bé Bi vừa nhận 3 sao!</b><br/>Hoàn thành bài “Con vật”',
      '<b>Bi đã học xong hôm nay</b><br/>20 phút, làm đúng 8/10 câu',
      '<b>Sắp đến giờ học</b><br/>Tiếng Anh lúc 19:00',
    ];
    let i = 0;
    gsap.timeline({ repeat: -1, delay: 5, repeatDelay: 3.4 })
      .to(note, { autoAlpha: 0, y: 8, duration: 0.3, ease: 'power2.in', onComplete: () => { i = (i + 1) % NOTES.length; note.innerHTML = NOTES[i]; } })
      .fromTo(note, { autoAlpha: 0, y: -8 }, { autoAlpha: 1, y: 0, duration: 0.45, ease: 'back.out(2)', immediateRender: false });
  }

  /* ======================================================================
     2. VÌ SAO CÓ ỨNG DỤNG: so sánh Trước đây / Với Genu
     Thẻ "Trước đây" trượt vào, các ý hiện dần → thẻ "Với Genu" trượt vào, dấu tích nảy từng cái
     ====================================================================== */
  const compare = $('.compare');
  if (compare && window.ScrollTrigger) {
    const before = $('.is-before', compare), after = $('.is-after', compare);
    const mm = gsap.matchMedia();
    // wide = hai thẻ nằm ngang; ngược lại xếp dọc nên trượt theo chiều dọc
    mm.add({ wide: '(min-width: 900px)', narrow: '(max-width: 899px)' }, (ctx) => {
      const wide = ctx.conditions.wide;
      const off = (d) => (wide ? { x: d * 80, y: 0 } : { x: 0, y: d * -40 });
      gsap.timeline({ scrollTrigger: { trigger: compare, start: 'top 78%', once: true } })
        .fromTo(before, { ...off(-1), autoAlpha: 0 }, { x: 0, y: 0, autoAlpha: 1, duration: 0.7, ease: 'power3.out' })
        .fromTo($$('li', before), { x: -18, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.4, stagger: 0.12, ease: 'power2.out' }, '-=0.3')
        .fromTo(after, { ...off(1), autoAlpha: 0, scale: 0.94 }, { x: 0, y: 0, autoAlpha: 1, scale: 1, duration: 0.8, ease: 'back.out(1.5)' }, '-=0.35')
        .fromTo($$('li', after), { x: 18, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.45, stagger: 0.16, ease: 'power2.out' }, '-=0.35')
        .fromTo($$('li .ic', after), { scale: 0 }, { scale: 1, duration: 0.5, stagger: 0.16, ease: 'back.out(3.5)' }, '<');
      return () => gsap.set([before, after, ...$$('li, li .ic', compare)], { clearProps: 'all' });
    });
  }
})();
