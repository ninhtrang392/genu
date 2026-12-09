# Genu RB010 rev2: bộ file 3D cho đội SW (landing page + animation)

Ngày xuất: 2026-11-21. Nguồn: `../RB010_rev2.STEP` (32 solid, SolidWorks), gán tên theo bộ mã GEN trong `../../GN/export/GEN-manifest.json`.

> **Dùng cho hình ảnh, web, animation. Không dùng làm hồ sơ gia công.**
> Rev2 vẫn đang làm DFM ([GHI-CHU_rev2_DANG-LAM.md](../DFM/GHI-CHU_rev2_DANG-LAM.md)), nhưng các sửa đổi đều nằm bên trong (boss, ống bọc vít, trụ đỡ). Hình dáng bên ngoài giống rev1, nên dùng cho landing page được. Khi có rev3 thì chạy lại script (mục cuối) để xuất bộ mới.

## Dùng file nào

| Mục đích | File |
|---|---|
| Landing page, three.js / R3F / Babylon / model-viewer, animation tương tác | **`glb/GENU_RB010-rev2_web.glb`** (4,6 MB, khoảng 2,5 MB khi server bật gzip/brotli; 297k tam giác, có sẵn node khớp) |
| Bản GLB đầy đủ độ chính xác (float32), để sửa tiếp trong Blender | `glb/GENU_RB010-rev2.glb` (9,2 MB, cùng cây node) |
| Render ảnh hoặc video trong Blender, KeyShot, C4D | `step/GENU_RB010-rev2_assembly.step` (B-rep chuẩn, có tên và màu từng chi tiết), hoặc GLB |
| Lấy riêng một chi tiết | `step/GEN-xx_*.step` hoặc `stl/GEN-xx_*.stl` |
| Xem nhanh, hoặc in mô hình trưng bày | `stl/GENU_RB010-rev2_assembly.stl` (gộp) và STL từng chi tiết |
| Danh sách chi tiết, nhóm, khớp, kích thước | `manifest.json` |
| Xem thử ngay | `viewer.html` (cần web server tĩnh, xem bên dưới) |

## Hệ toạ độ

| | Đơn vị | Trục lên | Mặt trước robot | Gốc |
|---|---|---|---|---|
| STEP, STL | mm | +Z | −Y | gốc CAD, robot đối xứng qua mặt X = 15 |
| GLB | m | +Y | **+Z** (nhìn thẳng vào camera mặc định của three.js) | tâm đáy đế |

Đổi từ CAD sang GLB: `glb = 0.001 × (x − 15, z + 227.577, −(y + 10))`.
Kích thước bao của robot: khoảng 151 × 150 × 233 mm (rộng × sâu × cao).

## Cây node trong GLB

```
GENU_RB010-rev2
├─ base                 đế (đứng yên): GEN-BS-*
└─ body                 thân (đứng yên): GEN-BD-*, 3 servo, bạc cổ
   ├─ joint_head        xoay đầu: GEN-HD-*, GEN-NK-02 (càng đỡ đầu)
   ├─ joint_arm_L       tay trái: GEN-AR-02-L, GEN-AR-03-L
   └─ joint_arm_R       tay phải: GEN-AR-02-R, GEN-AR-03-R
```

- Mỗi node `joint_*` đặt **đúng tại trục ra của servo**. Trục này dò từ rãnh hoa 25 răng Ø4,9 trên CAD, sai số 0.
- Node khớp có quaternion ban đầu là đơn vị, nên chỉ cần xoay quanh `userData.axis`, chi tiết sẽ quay đúng tâm.
- Mỗi node mesh mang tên mã GEN. `userData` chứa `name_vi`, `name_en`, `file_stem`, `type_vi`, dùng làm tooltip hoặc chú thích.

```js
// three.js: GLTFLoader đưa "extras" vào userData
const j = gltf.scene.getObjectByName('joint_arm_R');
const axis = new THREE.Vector3(...j.userData.axis);
j.quaternion.setFromAxisAngle(axis, THREE.MathUtils.degToRad(60));   // vung tay +X ra trước 60°
const [min, max] = j.userData.range_deg;                              // giới hạn không va chạm
```

## Khớp và góc quay

Góc 0 = tư thế trong CAD: đầu nhìn thẳng, hai tay buông dọc thân.

| Node | Chuyển động | Trục (hệ GLB) | Góc dương | Khuyên dùng (`range_deg`) | Giới hạn hình học | Chạm đầu tiên ở |
|---|---|---|---|---|---|---|
| `joint_head` | Xoay đầu quanh cổ | (0, 1, 0) | quay mặt sang phía +X | **−90° … +90°** | quay đủ 360° không chạm | không chạm (đã thử với tay ở 0° và ±90°) |
| `joint_arm_L` | Tay −X vung quanh trục servo nghiêng 35° | (−0,819, 0,574, 0) | vung tay **ra trước** và lên | **−90° … +90°** | −110° … +105° | +110°: chạm vỏ đầu trước HD-04; −115°: chạm vỏ đầu sau HD-05 |
| `joint_arm_R` | Tay +X, đối xứng gương | (−0,819, −0,574, 0) | vung tay **ra trước** và lên | **−90° … +90°** | −110° … +105° | như tay −X |

- **Quy ước dấu:** cùng một góc ở hai tay cho ra động tác đối xứng gương; đã kiểm, tâm ốp tay hai bên lệch < 0,1 mm. Góc trên web chỉ là quy ước hiển thị, không phải góc lệnh servo của firmware.
- **Trái/phải:** mã `-L` là phía −X, tức **bên trái người đứng đối diện robot**. Nhìn từ góc của robot, đó là tay phải của nó. Viết nội dung landing page thì nên ghi theo góc người xem cho khỏi nhầm.
- **Vì sao khuyên ±90°:** servo MG90S quay 180°. Nếu lắp horn ở giữa hành trình thì mỗi phía quay được 90°, nằm trong giới hạn hình học. Khi đầu xoay trong ±90° và tay ở ±90° thì không có va chạm (đã kiểm bằng Boolean).
- **Cách tính giới hạn:**
  - Quét bước 5° bằng lưới, kiểm trong/ngoài bằng bắn tia.
  - Ở biên, đối chứng bằng giao Boolean chính xác: tay ở +105° không giao, ở +110° giao 139 mm³; ở −110° không giao, ở −115° giao 88 mm³.
  - Bỏ qua servo dẫn động và bạc cổ, vì trục ra của chúng quay cùng chi tiết.
  - Riêng khớp đầu chỉ dùng kết quả Boolean: vỏ đầu so với vỏ thân ở +20°, +40°, −50°, +90°, 180°; toàn bộ đầu so với hai tay đặt ở ±90° tại ±30°, ±60°, ±90°. Phép quét bằng lưới báo chạm giả ở khớp này, vì lưới vỏ đầu trước HD-04 có cạnh hở.

## Lưu ý về hình ảnh

- **Màu chỉ để phân biệt chi tiết**, không phải CMF chính thức: vỏ trắng ngà, khung xám, tai và nút cam, servo xanh. Đội SW cứ đổi material theo brand.
- **Servo:** CAD dùng vỏ SG90 có chữ TowerPro. Bản chốt mua là **MG90S**, hình dáng gần giống nhưng chữ khác. Servo nằm khuất trong thân nên chỉ lộ khi tách rời (explode). Servo tay trái là bản gương của SG90, servo thật không có bản gương; đừng dùng cảnh cận servo trái.
- **Màn hình** `GEN-HD-03` là khối đơn giản (vùng hiển thị khoảng 87 × 49 mm). Để hiện mặt cười hoặc UI, gán texture hay video lên mặt trước của mesh này, hoặc đặt một plane ngay trước nó. Emoji có trong `../../../03.UI-Emoji`.
- **PCB, loa, nút** là khối đơn giản hoá, không có linh kiện chi tiết.
- **Bản `_web.glb`** nén bằng `KHR_mesh_quantization`: toạ độ int16, pháp tuyến int8. GLTFLoader của three.js, Babylon và model-viewer đọc trực tiếp, không cần decoder. Sai số so với bản đầy đủ ≤ 0,001 mm.
  - Phép giải nén nằm trong translation/scale của từng node mesh. Vì vậy khi viết code, đừng ghi đè `position` hay `scale` của mesh; muốn dịch chuyển chi tiết thì cộng thêm vào vị trí sẵn có, như `viewer.html` làm ở chế độ tách rời.
  - Muốn nhẹ hơn nữa (khoảng 1 MB) thì đội SW có thể chạy gltf-transform với meshopt trên bản đầy đủ, rồi thêm `MeshoptDecoder` vào loader.
- **STL:** dung sai chia lưới 0,02 mm / 0,2 rad. Thể tích khớp SolidWorks, các cặp L/R lệch nhau ≤ 0,01 %. Vài chi tiết có ít cạnh hở ở đường nối mặt: 3 servo, `HD-04`, `BD-05`, `NK-02`. Slicer tự vá được và không ảnh hưởng khi hiển thị.

## Xem thử bằng viewer.html

Mở PowerShell tại thư mục này rồi chạy:

```powershell
python -m http.server 8765 --bind 127.0.0.1
```

Sau đó mở http://127.0.0.1:8765/viewer.html. Có thanh trượt cho 3 khớp (giới hạn đọc từ GLB), thanh tách rời, nút "Demo vẫy tay" và tooltip tên chi tiết. Trong console có sẵn `genu.setJoint('arm_R', 45)` và `genu.scene` để thử.

## Kiểm tra đã chạy

- STEP từng chi tiết đọc lại: mỗi file đúng 1 solid, thể tích lệch bản gốc ≤ 0,1 %. STEP cụm: 32 thành phần có tên, 32 solid.
- GLB: 32 mesh, 3 node khớp, đã mở trong three.js r160. Đầu và hai tay quay đúng tâm khớp.
- Thể tích trong `manifest.json` tính từ lưới STL. Thể tích B-rep do OpenCascade tính sai tới 7 % trên các mặt BSpline của tay, còn số tính từ lưới khớp SolidWorks: ốp tay T/P 4743,8 / 4744,1 mm³, SolidWorks 4741 / 4743.

## Tạo lại khi CAD đổi

Script nằm trong `../DFM/tools/` (Python 3.14 + OCP):

```powershell
python web_split.py ..\..\RB010_rev2.STEP <cache>                      # tách solid ra .brep
python web_match.py <cache> ..\..\..\GN\export\GEN-manifest.json        # gán mã GEN, kiểm bảng in ra
python web_joints.py <cache> 13 8 6                                     # dò trục servo
python web_sweep_mesh.py <cache> arm_R 5                               # quét va chạm từng khớp; chép kết quả vào web_ranges.json
python web_export.py <cache> ..\..\..\GN\export\GEN-manifest.json <out> # xuất STEP/STL/GLB/manifest
python web_verify.py <out> <cache>                                      # kiểm lại
python web_quantize.py <out>\glb\GENU_RB010-rev2.glb <out>\glb\GENU_RB010-rev2_web.glb   # bản nén cho web
```
