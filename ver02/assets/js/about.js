/* ==========================================================================
   GENU – Trang Về chúng tôi: câu chuyện 6 chương kể bằng thanh cuộn
   (GSAP 3 + ScrollTrigger + SplitText)

   Chương 1  Mở đầu      3 câu hỏi bật lên lần lượt, ảnh mở dần; cuộn đi thì ảnh trôi nhẹ, chữ mờ dần
   Chương 2  Niềm tin    ảnh mở dần, đoạn chữ sáng dần từng từ
   Chương 3  Con người   nền chuyển tối, ảnh đội ngũ mở rộng dần, 3 ảnh nhỏ trượt lên lệch nhịp
   Chương 4  Hợp tác     ghim màn hình: cuộn dọc đẩy dải ảnh chạy ngang
   Chương 5  Gia đình    ảnh mở rộng dần, 3 đoạn chữ lần lượt sáng lên
   Chương 6  Kết nối     nút "hút" theo con trỏ

   - Mọi hiệu ứng gắn với thanh cuộn (scrub): cuộn ngược thì chạy ngược.
   - Phần ghim màn hình chỉ bật trên màn hình rộng (xem STORY_MQ); màn hình nhỏ dùng bản rút gọn.
   - Không có GSAP hoặc người dùng bật "giảm chuyển động": trang hiển thị tĩnh theo CSS mặc định.
   Phần dùng chung (header, chữ tiêu đề, reveal, pop) nằm ở main.js.
   ========================================================================== */
(function () {
  'use strict';

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  if (!window.gsap || !window.ScrollTrigger || reduce) return;
  gsap.registerPlugin(ScrollTrigger);
  if (window.SplitText) gsap.registerPlugin(SplitText);

  // Điều kiện bật chế độ kể chuyện có ghim màn hình
  const STORY_MQ = '(min-width: 1000px) and (min-height: 640px)';
  const mm = gsap.matchMedia();

  /* LƯU Ý THỨ TỰ: các ScrollTrigger được tạo theo đúng thứ tự từ trên xuống của trang,
     vì khối ghim phía trên làm trang dài thêm và đẩy vị trí các khối phía dưới. */

  /* ======================================================================
     CHƯƠNG 1. MỞ ĐẦU
     ====================================================================== */
  const hero = $('.about-hero');
  if (hero) {
    const photo = $('.about-hero-photo', hero);
    const img = $('img', photo);
    const radius = getComputedStyle(photo).borderTopLeftRadius;

    // Mở trang: ba câu hỏi bật lên lần lượt, đoạn chữ hiện theo, ảnh mở dần từ phải sang
    gsap.timeline({ delay: 0.9 })
      .fromTo('.kid-quote p', { x: -28, autoAlpha: 0, scale: 0.9, transformOrigin: '0% 50%' }, { x: 0, autoAlpha: 1, scale: 1, duration: 0.55, stagger: 0.28, ease: 'back.out(2)' })
      .fromTo('.about-hero-text p', { y: 20, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.6, stagger: 0.12, ease: 'power2.out' }, '-=0.25')
      .fromTo(photo, { clipPath: `inset(0% 0% 0% 100% round ${radius})` }, { clipPath: `inset(0% 0% 0% 0% round ${radius})`, duration: 1.2, ease: 'power3.inOut', clearProps: 'clipPath' }, 0)
      .fromTo(img, { scale: 1.3 }, { scale: 1.12, duration: 1.5, ease: 'power3.out' }, 0);

    // Cuộn đi: ảnh trôi chậm hơn trang, phần chữ mờ và nhích lên
    gsap.fromTo(img, { yPercent: 0 }, {
      yPercent: 8, ease: 'none', immediateRender: false,
      scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
    });
    // (fromTo với giá trị đầu ghi rõ: lúc tạo hiệu ứng, khối này còn đang bị ẩn chờ intro)
    gsap.fromTo('.about-hero-copy', { y: 0, autoAlpha: 1 }, {
      y: -50, autoAlpha: 0.25, ease: 'none', immediateRender: false,
      scrollTrigger: { trigger: hero, start: '35% top', end: 'bottom top', scrub: 0.5 },
    });
  }

  /* ======================================================================
     CHƯƠNG 2. NIỀM TIN: ảnh mở dần từ trái, chữ sáng dần từng từ
     ====================================================================== */
  $$('[data-wipe]').forEach((box) => {
    const radius = getComputedStyle(box).borderTopLeftRadius;
    gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: box, start: 'top 88%', end: 'top 30%', scrub: 0.6 } })
      .fromTo(box, { clipPath: `inset(0% 100% 0% 0% round ${radius})` }, { clipPath: `inset(0% 0% 0% 0% round ${radius})` })
      .fromTo($('img', box), { scale: 1.35 }, { scale: 1.03 }, 0);
  });

  $$('[data-words]').forEach((p) => {
    if (!window.SplitText) return;
    const split = SplitText.create(p, { type: 'words', aria: 'auto' });
    gsap.fromTo(split.words, { opacity: 0.16 }, {
      opacity: 1, ease: 'none', stagger: 0.1,
      scrollTrigger: { trigger: p, start: 'top 82%', end: 'bottom 52%', scrub: 0.5 },
    });
  });

  /* ======================================================================
     CHƯƠNG 3. CON NGƯỜI
     ====================================================================== */
  const team = $('.about-team');
  if (team) {
    // Nền sáng → tối khi mục vào giữa màn hình
    ScrollTrigger.create({
      trigger: team, start: 'top 50%', end: 'bottom 50%',
      onToggle: (self) => {
        team.classList.toggle('is-dark', self.isActive);
      },
    });

    // Ba ảnh nhỏ trượt lên, mỗi ảnh một nhịp
    $$('.team-shot', team).forEach((el, i) => {
      gsap.fromTo(el, { y: 70 + i * 70, autoAlpha: 0.2 }, {
        y: 0, autoAlpha: 1, ease: 'none',
        scrollTrigger: { trigger: '.team-shots', start: 'top 98%', end: 'top 45%', scrub: 0.6 },
      });
    });
  }

  // [data-grow]: khung ảnh mở rộng từ giữa ra, ảnh bên trong thu về đúng cỡ (dùng ở chương 3 và 5)
  const growers = $$('[data-grow]').map((box) => {
    const img = $('img', box);
    const radius = getComputedStyle(box).borderTopLeftRadius;
    const moving = getComputedStyle(img).position === 'absolute'; // ảnh cao hơn khung → cho trôi dọc
    return () => {
      gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: box, start: 'top 92%', end: 'center 52%', scrub: 0.6 } })
        .fromTo(box, { clipPath: `inset(16% 18% 16% 18% round ${radius})` }, { clipPath: `inset(0% 0% 0% 0% round ${radius})` })
        .fromTo(img, { scale: 1.3 }, { scale: moving ? 1 : 1.03 }, 0);
      if (moving) gsap.fromTo(img, { yPercent: -7 }, {
        yPercent: 7, ease: 'none', immediateRender: false,
        scrollTrigger: { trigger: box, start: 'top bottom', end: 'bottom top', scrub: true },
      });
    };
  });
  if (growers[0]) growers[0](); // ảnh đội ngũ (chương 3)

  /* ======================================================================
     CHƯƠNG 4. HỢP TÁC: cuộn dọc → dải ảnh chạy ngang
     ====================================================================== */
  const acts = $('.about-acts');
  if (acts) {
    const pin = $('.acts-pin', acts);
    const track = $('.acts-track', acts);
    const panels = $$('.acts-panel', acts);

    mm.add(STORY_MQ, () => {
      acts.classList.add('is-story');
      const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);

      const slide = gsap.to(track, {
        x: () => -distance(), ease: 'none',
        scrollTrigger: { trigger: pin, start: 'top top', end: () => '+=' + distance(), pin: true, scrub: 0.6, invalidateOnRefresh: true },
      });

      // Từng panel nghiêng nhẹ rồi thẳng lại khi trượt vào màn hình; ảnh bên trong trôi ngược chiều
      panels.slice(1).forEach((panel) => {
        gsap.fromTo(panel, { y: 60, rotate: 4, autoAlpha: 0.25 }, {
          y: 0, rotate: 0, autoAlpha: 1, ease: 'power1.out',
          scrollTrigger: { trigger: panel, containerAnimation: slide, start: 'left 100%', end: 'left 62%', scrub: true },
        });
        const img = $('img', panel);
        if (img) gsap.fromTo(img, { xPercent: -6, scale: 1.16 }, {
          xPercent: 6, scale: 1.16, ease: 'none',
          scrollTrigger: { trigger: panel, containerAnimation: slide, start: 'left right', end: 'right left', scrub: true },
        });
      });

      return () => {
        acts.classList.remove('is-story');
        gsap.set([track, ...panels, ...$$('img', track)], { clearProps: 'all' });
      };
    });

    // Màn hình nhỏ: các panel lần lượt trượt lên khi cuộn tới
    mm.add('not all and ' + STORY_MQ, () => {
      panels.forEach((panel) => {
        gsap.fromTo(panel, { y: 50, autoAlpha: 0 }, {
          y: 0, autoAlpha: 1, ease: 'none',
          scrollTrigger: { trigger: panel, start: 'top 96%', end: 'top 68%', scrub: 0.5 },
        });
      });
      return () => gsap.set(panels, { clearProps: 'all' });
    });
  }

  /* ======================================================================
     CHƯƠNG 5. GIA ĐÌNH: ảnh mở rộng dần, ba đoạn chữ lần lượt sáng lên
     ====================================================================== */
  if (growers[1]) growers[1]();
  $$('[data-steps] > *').forEach((el) => {
    gsap.fromTo(el, { autoAlpha: 0.14, y: 26 }, {
      autoAlpha: 1, y: 0, ease: 'none',
      scrollTrigger: { trigger: el, start: 'top 88%', end: 'top 58%', scrub: 0.5 },
    });
  });

  /* ======================================================================
     CHƯƠNG 6. KẾT NỐI: nút "hút" theo con trỏ
     ====================================================================== */
  if (finePointer) {
    $$('.btn-magnet').forEach((btn) => {
      const mx = gsap.quickTo(btn, 'x', { duration: 0.5, ease: 'power3' });
      const my = gsap.quickTo(btn, 'y', { duration: 0.5, ease: 'power3' });
      btn.addEventListener('pointermove', (e) => {
        const r = btn.getBoundingClientRect();
        mx((e.clientX - (r.left + r.width / 2)) * 0.35);
        my((e.clientY - (r.top + r.height / 2)) * 0.35);
      });
      btn.addEventListener('pointerleave', () => { mx(0); my(0); });
    });
  }

  // Ảnh tải xong có thể làm đổi chiều cao trang → tính lại vị trí các mốc cuộn
  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
