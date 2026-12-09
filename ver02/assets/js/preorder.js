/* ==========================================================================
   GENU – Trang "Đặt trước & tư vấn": phiếu tư vấn + hiệu ứng riêng (GSAP 3 + ScrollTrigger)
   - Phiếu: kiểm tra dữ liệu, gửi lên data-endpoint, mở popup cảm ơn và đánh dấu bước 1 "đã xong"
   - Robot ở mục 4 bước: bật lên, bong bóng lời thoại, nhún nhẹ liên tục
   Phần dùng chung (header, tiêu đề chữ nảy, reveal, FAQ) nằm ở main.js.
   ========================================================================== */
(function () {
  'use strict';

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const anim = () => !!window.gsap && !reduce;

  /* ======================================================================
     PHIẾU TƯ VẤN / ĐẶT TRƯỚC
     ====================================================================== */
  const form = $('#preorder-form');
  const done = $('.po-done');
  if (form && done) {
    const msg = $('.signup-msg', form);
    const submitBtn = $('.po-submit', form);

    /* --- Kiểm tra dữ liệu (chỉ các ô có dấu sao) --- */
    const rules = {
      name: (v) => (v.length >= 2 ? '' : 'Vui lòng nhập họ và tên.'),
      // Số Việt Nam: 0xxxxxxxxx (10 số) hoặc +84xxxxxxxxx; cho phép dấu cách, chấm, gạch
      phone: (v) => (/^(0|\+?84)\d{9}$/.test(v.replace(/[\s.\-()]/g, '')) ? '' : 'Số điện thoại chưa đúng.'),
      email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Email chưa đúng.'),
    };
    const required = $$('input', form).filter((i) => rules[i.name]);
    const check = (el) => {
      const err = rules[el.name](el.value.trim());
      el.setAttribute('aria-invalid', err ? 'true' : 'false');
      document.getElementById(el.getAttribute('aria-describedby')).textContent = err;
      return !err;
    };
    // Kiểm tra lại ngay khi sửa một ô đã báo lỗi; kiểm tra khi rời ô đã nhập
    required.forEach((el) => {
      el.addEventListener('input', () => { if (el.getAttribute('aria-invalid') === 'true') check(el); });
      el.addEventListener('blur', () => { if (el.value.trim()) check(el); });
    });

    /* --- Gửi --- */
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      msg.textContent = '';
      const bad = required.filter((el) => !check(el));
      if (bad.length) {
        bad[0].focus();
        if (anim()) gsap.fromTo(bad[0].closest('.field'), { x: 0 }, { keyframes: { x: [0, -8, 7, -5, 3, 0] }, duration: 0.4, ease: 'none' });
        return;
      }

      const fd = new FormData(form);
      const data = {
        name: fd.get('name').trim(),
        phone: fd.get('phone').trim(),
        email: fd.get('email').trim(),
        city: fd.get('city').trim(),
        question: fd.get('question').trim(),
        source: form.dataset.source || 'preorder',
      };
      const endpoint = form.dataset.endpoint;
      submitBtn.disabled = true;
      try {
        if (endpoint) {
          const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
          if (!res.ok) throw new Error('HTTP ' + res.status);
        } else {
          console.info('[Genu] Chưa cấu hình data-endpoint cho phiếu đặt trước; dữ liệu chưa được lưu.', data);
        }
        showDone(data);
      } catch (err) {
        msg.textContent = 'Chưa gửi được, bạn thử lại sau ít phút nhé.';
      } finally {
        submitBtn.disabled = false;
      }
    });

    /* --- Popup cảm ơn + đánh dấu bước 1 đã xong --- */
    const step1 = $('.step[data-step="1"]');
    const bot = $('.po-done-bot', done);
    const stopBot = () => { if (window.gsap) { gsap.killTweensOf(bot); gsap.set(bot, { clearProps: 'transform' }); } };
    // Nội dung popup cố định trong dat-truoc.html (không điền tên / số điện thoại)
    const showDone = () => {
      // Xoá phiếu về trạng thái trống rồi mở popup
      form.reset();
      required.forEach((el) => { el.removeAttribute('aria-invalid'); document.getElementById(el.getAttribute('aria-describedby')).textContent = ''; });
      if (typeof done.showModal === 'function') done.showModal();
      else done.setAttribute('open', ''); // trình duyệt rất cũ: hiện tại chỗ
      $('.po-done-actions .btn', done).focus();
      if (step1) step1.classList.add('is-done');
      if (!anim()) return;

      gsap.timeline()
        .from(done, { y: 30, scale: 0.92, autoAlpha: 0, duration: 0.5, ease: 'back.out(2)' })
        .from(bot, { y: 40, scale: 0.5, duration: 0.9, ease: 'elastic.out(1, 0.5)' }, 0.05)
        .from('.po-done-check', { scale: 0, rotate: -180, duration: 0.6, ease: 'back.out(2.4)' }, 0.4)
        .from($$('.po-done > p, .po-done-actions > *', done), { y: 14, autoAlpha: 0, stagger: 0.08, duration: 0.4 }, 0.3)
        .add(() => gsap.to(bot, { y: -6, rotate: 3, duration: 1, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
      if (step1) gsap.fromTo($('.step-num', step1), { scale: 1 }, { keyframes: { scale: [1, 1.25, 1] }, duration: 0.6, delay: 0.5, ease: 'none' });
    };

    const closeDone = (focusBack = true) => {
      stopBot();
      if (typeof done.close === 'function') done.close();
      else done.removeAttribute('open');
      if (focusBack) submitBtn.focus();
    };
    // Nút X ("Về trang chủ" và link "Xem Genu học cùng con" chuyển trang luôn, không cần đóng)
    $$('[data-close]', done).forEach((b) => b.addEventListener('click', () => closeDone(b.tagName !== 'A')));
    // Bấm ra nền mờ bên ngoài khung → đóng
    done.addEventListener('click', (e) => {
      if (e.target !== done) return;
      const r = done.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeDone();
    });
    // Phím Esc: trình duyệt tự đóng dialog, chỉ cần dừng robot nhún
    done.addEventListener('close', stopBot);
  }

  /* ======================================================================
     BẤM VÀO TỪNG BƯỚC → ĐỔI ẢNH ROBOT, LỜI THOẠI, NHÃN, MÀU NỀN
     (dữ liệu lấy từ data-img / data-alt / data-bubble / data-tag / data-icon / data-tone của mỗi .step)
     ====================================================================== */
  const visual = $('.po-visual');
  const steps = $$('.po-steps .step[data-img]');
  if (visual && steps.length) {
    const img = $('img', visual);
    const bubble = $('.po-bubble', visual);
    const tag = $('.po-tag', visual);
    // Tải trước ảnh để đổi không bị nháy
    [...new Set(steps.map((s) => s.dataset.img))].forEach((src) => { new Image().src = src; });

    const apply = (step) => {
      const d = step.dataset;
      img.src = d.img;
      img.alt = d.alt || img.alt;
      bubble.textContent = d.bubble || '';
      tag.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#' + (d.icon || 'i-truck') + '"/></svg> ';
      tag.append(d.tag || '');
      visual.dataset.tone = d.tone || '';
    };

    const select = (step) => {
      if (step.classList.contains('is-active')) return;
      steps.forEach((s) => {
        const on = s === step;
        s.classList.toggle('is-active', on);
        $('.step-body', s).setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      if (!anim()) return apply(step);
      gsap.timeline()
        .to(img, { scale: 0.6, autoAlpha: 0, transformOrigin: '50% 100%', duration: 0.22, ease: 'power2.in' })
        .to([bubble, tag], { scale: 0, duration: 0.18, ease: 'power2.in' }, 0)
        .add(() => apply(step))
        .to(img, { scale: 1, autoAlpha: 1, duration: 0.8, ease: 'elastic.out(1, 0.55)' })
        .to([bubble, tag], { scale: 1, duration: 0.4, ease: 'back.out(2.2)' }, '-=0.6');
    };

    steps.forEach((step) => {
      const body = $('.step-body', step);
      body.setAttribute('role', 'button');
      body.setAttribute('tabindex', '0');
      body.setAttribute('aria-pressed', 'false');
      body.addEventListener('click', () => select(step));
      body.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(step); }
      });
    });
  }

  /* ======================================================================
     HIỆU ỨNG (chỉ khi có GSAP và người dùng không giảm chuyển động)
     ====================================================================== */
  if (!anim()) return;

  const start = () => {
    // Biểu tượng quyền lợi ở mở đầu: bật xoay lần lượt
    gsap.from('.po-perk-ic', { scale: 0, rotate: -120, duration: 0.6, stagger: 0.12, ease: 'back.out(2.4)', delay: 0.6, clearProps: 'transform' });
    // Chấm "đang mở đăng ký" nhấp nháy
    gsap.to('.po-eyebrow i', { scale: 1.35, duration: 0.8, ease: 'sine.inOut', yoyo: true, repeat: -1 });

    // Robot ở mục 4 bước: vòng nền phóng ra, robot nảy lên, bong bóng + thẻ bật ra, rồi nhún nhẹ liên tục
    if ($('.po-visual')) gsap.timeline({ scrollTrigger: { trigger: '.po-visual', start: 'top 80%', once: true } })
      .from('.po-visual', { scale: 0.6, autoAlpha: 0, duration: 0.9, ease: 'back.out(1.6)' })
      .from('.po-visual img', { y: 120, scale: 0.7, transformOrigin: '50% 100%', duration: 1.1, ease: 'elastic.out(1, 0.55)' }, 0.2)
      .from('.po-bubble', { scale: 0, transformOrigin: '0% 100%', duration: 0.5, ease: 'back.out(2.2)' }, 0.8)
      .from('.po-tag', { x: -40, autoAlpha: 0, duration: 0.5, ease: 'back.out(2)' }, 1)
      .add(() => {
        gsap.to('.po-visual img', { y: -12, duration: 1.8, ease: 'sine.inOut', yoyo: true, repeat: -1 });
        gsap.to('.po-bubble', { y: -6, rotate: 2, duration: 2.2, ease: 'sine.inOut', yoyo: true, repeat: -1 });
      });

    // Số thứ tự các bước bật lên theo nhịp cuộn
    $$('.po-steps .step-num').forEach((n) => gsap.from(n, {
      scale: 0, rotate: -90, duration: 0.6, ease: 'back.out(2.4)', clearProps: 'transform',
      scrollTrigger: { trigger: n, start: 'top 88%', once: true },
    }));
  };

  // main.js khởi chạy sau khi font tải xong; chạy cùng lúc để không bị lệch nhịp
  const fontsReady = Promise.race([
    document.fonts ? document.fonts.ready : Promise.resolve(),
    new Promise((r) => setTimeout(r, 1500)),
  ]);
  fontsReady.then(start);
})();
