/* ==========================================================================
   GENU – Trang Sản phẩm: hiệu ứng riêng (GSAP 3 + ScrollTrigger)
   - Mục 2 "Genu đang nghĩ gì": gương mặt đổi biểu cảm, tự chuyển trạng thái
   - Mục 4 "Giai đoạn 2": khung ảnh bật lên, biểu tượng STEM bay lơ lửng
   - Mục 5 "Thông số": vẽ đường kích thước, các dòng thông số lần lượt hiện
   Phần dùng chung (header, hero, reveal, tiêu đề, khung chat AI) nằm ở main.js.
   ========================================================================== */
(function () {
  'use strict';

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = !!window.gsap;
  if (hasGsap && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

  /* ======================================================================
     MỤC 2: GENU ĐANG NGHĨ GÌ
     ====================================================================== */
  const think = $('.think');
  if (think) {
    const INTERVAL = 4200; // ms mỗi trạng thái
    const face = $('.think-face', think);
    const device = $('.think-device', think);
    const labelText = $('.think-label-text', think);
    const label = $('.think-label', think);
    const tabs = $$('.think-state', think);
    const part = (s) => $$(s, face);
    const parts = {
      eyes: part('.tf-eyes'), eye: part('.tf-eye'), happy: part('.tf-happy'), smile: part('.tf-smile'),
      mouth: part('.tf-mouth'), o: part('.tf-o'), waves: part('.tf-wave'), dots: part('.tf-dots circle'),
      hearts: part('.tf-heart'), cheeks: part('.tf-cheek'),
    };
    const svgParts = Object.values(parts).flat();
    const allParts = svgParts.concat(device);

    let idx = 0, loop = null, progress = null, hovered = false, visible = false;
    const autoplay = hasGsap && !reduce;
    if (autoplay) think.classList.add('is-autoplay');
    else face.classList.add('is-static');

    // Chuyển động lặp riêng cho từng trạng thái (chỉ khi có GSAP và không giảm chuyển động)
    const motions = {
      listen() {
        const tl = gsap.timeline({ repeat: -1 });
        tl.fromTo(parts.waves, { scale: 0.7, autoAlpha: 0 }, { scale: 1.08, autoAlpha: 1, duration: 0.7, stagger: { each: 0.12, from: 'start' }, ease: 'sine.out' })
          .to(parts.waves, { autoAlpha: 0, duration: 0.4 }, '+=0.15');
        gsap.to(parts.eye, { scale: 1.12, duration: 0.5, ease: 'back.out(2)' });
        gsap.to(device, { rotate: -3, duration: 1.6, ease: 'sine.inOut', yoyo: true, repeat: -1 });
        return tl;
      },
      think() {
        const tl = gsap.timeline({ repeat: -1 });
        tl.to(parts.dots, { y: -10, duration: 0.28, stagger: 0.14, ease: 'sine.out', yoyo: true, repeat: 1 });
        gsap.to(parts.eyes, { x: 12, y: -14, duration: 0.5, ease: 'power2.out' });
        gsap.to(parts.eye, { scaleY: 0.86, duration: 0.5 });
        gsap.to(parts.eyes, { x: -4, duration: 1.4, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 0.6 });
        return tl;
      },
      talk() {
        const tl = gsap.timeline({ repeat: -1 });
        tl.to(parts.mouth, { scaleY: () => gsap.utils.random(0.25, 1.15), scaleX: () => gsap.utils.random(0.85, 1.1), duration: 0.14, ease: 'sine.inOut', repeat: 9, repeatRefresh: true, yoyo: true })
          .to(parts.mouth, { scaleY: 0.3, duration: 0.2 })
          .to({}, { duration: 0.35 });
        return tl;
      },
      happy() {
        const tl = gsap.timeline({ repeat: -1 });
        tl.fromTo(parts.hearts, { y: 14, scale: 0.4, autoAlpha: 0 }, { y: -24, scale: 1, autoAlpha: 1, duration: 0.9, stagger: 0.18, ease: 'back.out(2)' })
          .to(parts.hearts, { autoAlpha: 0, y: -40, duration: 0.5, stagger: 0.1 }, '+=0.2');
        gsap.to(parts.cheeks, { scale: 1.35, duration: 0.4, ease: 'back.out(3)' });
        gsap.to(parts.smile, { scaleX: 1.25, scaleY: 1.3, duration: 0.4, ease: 'back.out(3)' });
        gsap.to(device, { y: -10, duration: 0.45, ease: 'power2.out', yoyo: true, repeat: -1, repeatDelay: 0.2 });
        return tl;
      },
    };

    // Chớp mắt thỉnh thoảng (trừ lúc đang vui vì mắt cười)
    let blink = null;
    const startBlink = () => {
      if (!autoplay) return;
      blink = gsap.timeline({ repeat: -1, repeatDelay: 2.2, delay: 1 })
        .to(parts.eye, { scaleY: 0.1, duration: 0.08, ease: 'power1.in' })
        .to(parts.eye, { scaleY: 1, duration: 0.14, ease: 'power1.out' });
    };

    const setState = (i) => {
      idx = (i + tabs.length) % tabs.length;
      const tab = tabs[idx];
      const state = tab.dataset.state;
      tabs.forEach((t, k) => {
        t.classList.toggle('is-active', k === idx);
        t.setAttribute('aria-selected', String(k === idx));
      });
      label.style.setProperty('--think-c', getComputedStyle(tab).getPropertyValue('--c'));
      labelText.textContent = tab.dataset.label;

      if (hasGsap) {
        if (loop) loop.kill();
        if (blink) { blink.kill(); blink = null; }
        gsap.killTweensOf(allParts);
        gsap.set(allParts, { clearProps: 'transform,opacity,visibility' });
        gsap.set(svgParts, { transformOrigin: '50% 50%' }); // GSAP tự tính tâm cho phần tử SVG
      }
      face.dataset.state = state; // CSS bật/tắt bộ phận theo trạng thái

      if (autoplay) {
        loop = motions[state]();
        if (state !== 'happy') startBlink();
        gsap.fromTo(label, { scale: 0.9 }, { scale: 1, duration: 0.4, ease: 'back.out(3)' });
        gsap.fromTo($('.think-ic', tab), { rotate: -14 }, { rotate: 0, duration: 0.6, ease: 'elastic.out(1, 0.4)' });
      }
      runProgress();
    };

    // Hẹn giờ sang trạng thái tiếp theo (setTimeout, có tạm dừng/tiếp tục);
    // thanh tiến độ trên thẻ đang chọn chạy bằng CSS animation cùng thời lượng.
    think.style.setProperty('--think-interval', INTERVAL + 'ms');
    let remaining = INTERVAL, startedAt = 0;
    const runProgress = () => {
      if (!autoplay) return;
      clearTimeout(progress);
      $$('.think-progress', think).forEach((p) => { p.style.animation = 'none'; void p.offsetWidth; p.style.animation = ''; });
      remaining = INTERVAL; progress = null;
      syncPause();
    };
    const syncPause = () => {
      if (!autoplay) return;
      const paused = hovered || !visible;
      think.classList.toggle('is-paused', paused);
      if (paused) {
        if (progress) { clearTimeout(progress); progress = null; remaining -= performance.now() - startedAt; }
      } else if (!progress) {
        startedAt = performance.now();
        progress = setTimeout(() => { progress = null; setState(idx + 1); }, Math.max(0, remaining));
      }
    };

    tabs.forEach((t, i) => {
      t.addEventListener('click', () => setState(i));
      t.addEventListener('keydown', (e) => { // mũi tên lên/xuống chuyển tab
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); setState(i + 1); tabs[idx].focus(); }
        if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); setState(i - 1); tabs[idx].focus(); }
      });
    });
    const grid = $('.think-grid', think);
    grid.addEventListener('mouseenter', () => { hovered = true; syncPause(); });
    grid.addEventListener('mouseleave', () => { hovered = false; syncPause(); });
    new IntersectionObserver((en) => { visible = en[0].isIntersecting; syncPause(); }, { threshold: 0.3 }).observe(grid);

    setState(0);
  }

  if (!hasGsap || !window.ScrollTrigger || reduce) return;

  /* ======================================================================
     HERO: các ý nổi bật hiện lần lượt sau phần giới thiệu
     ====================================================================== */
  gsap.from('.hero-facts li', { y: 20, autoAlpha: 0, scale: 0.8, stagger: 0.1, duration: 0.6, ease: 'back.out(2)', delay: 1.6, clearProps: 'transform' });

  /* ======================================================================
     MỤC 4: GIAI ĐOẠN 2
     ====================================================================== */
  const phase = $('.phase');
  if (phase) {
    // Khung ảnh nghiêng nhẹ rồi về thẳng khi cuộn tới, các biểu tượng STEM bật ra
    gsap.from('.phase-media', {
      rotate: -4, scale: 0.9, duration: 1, ease: 'back.out(1.5)', clearProps: 'transform',
      scrollTrigger: { trigger: '.phase-visual', start: 'top 80%', once: true },
    });
    gsap.from('.stem-float', {
      scale: 0, rotate: -90, duration: 0.6, stagger: 0.12, delay: 0.3, ease: 'back.out(2.4)',
      scrollTrigger: { trigger: '.phase-visual', start: 'top 80%', once: true },
      onComplete() { // sau đó bay lơ lửng
        $$('.stem-float', phase).forEach((el, i) => {
          gsap.to(el, { y: gsap.utils.random(-12, -6), rotate: gsap.utils.random(-12, 12), duration: gsap.utils.random(1.6, 2.6), ease: 'sine.inOut', yoyo: true, repeat: -1, delay: i * 0.2 });
        });
      },
    });
    gsap.to('.phase-badge.soon', { scale: 1.06, duration: 0.8, ease: 'sine.inOut', yoyo: true, repeat: -1 });
  }

  /* ======================================================================
     MỤC 5: THÔNG SỐ KỸ THUẬT
     ====================================================================== */
  const specs = $('.specs');
  if (specs) {
    // Vẽ đường kích thước
    $$('.specs-dims .dim-line', specs).forEach((p) => {
      const len = p.getTotalLength();
      gsap.fromTo(p, { strokeDasharray: len, strokeDashoffset: len }, {
        strokeDashoffset: 0, duration: 1.1, ease: 'power2.inOut',
        scrollTrigger: { trigger: '.specs-media', start: 'top 75%', once: true },
        onComplete: () => gsap.set(p, { clearProps: 'strokeDasharray,strokeDashoffset' }),
      });
    });
    gsap.from('.dim-label', {
      autoAlpha: 0, scale: 0.6, duration: 0.5, stagger: 0.15, delay: 0.9, ease: 'back.out(2)',
      scrollTrigger: { trigger: '.specs-media', start: 'top 75%', once: true },
    });
    gsap.from('.specs-media img', {
      y: 40, scale: 0.9, autoAlpha: 0, duration: 1, ease: 'back.out(1.4)',
      scrollTrigger: { trigger: '.specs-media', start: 'top 80%', once: true },
    });
    gsap.to('.specs-media img', { y: -10, duration: 2, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 1 });
    gsap.from('.spec-swatches li', {
      scale: 0, autoAlpha: 0, stagger: 0.08, duration: 0.5, ease: 'back.out(2.4)',
      scrollTrigger: { trigger: '.spec-swatches', start: 'top 92%', once: true },
    });
    // Từng nhóm và từng dòng thông số hiện lần lượt
    $$('.spec-group', specs).forEach((g) => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: g, start: 'top 85%', once: true } });
      tl.from(g, { y: 40, autoAlpha: 0, duration: 0.6, ease: 'power3.out', clearProps: 'transform' })
        .from($('.spec-ic', g), { scale: 0, rotate: -90, duration: 0.5, ease: 'back.out(2.4)' }, 0.15)
        .from($$('.spec-row', g), { x: 30, autoAlpha: 0, stagger: 0.07, duration: 0.45, ease: 'power2.out', clearProps: 'transform' }, 0.2);
    });
  }
})();
