/* ==========================================================================
   GENU – Trang Sản phẩm: hiệu ứng riêng (GSAP 3 + ScrollTrigger)
   - Mục 2 "Làm quen với người bạn Genu": gương mặt đổi biểu cảm theo 4 tính năng, tự chuyển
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
     MỤC 2: LÀM QUEN VỚI NGƯỜI BẠN GENU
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
      o: part('.tf-o'), worry: part('.tf-worry'), cheeks: part('.tf-cheek'),
      bell: part('.tf-bell'), rings: part('.tf-ring'),
      hearts: part('.tf-heart'), bits: part('.tf-bit'),
      notes: part('.tf-note'),
      cloud: part('.tf-cloud'), bolt: part('.tf-bolt'), drops: part('.tf-drop'),
    };
    const svgParts = Object.values(parts).flat();
    const allParts = svgParts.concat(device);
    const stage = $('.think-scene', think);
    const props = $('.think-props', think);
    const pq = (s) => (props ? $$(s, props) : []);
    // Chỉ các phần tử có class mới được tạo chuyển động. Phần tử mang sẵn thuộc tính transform
    // (tờ lịch nghiêng, đầu nốt nhạc) không có class, để clearProps không xoá mất transform đó.
    const propEls = pq('.tp-set, .tp-set [class]');

    let idx = 0, loop = null, progress = null, hovered = false, visible = false;
    const autoplay = hasGsap && !reduce;
    if (autoplay) think.classList.add('is-autoplay');
    else face.classList.add('is-static');

    // Chuyển động lặp riêng cho từng tính năng (chỉ khi có GSAP và không giảm chuyển động)
    const motions = {
      // Nhắc lịch: chuông lắc qua lại, sóng âm toả ra, đầu Genu rung nhẹ
      remind() {
        gsap.set(parts.bell, { transformOrigin: '50% 0%' });
        const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.7 });
        [16, -14, 11, -8, 5, 0].forEach((r) => tl.to(parts.bell, { rotate: r, duration: 0.12, ease: 'sine.inOut' }));
        tl.fromTo(parts.rings, { autoAlpha: 0, scale: 0.6 }, { autoAlpha: 1, scale: 1.1, duration: 0.35, ease: 'sine.out' }, 0)
          .to(parts.rings, { autoAlpha: 0, duration: 0.3 }, 0.45)
          .to(device, { x: 4, duration: 0.06, repeat: 5, yoyo: true, ease: 'sine.inOut' }, 0);
        gsap.to(parts.eye, { scale: 1.15, duration: 0.5, ease: 'back.out(2)' });
        return tl;
      },
      // Chúc mừng: pháo giấy bung ra rồi rơi, tim bay lên, Genu nhún nhảy
      cheer() {
        const tl = gsap.timeline({ repeat: -1 });
        tl.fromTo(parts.bits, { y: 24, scale: 0, rotate: 0, autoAlpha: 0 }, { y: -6, scale: 1, rotate: () => gsap.utils.random(-160, 160), autoAlpha: 1, duration: 0.5, stagger: { each: 0.05, from: 'random' }, ease: 'back.out(3)' })
          .to(parts.bits, { y: 40, rotate: '+=120', autoAlpha: 0, duration: 1, stagger: { each: 0.04, from: 'random' }, ease: 'power1.in' }, 0.9)
          .fromTo(parts.hearts, { y: 14, scale: 0.4, autoAlpha: 0 }, { y: -24, scale: 1, autoAlpha: 1, duration: 0.9, stagger: 0.18, ease: 'back.out(2)' }, 0.2)
          .to(parts.hearts, { autoAlpha: 0, y: -40, duration: 0.5, stagger: 0.1 }, 1.6);
        gsap.to(parts.cheeks, { scale: 1.35, duration: 0.4, ease: 'back.out(3)' });
        gsap.to(parts.smile, { scaleX: 1.25, scaleY: 1.3, duration: 0.4, ease: 'back.out(3)' });
        gsap.to(device, { y: -10, duration: 0.45, ease: 'power2.out', yoyo: true, repeat: -1, repeatDelay: 0.2 });
        return tl;
      },
      // Bật nhạc: nốt nhạc lần lượt bay lên, đầu và mắt lắc lư theo nhịp
      music() {
        const tl = gsap.timeline({ repeat: -1 });
        tl.fromTo(parts.notes, { y: 18, rotate: -12, autoAlpha: 0 }, { y: -6, rotate: 8, autoAlpha: 1, duration: 0.7, stagger: 0.3, ease: 'sine.out' })
          .to(parts.notes, { y: -26, rotate: -6, autoAlpha: 0, duration: 0.6, stagger: 0.3, ease: 'sine.in' }, 0.8);
        gsap.fromTo(device, { rotate: -4 }, { rotate: 4, duration: 0.5, ease: 'sine.inOut', yoyo: true, repeat: -1 });
        gsap.fromTo(parts.eyes, { x: -6 }, { x: 6, duration: 0.5, ease: 'sine.inOut', yoyo: true, repeat: -1 });
        gsap.to(parts.smile, { scaleX: 1.15, scaleY: 1.2, duration: 0.4, ease: 'back.out(3)' });
        return tl;
      },
      // Cảnh báo thời tiết: mưa rơi, sấm loé làm Genu giật mình, mắt nhìn lên đám mây
      weather() {
        const tl = gsap.timeline({ repeat: -1 });
        tl.fromTo(parts.drops, { y: -8, autoAlpha: 1 }, { y: 20, autoAlpha: 0, duration: 0.6, ease: 'power1.in', stagger: { each: 0.2, repeat: 3 } })
          .fromTo(parts.bolt, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.07, repeat: 4, yoyo: true }, 0.4)
          .to(device, { x: 3, duration: 0.05, repeat: 5, yoyo: true }, 0.4)
          .to(parts.bolt, { autoAlpha: 0, duration: 0.3 }, 1.6);
        gsap.to(parts.eyes, { x: 12, y: -12, duration: 0.5, ease: 'power2.out' });
        gsap.to(parts.cloud, { x: -6, duration: 1.6, ease: 'sine.inOut', yoyo: true, repeat: -1 });
        return tl;
      },
    };

    // Đồ vật bay bên cạnh Genu: chuyển động lặp cho từng tính năng
    const propMotions = {
      // Lịch lơ lửng, ô ngày được đánh dấu bật lên, đồng hồ reo, kim phút quay, tia sáng loé
      remind() {
        const [cal, check, clockEl, min, sparks] = ['.tp-remind .tp-cal', '.tp-remind .tp-check', '.tp-remind .tp-clock', '.tp-remind .tp-min', '.tp-remind .tp-sparks path'].map(pq);
        gsap.to(cal, { y: -8, rotate: 2, transformOrigin: '50% 50%', duration: 1.6, ease: 'sine.inOut', yoyo: true, repeat: -1 });
        gsap.to(min, { rotation: 360, svgOrigin: '304 372', duration: 4, ease: 'none', repeat: -1 });
        const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.6 });
        tl.fromTo(check, { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: 0.45, ease: 'back.out(3)' })
          .fromTo(sparks, { autoAlpha: 0, scale: 0.4, transformOrigin: '100% 100%' }, { autoAlpha: 1, scale: 1, duration: 0.35, stagger: 0.06, ease: 'back.out(2.5)' }, 0.1);
        [9, -9, 8, -8, 6, -6, 3, 0].forEach((r) => tl.to(clockEl, { rotate: r, transformOrigin: '50% 60%', duration: 0.06, ease: 'sine.inOut' }, r === 9 ? 0.2 : '>'));
        tl.to(sparks, { autoAlpha: 0.35, duration: 0.6 }, '+=0.3');
        return tl;
      },
      // Nắp hộp quà bật lên, sao và pháo giấy bung ra rồi rơi, nắp đóng lại
      cheer() {
        const [box, lid, stars, bits, sparks] = ['.tp-cheer .tp-gift-box', '.tp-cheer .tp-gift-lid', '.tp-cheer .tp-star', '.tp-cheer .tp-bit', '.tp-cheer .tp-sparks path'].map(pq);
        const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.3 });
        tl.to(box, { scaleY: 0.92, scaleX: 1.04, transformOrigin: '50% 100%', duration: 0.25, ease: 'power2.in' })
          .to(box, { scaleY: 1, scaleX: 1, duration: 0.5, ease: 'elastic.out(1, 0.4)' })
          .to(lid, { y: -46, rotate: -14, transformOrigin: '0% 100%', duration: 0.4, ease: 'back.out(2)' }, '<')
          .fromTo(stars, { scale: 0, y: 60, rotate: 0, transformOrigin: '50% 50%' }, { scale: 1, y: 0, rotate: 144, duration: 0.6, stagger: 0.1, ease: 'back.out(2)' }, '<0.05')
          .fromTo(bits, { scale: 0, y: 80, autoAlpha: 1, transformOrigin: '50% 50%' }, { scale: 1, y: 0, rotate: () => gsap.utils.random(-180, 180), duration: 0.5, stagger: { each: 0.04, from: 'random' }, ease: 'back.out(2)' }, '<')
          .fromTo(sparks, { autoAlpha: 0, scale: 0.4, transformOrigin: '100% 100%' }, { autoAlpha: 1, scale: 1, duration: 0.3, stagger: 0.05, ease: 'back.out(2.5)' }, '<')
          .to(bits, { y: 70, autoAlpha: 0, rotate: '+=120', duration: 1.1, stagger: { each: 0.04, from: 'random' }, ease: 'power1.in' }, '+=0.5')
          .to(stars, { scale: 0, duration: 0.3, stagger: 0.08, ease: 'back.in(2)' }, '<0.6')
          .to(sparks, { autoAlpha: 0, duration: 0.3 }, '<')
          .to(lid, { y: 0, rotate: 0, duration: 0.45, ease: 'bounce.out' }, '<');
        return tl;
      },
      // Nốt nhạc lớn nhún theo nhịp, nốt nhỏ lần lượt bay lên, sóng âm toả ra
      music() {
        const [big, notes, waves] = ['.tp-music .tp-bignote', '.tp-music .tp-note', '.tp-music .tp-wave'].map(pq);
        gsap.fromTo(big, { rotate: -5 }, { rotate: 5, y: -6, transformOrigin: '50% 100%', duration: 0.5, ease: 'sine.inOut', yoyo: true, repeat: -1 });
        gsap.fromTo(waves, { autoAlpha: 0, scale: 0.7, transformOrigin: '100% 50%' }, { autoAlpha: 1, scale: 1.05, duration: 0.5, stagger: 0.15, ease: 'sine.out', yoyo: true, repeat: -1 });
        const tl = gsap.timeline({ repeat: -1 });
        tl.fromTo(notes, { y: 24, autoAlpha: 0, scale: 0.6, rotate: -12, transformOrigin: '50% 100%' }, { y: -8, autoAlpha: 1, scale: 1, rotate: 8, duration: 0.7, stagger: 0.35, ease: 'sine.out' })
          .to(notes, { y: -34, autoAlpha: 0, rotate: -6, duration: 0.6, stagger: 0.35, ease: 'sine.in' }, 0.8);
        return tl;
      },
      // Mặt trời quay chậm sau mây, mây trôi, mưa rơi, ô đung đưa, biển báo nhấp nháy
      weather() {
        const [rays, cloud, drops, umbrella, warn] = ['.tp-weather .tp-rays', '.tp-weather .tp-cloud', '.tp-weather .tp-drop', '.tp-weather .tp-umbrella', '.tp-weather .tp-warn'].map(pq);
        gsap.to(rays, { rotation: 360, svgOrigin: '270 140', duration: 14, ease: 'none', repeat: -1 });
        gsap.to(cloud, { x: -10, duration: 2, ease: 'sine.inOut', yoyo: true, repeat: -1 });
        gsap.fromTo(umbrella, { rotate: -8 }, { rotate: 8, svgOrigin: '316 430', duration: 1.1, ease: 'sine.inOut', yoyo: true, repeat: -1 });
        gsap.to(warn, { scale: 1.14, transformOrigin: '50% 60%', duration: 0.45, ease: 'sine.inOut', yoyo: true, repeat: -1 });
        return gsap.fromTo(drops, { y: -14, autoAlpha: 1 }, { y: 34, autoAlpha: 0, duration: 0.8, ease: 'power1.in', stagger: { each: 0.16, repeat: -1 } });
      },
    };
    let propLoop = null;
    const runProps = (state) => {
      if (!props || !hasGsap) return;
      if (propLoop) propLoop.kill();
      gsap.killTweensOf(propEls);
      gsap.set(propEls, { clearProps: 'transform,opacity,visibility' });
      if (!autoplay) return; // không chuyển động: CSS tự hiện nhóm đồ vật đứng yên
      const set = pq('.tp-' + state)[0];
      if (!set) return;
      gsap.fromTo(set, { autoAlpha: 0, scale: 0.85, y: 24, transformOrigin: '50% 60%' }, { autoAlpha: 1, scale: 1, y: 0, duration: 0.55, ease: 'back.out(1.8)' });
      propLoop = propMotions[state] ? propMotions[state]() : null;
    };

    // Chớp mắt thỉnh thoảng (trừ lúc chúc mừng vì mắt cười)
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
      if (stage) stage.dataset.state = state; // CSS hiện nhóm đồ vật, đổi màu nền sân khấu
      think.dispatchEvent(new CustomEvent('think:state', { detail: { state } })); // think-3d.js đổi màn hình + tư thế Genu 3D
      runProps(state);

      if (autoplay) {
        // Đầu Genu SVG chỉ là phương án thay thế: khi Genu 3D đã hiện thì không cần chạy chuyển động cho nó
        if (!stage || !stage.classList.contains('is-3d')) loop = motions[state]();
        if (state !== 'cheer') startBlink();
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
