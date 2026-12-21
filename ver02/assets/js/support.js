/* ==========================================================================
   GENU – Trang "Hỗ trợ và pháp lý": hiệu ứng và tương tác riêng (GSAP 3)
   - Mở đầu: 4 thẻ chủ đề lộ dần từ dưới lên, ảnh nghiêng theo chuột
   - An toàn: từng dòng cam kết sáng dần khi cuộn tới
   - Liên hệ: kiểm tra phiếu gửi câu hỏi, gửi xong mở popup cảm ơn
   Phần dùng chung (header, menu, mở/đóng câu hỏi, tiêu đề, reveal, data-pop, robot ở mục liên hệ) nằm ở main.js.
   ========================================================================== */
(function () {
  'use strict';

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = !!window.gsap;
  const anim = hasGsap && !reduce;
  if (hasGsap && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

  /* ======================================================================
     CÂU HỎI THƯỜNG GẶP THEO NHÓM
     - Bấm tiêu đề nhóm (.fq-group-q): mở/đóng cả nhóm, các nhóm khác giữ nguyên.
     - Bấm câu hỏi (.qa-q): thu gọn/mở câu trả lời đó.
     Trạng thái đóng/mở do class "is-open" quyết định (CSS đặt chiều cao 0 khi đóng);
     GSAP chỉ làm mượt phần chiều cao rồi trả lại cho CSS.
     ====================================================================== */
  const refreshST = () => { if (hasGsap && window.ScrollTrigger) ScrollTrigger.refresh(); };
  const toggleBlock = (item, btn, panel, open, inertWhenClosed) => {
    btn.setAttribute('aria-expanded', String(open));
    if (open && inertWhenClosed) panel.removeAttribute('inert');
    const done = () => {
      if (!open && inertWhenClosed) panel.setAttribute('inert', '');
      refreshST();
    };
    if (!anim) { item.classList.toggle('is-open', open); done(); return; }
    const from = panel.offsetHeight;
    item.classList.toggle('is-open', open);
    gsap.fromTo(panel, { height: from }, {
      height: open ? 'auto' : 0,
      duration: open ? 0.5 : 0.32,
      ease: open ? 'power3.out' : 'power2.inOut',
      overwrite: true,
      onComplete: () => { gsap.set(panel, { clearProps: 'height' }); done(); },
    });
  };
  // GSAP không tải được → trang bỏ class "js" và hiện hết nội dung: bỏ inert để vẫn bấm được liên kết bên trong
  if (!hasGsap) $$('.fq-panel[inert], .qa-a[inert]').forEach((p) => p.removeAttribute('inert'));
  $$('.fq-group-q').forEach((btn) => {
    const item = btn.closest('.fq-group');
    const panel = document.getElementById(btn.getAttribute('aria-controls'));
    btn.addEventListener('click', () => toggleBlock(item, btn, panel, btn.getAttribute('aria-expanded') !== 'true', true));
  });
  $$('.qa-q').forEach((btn) => {
    const item = btn.closest('.qa');
    const panel = document.getElementById(btn.getAttribute('aria-controls'));
    btn.addEventListener('click', () => toggleBlock(item, btn, panel, btn.getAttribute('aria-expanded') !== 'true', true));
  });

  /* ======================================================================
     PHIẾU GỬI CÂU HỎI + POPUP CẢM ƠN
     ====================================================================== */
  const form = $('#ask-form');
  const done = $('.ask-done');
  if (form && done) {
    const msg = $('.signup-msg', form);
    const submitBtn = $('.ask-submit', form);
    const rules = {
      name: (v) => (v.length >= 2 ? '' : 'Vui lòng nhập họ và tên.'),
      // Số Việt Nam: 0xxxxxxxxx (10 số) hoặc +84xxxxxxxxx; cho phép dấu cách, chấm, gạch
      phone: (v) => (/^(0|\+?84)\d{9}$/.test(v.replace(/[\s.\-()]/g, '')) ? '' : 'Số điện thoại chưa đúng.'),
      email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Email chưa đúng.'),
      question: (v) => (v.length >= 10 ? '' : 'Bạn viết câu hỏi chi tiết hơn một chút nhé.'),
    };
    const fields = $$('[aria-describedby]', form).filter((el) => rules[el.name]);
    const setErr = (el, err) => {
      el.setAttribute('aria-invalid', err ? 'true' : 'false');
      document.getElementById(el.getAttribute('aria-describedby')).textContent = err;
    };
    const check = (el) => { const err = rules[el.name](el.value.trim()); setErr(el, err); return !err; };
    const clearErrs = () => fields.forEach((el) => { setErr(el, ''); el.removeAttribute('aria-invalid'); });

    // Kiểm tra lại ngay khi sửa một ô đã báo lỗi; rời ô đã nhập thì kiểm tra luôn
    fields.forEach((el) => {
      el.addEventListener('input', () => { if (el.getAttribute('aria-invalid') === 'true') check(el); });
      el.addEventListener('blur', () => { if (el.value.trim()) check(el); });
    });

    const bot = $('.ask-done-bot', done);
    const openDone = (d) => {
      const first = d.name.split(/\s+/).pop(); // "Nguyễn Văn An" → "An"
      const phone = d.phone.replace(/\s+/g, ' '); // dấu cách không ngắt: số điện thoại không bị xuống dòng giữa chừng
      $('[data-done-name]', done).textContent = first;
      $('[data-done-text]', done).textContent =
        `Genu đã nhận câu hỏi của bạn. Tư vấn viên sẽ gọi tới số ${phone} sớm nhất có thể và gửi câu trả lời qua email ${d.email}.`;

      if (typeof done.showModal === 'function') done.showModal();
      else done.setAttribute('open', ''); // trình duyệt rất cũ: hiện tại chỗ
      $('.ask-done-actions .btn', done).focus();
      if (!anim) return;

      gsap.timeline()
        .from(done, { y: 30, scale: 0.92, autoAlpha: 0, duration: 0.5, ease: 'back.out(2)' })
        .from(bot, { y: 40, scale: 0.5, duration: 0.9, ease: 'elastic.out(1, 0.5)' }, 0.05)
        .from('.ask-done-check', { scale: 0, rotate: -180, duration: 0.6, ease: 'back.out(2.4)' }, 0.4)
        .from($$('.signup-title, .signup-done-text, .ask-done-actions > *', done), { y: 14, autoAlpha: 0, stagger: 0.08, duration: 0.4, ease: 'power2.out' }, 0.3)
        .add(() => gsap.to(bot, { y: -6, rotate: 3, duration: 1, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
    };

    const closeDone = (focusBack = true) => {
      if (hasGsap) { gsap.killTweensOf(bot); gsap.set(bot, { clearProps: 'transform' }); }
      if (typeof done.close === 'function') done.close();
      else done.removeAttribute('open');
      if (focusBack) submitBtn.focus();
    };

    // Nút X và "Xem câu hỏi thường gặp" (link #cau-hoi vẫn cuộn tới mục câu hỏi sau khi đóng)
    $$('[data-close]', done).forEach((b) => b.addEventListener('click', () => closeDone(b.tagName !== 'A')));
    // Gửi câu hỏi khác: đóng popup, đưa con trỏ về ô câu hỏi
    $('.ask-again', done).addEventListener('click', () => {
      closeDone(false);
      $('#ask-question').focus();
      if (anim) gsap.from(form, { y: 20, autoAlpha: 0, duration: 0.4, ease: 'power2.out' });
    });
    // Bấm ra nền mờ bên ngoài khung → đóng
    done.addEventListener('click', (e) => {
      if (e.target !== done) return;
      const r = done.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeDone();
    });
    // Phím Esc: trình duyệt tự đóng dialog, chỉ cần dừng robot nhún
    done.addEventListener('close', () => { if (hasGsap) { gsap.killTweensOf(bot); gsap.set(bot, { clearProps: 'transform' }); } });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      msg.textContent = '';
      const bad = fields.filter((el) => !check(el));
      if (bad.length) { bad[0].focus(); return; }

      const data = Object.fromEntries(Array.from(new FormData(form), ([k, v]) => [k, String(v).trim()]));
      if (form.dataset.source) data.source = form.dataset.source;
      const endpoint = form.dataset.endpoint;
      submitBtn.disabled = true;
      try {
        if (endpoint) {
          const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
          if (!res.ok) throw new Error('HTTP ' + res.status);
        } else {
          console.info('[Genu] Chưa cấu hình data-endpoint cho phiếu gửi câu hỏi; dữ liệu chưa được lưu.', data);
        }
        form.reset();
        clearErrs();
        openDone(data);
      } catch (err) {
        msg.textContent = 'Chưa gửi được, bạn thử lại sau ít phút nhé.';
      } finally {
        submitBtn.disabled = false;
      }
    });
  }

  if (!anim || !window.ScrollTrigger) return;

  /* ======================================================================
     MỞ ĐẦU: thẻ chủ đề lộ dần từ dưới lên (kiểu showreel), ảnh thu nhỏ về đúng cỡ rồi xoá transform để ảnh hiện trọn
     ====================================================================== */
  const reelCards = $$('.reel-card');
  if (reelCards.length) {
    const media = reelCards.map((c) => $('.reel-media', c));
    gsap.timeline({ delay: 0.55, defaults: { ease: 'expo.out' } })
      .fromTo(media,
        { clipPath: 'inset(100% 0% 0% 0% round 28px)' },
        { clipPath: 'inset(0% 0% 0% 0% round 28px)', duration: 1.3, stagger: 0.1, clearProps: 'clipPath' })
      .from(reelCards.map((c) => $('.reel-art img', c)), { scale: 1.15, duration: 1.6, stagger: 0.1, clearProps: 'transform' }, 0)
      .from(reelCards.map((c) => $$('.reel-tag', c)).flat(), { scale: 0, autoAlpha: 0, duration: 0.6, stagger: 0.05, ease: 'back.out(2.2)', clearProps: 'transform' }, 0.6)
      .from(reelCards.map((c) => $$('.reel-meta, .reel-sub', c)).flat(), { y: 16, autoAlpha: 0, duration: 0.7, stagger: 0.05, ease: 'power3.out' }, 0.45);

    // (Đã bỏ hiệu ứng nghiêng ảnh theo con trỏ: nó buộc phải phóng to ảnh, làm ảnh bị cắt mép)
  }

  /* ======================================================================
     AN TOÀN: từng dòng cam kết sáng dần khi cuộn tới, dấu tích bật lên
     ====================================================================== */
  $$('.pledge').forEach((p) => {
    gsap.fromTo($$('.pledge-num, .pledge-text', p), { opacity: 0.16 }, {
      opacity: 1, ease: 'none',
      scrollTrigger: { trigger: p, start: 'top 88%', end: 'top 55%', scrub: 0.6 },
    });
    gsap.fromTo($('.pledge-ic', p), { scale: 0, rotate: -120 }, {
      scale: 1, rotate: 0, duration: 0.7, ease: 'back.out(2.4)',
      scrollTrigger: { trigger: p, start: 'top 62%', toggleActions: 'play none none reverse' },
    });
  });

  /* ======================================================================
     BẢO HÀNH: robot trong ô lớn trồi lên, nhún nhẹ
     ====================================================================== */
  const bentoBot = $('.bento-bot');
  if (bentoBot) {
    gsap.from(bentoBot, {
      yPercent: 40, rotate: -8, autoAlpha: 0, duration: 1.1, ease: 'elastic.out(1, 0.6)',
      scrollTrigger: { trigger: '.bento', start: 'top 80%', once: true },
      onComplete: () => gsap.to(bentoBot, { y: -10, rotate: 3, duration: 1.8, ease: 'sine.inOut', yoyo: true, repeat: -1 }),
    });
  }
})();
