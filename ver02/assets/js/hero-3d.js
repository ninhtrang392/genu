/* ==========================================================================
   GENU – Mascot 3D ở Hero
   Model, màu, mặt cười, khớp: xem assets/js/genu-model.js (dùng chung với mục "Chọn màu").
   Nếu không tải được model (mở bằng file://, mất mạng...) → hiện lại robot SVG.
   ========================================================================== */
(function () {
  'use strict';

  const visual = document.querySelector('.hero-visual');
  const canvas = document.getElementById('hero-canvas');
  if (!visual || !canvas) return;

  const fail = () => visual.classList.add('hero-3d-failed');
  const failTimer = setTimeout(fail, 15000); // Three.js không tải được

  window.initHero3D = function (THREE, GLTFLoader) {
    clearTimeout(failTimer);
    if (!window.GenuModel || !GLTFLoader) { fail(); return; }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hasGsap = !!window.gsap;
    const inputs = Array.from(document.querySelectorAll('input[name="genu-color"]'));
    // Màu ban đầu theo chấm màu đang chọn ở Hero (mặc định: Hồng Kẹo Ngọt)
    const heroInputs = Array.from(document.querySelectorAll('input[name="hero-color"]'));
    const heroPick = heroInputs.find((i) => i.checked);
    const heroSrc = heroPick && inputs.find((i) => i.value === heroPick.value);
    // Trang không có mục "Chọn màu" (vd. trang Sản phẩm): chấm màu Hero tự mang data-hex
    const heroOwn = heroPick && heroPick.dataset.hex ? heroPick : null;
    const startHex = ((heroSrc || heroOwn || inputs.find((i) => i.checked) || inputs[0] || { dataset: {} }).dataset.hex) || '#4FB3FF';

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch (e) { fail(); return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(28, 1, 0.01, 10);
    // Khung hình: robot nằm giữa vòng tròn vàng (.sun-blob, tâm ở ~48.5% chiều cao khung)
    const target = new THREE.Vector3(0, 0.1, 0);
    camera.position.set(0, 0.153, 0.76);
    camera.lookAt(target);

    /* ---------- Ánh sáng ---------- */
    scene.add(new THREE.HemisphereLight(0xffffff, 0xd6e4ff, 1.7));
    const key = new THREE.DirectionalLight(0xffffff, 2.4);
    key.position.set(0.35, 0.8, 0.6);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { near: 0.1, far: 2, left: -0.25, right: 0.25, top: 0.35, bottom: -0.15 });
    key.shadow.radius = 6;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.002;
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x7fd4ff, 1.9);
    rim.position.set(-0.5, 0.4, -0.5);
    scene.add(rim);
    const fill = new THREE.DirectionalLight(0xe6f2ff, 0.8);
    fill.position.set(-0.6, 0.15, 0.5);
    scene.add(fill);

    const ground = new THREE.Mesh(new THREE.CircleGeometry(0.3, 48), new THREE.ShadowMaterial({ opacity: 0.16 }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    /* ---------- Nạp model ---------- */
    const pivot = new THREE.Group(); // nhún nhảy + xoay theo chuột
    scene.add(pivot);
    let genu = null;

    GenuModel.create(THREE, GLTFLoader, startHex).then((g) => {
      genu = g;
      pivot.add(g.object);
      resize();
      visual.classList.add('hero-3d-ready');
      intro();
      startLoop();
    }).catch((err) => {
      console.warn('[Genu] Không tải được model 3D, dùng lại robot SVG.', err);
      fail();
    });

    /* ---------- Kích thước ---------- */
    function resize() {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    new ResizeObserver(() => { resize(); render(); }).observe(canvas);

    /* ---------- Trạng thái animation ---------- */
    const anim = { hop: 0, scale: 1, wave: 0 };
    let lookX = 0, lookY = 0, curX = 0, curY = 0;

    function intro() {
      if (!hasGsap || reduce) return;
      pivot.scale.setScalar(0.001);
      gsap.to(pivot.scale, { x: 1, y: 1, z: 1, duration: 1.1, ease: 'elastic.out(1, 0.6)' });
      gsap.from(anim, { hop: 0.08, duration: 0.9, ease: 'bounce.out' });
      // Vẫy tay chào định kỳ (tay phía bên phải người xem = joint_arm_R)
      gsap.timeline({ repeat: -1, repeatDelay: 3, delay: 0.9 })
        .to(anim, { wave: 80, duration: 0.45, ease: 'back.out(1.6)' })
        .to(anim, { wave: 55, duration: 0.2, ease: 'sine.inOut', yoyo: true, repeat: 5 })
        .to(anim, { wave: 0, duration: 0.55, ease: 'back.out(1.8)' });
      // Chớp mắt
      const eye = { open: 1 };
      gsap.timeline({ repeat: -1, repeatDelay: 2.6, delay: 1.5, onUpdate: () => genu.setEyes(eye.open) })
        .to(eye, { open: 0.08, duration: 0.08, ease: 'power1.in' })
        .to(eye, { open: 1, duration: 0.14, ease: 'power1.out' })
        .to(eye, { open: 0.08, duration: 0.08, ease: 'power1.in' }, '+=0.12')
        .to(eye, { open: 1, duration: 0.14, ease: 'power1.out' });
    }

    /* Đầu và thân nhìn theo con trỏ */
    if (!reduce && window.matchMedia('(pointer: fine)').matches) {
      const hero = document.querySelector('.hero') || visual;
      hero.addEventListener('pointermove', (e) => {
        const r = canvas.getBoundingClientRect();
        lookX = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2)));
        lookY = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height * 0.35)) / (window.innerHeight / 2)));
      });
      hero.addEventListener('pointerleave', () => { lookX = 0; lookY = 0; });
    }

    /* ---------- Đổi màu ---------- */
    function setColor(hex) {
      if (!genu) return;
      const c = new THREE.Color(hex);
      if (hasGsap && !reduce) {
        gsap.to(genu.colorMat.color, { r: c.r, g: c.g, b: c.b, duration: 0.6, ease: 'power2.out', overwrite: true, onUpdate: render });
        gsap.to(anim, { keyframes: { hop: [0, 0.025, 0] }, duration: 0.7, ease: 'none', overwrite: 'auto' });
        gsap.fromTo(anim, { scale: 1 }, { keyframes: { scale: [1, 1.06, 0.97, 1] }, duration: 0.6, ease: 'none', overwrite: 'auto' });
      } else {
        genu.colorMat.color.copy(c);
        render();
      }
    }
    inputs.forEach((input) => input.addEventListener('change', () => input.checked && setColor(input.dataset.hex)));
    if (!inputs.length) heroInputs.forEach((h) => h.addEventListener('change', () => h.checked && h.dataset.hex && setColor(h.dataset.hex)));

    /* ---------- Vòng render (chỉ chạy khi hero hiển thị) ---------- */
    const clock = new THREE.Clock();
    function render() { renderer.render(scene, camera); }
    function tick() {
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      const k = Math.min(1, dt * 5);
      curX += (lookX - curX) * k;
      curY += (lookY - curY) * k;

      if (!reduce) {
        pivot.position.y = Math.sin(t * 1.9) * 0.004 + anim.hop;
        pivot.rotation.y = curX * 0.32 + Math.sin(t * 0.6) * 0.05;
        pivot.rotation.x = curY * 0.06;
        pivot.rotation.z = Math.sin(t * 1.2) * 0.012;
        if (anim.scale !== 1 || pivot.scale.x === 1) pivot.scale.setScalar(anim.scale);
      }
      if (genu) {
        genu.setJoint('head', reduce ? 0 : curX * 38 + Math.sin(t * 0.8) * 6);
        genu.setJoint('armL', reduce ? 0 : Math.sin(t * 1.9) * 6);
        genu.setJoint('armR', reduce ? 0 : anim.wave + Math.sin(t * 1.9 + 1) * 6 * (1 - anim.wave / 80));
      }
      render();
    }

    let running = false;
    function startLoop() {
      if (reduce) { render(); return; }
      new IntersectionObserver((entries) => {
        const visible = entries[0].isIntersecting;
        if (visible && !running) { clock.getDelta(); renderer.setAnimationLoop(tick); running = true; }
        if (!visible && running) { renderer.setAnimationLoop(null); running = false; }
      }, { rootMargin: '100px' }).observe(canvas);
    }
  };
})();
