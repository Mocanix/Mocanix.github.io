// The zoom-out: from the two-photon field, up through cortex, out through the glass window, above the head, to the
// mouse head-fixed under the microscope (CAREER·8, 2026-12-03; Mo 19:18).
// World units are millimetres. The brain surface is y = 0; x, z are the window picture's own axes (assets.py):
// x to the right of the picture, z down the picture. In this window FLMo sits up-left, S1Oro down-right and S1FL down-left,
// so picture-up is anterior (-z) and picture-left is medial (-x): the head is built with its midline at x = -2.5 mm.
// Real: the field's mean image, its cells and their activity, the window photo, the field's placement on it (Tessera),
// the FLMo / S1Oro / S1FL outlines Mo drew from intrinsic imaging, the window size, the headbar's outline (machinist
// drawing, 1.3 mm thick). Illustration: the head, body, cement, bite bars, posts, objective and cameras.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js';

const XM = -2.5;          // head midline (x)
const ZR = 2.0;           // headbar ring centre (z)
const ZC = ZR + 7.53;     // headbar crossbar centre line (z), from the drawing
const FIELD_Y = -1.6;     // drawn depth of the imaging plane (illustrative; the page states no depth)
const HB0 = -0.4, HBT = 1.3;  // headbar plate bottom and thickness (thickness measured by Mo)

const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// ---------------------------------------------------------------------------------------------------------------- head
const HC = { x: XM, y: -5.0, z: 1.0 };
function headDims(z) {
  const ant = z < HC.z, s = ant ? clamp((HC.z - z) / 11.5, 0, 1) : 0, sp = ant ? 0 : clamp((z - HC.z) / 9.5, 0, 1);
  const wx = ant ? 6.0 * (1 - 0.70 * Math.pow(s, 1.6)) : 6.0 * (1 - 0.25 * sp * sp);
  const top = 4.6 * (1 - 0.62 * Math.pow(s, 1.3)) * (1 - 0.25 * sp * sp);
  const bot = 4.4 * (1 - 0.66 * Math.pow(s, 1.2));
  const droop = -2.6 * s * s;
  return { wx, top, bot, droop, s };
}
function headPoint(ux, uy, uz) {
  const z = HC.z + (uz < 0 ? uz * 11.5 : uz * 9.5);
  const D = headDims(z);
  return new THREE.Vector3(HC.x + ux * D.wx, HC.y + D.droop + (uy > 0 ? uy * D.top : uy * D.bot), z);
}
function skullY(x, z) {
  const uz = z < HC.z ? (z - HC.z) / 11.5 : (z - HC.z) / 9.5;
  const D = headDims(z), ux = (x - HC.x) / D.wx, r = 1 - ux * ux - uz * uz;
  if (r <= 0) return HC.y + D.droop - 3;
  return HC.y + D.droop + Math.sqrt(r) * D.top;
}
function headGeometry() {
  const g = new THREE.SphereGeometry(1, 128, 96);
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    // sphere: x lateral, y up, z anterior-posterior
    const q = headPoint(v.x, v.y, v.z); p.setXYZ(i, q.x, q.y, q.z);
  }
  g.computeVertexNormals(); return g;
}

// ------------------------------------------------------------------------------------------------------------ helpers
function ribbon(points, w, y, closed = true) {
  const P = points.map(([x, z]) => new THREE.Vector2(x, z)); const n = P.length, pos = [], idx = [];
  const m = closed ? n : n - 1;
  for (let i = 0; i < n; i++) {
    const a = P[(i - 1 + n) % n], b = P[i], c = P[(i + 1) % n];
    let d1 = b.clone().sub(a).normalize(), d2 = c.clone().sub(b).normalize();
    if (!closed && i === 0) d1 = d2; if (!closed && i === n - 1) d2 = d1;
    const t = d1.add(d2).normalize(), nx = -t.y, nz = t.x;
    pos.push(b.x + nx * w / 2, y, b.y + nz * w / 2, b.x - nx * w / 2, y, b.y - nz * w / 2);
  }
  for (let i = 0; i < m; i++) { const j = (i + 1) % n; idx.push(2 * i, 2 * j, 2 * i + 1, 2 * i + 1, 2 * j, 2 * j + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  g.computeVertexNormals(); return g;
}
function tubeBetween(a, b, r, mat, seg = 16) {
  const d = new THREE.Vector3().subVectors(b, a), L = d.length();
  const g = new THREE.CapsuleGeometry(r, Math.max(0.01, L), 6, seg); const m = new THREE.Mesh(g, mat);
  m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m;
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// ---------------------------------------------------------------------------------------------------------- headbar
// Outline read from the machinist drawing (inbox/headfix/headbar_drawing_p1.png, 10/5/2022, inches): crossbar 0.85 in
// with wedge ends (35 deg) and three holes; ring of wall .025 in around the exposed skull; strut .075 in off the ring
// centre; tail tab with two holes. Drawing axes: u across the crossbar (AP), v along it (lateral); mm from the ring
// centre. Placed with u -> posterior (crossbar behind the window) and v -> the mouse's left.
function headbarGeometry() {
  const S = (u, v) => new THREE.Vector2(-v, -u);           // shape XY -> world (x = XM + X, z = ZR + Y) after rotation
  const parts = [];
  // crossbar with wedge ends and three holes
  const uc = -7.53, hw = 1.59, tip = 0.54, L = 10.85, wedge = 4.1;
  const bar = new THREE.Shape([S(uc - hw, -L + wedge), S(uc - tip, -L), S(uc + tip, -L), S(uc + hw, -L + wedge), S(uc + hw, L - wedge),
    S(uc + tip, L), S(uc - tip, L), S(uc - hw, L - wedge)]);
  for (const v of [-3.19, 0, 3.19]) { const h = new THREE.Path(); const c = S(uc, v); h.absarc(c.x, c.y, 0.8, 0, Math.PI * 2, true); bar.holes.push(h); }
  parts.push(bar);
  // ring band (one circle, outer 5.9, inner 5.26): the short arc by the crossbar, and the lower half below the strut
  const ro = 5.9, ri = 5.26;
  const band = (a0, a1) => {            // angles in the drawing frame (u right, v down), degrees
    const sh = new THREE.Shape(), N = 40, pts = [];
    for (let i = 0; i <= N; i++) { const a = (a0 + (a1 - a0) * i / N) * Math.PI / 180; pts.push(S(ro * Math.cos(a), ro * Math.sin(a))); }
    for (let i = N; i >= 0; i--) { const a = (a0 + (a1 - a0) * i / N) * Math.PI / 180; pts.push(S(ri * Math.cos(a), ri * Math.sin(a))); }
    sh.setFromPoints(pts); return sh;
  };
  parts.push(band(150, 216));                      // the arc beside the crossbar
  const vs = 1.99, a0 = Math.asin(vs / ro) * 180 / Math.PI;
  parts.push(band(a0, 180 - a0));                  // the lower half, below the strut
  // strut (.075 in = 1.9 mm off centre, .025 in wall) and the middle spoke
  const ux = Math.sqrt(ro * ro - vs * vs);
  parts.push(new THREE.Shape([S(-ux, vs), S(ux, vs), S(ux, vs + 0.62), S(-ux, vs + 0.62)]));
  parts.push(new THREE.Shape([S(-0.33, vs), S(0.35, vs), S(0.35, ri + 0.1), S(-0.33, ri + 0.1)]));
  // tail tab with two small holes and a wedge end
  const tail = new THREE.Shape([S(-1.51, ro - 0.2), S(1.67, ro - 0.2), S(1.67, 7.97), S(0.54, 11.95), S(-0.54, 11.95), S(-1.51, 7.97)]);
  for (const u of [-0.76, 0.84]) { const h = new THREE.Path(); const c = S(u, 7.97); h.absarc(c.x, c.y, 0.28, 0, Math.PI * 2, true); tail.holes.push(h); }
  parts.push(tail);
  // small tab at 25 deg at the strut's far end
  const e = S(ux - 0.2, vs + 0.3), d = new THREE.Vector2(Math.cos(-25 * Math.PI / 180), Math.sin(-25 * Math.PI / 180));
  const nn = new THREE.Vector2(-d.y, d.x), q = (s, t) => e.clone().addScaledVector(d, s).addScaledVector(nn, t);
  parts.push(new THREE.Shape([q(0, -0.45), q(1.6, -0.45), q(1.6, 0.45), q(0, 0.45)]));
  const geos = parts.map((sh) => {
    const g = new THREE.ExtrudeGeometry(sh, { depth: HBT, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 2, curveSegments: 48 });
    g.rotateX(Math.PI / 2); g.translate(XM, HB0 + HBT, ZR); return g;
  });
  return geos;
}

// ----------------------------------------------------------------------------------------------------------- cement
function cementGeometry(win) {
  const g = new THREE.PlaneGeometry(19, 26, 260, 360); g.rotateX(-Math.PI / 2); g.translate(XM, 0, ZR + 2.8);
  const p = g.attributes.position, A = win.ellipse.major / 2, B = win.ellipse.minor / 2, th = win.ellipse.theta * Math.PI / 180;
  const keep = new Uint8Array(p.count), ro = 5.9;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const ex = (x * Math.cos(th) + z * Math.sin(th)) / A, ez = (-x * Math.sin(th) + z * Math.cos(th)) / B;
    const rw = Math.sqrt(ex * ex + ez * ez) * 1.5;               // ~mm from the window centre (1.5 at the rim)
    const rr = Math.hypot(x - XM, z - ZR);
    const uz = z < HC.z ? (z - HC.z) / 11.5 : (z - HC.z) / 9.5, D = headDims(z), ux = (x - HC.x) / D.wx;
    const r2 = 1 - ux * ux - uz * uz, inside = r2 > 0.0;
    const sk = skullY(x, z), wd = ss(0.40, 0.62, Math.sqrt(Math.max(0, r2)));   // dorsal part of the head only
    const plate = lerp(lerp(-0.03, 0.14, ss(1.36, 1.62, rw)), HB0 + 0.45, ss(2.3, 5.2, rr));
    const barOut = Math.max(Math.abs(z - ZC) - 1.7, Math.abs(x - XM) - 9.2);
    const dOut = Math.min(rr - ro, barOut);
    const w = wd * (1 - ss(0, 1.4, dOut));
    p.setY(i, sk + w * (plate - sk) - 0.06 * (1 - w));             // meets the fur at its edge: no cut line
    keep[i] = inside && w > 0.0005 ? 1 : 0;
  }
  const idx = g.index.array, out = [];
  for (let k = 0; k < idx.length; k += 3) if (keep[idx[k]] || keep[idx[k + 1]] || keep[idx[k + 2]]) out.push(idx[k], idx[k + 1], idx[k + 2]);
  g.setIndex(out); g.computeVertexNormals(); return g;
}

// ------------------------------------------------------------------------------------------------------------- scene
export async function createDive({ canvas, fieldCanvas, win, windowImg, cellCount }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(); const BG = new THREE.Color(0x07090d); scene.background = BG;
  const camera = new THREE.PerspectiveCamera(34, 1, 0.01, 2000);

  // environment for reflections: a dark studio with soft boxes
  {
    const env = new THREE.Scene(); env.background = new THREE.Color(0x0b0d12);
    const box = (w, h, x, y, z, c, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
    box(8, 4, 0, 7, -3, 0xffffff, 7); box(4, 7, -7, 2, 2, 0xcfe0ff, 3.2); box(4, 6, 7, 3, 3, 0xfff0dd, 4.2); box(12, 3, 0, -4, 6, 0x8a909b, 1.0); box(6, 2, 0, 3, 8, 0xffffff, 2.5);
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(env, 0.04).texture; pm.dispose();
  }
  scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x161310, 0.55));
  const key = new THREE.DirectionalLight(0xfff1e2, 2.3); key.position.set(70, 130, -90); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -130, right: 130, top: 130, bottom: -130, near: 10, far: 420 });
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.25; scene.add(key);
  const fill = new THREE.DirectionalLight(0xbcd2ff, 0.55); fill.position.set(-100, 40, -40); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffffff, 1.25); rim.position.set(-30, 70, 150); scene.add(rim);

  const M = {
    fur: new THREE.MeshPhysicalMaterial({ color: 0x2d2a2a, roughness: 0.8, sheen: 1, sheenColor: new THREE.Color(0x8d8a8c), sheenRoughness: 0.5 }),
    skin: new THREE.MeshStandardMaterial({ color: 0xd8a0a0, roughness: 0.6 }),
    earIn: new THREE.MeshStandardMaterial({ color: 0xc28f92, roughness: 0.55, side: THREE.BackSide }),
    eye: new THREE.MeshPhysicalMaterial({ color: 0x020202, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02 }),
    cement: new THREE.MeshPhysicalMaterial({ color: 0xb4a898, roughness: 0.66, clearcoat: 0.12, clearcoatRoughness: 0.5, envMapIntensity: 0.6 }),
    steel: new THREE.MeshStandardMaterial({ color: 0xe2e5e9, metalness: 0.88, roughness: 0.26, envMapIntensity: 1.5 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x15171b, metalness: 0.35, roughness: 0.42 }),
    black: new THREE.MeshStandardMaterial({ color: 0x0d0e11, metalness: 0.2, roughness: 0.55 }),
    lime: new THREE.MeshStandardMaterial({ color: 0x43d14a, roughness: 0.58, side: THREE.DoubleSide }),
    pellet: new THREE.MeshStandardMaterial({ color: 0x9c7446, roughness: 0.95 }),
    tail: new THREE.MeshStandardMaterial({ color: 0xb39c9c, roughness: 0.6 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.16, clearcoat: 1, envMapIntensity: 2.2, depthWrite: false }),
    water: new THREE.MeshPhysicalMaterial({ color: 0xd6ecff, roughness: 0.05, transparent: true, opacity: 0.22, envMapIntensity: 1.6, depthWrite: false }),
  };
  const shadow = (m, c = true, r = true) => { m.castShadow = c; m.receiveShadow = r; return m; };

  // --- the field (imaging plane), drawn from the shared painter canvas
  const fieldTex = new THREE.CanvasTexture(fieldCanvas); fieldTex.colorSpace = THREE.SRGBColorSpace; fieldTex.flipY = false; fieldTex.anisotropy = 8;
  const quad = (pts, y) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([pts[0][0], y, pts[0][1], pts[1][0], y, pts[1][1], pts[2][0], y, pts[2][1], pts[3][0], y, pts[3][1]], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    g.setIndex([0, 2, 1, 0, 3, 2]); g.computeVertexNormals(); return g;
  };
  const fieldDeep = new THREE.Mesh(quad(win.field, FIELD_Y), new THREE.MeshBasicMaterial({ map: fieldTex, toneMapped: false, transparent: true }));
  const fieldTop = new THREE.Mesh(quad(win.field, 0.004), new THREE.MeshBasicMaterial({ map: fieldTex, toneMapped: false, transparent: true, opacity: 0, depthWrite: false }));
  scene.add(fieldDeep, fieldTop);
  const fc = win.field.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4], [0, 0]);

  // --- the brain surface: this mouse's window photo, at its measured size
  const wtex = new THREE.Texture(windowImg); wtex.colorSpace = THREE.SRGBColorSpace; wtex.anisotropy = 8; wtex.needsUpdate = true;
  const P = win.pic, surf = new THREE.Mesh(new THREE.PlaneGeometry(P.right - P.left, P.bottom - P.top),
    new THREE.MeshBasicMaterial({ map: wtex, transparent: true, toneMapped: false, opacity: 0, depthWrite: false, color: 0xd9dde3 }));
  surf.rotation.x = -Math.PI / 2; surf.position.set((P.left + P.right) / 2, 0, (P.top + P.bottom) / 2); scene.add(surf);

  // areas Mo drew from intrinsic imaging, and the field's square
  const areaCol = { flmo: 0xe0722a, oro: 0x4f8fd6, fl: 0x9aa3ad };
  const outlines = {};
  for (const k of ['flmo', 'oro', 'fl']) {
    if (!win.polys[k]) continue;
    const m = new THREE.Mesh(ribbon(win.polys[k], 0.035, 0.012), new THREE.MeshBasicMaterial({ color: areaCol[k], transparent: true, opacity: 0, toneMapped: false, depthWrite: false }));
    outlines[k] = m; scene.add(m);
  }
  const sq = new THREE.Mesh(ribbon(win.field, 0.022, 0.014), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, toneMapped: false, depthWrite: false }));
  scene.add(sq);

  // --- glass window (measured ellipse), rim highlight
  const A = win.ellipse.major / 2, B = win.ellipse.minor / 2, th = -win.ellipse.theta * Math.PI / 180;
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.15, 96), M.glass); glass.scale.set(A, 1, B); glass.rotation.y = th; glass.position.y = 0.095; scene.add(glass);
  const rimG = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 8, 160), new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.2, roughness: 0.1, transparent: true, opacity: 0.0, envMapIntensity: 2.5 }));
  rimG.rotation.x = Math.PI / 2; const rimW = new THREE.Group(); rimW.add(rimG); rimW.scale.set(A, 1, B); rimW.rotation.y = th; rimW.position.y = 0.17; scene.add(rimW);

  // --- head, cement, headbar
  const rig = new THREE.Group(); scene.add(rig);
  const head = shadow(new THREE.Mesh(headGeometry(), M.fur)); rig.add(head);
  const cement = shadow(new THREE.Mesh(cementGeometry(win), M.cement)); rig.add(cement);
  for (const g of headbarGeometry()) rig.add(shadow(new THREE.Mesh(g, M.steel)));
  // eyes, nose, ears, whiskers
  for (const sgn of [-1, 1]) {
    const e = headPoint(sgn * 0.80, 0.30, -0.42); const n = new THREE.Vector3(sgn * 1, 0.3, -0.3).normalize();
    const eye = shadow(new THREE.Mesh(new THREE.SphereGeometry(1.32, 32, 24), M.eye)); eye.position.copy(e).addScaledVector(n, -0.78); eye.scale.set(0.85, 1, 1.1); rig.add(eye);
    const pad = shadow(new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), M.fur)); pad.scale.set(1.05, 1.0, 1.9);
    pad.position.copy(headPoint(sgn * 0.6, -0.2, -0.8)).add(new THREE.Vector3(-sgn * 0.55, 0, 0)); rig.add(pad);
    const ear = new THREE.Group(); const cap = new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.42);
    const eo = shadow(new THREE.Mesh(cap, M.fur)), ei = new THREE.Mesh(cap, M.earIn); ei.scale.setScalar(0.985); ear.add(eo, ei);
    ear.scale.set(4.3, 4.9, 1.25); ear.position.copy(headPoint(sgn * 0.72, 0.6, 0.42)).add(new THREE.Vector3(sgn * 1.2, 2.8, 0.4));
    ear.rotation.set(-0.15, sgn * 1.05, sgn * 0.25); rig.add(ear);
  }
  const nose = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.62, 24, 18), M.skin)); nose.position.copy(headPoint(0, 0.15, -1)).add(new THREE.Vector3(0, 0, -0.15)); rig.add(nose);
  {
    const wpos = [], base = (sgn, k) => headPoint(sgn * 0.52, -0.05 - 0.05 * (k % 3), -0.84 + 0.02 * Math.floor(k / 3));
    for (const sgn of [-1, 1]) for (let k = 0; k < 10; k++) {
      const b = base(sgn, k), L = 8 + (k % 5) * 2.2, ang = (k % 5 - 2) * 0.22, dn = ((k % 3) - 1) * 0.18;
      let prev = b; for (let s = 1; s <= 8; s++) {
        const f = s / 8, q = new THREE.Vector3(b.x + sgn * L * f * Math.cos(ang) * 0.9, b.y + L * f * (dn - 0.12 * f), b.z + L * f * Math.sin(ang) * 0.9 + 1.8 * f * f);
        wpos.push(prev.x, prev.y, prev.z, q.x, q.y, q.z); prev = q;
      }
    }
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wpos, 3));
    rig.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: 0xcfd2d8, transparent: true, opacity: 0.32 })));
  }
  // body in the tube, forelimbs, paws holding the pellet at the mouth
  const body = shadow(new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), M.fur)); body.scale.set(8.5, 8.0, 21); body.position.set(XM, -10.5, 24); rig.add(body);
  const neck = shadow(new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), M.fur)); neck.scale.set(6.6, 6.0, 8.5); neck.position.set(XM, -8.0, 9.5); rig.add(neck);
  const mouth = headPoint(0, -0.62, -0.72);
  const pellet = shadow(new THREE.Mesh(new THREE.SphereGeometry(1.45, 24, 18), M.pellet)); pellet.position.copy(mouth).add(new THREE.Vector3(0, -1.3, -0.6)); rig.add(pellet);
  for (const sgn of [-1, 1]) {
    const shoulder = new THREE.Vector3(XM + sgn * 4.2, -12.5, 8.0), elbow = new THREE.Vector3(XM + sgn * 4.4, -15.0, 1.0);
    const wrist = pellet.position.clone().add(new THREE.Vector3(sgn * 1.9, -1.0, 0.6));
    rig.add(shadow(tubeBetween(shoulder, elbow, 1.45, M.fur)), shadow(tubeBetween(elbow, wrist, 1.05, M.fur)));
    const paw = shadow(new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), M.skin)); paw.scale.set(1.0, 1.25, 1.15); paw.position.copy(wrist).add(new THREE.Vector3(-sgn * 0.5, 0.5, -0.1)); rig.add(paw);
    for (let k = 0; k < 4; k++) { const toe = new THREE.Mesh(new THREE.SphereGeometry(0.33, 12, 8), M.skin); toe.position.copy(paw.position).add(new THREE.Vector3(-sgn * 0.9, 0.9 - k * 0.55, -0.3 + k * 0.1)); rig.add(toe); }
  }
  // tube (Mo's lime print), paw rest bar, tail out the back
  const tube = shadow(new THREE.Mesh(new THREE.CylinderGeometry(13.5, 13.5, 72, 64, 1, true), M.lime)); tube.rotation.x = Math.PI / 2; tube.position.set(XM, -9.5, 48); rig.add(tube);
  const lip = shadow(new THREE.Mesh(new THREE.TorusGeometry(13.5, 0.7, 12, 64), M.lime)); lip.position.set(XM, -9.5, 12); rig.add(lip);
  const tubeBase = shadow(new THREE.Mesh(new THREE.BoxGeometry(24, 4, 70), M.lime)); tubeBase.position.set(XM, -25, 48); rig.add(tubeBase);
  {
    const pts = [new THREE.Vector3(XM, -16, 82), new THREE.Vector3(XM + 4, -22, 100), new THREE.Vector3(XM + 18, -27, 112), new THREE.Vector3(XM + 34, -27.5, 104), new THREE.Vector3(XM + 44, -27.5, 88)];
    rig.add(shadow(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.9, 10), M.tail)));
  }
  // bite bars (two-piece vise holding each wedge end), rods, right-angle clamps, posts, breadboard
  for (const sgn of [1, -1]) {
    const xi = XM + sgn * (10.85 - 3.75), xo = XM + sgn * (10.85 + 23.0), mid = (xi + xo) / 2, len = Math.abs(xo - xi);
    const prof = (h0, h1, ch) => {
      const s = new THREE.Shape([new THREE.Vector2(0, h0 + ch), new THREE.Vector2(ch * 1.6, h0), new THREE.Vector2(len, h0), new THREE.Vector2(len, h1), new THREE.Vector2(ch * 1.6, h1), new THREE.Vector2(0, h1 - ch * 0.4)]);
      const g = new THREE.ExtrudeGeometry(s, { depth: 12, bevelEnabled: true, bevelThickness: 0.25, bevelSize: 0.2, bevelSegments: 2 });
      g.translate(0, 0, -6); if (sgn < 0) g.scale(-1, 1, 1); g.translate(xi, 0, ZC); return g;
    };
    rig.add(shadow(new THREE.Mesh(prof(-2.6, HB0, 1.6), M.steel)), shadow(new THREE.Mesh(prof(HB0 + HBT, HB0 + HBT + 2.6, 1.6), M.steel)));
    const sx = XM + sgn * (10.85 + 9.0);
    const wash = shadow(new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.7, 0.5, 32), M.steel)); wash.position.set(sx, HB0 + HBT + 2.85, ZC); rig.add(wash);
    const btn = shadow(new THREE.Mesh(new THREE.SphereGeometry(2.1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), M.dark)); btn.scale.y = 0.55; btn.position.set(sx, HB0 + HBT + 3.1, ZC); rig.add(btn);
    const pin = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 16, 16), M.steel)); pin.rotation.x = Math.PI / 2; pin.position.set(XM + sgn * (10.85 + 15.5), HB0 + 0.6, ZC); rig.add(pin);
    const rod = shadow(new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 26, 24), M.steel)); rod.rotation.z = Math.PI / 2; rod.position.set(xo + sgn * 12, HB0 - 0.5, ZC); rig.add(rod);
    const px = xo + sgn * 28;
    const clampB = shadow(new THREE.Mesh(new THREE.BoxGeometry(19, 22, 19), M.black)); clampB.position.set(px, HB0 - 0.5, ZC); rig.add(clampB);
    const post = shadow(new THREE.Mesh(new THREE.CylinderGeometry(6.35, 6.35, 62, 32), M.steel)); post.position.set(px, -40, ZC); rig.add(post);
    const holder = shadow(new THREE.Mesh(new THREE.CylinderGeometry(8.2, 8.2, 36, 32), M.black)); holder.position.set(px, -58, ZC); rig.add(holder);
  }
  const holes = canvasTex(1024, 1024, (c, w, h) => {
    c.fillStyle = '#16181c'; c.fillRect(0, 0, w, h); c.fillStyle = '#07080a';
    for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) { c.beginPath(); c.arc((i + 0.5) * w / 12, (j + 0.5) * h / 12, 9, 0, Math.PI * 2); c.fill(); }
  });
  const board = shadow(new THREE.Mesh(new THREE.BoxGeometry(300, 8, 300), [M.black, M.black, new THREE.MeshStandardMaterial({ map: holes, roughness: 0.75 }), M.black, M.black, M.black]), false, true);
  board.position.set(XM, -80, 20); rig.add(board);
  // objective (water immersion, 16x), the water drop, a faint cone to the imaging plane
  const obj = new THREE.Group();
  const objMat = new THREE.MeshStandardMaterial({ color: 0x15171b, metalness: 0.35, roughness: 0.42, transparent: true, opacity: 0 });
  const prof = [[0, 3.0], [2.4, 3.0], [3.4, 4.2], [6.5, 9], [11, 16], [12.5, 19], [12.5, 64], [13.6, 66], [13.6, 120], [0, 120]].map(([r, y]) => new THREE.Vector2(r, y));
  obj.add(shadow(new THREE.Mesh(new THREE.LatheGeometry(prof, 96), objMat), true, false));
  const band = new THREE.Mesh(new THREE.CylinderGeometry(12.62, 12.62, 3, 96, 1, true), M.steel.clone()); band.position.y = 44; obj.add(band);
  const band2 = new THREE.Mesh(new THREE.CylinderGeometry(12.6, 12.6, 1.2, 96, 1, true), new THREE.MeshStandardMaterial({ color: 0xeeeeee, roughness: 0.5 })); band2.position.y = 30; obj.add(band2);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(2.2, 48), new THREE.MeshPhysicalMaterial({ color: 0x1b2840, roughness: 0.02, metalness: 0.1, clearcoat: 1, envMapIntensity: 2.5 })); lens.rotation.x = Math.PI / 2; lens.position.y = 2.99; obj.add(lens);
  const drop = new THREE.Mesh(new THREE.LatheGeometry([[0, 0.18], [2.7, 0.18], [3.05, 1.0], [2.85, 2.2], [2.35, 3.0], [0, 3.0]].map(([r, y]) => new THREE.Vector2(r, y)), 64), M.water); obj.add(drop);
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 0.08, 3.0 - FIELD_Y, 48, 1, true), new THREE.MeshBasicMaterial({ color: 0xff4040, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  cone.position.y = (3.0 + FIELD_Y) / 2; obj.add(cone);
  obj.position.set(fc[0], 0, fc[1]); rig.add(obj);
  // the two behaviour cameras (side and front)
  const cam = (pos, look) => {
    const g = new THREE.Group(); g.add(shadow(new THREE.Mesh(new THREE.BoxGeometry(29, 29, 30), M.black)));
    const l = shadow(new THREE.Mesh(new THREE.CylinderGeometry(10, 10, 24, 32), M.dark)); l.rotation.x = Math.PI / 2; l.position.z = -27; g.add(l);
    const r = new THREE.Mesh(new THREE.CylinderGeometry(10.4, 10.4, 2.5, 32), M.steel); r.rotation.x = Math.PI / 2; r.position.z = -36; g.add(r);
    const gl = new THREE.Mesh(new THREE.CircleGeometry(8.5, 32), new THREE.MeshPhysicalMaterial({ color: 0x10182a, roughness: 0.02, clearcoat: 1, envMapIntensity: 3 })); gl.position.z = -39.3; gl.rotation.y = Math.PI; g.add(gl);
    g.position.copy(pos); g.lookAt(look); g.rotateY(Math.PI); rig.add(g); return g;
  };
  cam(new THREE.Vector3(92, -9, -6), new THREE.Vector3(XM, -9, -6));
  cam(new THREE.Vector3(XM - 6, -7, -98), new THREE.Vector3(XM, -8, -6));

  // ------------------------------------------------------------------------------------------------ camera path
  // keyframes: target, distance (mm), elevation and azimuth (deg; azimuth 0 = from the snout side, + to the mouse's right)
  const KF = [
    { p: 0.00, t: [fc[0], FIELD_Y, fc[1]], d: 0.95, el: 90, az: 0 },
    { p: 0.13, t: [fc[0], FIELD_Y, fc[1]], d: 1.42, el: 90, az: 0 },
    { p: 0.24, t: [fc[0], 0, fc[1]], d: 1.35, el: 90, az: 0 },
    { p: 0.44, t: [0, 0, 0], d: 6.4, el: 90, az: 0 },
    { p: 0.56, t: [-0.6, -0.2, 0.6], d: 13, el: 84, az: 8 },
    { p: 0.70, t: [XM + 0.5, -3.5, -1.0], d: 34, el: 36, az: 34 },
    { p: 0.86, t: [XM, -5, 3], d: 86, el: 17, az: 44 },
    { p: 1.00, t: [XM, -5, 3], d: 92, el: 13, az: 58 },
  ];
  const sm = (x) => x * x * (3 - 2 * x);
  function pose(p) {
    let i = 0; while (i < KF.length - 2 && p > KF[i + 1].p) i++;
    const a = KF[i], b = KF[i + 1], f = sm(clamp((p - a.p) / (b.p - a.p), 0, 1));
    const t = new THREE.Vector3(lerp(a.t[0], b.t[0], f), lerp(a.t[1], b.t[1], f), lerp(a.t[2], b.t[2], f));
    const d = Math.exp(lerp(Math.log(a.d), Math.log(b.d), f)), el = lerp(a.el, b.el, f), az = lerp(a.az, b.az, f);
    return { t, d, el, az };
  }
  const UP_TOP = new THREE.Vector3(0, 0, 1);   // top-down views: posterior up the screen, so the tilt to the face stays upright

  let W = 1, H = 1, P_ = 0;
  function resize() {
    const r = canvas.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height);
    renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix();
  }
  resize();

  function render(p, tSec) {
    P_ = p;
    const { t, d, el, az } = pose(p);
    // the camera's own vertical field fills the field on phones too: widen a little when the screen is narrow
    camera.fov = W / H < 0.75 ? 46 : 34; camera.updateProjectionMatrix();
    const e = el * Math.PI / 180, a = az * Math.PI / 180;
    const dir = new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
    const far = W / H < 0.75 ? lerp(1, 1.35, ss(0.62, 0.86, p)) : 1;           // portrait screens: pull back for the rig
    camera.position.copy(t).addScaledVector(dir, d * far);
    const w = ss(82, 64, el); camera.up.copy(UP_TOP).multiplyScalar(1 - w).add(new THREE.Vector3(0, w, 0)).normalize();
    camera.lookAt(t); camera.near = Math.max(0.004, d * 0.01); camera.far = d * 60 + 600; camera.updateProjectionMatrix();
    const cy = camera.position.y, below = cy < 0.02;
    // under the surface: dark tissue haze; above it: the room
    scene.fog = below ? new THREE.FogExp2(0x030806, 0.5) : new THREE.Fog(0x07090d, 260 + d, 900 + d * 2);
    const up = ss(-0.12, 0.25, cy);                          // crossing the surface
    surf.material.opacity = up; fieldTop.material.opacity = up * (1 - ss(0.34, 0.52, p) * 0.55);
    fieldDeep.visible = !(up > 0.999);
    glass.visible = rimW.visible = cy > 0.05;
    rimG.material.opacity = ss(0.3, 0.46, p) * 0.9;
    const o = ss(0.30, 0.42, p) * (1 - ss(0.66, 0.74, p) * 0.7);
    for (const k in outlines) outlines[k].material.opacity = o * (k === 'fl' ? 0.6 : 1);
    sq.material.opacity = ss(0.22, 0.32, p) * (1 - ss(0.7, 0.78, p) * 0.6);
    head.visible = cement.visible = cy > 0.02;
    const ob = ss(0.76, 0.86, p); obj.visible = ob > 0.01;
    obj.traverse((m) => { if (m.material && m.material !== M.water && m !== cone) { m.material.transparent = ob < 0.99; m.material.opacity = m.material === objMat ? ob : Math.min(1, ob); } });
    drop.material.opacity = 0.22 * ob;
    cone.material.opacity = ss(0.84, 0.95, p) * 0.08;
    fieldTex.needsUpdate = true;
    renderer.render(scene, camera);
    // scale: mm per screen pixel at the target, top-down views only
    const mmPerPx = 2 * d * Math.tan(camera.fov * Math.PI / 360) / H;
    return { mmPerPx: el > 80 ? mmPerPx : 0, cy, p };
  }
  return { render, resize, renderer };
}
