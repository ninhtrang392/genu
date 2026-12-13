/* ==========================================================================
   GENU – Mục "Làm quen với người bạn Genu": Genu 3D trên sân khấu
   - Model, khớp, màn hình: assets/js/genu-model.js (dùng chung với Hero).
   - Màu như ảnh sản phẩm: thân trắng ngà, tai và vạch đế màu cam.
   - Màn hình vẽ lại mỗi khung hình theo tính năng đang chọn:
     remind = chuông lắc, cheer = mắt cười, music = cột sóng nhạc, weather = mây mưa.
   - Đầu / tay / thân cử động theo tính năng; chuyển mượt khi đổi tính năng.
   - product.js phát sự kiện "think:state" trên section khi đổi tính năng.
   - Đang tải: hiện vòng tải. Không tải được model → hiện đầu Genu SVG (.think-device) thay thế.
   ========================================================================== */
(function () {
  'use strict';

  const section = document.querySelector('.think');
  const scene3d = section && section.querySelector('.think-scene');
  const canvas = scene3d && scene3d.querySelector('.think-canvas');
  if (!canvas) return;

  // Chưa có Genu 3D sau 15 giây (mất mạng, chặn CDN, máy không có WebGL...) → hiện đầu Genu SVG thay thế
  const fallback = () => { if (!scene3d.classList.contains('is-3d')) scene3d.classList.add('is-fallback'); };
  const fallbackTimer = setTimeout(fallback, 15000);

  let state = scene3d.dataset.state || 'remind';
  let onState = null;
  section.addEventListener('think:state', (e) => {
    state = e.detail.state;
    if (onState) onState(state);
  });

  window.initThink3D = function (THREE, GLTFLoader) {
    if (!window.GenuModel || !GLTFLoader) { fallback(); return; }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hasGsap = !!window.gsap;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch (e) { fallback(); return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(26, 1.25, 0.01, 10);
    const target = new THREE.Vector3(0, 0.112, 0);
    camera.position.set(0, 0.15, 0.72); // xa hơn = Genu nhỏ hơn trong khung
    camera.lookAt(target);

    /* ---------- Ánh sáng: dịu, hơi xanh như nền sân khấu ---------- */
    scene.add(new THREE.HemisphereLight(0xffffff, 0xcfe0ff, 1.6));
    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(0.45, 0.8, 0.6);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { near: 0.1, far: 2, left: -0.25, right: 0.25, top: 0.35, bottom: -0.15 });
    key.shadow.radius = 6;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.002;
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x9fd8ff, 1.6);
    rim.position.set(-0.5, 0.4, -0.5);
    scene.add(rim);
    const fill = new THREE.DirectionalLight(0xeaf3ff, 0.7);
    fill.position.set(-0.6, 0.15, 0.5);
    scene.add(fill);

    const ground = new THREE.Mesh(new THREE.CircleGeometry(0.3, 48), new THREE.ShadowMaterial({ opacity: 0.14 }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    /* ---------- Model ---------- */
    // Genu đứng lệch trái khung, quay 3/4 về phía đồ vật bên phải
    const OFFSET_X = -0.058; // m: Genu đứng lệch trái khung, chừa chỗ cho đồ vật bên phải
    const pivot = new THREE.Group();
    const anim = { intro: 1, squash: 1 }; // bung ra lúc tải xong × nhún khi đổi tính năng (tách riêng để không giẫm lên nhau)
    pivot.position.x = OFFSET_X;
    scene.add(pivot);
    let genu = null;
    // Phối màu như ảnh sản phẩm: vỏ trắng ngà, tai + thanh nút đế màu cam, viền màn hình đen, lõi tay xám
    const IVORY = '#F2EEE8', ORANGE = '#FF7A1A';
    GenuModel.create(THREE, GLTFLoader, IVORY, {
      colors: {
        'GEN-HD-06-L': ORANGE, 'GEN-HD-06-R': ORANGE, 'GEN-BS-03': ORANGE,
        'GEN-HD-02': '#1C1D21',
        'GEN-HD-01': IVORY, 'GEN-HD-04': IVORY, 'GEN-HD-05': IVORY,
        'GEN-BS-01': IVORY, 'GEN-BS-02': IVORY,
        'GEN-AR-02-L': '#A9ADB4', 'GEN-AR-02-R': '#A9ADB4',
      },
    }).then((g) => {
      genu = g;
      pivot.add(g.object);
      resize();
      clearTimeout(fallbackTimer);
      scene3d.classList.remove('is-fallback');
      scene3d.classList.add('is-3d');
      if (hasGsap && !reduce) {
        anim.intro = 0.001;
        gsap.to(anim, { intro: 1, duration: 1.1, ease: 'elastic.out(1, 0.6)' });
      }
      startLoop();
    }).catch((err) => {
      console.warn('[Genu] Không tải được model 3D cho mục "Làm quen", dùng đầu Genu SVG.', err);
      fallback();
    });

    /* ---------- Kích thước ---------- */
    function resize() {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    new ResizeObserver(() => { resize(); render(0); }).observe(canvas);

    /* ---------- Màn hình ---------- */
    const CYAN = '#7CF3FF', MINT = '#5EF0B5', PINK = 'rgba(255,126,182,.85)';
    let stateAt = 0; // thời điểm đổi tính năng (để chạy hiệu ứng mở đầu trên màn hình)

    function screenBg(fx, w, h) {
      fx.fillStyle = '#10152E'; fx.fillRect(0, 0, w, h);
      const g = fx.createRadialGradient(w * 0.3, h * 0.2, 10, w * 0.5, h * 0.5, w * 0.7);
      g.addColorStop(0, 'rgba(124,243,255,.10)'); g.addColorStop(1, 'rgba(124,243,255,0)');
      fx.fillStyle = g; fx.fillRect(0, 0, w, h);
    }

    function glow(fx, color, blur) { fx.shadowColor = color; fx.shadowBlur = blur; }

    const screens = {
      // Chuông lắc theo nhịp, hai bên có sóng âm
      remind(fx, w, h, t) {
        const cyc = t % 1.8;
        const ring = cyc < 0.8;
        const a = ring ? Math.sin(cyc * 28) * 0.32 * (1 - cyc / 0.8) : 0;
        glow(fx, MINT, 28);
        fx.fillStyle = MINT;
        fx.save();
        fx.translate(w / 2, 64);
        fx.rotate(a);
        fx.beginPath(); fx.arc(0, 6, 11, 0, Math.PI * 2); fx.fill();
        fx.beginPath();
        fx.moveTo(-62, 124); fx.lineTo(62, 124);
        fx.quadraticCurveTo(46, 108, 46, 72);
        fx.bezierCurveTo(46, 32, 24, 14, 0, 14);
        fx.bezierCurveTo(-24, 14, -46, 32, -46, 72);
        fx.quadraticCurveTo(-46, 108, -62, 124);
        fx.fill();
        fx.beginPath(); fx.arc(0 + Math.sin(a) * -10, 140, 15, 0, Math.PI * 2); fx.fill();
        fx.restore();
        if (ring) {
          fx.strokeStyle = MINT; fx.lineWidth = 10; fx.lineCap = 'round';
          fx.globalAlpha = 1 - cyc / 0.8;
          // hai vòng sóng âm hai bên chuông
          fx.beginPath(); fx.arc(w / 2 - 20, 128, 104, Math.PI * 0.88, Math.PI * 1.12); fx.stroke();
          fx.beginPath(); fx.arc(w / 2 + 20, 128, 104, -Math.PI * 0.12, Math.PI * 0.12); fx.stroke();
          fx.globalAlpha = 1;
        }
      },
      // Mắt cười nảy nhẹ, má hồng, lấp lánh quanh màn hình
      cheer(fx, w, h, t) {
        const by = -Math.abs(Math.sin(t * 4.5)) * 10;
        glow(fx, CYAN, 22);
        fx.strokeStyle = CYAN; fx.lineWidth = 24; fx.lineCap = 'round';
        [w * 0.34, w * 0.66].forEach((x) => {
          fx.beginPath(); fx.arc(x, h * 0.5 + by, 42, Math.PI * 1.12, Math.PI * 1.88); fx.stroke();
        });
        fx.shadowBlur = 0;
        fx.fillStyle = PINK;
        fx.beginPath(); fx.ellipse(w * 0.2, h * 0.68, 32, 18, 0, 0, Math.PI * 2); fx.fill();
        fx.beginPath(); fx.ellipse(w * 0.8, h * 0.68, 32, 18, 0, 0, Math.PI * 2); fx.fill();
        fx.strokeStyle = CYAN; fx.lineWidth = 14;
        fx.beginPath(); fx.moveTo(w * 0.43, h * 0.7); fx.quadraticCurveTo(w * 0.5, h * 0.82, w * 0.57, h * 0.7); fx.stroke();
        // lấp lánh 4 cánh
        fx.fillStyle = '#FFD25A';
        [[70, 50, 0], [446, 44, 1.6], [462, 236, 3.1], [52, 232, 4.4]].forEach(([x, y, p]) => {
          const s = Math.max(0, Math.sin(t * 5 + p)) * 16;
          if (s < 1) return;
          fx.beginPath();
          fx.moveTo(x, y - s); fx.quadraticCurveTo(x, y, x + s, y); fx.quadraticCurveTo(x, y, x, y + s);
          fx.quadraticCurveTo(x, y, x - s, y); fx.quadraticCurveTo(x, y, x, y - s); fx.fill();
        });
      },
      // Cột sóng nhạc nhảy theo nhịp
      music(fx, w, h, t) {
        const n = 7, bw = 34, gap = 18;
        const x0 = (w - (n * bw + (n - 1) * gap)) / 2;
        const grad = fx.createLinearGradient(0, 40, 0, h - 40);
        grad.addColorStop(0, MINT); grad.addColorStop(0.5, CYAN); grad.addColorStop(1, MINT);
        glow(fx, CYAN, 18);
        fx.fillStyle = grad;
        for (let i = 0; i < n; i++) {
          const v = (Math.sin(t * 8 + i * 1.3) * 0.5 + 0.5) * (0.55 + 0.45 * Math.sin(t * 3.1 + i * 0.7));
          const bh = 36 + v * 150;
          const x = x0 + i * (bw + gap), y = h / 2 - bh / 2;
          fx.beginPath();
          if (fx.roundRect) fx.roundRect(x, y, bw, bh, bw / 2); else fx.rect(x, y, bw, bh);
          fx.fill();
        }
      },
      // Đám mây, mưa rơi
      weather(fx, w, h, t) {
        glow(fx, CYAN, 20);
        fx.fillStyle = '#DFF6FF';
        fx.beginPath();
        fx.arc(202, 116, 38, 0, Math.PI * 2);
        fx.arc(256, 92, 52, 0, Math.PI * 2);
        fx.arc(312, 120, 36, 0, Math.PI * 2);
        fx.fill();
        fx.beginPath();
        if (fx.roundRect) fx.roundRect(166, 112, 182, 44, 22); else fx.rect(166, 112, 182, 44);
        fx.fill();
        fx.strokeStyle = CYAN; fx.lineWidth = 10; fx.lineCap = 'round';
        [196, 232, 268, 304].forEach((x, i) => {
          const p = (t * 1.6 + i * 0.27) % 1;
          const y = 176 + p * 74;
          fx.globalAlpha = 1 - p;
          fx.beginPath(); fx.moveTo(x, y); fx.lineTo(x - 6, y + 20); fx.stroke();
        });
        fx.globalAlpha = 1;
      },
    };

    function drawScreen(t) {
      if (!genu || !genu.face) return;
      const { canvas: cv, ctx: fx, tex } = genu.face;
      const w = cv.width, h = cv.height;
      fx.save();
      screenBg(fx, w, h);
      // Hiệu ứng mở đầu: nội dung phóng to dần từ tâm màn hình khi vừa đổi tính năng
      const k = reduce ? 1 : Math.min(1, (t - stateAt) / 0.35);
      const s = 0.6 + 0.4 * (1 - Math.pow(1 - k, 3));
      fx.translate(w / 2, h / 2); fx.scale(s, s); fx.translate(-w / 2, -h / 2);
      fx.globalAlpha = k;
      (screens[state] || screens.remind)(fx, w, h, t);
      fx.restore();
      tex.needsUpdate = true;
    }

    /* ---------- Tư thế theo tính năng (độ) ---------- */
    // Đầu luôn nhìn thẳng ra trước (góc chung cho cả 4 tính năng), chỉ dao động nhẹ quanh 0°.
    // Góc khớp mục tiêu tại thời điểm t; giá trị thật đuổi theo mục tiêu nên đổi tính năng không bị giật
    const BASE_YAW = 0.24; // rad (~14°): góc quay thân về phía đồ vật bên phải; nhỏ hơn = quay về bên trái nhiều hơn
    function pose(t) {
      const TAU = Math.PI * 2;
      switch (state) {
        case 'remind': { // giơ tay chỉ về tờ lịch; khi chuông reo thì đầu rung và nhún nhẹ
          const cyc = t % 1.8;
          const ring = cyc < 0.8 ? 1 - cyc / 0.8 : 0;
          return { head: Math.sin(t * 30) * 3 * ring, armL: Math.sin(t * 2) * 5, armR: 58 + Math.sin(t * 3) * 6, hop: ring * 0.004, roll: 0, shake: 0 };
        }
        case 'cheer': // vẫy hai tay, nhảy tưng tưng
          return { head: Math.sin(t * 4.5) * 10, armL: 70 + Math.sin(t * 9) * 22, armR: 70 + Math.sin(t * 9 + Math.PI) * 22, hop: Math.abs(Math.sin(t * 4.5)) * 0.012, roll: 0, shake: 0 };
        case 'music': { // lắc lư đầu, tay và thân theo nhịp 1 giây
          const b = Math.sin(t * TAU);
          return { head: b * 8, armL: 25 + b * 25, armR: 25 - b * 25, hop: Math.abs(b) * 0.005, roll: b * 0.05, shake: 0 };
        }
        case 'weather': { // giơ tay như che ô; thỉnh thoảng rùng mình
          const cyc = t % 2.4;
          return { head: 0, armL: 0, armR: 80 + Math.sin(t * 1.5) * 5, hop: 0, roll: 0, shake: cyc < 0.4 ? Math.sin(t * 60) * 0.0016 : 0 };
        }
        default:
          return { head: 0, armL: 0, armR: 0, hop: 0, roll: 0, shake: 0 };
      }
    }
    const cur = { head: 0, armL: 0, armR: 0, hop: 0, roll: 0, shake: 0 };

    /* ---------- Vòng render (chỉ chạy khi mục hiển thị) ---------- */
    const clock = new THREE.Clock();
    let t = 0;
    function render(dt) {
      if (genu) {
        const p = pose(t);
        const k = reduce ? 1 : Math.min(1, dt * 6);
        Object.keys(cur).forEach((key) => { cur[key] += (p[key] - cur[key]) * k; });
        if (reduce) { cur.hop = 0; cur.roll = 0; cur.shake = 0; }
        pivot.position.y = (reduce ? 0 : Math.sin(t * 1.9) * 0.003) + cur.hop;
        pivot.position.x = OFFSET_X + cur.shake;
        pivot.rotation.y = BASE_YAW + (reduce ? 0 : Math.sin(t * 0.6) * 0.04);
        pivot.rotation.z = cur.roll;
        pivot.scale.set(anim.intro, anim.intro * anim.squash, anim.intro);
        genu.setJoint('head', cur.head);
        genu.setJoint('armL', cur.armL);
        genu.setJoint('armR', cur.armR);
        drawScreen(t);
      }
      renderer.render(scene, camera);
    }
    function tick() {
      const dt = Math.min(clock.getDelta(), 0.05);
      t += dt;
      render(dt);
    }

    onState = () => {
      stateAt = t;
      if (!genu) return;
      if (hasGsap && !reduce) {
        // nhún một cái khi đổi tính năng
        gsap.to(anim, { keyframes: { squash: [0.94, 1.05, 1] }, duration: 0.5, ease: 'none', overwrite: 'auto' });
      }
      if (reduce || !running) render(1);
    };

    let running = false;
    function startLoop() {
      if (reduce) { render(1); return; }
      new IntersectionObserver((entries) => {
        const visible = entries[0].isIntersecting;
        if (visible && !running) { clock.getDelta(); renderer.setAnimationLoop(tick); running = true; }
        if (!visible && running) { renderer.setAnimationLoop(null); running = false; }
      }, { rootMargin: '100px' }).observe(canvas);
    }
  };
})();
