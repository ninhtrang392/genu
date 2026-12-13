/* ==========================================================================
   GENU – Mascot GLB dùng chung (Hero + mục "Chọn màu")
   Model: assets/models/genu.glb (bộ RB010-rev2, đơn vị mét, +Y lên, mặt trước +Z, gốc ở tâm đáy đế)
   - Chỉ tải file 1 lần; mỗi lần create() trả về một bản sao riêng.
   - Đổi màu: vỏ thân, ốp tay, tai, thanh nút theo màu chọn.
   - Mặt cười vẽ bằng canvas, dán trước màn hình LCD (GEN-HD-03), quay theo đầu.
   - Khớp: joint_head / joint_arm_L / joint_arm_R, xoay quanh userData.axis (độ).
   - Lưu ý từ README: KHÔNG ghi đè position/scale của mesh (dữ liệu nén nằm trong đó).
   ========================================================================== */
(function () {
  'use strict';

  const MODEL_URL = 'assets/models/genu.glb';
  // Chi tiết nhận màu thương hiệu (còn lại giữ màu gốc trắng ngà / xám)
  const COLOR_PARTS = ['GEN-BD-01', 'GEN-BD-02', 'GEN-AR-03-L', 'GEN-AR-03-R', 'GEN-HD-06-L', 'GEN-HD-06-R', 'GEN-BS-03'];
  // Tỉ lệ thân so với bản CAD (1 = nguyên bản). Đầu, tay, đế giữ nguyên kích thước.
  const BODY_SCALE = 0.9;
  const BODY_BASE_Y = 0.0296; // đáy vỏ thân (m), chỗ thân ngồi lên đế

  let loading = null;

  function load(GLTFLoader) {
    if (!loading) {
      loading = new Promise((resolve, reject) => new GLTFLoader().load(MODEL_URL, resolve, undefined, reject));
    }
    return loading;
  }

  /* Thu nhỏ phần thân (vỏ, khung trong, servo) quanh điểm tiếp giáp với đế,
     rồi dời các khớp đầu/tay theo cùng tỉ lệ để đầu vẫn ngồi trên cổ, tay vẫn sát thân.
     Không đụng position/scale của mesh: bọc chúng vào một Group và scale Group đó. */
  function slimBody(THREE, model) {
    const body = model.getObjectByName('body');
    if (!body || BODY_SCALE === 1) return;
    const y0 = BODY_BASE_Y;
    const slim = new THREE.Group();
    slim.position.set(0, y0, 0);
    body.add(slim);
    body.updateMatrixWorld(true);
    body.children.filter((o) => o.isMesh).forEach((m) => slim.attach(m));
    slim.scale.setScalar(BODY_SCALE);
    body.children.filter((o) => o.name.startsWith('joint_')).forEach((j) => {
      j.position.set(j.position.x * BODY_SCALE, y0 + (j.position.y - y0) * BODY_SCALE, j.position.z * BODY_SCALE);
    });
  }

  function makeFace(THREE) {
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 288;
    const fx = cv.getContext('2d');
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    function draw(open) {
      const w = cv.width, h = cv.height;
      fx.fillStyle = '#141B3D'; fx.fillRect(0, 0, w, h);
      const g = fx.createRadialGradient(w * 0.3, h * 0.2, 10, w * 0.5, h * 0.5, w * 0.7);
      g.addColorStop(0, 'rgba(124,243,255,.10)'); g.addColorStop(1, 'rgba(124,243,255,0)');
      fx.fillStyle = g; fx.fillRect(0, 0, w, h);
      const ry = 52 * open;
      [[w * 0.34, h * 0.42], [w * 0.66, h * 0.42]].forEach(([x, y]) => {
        fx.fillStyle = '#7CF3FF';
        fx.beginPath(); fx.ellipse(x, y, 34, Math.max(4, ry), 0, 0, Math.PI * 2); fx.fill();
        if (open > 0.5) { fx.fillStyle = '#fff'; fx.beginPath(); fx.arc(x + 11, y - 20, 10, 0, Math.PI * 2); fx.fill(); }
      });
      fx.strokeStyle = '#7CF3FF'; fx.lineWidth = 16; fx.lineCap = 'round';
      fx.beginPath(); fx.moveTo(w * 0.42, h * 0.72); fx.quadraticCurveTo(w * 0.5, h * 0.84, w * 0.58, h * 0.72); fx.stroke();
      fx.fillStyle = 'rgba(255,126,182,.8)';
      fx.beginPath(); fx.ellipse(w * 0.2, h * 0.7, 30, 17, 0, 0, Math.PI * 2); fx.fill();
      fx.beginPath(); fx.ellipse(w * 0.8, h * 0.7, 30, 17, 0, 0, Math.PI * 2); fx.fill();
      tex.needsUpdate = true;
    }
    draw(1);
    return { tex, draw, canvas: cv, ctx: fx };
  }

  /**
   * Tạo một Genu mới.
   * @param opts.colors  (tuỳ chọn) màu riêng cho từng chi tiết theo mã GEN, vd. { 'GEN-HD-06-L': '#FF7A1A' };
   *                     chi tiết trong COLOR_PARTS mà không có ở đây thì dùng màu hex chung, còn lại giữ màu gốc.
   * @returns Promise<{ object, colorMat, joints, setJoint(name, deg), setEyes(open 0..1), face }>
   *   object: Group gốc (đơn vị mét, đáy đế ở y = 0) — scale/đặt vị trí Group này tuỳ ý.
   *   face: { canvas 512×288, ctx, tex } — tự vẽ lên màn hình rồi đặt tex.needsUpdate = true.
   */
  function create(THREE, GLTFLoader, hex, opts = {}) {
    return load(GLTFLoader).then((gltf) => {
      const model = gltf.scene.clone(true);
      const makeMat = (c) => new THREE.MeshPhysicalMaterial({
        color: c, roughness: 0.38, metalness: 0, clearcoat: 0.7, clearcoatRoughness: 0.3,
      });
      const colorMat = makeMat(hex || '#4FB3FF');
      const partMats = {};
      const partColors = opts.colors || {};
      model.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = true;
        o.receiveShadow = true;
        const c = partColors[o.name];
        if (c) o.material = partMats[c] = partMats[c] || makeMat(c);
        else if (COLOR_PARTS.includes(o.name)) o.material = colorMat;
      });

      const object = new THREE.Group();
      object.add(model);
      slimBody(THREE, model);
      object.updateMatrixWorld(true);

      const mk = (n) => {
        const node = model.getObjectByName(n);
        if (!node) return null;
        const [min, max] = node.userData.range_deg || [-90, 90];
        return { node, axis: new THREE.Vector3().fromArray(node.userData.axis || [0, 1, 0]).normalize(), min, max };
      };
      const joints = { head: mk('joint_head'), armL: mk('joint_arm_L'), armR: mk('joint_arm_R') };
      const setJoint = (name, deg) => {
        const j = joints[name];
        if (!j) return;
        j.node.quaternion.setFromAxisAngle(j.axis, THREE.MathUtils.degToRad(THREE.MathUtils.clamp(deg, j.min, j.max)));
      };

      // Mặt cười: tấm phẳng ngay trước màn hình LCD, gắn vào khớp đầu để quay theo
      const face = makeFace(THREE);
      const lcd = model.getObjectByName('GEN-HD-03');
      if (lcd && joints.head) {
        const box = new THREE.Box3().setFromObject(lcd);
        const c = box.getCenter(new THREE.Vector3());
        const plane = new THREE.Mesh(
          new THREE.PlaneGeometry(0.087, 0.049),
          new THREE.MeshBasicMaterial({ map: face.tex, toneMapped: false }),
        );
        plane.position.set(c.x, c.y, box.max.z + 0.0004);
        object.add(plane);
        plane.updateMatrixWorld(true);
        joints.head.node.attach(plane);
      }

      return { object, colorMat, joints, setJoint, setEyes: face.draw, face: { canvas: face.canvas, ctx: face.ctx, tex: face.tex } };
    });
  }

  window.GenuModel = { create };
})();
