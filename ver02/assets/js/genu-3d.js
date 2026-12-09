/* ==========================================================================
   GENU – Mục "Chọn màu": mascot 3D (cùng model GLB với Hero) + đổi màu bằng GSAP
   Model, màu, mặt cười, khớp: xem assets/js/genu-model.js.
   Script thường (không phải module); Three.js + GLTFLoader được truyền vào từ
   <script type="module"> trong index.html.
   ========================================================================== */
(function () {
  'use strict';

  const stage = document.querySelector('.color-stage');
  if (!stage) return;

  // Nếu sau 15s Three.js vẫn chưa tải được (mất mạng, chặn CDN...) → hiện thông báo dự phòng
  const failTimer = setTimeout(() => stage.classList.add('no-webgl'), 15000);

  // Model GLB tính bằng mét (cao ~0.22 m) → phóng to cho vừa sân khấu, đáy đế đặt trên mặt đất
  const MODEL_SCALE = 17;
  const GROUND_Y = -1.52;

  window.initGenu3D = function (THREE, GLTFLoader) {
    clearTimeout(failTimer);
    const canvas = document.getElementById('genu-canvas');
    const inputs = Array.from(document.querySelectorAll('input[name="genu-color"]'));
    const nameEl = document.getElementById('color-name');
    const descEl = document.getElementById('color-desc');
    const confettiBox = stage.querySelector('.confetti');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hasGsap = !!window.gsap;
    const checked = () => inputs.find((i) => i.checked) || inputs[0];

    if (!window.GenuModel || !GLTFLoader) { stage.classList.add('no-webgl'); return; }

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch (err) {
      stage.classList.add('no-webgl');
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
    const target = new THREE.Vector3(0, 0.45, 0);

    /* ---------- Ánh sáng ---------- */
    scene.add(new THREE.HemisphereLight(0xffffff, 0xd6e4ff, 1.7));
    const key = new THREE.DirectionalLight(0xffffff, 2.3);
    key.position.set(4, 7, 6);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { near: 1, far: 25, left: -4, right: 4, top: 5, bottom: -4 });
    key.shadow.radius = 8;
    key.shadow.bias = -0.0006;
    key.shadow.normalBias = 0.02;
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x7fd4ff, 2.0);
    rim.position.set(-5, 3, -5);
    scene.add(rim);
    const fill = new THREE.DirectionalLight(0xe2f0ff, 0.7);
    fill.position.set(-5, 1, 5);
    scene.add(fill);

    const ground = new THREE.Mesh(new THREE.CircleGeometry(4, 48), new THREE.ShadowMaterial({ opacity: 0.17 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = GROUND_Y;
    ground.receiveShadow = true;
    scene.add(ground);

    /* ---------- Nhóm điều khiển ---------- */
    const root = new THREE.Group();  // xoay bằng kéo chuột
    const hop = new THREE.Group();   // nhảy / xoay vòng khi đổi màu
    const bob = new THREE.Group();   // nhún nhảy liên tục
    scene.add(root); root.add(hop); hop.add(bob);

    let genu = null;                         // { object, colorMat, setJoint, setEyes }
    const anim = { arms: 0 };                // góc tay khi ăn mừng (độ, dương = vung ra trước & lên)

    GenuModel.create(THREE, GLTFLoader, checked().dataset.hex).then((g) => {
      genu = g;
      g.object.scale.setScalar(MODEL_SCALE);
      g.object.position.y = GROUND_Y;
      bob.add(g.object);
      setColor(checked(), false);
      resize();
      stage.classList.add('is-ready');
      startBlink();
    }).catch((err) => {
      console.warn('[Genu] Không tải được model 3D cho mục Chọn màu.', err);
      stage.classList.add('no-webgl');
    });

    /* ---------- Kích thước & camera ---------- */
    function resize() {
      const w = stage.clientWidth, h = stage.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const half = THREE.MathUtils.degToRad(camera.fov / 2);
      const dH = 6.5 / 2 / Math.tan(half);
      const dW = 4.8 / 2 / (Math.tan(half) * camera.aspect);
      const d = Math.max(dH, dW);
      camera.position.set(0, target.y + d * 0.09, d);
      camera.lookAt(target);
      camera.updateProjectionMatrix();
      render();
    }
    new ResizeObserver(resize).observe(stage);

    /* ---------- Kéo để xoay ---------- */
    let rotY = -0.4, targetRot = -0.4, dragging = false, lastX = 0, moved = 0, idle = 0;
    canvas.style.touchAction = 'pan-y';
    stage.addEventListener('pointerdown', (e) => {
      dragging = true; moved = 0; lastX = e.clientX;
      stage.setPointerCapture(e.pointerId);
      stage.classList.add('is-dragging', 'hint-hidden');
    });
    stage.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      moved += Math.abs(dx);
      targetRot += dx * 0.012;
      lastX = e.clientX;
    });
    const endDrag = () => {
      if (!dragging) return;
      dragging = false; idle = 0;
      stage.classList.remove('is-dragging');
      if (moved < 4) celebrate(); // chạm nhẹ → Genu nhảy lên
    };
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);
    stage.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { targetRot -= 0.4; idle = 0; e.preventDefault(); }
      if (e.key === 'ArrowRight') { targetRot += 0.4; idle = 0; e.preventDefault(); }
      if (e.key === 'Enter' || e.key === ' ') { celebrate(); e.preventDefault(); }
    });

    /* ---------- Chớp mắt (vẽ lại mặt trên màn hình) ---------- */
    function startBlink() {
      if (!hasGsap || reduce) return;
      const eye = { open: 1 };
      gsap.timeline({ repeat: -1, repeatDelay: 3, onUpdate: () => genu.setEyes(eye.open) })
        .to(eye, { open: 0.08, duration: 0.08, ease: 'power1.in' })
        .to(eye, { open: 1, duration: 0.14, ease: 'power1.out' });
    }

    /* ---------- Ăn mừng khi đổi màu ---------- */
    let party;
    function celebrate() {
      if (!hasGsap || reduce) return;
      if (party) party.progress(1).kill();
      party = gsap.timeline();
      party
        .to(hop.scale, { x: 1.12, y: 0.86, z: 1.12, duration: 0.12, ease: 'power1.out' })
        .to(hop.scale, { x: 0.94, y: 1.1, z: 0.94, duration: 0.22, ease: 'power2.out' })
        .to(hop.position, { y: 0.9, duration: 0.38, ease: 'power2.out' }, '<')
        .to(hop.rotation, { y: '+=' + Math.PI * 2, duration: 0.8, ease: 'power2.inOut' }, '<')
        .to(anim, { arms: 85, duration: 0.3, ease: 'back.out(2)' }, '<')
        .to(hop.scale, { x: 1, y: 1, z: 1, duration: 0.25 }, '-=0.1')
        .to(hop.position, { y: 0, duration: 0.36, ease: 'power2.in' }, '-=0.2')
        .to(hop.scale, { x: 1.14, y: 0.85, z: 1.14, duration: 0.1, ease: 'power1.out' })
        .to(hop.scale, { x: 1, y: 1, z: 1, duration: 0.7, ease: 'elastic.out(1, 0.35)' })
        .to(anim, { arms: 0, duration: 0.6, ease: 'elastic.out(1, 0.45)' }, '<');
      burst();
    }

    function burst() {
      const colors = ['#2557F0', '#0B1220', '#C9D8FF', '#8FAEFF', '#FFFFFF'];
      for (let i = 0; i < 16; i++) {
        const p = document.createElement('i');
        p.style.background = colors[i % colors.length];
        if (i % 3 === 0) p.style.borderRadius = '50%';
        confettiBox.appendChild(p);
        const angle = (i / 16) * Math.PI * 2 + Math.random() * 0.3;
        const dist = gsap.utils.random(120, 230);
        gsap.fromTo(p,
          { x: -7, y: -7, scale: 0, rotate: 0 },
          {
            x: Math.cos(angle) * dist, y: Math.sin(angle) * dist * 0.8 - 40,
            scale: gsap.utils.random(0.7, 1.3), rotate: gsap.utils.random(-260, 260),
            duration: 0.9, ease: 'power3.out',
            onComplete: () => gsap.to(p, { y: '+=60', autoAlpha: 0, duration: 0.5, ease: 'power1.in', onComplete: () => p.remove() }),
          });
      }
    }

    /* ---------- Đổi màu ---------- */
    function setColor(input, animate) {
      const d = input.dataset;
      if (genu) {
        const c = new THREE.Color(d.hex);
        if (hasGsap && animate) gsap.to(genu.colorMat.color, { r: c.r, g: c.g, b: c.b, duration: 0.6, ease: 'power2.out', overwrite: true, onUpdate: render });
        else genu.colorMat.color.copy(c);
      }
      if (hasGsap && animate) {
        gsap.to(stage, { '--stage': d.bg, duration: 0.6 });
        gsap.fromTo([nameEl, descEl], { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.45, stagger: 0.06, ease: 'back.out(2)' });
      } else {
        stage.style.setProperty('--stage', d.bg);
      }
      nameEl.textContent = d.name;
      descEl.textContent = d.desc;
      // Đồng bộ màu robot SVG ở các mục khác — chỉ khi người dùng chọn màu,
      // lúc tải trang Hero giữ màu riêng của nó (mặc định hồng)
      if (animate) document.documentElement.style.setProperty('--bot', d.hex);
      if (animate) celebrate();
    }
    inputs.forEach((input) => input.addEventListener('change', () => input.checked && setColor(input, true)));
    setColor(checked(), false);

    /* ---------- Vòng render (chỉ chạy khi nhìn thấy) ---------- */
    const clock = new THREE.Clock();
    function render() { renderer.render(scene, camera); }
    function tick() {
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      if (!dragging && !reduce) { idle += dt; if (idle > 2.5) targetRot += dt * 0.35; }
      rotY += (targetRot - rotY) * Math.min(1, dt * 7);
      root.rotation.y = rotY;
      if (!reduce) {
        bob.position.y = Math.sin(t * 2) * 0.07;
        bob.rotation.z = Math.sin(t * 1.2 + 1) * 0.02;
        if (genu) {
          genu.setJoint('head', Math.sin(t * 0.9) * 18);
          genu.setJoint('armL', anim.arms + Math.sin(t * 2) * 8);
          genu.setJoint('armR', anim.arms - Math.sin(t * 2) * 8);
        }
      }
      render();
    }

    let running = false;
    new IntersectionObserver((entries) => {
      const visible = entries[0].isIntersecting;
      if (visible && !running) { clock.getDelta(); renderer.setAnimationLoop(tick); running = true; }
      if (!visible && running) { renderer.setAnimationLoop(null); running = false; }
    }, { rootMargin: '100px' }).observe(stage);

    resize();
    render();
  };
})();
