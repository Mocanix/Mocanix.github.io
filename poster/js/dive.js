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
    const near = Math.max(1 - ss(0.4, 2.6, Math.abs(z - ZC) - 1.6), (1 - ss(-1.2, 1.4, x - XM + 1.2)) * (1 - ss(0.2, 2.2, rr - 5.6)));
    const thin = lerp(lerp(-0.03, 0.14, ss(1.36, 1.62, rw)), sk + 0.5, ss(1.7, 3.4, rw));
    const plate = lerp(thin, Math.max(thin, HB0 + 0.45), near);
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
  const fieldDeep = new THREE.Mesh(quad(win.field, FIELD_Y), new THREE.MeshBasicMaterial({ map: fieldTex, toneMapped: false, transparent: true, fog: false }));
  scene.add(fieldDeep);
  // every field recorded on this window, on the brain's surface, each at its own Tessera placement (soft-edged, cells lit)
  const surfFields = [];
  function addField(corners, cv, order = 0) {
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.flipY = false; tex.anisotropy = 4;
    const m = new THREE.Mesh(quad(corners, 0.006 + order * 0.0004), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false }));
    m.renderOrder = 5 + order; scene.add(m); surfFields.push({ m, tex }); return surfFields.length - 1;
  }
  const fc = win.field.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4], [0, 0]);

  // --- the brain surface: this mouse's window photo, at its measured size
  const wtex = new THREE.Texture(windowImg); wtex.colorSpace = THREE.SRGBColorSpace; wtex.anisotropy = 8; wtex.needsUpdate = true;
  const P = win.pic, surf = new THREE.Mesh(new THREE.PlaneGeometry(P.right - P.left, P.bottom - P.top),
    new THREE.MeshBasicMaterial({ map: wtex, transparent: true, toneMapped: false, opacity: 0, depthWrite: false, color: 0xffffff, fog: false }));
  surf.rotation.x = -Math.PI / 2; surf.position.set((P.left + P.right) / 2, 0, (P.top + P.bottom) / 2); scene.add(surf);

  // areas Mo drew from intrinsic imaging, and the field's square
  const areaCol = { flmo: 0xe0722a, oro: 0x4f8fd6, fl: 0x9aa3ad };
  const outlines = {};
  for (const k of ['flmo', 'oro', 'fl']) {
    if (!win.polys[k]) continue;
    const m = new THREE.Mesh(ribbon(win.polys[k], 0.035, 0.012), new THREE.MeshBasicMaterial({ color: areaCol[k], transparent: true, opacity: 0, toneMapped: false, depthWrite: false, fog: false }));
    outlines[k] = m; scene.add(m);
  }

  // --- glass window (measured ellipse), rim highlight
  const A = win.ellipse.major / 2, B = win.ellipse.minor / 2, th = -win.ellipse.theta * Math.PI / 180;
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.15, 96), M.glass); glass.scale.set(A, 1, B); glass.rotation.y = th; glass.position.y = 0.095; scene.add(glass);
  const rimG = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 8, 160), new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.2, roughness: 0.1, transparent: true, opacity: 0.0, envMapIntensity: 2.5 }));
  rimG.rotation.x = Math.PI / 2; const rimW = new THREE.Group(); rimW.add(rimG); rimW.scale.set(A, 1, B); rimW.rotation.y = th; rimW.position.y = 0.17; scene.add(rimW);

  // --- the mouse head in the clamps (Mo 19:58: "just re render the headbar in the clamps ... and a mouse head render ... the
  // scalp ... some ears and fur and a nose"). Illustration: the head is shaped by hand (no skull scan exists in TRACE); the
  // headbar outline is from its machinist drawing; the window, field and areas above are real.
  const rig = new THREE.Group(); scene.add(rig);
  const FURTEX = (() => {
    const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d');
    const id = x.createImageData(N, N), d = id.data;
    for (let i = 0; i < N * N; i++) { d[i * 4 + 3] = 255; }
    for (let i = 0; i < N * N * 0.6; i++) { const q = (Math.random() * N * N) | 0, v = (70 + Math.random() * 185) | 0; d[q * 4] = d[q * 4 + 1] = d[q * 4 + 2] = v; }
    x.putImageData(id, 0, 0);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.5, 0.8);
    t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.magFilter = THREE.NearestFilter; return t;
  })();
  const root = new THREE.Color(0x141110), tip = new THREE.Color(0x3d3633);
  function fur(geo, parent, layers = 12, L = 0.6, rep = [1.5, 0.8]) {
    const tex = FURTEX.clone(); tex.repeat.set(rep[0], rep[1]); tex.needsUpdate = true;
    for (let i = 1; i <= layers; i++) {
      const h = i / layers;
      const m = new THREE.MeshStandardMaterial({ color: root.clone().lerp(tip, Math.pow(h, 1.3) * 0.9), roughness: 0.82, alphaMap: tex, alphaTest: 0.2 + h * 0.72 });
      m.onBeforeCompile = (sh) => {
        sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
          transformed += normalize(objectNormal) * ${(h * L).toFixed(4)} + vec3(0.0, -0.2, 0.6) * ${(h * h * L * 0.75).toFixed(4)};`);
      };
      const sh = new THREE.Mesh(geo, m); sh.receiveShadow = true; sh.renderOrder = 2 + i; parent.add(sh);
    }
  }
  const furBase = new THREE.MeshStandardMaterial({ color: root, roughness: 0.92 });
  const headGeo = headGeometry();
  const head = shadow(new THREE.Mesh(headGeo, furBase)); rig.add(head); fur(headGeo, rig);
  const neckGeo = new THREE.SphereGeometry(1, 80, 56);
  { const q = neckGeo.attributes.position; for (let i = 0; i < q.count; i++) q.setXYZ(i, XM + q.getX(i) * 7.0, -8.4 + q.getY(i) * 6.0, 13.5 + q.getZ(i) * 11.5); neckGeo.computeVertexNormals(); }
  rig.add(shadow(new THREE.Mesh(neckGeo, furBase))); fur(neckGeo, rig, 12, 0.6, [1.6, 0.9]);
  const cement = shadow(new THREE.Mesh(cementGeometry(win), M.cement)); rig.add(cement);
  for (const g of headbarGeometry()) rig.add(shadow(new THREE.Mesh(g, M.steel)));
  const earOut = new THREE.MeshStandardMaterial({ color: 0x4a4143, roughness: 0.72 });
  const earIn = new THREE.MeshStandardMaterial({ color: 0xd9a3a2, roughness: 0.5, emissive: 0x3a1614, emissiveIntensity: 0.6, side: THREE.BackSide });
  const lid = new THREE.MeshStandardMaterial({ color: 0x1b1716, roughness: 0.8 });
  for (const sgn of [-1, 1]) {
    // eye, set into the side of the head, with a dark lid rim
    const e = headPoint(sgn * 0.80, 0.30, -0.42), n = new THREE.Vector3(sgn, 0.32, -0.34).normalize();
    const eye = shadow(new THREE.Mesh(new THREE.SphereGeometry(1.36, 40, 28), M.eye)); eye.position.copy(e).addScaledVector(n, -0.55); eye.scale.set(0.9, 1, 1.12); rig.add(eye);
    const rimE = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.26, 12, 40), lid); rimE.position.copy(e).addScaledVector(n, 0.12); rimE.lookAt(rimE.position.clone().add(n)); rimE.scale.set(0.95, 1.15, 1); rig.add(rimE);
    // whisker pad, furred
    const pg = new THREE.SphereGeometry(1, 40, 28), pad = new THREE.Group(); pad.add(shadow(new THREE.Mesh(pg, furBase))); fur(pg, pad, 10, 0.5, [0.6, 0.4]);
    pad.scale.set(1.1, 1.05, 2.0); pad.position.copy(headPoint(sgn * 0.6, -0.22, -0.8)).add(new THREE.Vector3(-sgn * 0.6, 0.05, 0)); rig.add(pad);
    // ear: a thin rounded cup, pink inside
    const bowl = new THREE.RingGeometry(0.001, 1, 72, 14);
    {
      const q = bowl.attributes.position, col = [], cIn = new THREE.Color(0xd99c9b), cMid = new THREE.Color(0xb88485), cRim = new THREE.Color(0x4a3d3e);
      for (let k = 0; k < q.count; k++) {
        const x = q.getX(k), y = q.getY(k), r = Math.hypot(x, y);
        q.setZ(k, -0.55 * (1 - r * r) + 0.12 * y * y);                  // a cupped bowl, curling a little at top and bottom
        const c = cIn.clone().lerp(cMid, ss(0.2, 0.7, r)).lerp(cRim, ss(0.78, 1.0, r)); col.push(c.r, c.g, c.b);
      }
      bowl.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); bowl.computeVertexNormals();
    }
    const ear = new THREE.Group(), ei = new THREE.Mesh(bowl, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, emissive: 0x2a0f0e, emissiveIntensity: 0.5, side: THREE.FrontSide }));
    const eo = shadow(new THREE.Mesh(bowl, new THREE.MeshStandardMaterial({ color: 0x2f292a, roughness: 0.78, side: THREE.BackSide })));
    const rimEar = new THREE.Mesh(new THREE.TorusGeometry(1, 0.045, 8, 72), new THREE.MeshStandardMaterial({ color: 0x3a3132, roughness: 0.7 }));
    ear.add(ei, eo, rimEar); ear.scale.set(2.35, 2.95, 2.35);
    const base = headPoint(sgn * 0.66, 0.66, 0.34); ear.position.copy(base).add(new THREE.Vector3(sgn * 1.3, 2.3, 0.4));
    ear.lookAt(ear.position.clone().add(new THREE.Vector3(sgn * 0.78, 0.22, -0.62))); rig.add(ear);
  }
  const nose = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.66, 28, 20), M.skin)); nose.position.copy(headPoint(0, 0.12, -1)).add(new THREE.Vector3(0, -0.05, -0.2)); nose.scale.set(1.15, 0.9, 0.9); rig.add(nose);
  for (const sgn of [-1, 1]) { const nn = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), new THREE.MeshStandardMaterial({ color: 0x5a3536, roughness: 0.6 })); nn.position.copy(nose.position).add(new THREE.Vector3(sgn * 0.28, -0.1, -0.5)); rig.add(nn); }
  {
    const wpos = [];
    for (const sgn of [-1, 1]) for (let row = 0; row < 3; row++) for (let k = 0; k < 5; k++) {
      const b = headPoint(sgn * 0.66, -0.12 - row * 0.1, -0.86 + k * 0.035).add(new THREE.Vector3(sgn * 0.5, 0, 0));
      const L = 10 + k * 2.6 - row * 1.2, ang = (k - 2) * 0.2 + 0.15, dn = (row - 1) * 0.14;
      let prev = b; for (let sI = 1; sI <= 10; sI++) {
        const f = sI / 10, q = new THREE.Vector3(b.x + sgn * L * f * Math.cos(ang) * 0.92, b.y + L * f * (dn - 0.16 * f), b.z + L * f * Math.sin(ang) * 0.85 + 2.4 * f * f);
        wpos.push(prev.x, prev.y, prev.z, q.x, q.y, q.z); prev = q;
      }
    }
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wpos, 3));
    rig.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: 0xe8e8ea, transparent: true, opacity: 0.42 })));
  }
  // the bite bars: a two-piece vise squeezing each wedge end of the head bar; short rods out to the clamps
  for (const sgn of [1, -1]) {
    const xi = XM + sgn * (10.85 - 3.75), xo = XM + sgn * (10.85 + 23.0), len = Math.abs(xo - xi);
    const prof = (h0, h1, ch) => {
      const sh = new THREE.Shape([new THREE.Vector2(0, h0 + ch), new THREE.Vector2(ch * 1.6, h0), new THREE.Vector2(len, h0), new THREE.Vector2(len, h1), new THREE.Vector2(ch * 1.6, h1), new THREE.Vector2(0, h1 - ch * 0.4)]);
      const g = new THREE.ExtrudeGeometry(sh, { depth: 12, bevelEnabled: true, bevelThickness: 0.25, bevelSize: 0.2, bevelSegments: 2 });
      g.translate(0, 0, -6); if (sgn < 0) g.scale(-1, 1, 1); g.translate(xi, 0, ZC); return g;
    };
    rig.add(shadow(new THREE.Mesh(prof(-2.6, HB0, 1.6), M.steel)), shadow(new THREE.Mesh(prof(HB0 + HBT, HB0 + HBT + 2.6, 1.6), M.steel)));
    const sx = XM + sgn * (10.85 + 9.0);
    const wash = shadow(new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.7, 0.5, 32), M.steel)); wash.position.set(sx, HB0 + HBT + 2.85, ZC); rig.add(wash);
    const btn = shadow(new THREE.Mesh(new THREE.SphereGeometry(2.1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), M.dark)); btn.scale.y = 0.55; btn.position.set(sx, HB0 + HBT + 3.1, ZC); rig.add(btn);
    const pin = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 16, 16), M.steel)); pin.rotation.x = Math.PI / 2; pin.position.set(XM + sgn * (10.85 + 15.5), HB0 + 0.6, ZC); rig.add(pin);
    const rod = shadow(new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 40, 24), M.steel)); rod.rotation.z = Math.PI / 2; rod.position.set(xo + sgn * 19, HB0 - 0.5, ZC); rig.add(rod);
  }

  // ------------------------------------------------------------------------------------------------ camera path
  // keyframes: target, distance (mm), elevation and azimuth (deg; azimuth 0 = from the snout side, + to the mouse's right)
  const KF = [
    { p: 0.00, t: [fc[0], FIELD_Y, fc[1]], d: 0.70, el: 90, az: 0 },
    { p: 0.13, t: [fc[0], FIELD_Y, fc[1]], d: 1.30, el: 90, az: 0 },
    { p: 0.24, t: [fc[0], 0, fc[1]], d: 1.35, el: 90, az: 0 },
    { p: 0.46, t: [0, 0, 0], d: 6.4, el: 90, az: 0 },
    { p: 0.60, t: [-0.6, -0.2, 0.6], d: 13, el: 82, az: 10 },
    { p: 0.78, t: [XM + 0.5, -2.6, -0.5], d: 36, el: 40, az: 26 },
    { p: 1.00, t: [XM, -2.6, 2.0], d: 60, el: 25, az: 30 },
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
    camera.fov = W / H < 0.75 ? 46 : 34;
    if (W / H < 0.75) camera.setViewOffset(W, H, 0, H * 0.1, W, H); else camera.clearViewOffset();   // phones: lift the picture above the caption
    camera.updateProjectionMatrix();
    const e = el * Math.PI / 180, a = az * Math.PI / 180;
    const dir = new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
    const far = W / H < 0.75 ? lerp(1, 1.3, ss(0.62, 0.9, p)) : 1;            // portrait screens: pull back for the head
    camera.position.copy(t).addScaledVector(dir, d * far);
    const w = ss(82, 64, el); camera.up.copy(UP_TOP).multiplyScalar(1 - w).add(new THREE.Vector3(0, w, 0)).normalize();
    camera.lookAt(t); camera.near = Math.max(0.004, d * 0.01); camera.far = d * 60 + 600; camera.updateProjectionMatrix();
    const cy = camera.position.y, below = cy < 0.02;
    // under the surface: dark tissue haze; above it: the room
    scene.fog = below ? new THREE.FogExp2(0x030806, 0.5) : new THREE.Fog(0x07090d, d * 1.05, d * 3.0);
    const up = ss(-0.12, 0.25, cy);                          // crossing the surface
    surf.material.opacity = up; for (const f of surfFields) f.m.material.opacity = up;
    fieldDeep.visible = !(up > 0.999);
    glass.visible = rimW.visible = cy > 0.05;
    rimG.material.opacity = ss(0.3, 0.46, p) * 0.9;
    const o = ss(0.30, 0.42, p) * (1 - ss(0.66, 0.74, p) * 0.7);
    for (const k in outlines) outlines[k].material.opacity = o * (k === 'fl' ? 0.6 : 1);
    rig.visible = cy > 0.02;
    fieldTex.needsUpdate = true;
    renderer.render(scene, camera);
    // scale: mm per screen pixel at the target, top-down views only
    const mmPerPx = 2 * d * Math.tan(camera.fov * Math.PI / 360) / H;
    return { mmPerPx: el > 80 ? mmPerPx : 0, cy, p };
  }
  return { render, resize, renderer, addField, touch: (i) => { surfFields[i].tex.needsUpdate = true; } };
}
