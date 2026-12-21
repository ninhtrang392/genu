/* ==========================================================================
   GENU – Home page animations (GSAP 3 + ScrollTrigger + SplitText)
   ========================================================================== */
(function () {
  'use strict';

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = !!window.gsap;

  /* Header + menu mobile + đổ bóng khi cuộn: nằm ở assets/js/site-header.js (component dùng chung) */

  /* ---------- FAQ accordion ---------- */
  const setFaq = (btn, open) => {
    const panel = document.getElementById(btn.getAttribute('aria-controls'));
    btn.setAttribute('aria-expanded', String(open));
    btn.closest('.faq-item').classList.toggle('is-open', open);
    panel.setAttribute('aria-hidden', String(!open));
    if (!hasGsap) { panel.style.height = open ? 'auto' : '0px'; return; }
    gsap.to(panel, { height: open ? 'auto' : 0, duration: reduce ? 0 : open ? 0.5 : 0.3, ease: open ? 'power3.out' : 'power2.inOut' });
    gsap.to(btn.querySelector('.faq-icon'), { rotate: open ? 135 : 0, duration: reduce ? 0 : 0.45, ease: 'back.out(2.2)' });
  };
  $$('.faq-q').forEach((btn) => {
    document.getElementById(btn.getAttribute('aria-controls')).setAttribute('aria-hidden', 'true');
    btn.addEventListener('click', () => {
      const willOpen = btn.getAttribute('aria-expanded') !== 'true';
      $$('.faq-q[aria-expanded="true"]').forEach((b) => b !== btn && setFaq(b, false));
      setFaq(btn, willOpen);
      // Chiều cao trang thay đổi → cập nhật lại vị trí các ScrollTrigger phía dưới
      if (hasGsap && window.ScrollTrigger) gsap.delayedCall(0.55, () => ScrollTrigger.refresh());
    });
  });

  /* ---------- Chọn màu ở Hero (đồng bộ 2 chiều với mục "Chọn màu" 3D) ----------
     Dữ liệu màu (hex, nền, tên) lấy từ các input "genu-color" ở mục 4. */
  const heroInputs = $$('input[name="hero-color"]');
  const colorInputs = $$('input[name="genu-color"]');
  // Màu ban đầu của Hero lấy theo chấm màu đang chọn ở Hero (có thể khác mục "Chọn màu")
  const heroPick = heroInputs.find((h) => h.checked);
  const heroSrc = heroPick && colorInputs.find((i) => i.value === heroPick.value);
  // Trang không có mục "Chọn màu" (vd. trang Sản phẩm): chấm màu Hero tự mang data-hex
  let currentBot = (heroSrc || (heroPick && heroPick.dataset.hex ? heroPick : null) || colorInputs.find((i) => i.checked) || colorInputs[0] || { dataset: {} }).dataset.hex;
  if (currentBot) document.documentElement.style.setProperty('--bot', currentBot);

  const paintHero = (src) => {
    const d = src.dataset;
    if (hasGsap && !reduce) {
      gsap.fromTo(document.documentElement, { '--bot': currentBot }, { '--bot': d.hex, duration: 0.6, ease: 'power2.out', overwrite: 'auto' });
      gsap.fromTo('.bot-all', { scale: 1 }, { keyframes: { scale: [1, 1.07, 0.97, 1] }, transformOrigin: '50% 100%', duration: 0.6, ease: 'none', overwrite: 'auto' });
    } else {
      document.documentElement.style.setProperty('--bot', d.hex);
    }
    currentBot = d.hex;
  };

  colorInputs.forEach((input) => input.addEventListener('change', () => {
    if (!input.checked) return;
    const h = heroInputs.find((i) => i.value === input.value);
    if (h) h.checked = true;
    paintHero(input);
  }));
  heroInputs.forEach((h) => h.addEventListener('change', () => {
    const src = colorInputs.find((i) => i.value === h.value);
    if (!h.checked) return;
    if (!src) { if (h.dataset.hex) paintHero(h); return; } // trang không có mục "Chọn màu"
    src.checked = true; // kể cả khi mục "Chọn màu" đã đang ở màu này, Hero vẫn phải đổi theo
    src.dispatchEvent(new Event('change')); // mô hình 3D + robot SVG + hero cùng đổi màu
  }));

  /* ---------- Section 2: carousel tính năng tự chạy ngang ----------
     Tự chuyển slide sau INTERVAL ms, chạy vòng liên tục (loop): sau slide cuối vẫn trượt tiếp
     sang phải về slide đầu, không cuộn ngược lại. Cách làm: thêm 1 bản sao slide đầu ở cuối danh sách,
     trượt tới bản sao rồi nhảy tức thì về slide đầu thật (hai slide giống hệt nên không thấy).
     Dừng khi rê chuột / focus / chạm, hoặc khi section khuất màn hình. Người dùng vẫn vuốt/cuộn ngang được. */
  const featSection = $('.features');
  const scroller = $('.feat-scroller');
  if (featSection && scroller) {
    const INTERVAL = 5000;
    const slides = $$('.feat-row', scroller);
    const dots = $$('.feat-dot', featSection);
    let idx = 0, timer = null, hovered = false, focused = false, touching = false, visible = false;
    const autoplay = !reduce && slides.length > 1;
    featSection.style.setProperty('--feat-interval', INTERVAL + 'ms');
    if (autoplay) featSection.classList.add('is-autoplay');

    const offsetOf = (i) => slides[i].offsetLeft - slides[0].offsetLeft;
    // Bản sao slide đầu (chỉ để hiển thị, trình đọc màn hình và bàn phím bỏ qua)
    let clone = null;
    if (slides.length > 1) {
      clone = slides[0].cloneNode(true);
      clone.classList.add('is-clone');
      clone.setAttribute('aria-hidden', 'true');
      clone.inert = true;
      clone.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
      slides[0].parentNode.appendChild(clone);
    }
    const cloneLeft = () => clone.offsetLeft - slides[0].offsetLeft;
    const jump = (x) => scroller.scrollTo({ left: x, behavior: 'instant' });
    const setActive = () => dots.forEach((d, i) => {
      const on = i === idx;
      d.classList.toggle('is-active', on);
      if (on) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
    });
    const restartBar = () => { // chạy lại thanh đầy dần của chấm đang chọn
      const bar = dots[idx] && dots[idx].querySelector('i');
      if (!bar) return;
      bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = '';
    };
    const isPaused = () => hovered || focused || touching || !visible;
    const schedule = () => {
      clearTimeout(timer);
      featSection.classList.toggle('is-paused', isPaused());
      if (!autoplay || isPaused()) return;
      timer = setTimeout(() => go(idx + 1), INTERVAL);
    };
    const go = (i) => {
      const n = slides.length;
      let target;
      if (clone && i >= n) target = cloneLeft();                   // qua slide cuối → trượt tiếp tới bản sao slide đầu
      else if (clone && i < 0) { jump(cloneLeft()); target = offsetOf(n - 1); } // lùi từ slide đầu → đứng ở bản sao, trượt lùi về slide cuối
      else target = offsetOf((i + n) % n);
      idx = (i + n) % n;
      scroller.scrollTo({ left: target, behavior: reduce ? 'auto' : 'smooth' });
      setActive(); restartBar(); schedule();
    };

    dots.forEach((d, i) => d.addEventListener('click', () => go(i)));
    // Hai nút mũi tên: lùi / tiến 1 slide, quay vòng ở hai đầu
    $$('.feat-arrow', featSection).forEach((b) => b.addEventListener('click', () => go(idx + Number(b.dataset.dir))));

    // Người dùng tự vuốt/cuộn: đồng bộ chấm theo slide gần nhất
    let scrollEnd;
    scroller.addEventListener('scroll', () => {
      clearTimeout(scrollEnd);
      scrollEnd = setTimeout(() => {
        let x = scroller.scrollLeft;
        // Đang đứng ở bản sao (sau khi tự chạy hoặc người dùng vuốt quá slide cuối) → nhảy về slide đầu thật
        if (clone && Math.abs(cloneLeft() - x) < 2) { jump(0); x = 0; }
        let best = 0;
        slides.forEach((_, i) => { if (Math.abs(offsetOf(i) - x) < Math.abs(offsetOf(best) - x)) best = i; });
        if (best !== idx) { idx = best; setActive(); restartBar(); schedule(); }
      }, 120);
    }, { passive: true });

    // Tạm dừng
    scroller.addEventListener('mouseenter', () => { hovered = true; schedule(); });
    scroller.addEventListener('mouseleave', () => { hovered = false; restartBar(); schedule(); });
    // Chỉ dừng khi dùng bàn phím đi vào slide (bấm chuột vào mũi tên/chấm không làm dừng hẳn)
    scroller.addEventListener('focusin', (e) => { focused = e.target.matches(':focus-visible'); schedule(); });
    scroller.addEventListener('focusout', () => { focused = false; schedule(); });
    scroller.addEventListener('touchstart', () => { touching = true; schedule(); }, { passive: true });
    scroller.addEventListener('touchend', () => { setTimeout(() => { touching = false; restartBar(); schedule(); }, 1500); }, { passive: true });
    new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      if (visible) restartBar();
      schedule();
    }, { threshold: 0.35 }).observe(scroller);

    setActive();
  }

  /* ---------- Phiếu đăng ký sớm ---------- */
  const signup = $('#signup-form');
  if (signup) {
    const done = $('.signup-done');
    const msg = $('.signup-msg', signup);
    const submitBtn = $('.signup-submit', signup);
    const rules = {
      name: (v) => (v.length >= 2 ? '' : 'Vui lòng nhập họ và tên.'),
      // Số Việt Nam: 0xxxxxxxxx (10 số) hoặc +84xxxxxxxxx; cho phép dấu cách, chấm, gạch
      phone: (v) => (/^(0|\+?84)\d{9}$/.test(v.replace(/[\s.\-()]/g, '')) ? '' : 'Số điện thoại chưa đúng.'),
      email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Email chưa đúng.'),
    };
    const check = (input) => {
      const err = rules[input.name](input.value.trim());
      input.setAttribute('aria-invalid', err ? 'true' : 'false');
      document.getElementById(input.getAttribute('aria-describedby')).textContent = err;
      return !err;
    };
    const inputs = $$('input', signup);
    // Kiểm tra lại ngay khi sửa một ô đã báo lỗi
    inputs.forEach((i) => i.addEventListener('input', () => { if (i.getAttribute('aria-invalid') === 'true') check(i); }));
    inputs.forEach((i) => i.addEventListener('blur', () => { if (i.value.trim()) check(i); }));

    /* Popup cảm ơn (<dialog class="signup-done">): đóng bằng nút X, nút "Đóng", phím Esc hoặc bấm ra nền mờ */
    const openDone = () => {
      if (!done) return;
      if (typeof done.showModal === 'function') done.showModal();
      else done.setAttribute('open', ''); // trình duyệt rất cũ: hiện tại chỗ
      $('.signup-done-ok', done)?.focus();
      if (window.gsap && !reduce) {
        gsap.timeline()
          .from(done, { y: 30, scale: 0.9, autoAlpha: 0, duration: 0.5, ease: 'back.out(2)' })
          .from($('.signup-done-bot', done), { y: 30, scale: 0.5, duration: 0.8, ease: 'elastic.out(1, 0.5)' }, 0.1);
      }
    };
    const closeDone = () => {
      if (typeof done.close === 'function') done.close();
      else done.removeAttribute('open');
      submitBtn.focus();
    };
    if (done) {
      $$('[data-close]', done).forEach((b) => b.addEventListener('click', closeDone));
      // Bấm vào nền mờ bên ngoài khung → đóng
      done.addEventListener('click', (e) => {
        if (e.target !== done) return;
        const r = done.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeDone();
      });
    }

    signup.addEventListener('submit', async (e) => {
      e.preventDefault();
      msg.textContent = '';
      const bad = inputs.filter((i) => !check(i));
      if (bad.length) { bad[0].focus(); return; }

      // Gom theo các ô có trong form (trang chủ: name, phone, email; trang Ứng dụng: name, email)
      const data = Object.fromEntries(inputs.map((i) => [i.name, i.value.trim()]));
      if (signup.dataset.source) data.source = signup.dataset.source; // phân biệt phiếu nào gửi lên
      const endpoint = signup.dataset.endpoint;
      submitBtn.disabled = true;
      try {
        if (endpoint) {
          const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
          if (!res.ok) throw new Error('HTTP ' + res.status);
        } else {
          console.info('[Genu] Chưa cấu hình data-endpoint cho phiếu đăng ký; dữ liệu chưa được lưu.', data);
        }
        // Xoá phiếu về trạng thái trống rồi mở popup cảm ơn
        signup.reset();
        inputs.forEach((i) => { i.removeAttribute('aria-invalid'); document.getElementById(i.getAttribute('aria-describedby')).textContent = ''; });
        openDone();
      } catch (err) {
        msg.textContent = 'Chưa gửi được, bạn thử lại sau ít phút nhé.';
      } finally {
        submitBtn.disabled = false;
      }
    });
  }

  if (!hasGsap) return;

  gsap.registerPlugin(ScrollTrigger, SplitText);
  gsap.defaults({ ease: 'power3.out' });

  /* Người dùng muốn giảm chuyển động → hiện tất cả, bỏ qua animation */
  if (reduce) {
    gsap.set('[data-intro]', { autoAlpha: 1 });
    return;
  }

  /* Chờ font tải xong (tối đa 1.5s) để SplitText đo chữ chính xác */
  const fontsReady = Promise.race([
    document.fonts ? document.fonts.ready : Promise.resolve(),
    new Promise((r) => setTimeout(r, 1500)),
  ]);

  fontsReady.then(() => {
    heroIntro();
    initScroll();
    ScrollTrigger.refresh();
  });

  /* ======================================================================
     HERO
     ====================================================================== */
  function heroIntro() {
    /* Tiêu đề thường: từng chữ bay lên, xoay, nảy.
       Tiêu đề có data-intro-soft (vd. trang tài liệu pháp lý): từng từ hiện mờ dần, trượt nhẹ lên. */
    const bouncy = $$('.hero-title:not([data-intro-soft])');
    const softTitles = $$('.hero-title[data-intro-soft]');
    const chars = bouncy.length ? SplitText.create(bouncy, { type: 'words,chars', charsClass: 'char', aria: 'auto' }).chars : [];
    const softWords = softTitles.length ? SplitText.create(softTitles, { type: 'words', aria: 'auto' }).words : [];
    const softRest = $$('[data-intro-soft]:not(.hero-title)');
    gsap.set('[data-intro]', { autoAlpha: 1 });

    const tl = gsap.timeline({ defaults: { ease: 'back.out(1.8)' } });
    tl.from('.site-header .nav', { y: -110, duration: 0.8, ease: 'back.out(1.4)', clearProps: 'transform' })
      .from('.hero-badge', { scale: 0, rotate: -12, duration: 0.55 }, 0.25);
    if (chars.length) {
      tl.from(chars, {
        y: 70, scale: 0.3, autoAlpha: 0,
        rotate: () => gsap.utils.random(-30, 30),
        duration: 0.7, stagger: 0.028,
      }, 0.35);
    }
    if (softWords.length) {
      tl.from(softWords, { y: 14, autoAlpha: 0, duration: 0.9, stagger: 0.06, ease: 'power2.out' }, 0.35);
    }
    if (softRest.length) {
      tl.from(softRest, { y: 10, autoAlpha: 0, duration: 0.7, stagger: 0.1, ease: 'power2.out' }, '-=0.5');
    }
    tl
      .from('.hero-lead', { y: 24, autoAlpha: 0, duration: 0.6, ease: 'power2.out' }, '-=0.45')
      .from('.hero-actions > *', { y: 24, scale: 0.8, autoAlpha: 0, stagger: 0.1, duration: 0.55, clearProps: 'transform' }, '-=0.35')
      .from('.hero-colors', { y: 20, autoAlpha: 0, duration: 0.5 }, 1.3)
      .from('.hc', { scale: 0, rotate: -90, stagger: 0.06, duration: 0.45, ease: 'back.out(2.2)', clearProps: 'transform' }, 1.45)
      .from('.sun-blob', { scale: 0, rotate: -40, duration: 1, ease: 'elastic.out(1, 0.6)' }, 0.3)
      .from('.dash-ring', { scale: 0.6, autoAlpha: 0, duration: 0.8 }, 0.5)
      .from('.bot', { y: 180, scale: 0.55, autoAlpha: 0, transformOrigin: '50% 100%', duration: 1.2, ease: 'elastic.out(1, 0.55)' }, 0.5)
      .from('.float-item', { scale: 0, rotate: -40, autoAlpha: 0, stagger: 0.09, duration: 0.6 }, 1)
      .from('.hero-bubble', { scale: 0, transformOrigin: '0% 100%', duration: 0.5 }, 1.4)
      .from('.cloud', { autoAlpha: 0, x: (i) => (i % 2 ? 80 : -80), duration: 1.2, ease: 'power2.out' }, 0.2)
      .add(heroIdle, 1.3);

    heroPointer();
  }

  function heroIdle() {
    // Robot nhún nhảy
    gsap.to('.bot-all', { y: -14, duration: 1.6, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    gsap.to('.bot-shadow', { scale: 0.82, opacity: 0.07, svgOrigin: '200 440', duration: 1.6, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    // Chớp mắt
    gsap.timeline({ repeat: -1, repeatDelay: 2.8 })
      .to('.bot-eye', { scaleY: 0.1, transformOrigin: '50% 50%', duration: 0.08, ease: 'power1.in' })
      .to('.bot-eye', { scaleY: 1, duration: 0.14, ease: 'power1.out' })
      .to('.bot-eye', { scaleY: 0.1, duration: 0.08, ease: 'power1.in' }, '+=0.12')
      .to('.bot-eye', { scaleY: 1, duration: 0.14, ease: 'power1.out' });
    // Vẫy tay
    gsap.timeline({ repeat: -1, repeatDelay: 2.4, delay: 0.4 })
      .to('.bot-arm-r', { rotate: -135, svgOrigin: '290 296', duration: 0.4, ease: 'back.out(1.6)' })
      .to('.bot-arm-r', { rotate: -105, duration: 0.18, ease: 'sine.inOut', yoyo: true, repeat: 5 })
      .to('.bot-arm-r', { rotate: 0, duration: 0.5, ease: 'back.out(2)' });
    // Ăng-ten & tim đập
    gsap.to('.bot-ball', { scale: 1.25, transformOrigin: '50% 50%', duration: 0.5, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    gsap.to('.bot-heart', { scale: 1.15, transformOrigin: '50% 60%', duration: 0.35, ease: 'power1.inOut', yoyo: true, repeat: -1, repeatDelay: 0.5 });
    // Vật thể bay lơ lửng
    $$('.float-inner').forEach((el, i) => {
      gsap.to(el, {
        y: gsap.utils.random(-20, -10), rotate: gsap.utils.random(-12, 12),
        duration: gsap.utils.random(1.6, 2.6), ease: 'sine.inOut', yoyo: true, repeat: -1, delay: i * 0.15,
      });
    });
    gsap.to('.hero-bubble', { y: -8, rotate: 2, duration: 1.4, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    gsap.to('.dash-ring', { rotate: 360, duration: 60, ease: 'none', repeat: -1 });
    gsap.to('.sun-blob', { borderRadius: '54% 46% 44% 56% / 46% 54% 46% 54%', duration: 4, ease: 'sine.inOut', yoyo: true, repeat: -1 });
  }

  /* Mắt robot nhìn theo con trỏ + parallax các vật thể */
  function heroPointer() {
    if (!window.matchMedia('(pointer: fine)').matches) return;
    const hero = $('.hero');
    const bot = $('.bot');
    if (!hero || !bot) return;
    const faceX = gsap.quickTo('.bot-face', 'x', { duration: 0.5, ease: 'power3' });
    const faceY = gsap.quickTo('.bot-face', 'y', { duration: 0.5, ease: 'power3' });
    const layers = $$('[data-depth]').map((el) => ({
      d: parseFloat(el.dataset.depth),
      x: gsap.quickTo(el, 'x', { duration: 0.8, ease: 'power3' }),
      y: gsap.quickTo(el, 'y', { duration: 0.8, ease: 'power3' }),
    }));
    hero.addEventListener('pointermove', (e) => {
      const r = bot.getBoundingClientRect();
      const nx = gsap.utils.clamp(-1, 1, (e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2));
      const ny = gsap.utils.clamp(-1, 1, (e.clientY - (r.top + r.height * 0.35)) / (window.innerHeight / 2));
      faceX(nx * 12); faceY(ny * 8);
      const px = e.clientX / window.innerWidth - 0.5;
      const py = e.clientY / window.innerHeight - 0.5;
      layers.forEach((l) => { l.x(px * l.d); l.y(py * l.d); });
    });
    hero.addEventListener('pointerleave', () => { faceX(0); faceY(0); layers.forEach((l) => { l.x(0); l.y(0); }); });
  }

  /* ======================================================================
     SCROLL
     ====================================================================== */
  function initScroll() {
    // 2) Tiêu đề section: chữ nảy từng từ
    $$('[data-split]').forEach((h) => {
      const s = SplitText.create(h, { type: 'words', aria: 'auto' });
      gsap.from(s.words, {
        y: 50, rotate: 8, autoAlpha: 0, scale: 0.8, transformOrigin: '0% 100%',
        duration: 0.7, stagger: 0.07, ease: 'back.out(2)',
        scrollTrigger: { trigger: h, start: 'top 86%', once: true },
      });
    });

    // 3) Reveal chung
    gsap.set('[data-reveal]', { autoAlpha: 0, y: 40 });
    ScrollTrigger.batch('[data-reveal]', {
      start: 'top 88%', once: true,
      onEnter: (b) => gsap.to(b, { autoAlpha: 1, y: 0, stagger: 0.12, duration: 0.8, ease: 'power3.out', overwrite: true, clearProps: 'transform' }),
    });

    // 4) Thẻ "pop" (tính năng, AI, app, FAQ)
    gsap.set('[data-pop]', { autoAlpha: 0, y: 60, scale: 0.88, rotate: () => gsap.utils.random(-4, 4) });
    ScrollTrigger.batch('[data-pop]', {
      start: 'top 90%', once: true,
      onEnter: (b) => gsap.to(b, {
        autoAlpha: 1, y: 0, scale: 1, rotate: 0, stagger: 0.1, duration: 0.75,
        ease: 'back.out(1.7)', overwrite: true, clearProps: 'transform',
      }),
    });

    // 4b) Thẻ môn học (trang Học cùng Genu): thẻ trồi lên lần lượt, icon bật xoay, chữ hiện sau.
    //     Thẻ mang data-intro nên CSS ẩn sẵn tới lúc này, không bị nháy khi tải trang.
    if ($('.subject-list')) {
      const cards = $$('.subject-list .subject');
      gsap.timeline({
        defaults: { ease: 'back.out(1.7)' },
        scrollTrigger: { trigger: '.subject-list', start: 'top 92%', once: true },
      })
        // Tắt transition CSS của thẻ trong lúc GSAP chạy, xong trả lại để hover vẫn mượt
        .fromTo(cards,
          { autoAlpha: 0, y: 80, scale: 0.9, rotate: (i) => (i % 2 ? 3 : -3), transition: 'none' },
          { autoAlpha: 1, y: 0, scale: 1, rotate: 0, duration: 0.8, stagger: 0.12, clearProps: 'transform,transition' }, 0.35)
        .from('.subject-ic', { scale: 0, rotate: -140, duration: 0.7, stagger: 0.12, ease: 'back.out(2.6)', clearProps: 'transform' }, 0.55)
        .from('.subject h3, .subject p', { y: 16, autoAlpha: 0, duration: 0.5, stagger: 0.06, ease: 'power2.out' }, 0.7);

      // Hover: icon lắc lư + nảy nhẹ
      cards.forEach((card) => {
        const icon = card.querySelector('.subject-ic');
        card.addEventListener('mouseenter', () => {
          gsap.fromTo(icon, { rotate: 0, scale: 1 }, {
            keyframes: { rotate: [0, -14, 10, -6, 0], scale: [1, 1.12, 1.12, 1.04, 1] },
            duration: 0.7, ease: 'none', overwrite: true,
          });
        });
      });
    }

    // Icon lắc lư khi hover thẻ tính năng
    $$('.feat-row').forEach((card) => {
      const icon = card.querySelector('.feat-icon');
      card.addEventListener('mouseenter', () => {
        gsap.fromTo(icon, { rotate: 0 }, { keyframes: { rotate: [0, -14, 10, -6, 0] }, duration: 0.7, ease: 'none', overwrite: true });
      });
    });

    // 5) Parallax mây / blob
    $$('[data-speed]').forEach((el) => {
      const speed = parseFloat(el.dataset.speed);
      gsap.to(el, {
        yPercent: -60 * speed, ease: 'none',
        scrollTrigger: { trigger: el.closest('section'), start: 'top bottom', end: 'bottom top', scrub: true },
      });
    });

    // 6) Sân khấu 3D bật lên (chỉ trang chủ)
    if ($('.color-stage')) gsap.from('.color-stage', {
      scale: 0.85, rotate: -4, autoAlpha: 0, duration: 1, ease: 'back.out(1.5)', clearProps: 'transform',
      scrollTrigger: { trigger: '.color-stage', start: 'top 85%', once: true },
    });
    if ($('.swatches')) gsap.from('.swatch', {
      scale: 0, rotate: -90, duration: 0.6, stagger: 0.08, ease: 'back.out(2.2)', clearProps: 'transform',
      scrollTrigger: { trigger: '.swatches', start: 'top 92%', once: true },
    });

    // 7) Chat AI: tin nhắn lần lượt xuất hiện, Genu "đang gõ" trước khi trả lời
    if ($('.chat-card')) chatSequence();
    gsap.to('.voice i', {
      scaleY: () => gsap.utils.random(0.3, 1), duration: 0.3, ease: 'sine.inOut',
      repeat: -1, yoyo: true, repeatRefresh: true, stagger: { each: 0.08, from: 'center' },
    });

    // 8) Ứng dụng bố mẹ
    if ($('.phone-wrap')) gsap.timeline({ scrollTrigger: { trigger: '.phone-wrap', start: 'top 72%', once: true } })
      .from('.phone-blob', { scale: 0, rotate: -60, duration: 1, ease: 'elastic.out(1, 0.6)' })
      .from('.phone', { y: 140, rotate: -10, autoAlpha: 0, duration: 1, ease: 'back.out(1.4)' }, 0.1)
      .from('.ring-fg', { strokeDashoffset: 263.9, duration: 1.4, ease: 'power2.out' }, 0.7)
      .from('.bar i', { scaleY: 0, stagger: 0.07, duration: 0.6, ease: 'back.out(2.4)' }, 0.8)
      .from('.ph-row', { x: -30, autoAlpha: 0, stagger: 0.12, duration: 0.5 }, 1.1)
      .from('.notify', { x: 80, scale: 0.5, autoAlpha: 0, duration: 0.7, ease: 'back.out(2)' }, 1.3)
      .from('.phone-badge', { scale: 0, rotate: -180, duration: 0.9, ease: 'elastic.out(1, 0.5)' }, 1.5)
      .add(() => {
        gsap.to('.notify', { y: -10, duration: 1.8, ease: 'sine.inOut', yoyo: true, repeat: -1 });
        gsap.to('.phone-badge', { rotate: 14, y: 8, duration: 2.2, ease: 'sine.inOut', yoyo: true, repeat: -1 });
      });

    // 9) CTA
    if ($('.cta-bot')) gsap.from('.cta-bot', {
      y: 80, scale: 0.4, autoAlpha: 0, duration: 1, ease: 'elastic.out(1, 0.5)',
      scrollTrigger: { trigger: '.cta', start: 'top 75%', once: true },
      onComplete: () => gsap.to('.cta-bot', { y: -14, rotate: 4, duration: 0.9, ease: 'sine.inOut', yoyo: true, repeat: -1 }),
    });
    $$('.confetti-shape').forEach((s, i) => {
      gsap.to(s, {
        y: (i % 2 ? 1 : -1) * 70, rotate: (i % 2 ? -1 : 1) * 120, ease: 'none',
        scrollTrigger: { trigger: '.cta', start: 'top bottom', end: 'bottom top', scrub: 1 },
      });
    });
  }

  function chatSequence() {
    const msgs = $$('.chat-body .msg');
    gsap.set(msgs, { autoAlpha: 0, y: 20, scale: 0.85 });
    gsap.set('.msg-genu .msg-text', { autoAlpha: 0 });

    const tl = gsap.timeline({ scrollTrigger: { trigger: '.chat-card', start: 'top 70%', once: true } });
    msgs.forEach((m) => {
      const isKid = m.classList.contains('msg-kid');
      tl.to(m, {
        autoAlpha: 1, y: 0, scale: 1, duration: 0.5, ease: 'back.out(2)',
        transformOrigin: isKid ? '100% 100%' : '0% 100%',
      }, '+=0.35');
      if (!isKid) {
        const dots = m.querySelectorAll('.msg-dots i');
        tl.to(m.querySelector('.msg-dots'), { opacity: 1, duration: 0.15 }, '<')
          .to(dots, { y: -6, duration: 0.25, stagger: 0.1, yoyo: true, repeat: 3, ease: 'sine.inOut' }, '<')
          .to(m.querySelector('.msg-dots'), { opacity: 0, duration: 0.15 })
          .to(m.querySelector('.msg-text'), { autoAlpha: 1, duration: 0.3 }, '<');
      }
    });
  }
})();
