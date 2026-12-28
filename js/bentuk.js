// ============================================================
// Bentuk dasar (rumah, pohon, tiang, torii, mesin minuman, gedung)
// dan bahan PBR-nya. Tiap bentuk dibuat sekali, lalu disalin ribuan kali.
// ============================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { tekstur, lukisPapan, lukisDaun } from './tekstur.js';
import { poles } from './poles.js';

const warnaTmp = new THREE.Color(), e = new THREE.Euler(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1);
// UV dalam meter supaya bata dan papan berukuran wajar di semua bentuk
function rapikan(geo, hex, skalaUv = 0.5, { p = [0, 0, 0], r = [0, 0, 0] } = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo, a = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(a.count * 2), w = new Float32Array(a.count * 3);
  warnaTmp.set(hex);
  for (let i = 0; i < a.count; i++) {
    const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i)), x = a.getX(i), y = a.getY(i), z = a.getZ(i);
    const [u, v] = ny > nx && ny > nz ? [x, z] : nx > nz ? [z, y] : [x, y];
    uv.set([u * skalaUv, v * skalaUv], i * 2); w.set([warnaTmp.r, warnaTmp.g, warnaTmp.b], i * 3);
  }
  const h = new THREE.BufferGeometry();
  h.setAttribute('position', a); h.setAttribute('normal', n);
  h.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); h.setAttribute('color', new THREE.BufferAttribute(w, 3));
  return h.applyMatrix4(m.compose(P.set(...p), q.setFromEuler(e.set(...r)), S));
}
const kotak = (w, h, d, hex, p, r, uv) => rapikan(new THREE.BoxGeometry(w, h, d), hex, uv, { p, r });
const silinder = (r1, r2, h, sisi, hex, p, r) => rapikan(new THREE.CylinderGeometry(r1, r2, h, sisi), hex, 0.5, { p, r });
const gabung = (a) => mergeGeometries(a);
// AO yang dipanggang ke warna titik: fn(x, y, z, nx, ny, nz) -> 0..1
function gelapkan(g, fn) {
  const a = g.attributes.position, n = g.attributes.normal, w = g.attributes.color;
  for (let i = 0; i < a.count; i++) { const k = fn(a.getX(i), a.getY(i), a.getZ(i), n.getX(i), n.getY(i), n.getZ(i)); w.setXYZ(i, w.getX(i) * k, w.getY(i) * k, w.getZ(i) * k); }
  return g;
}
const halusin = (a, b, x) => THREE.MathUtils.smoothstep(x, Math.min(a, b), Math.max(a, b)) * (a < b ? 1 : -1) + (a < b ? 0 : 1);
// mahkota pohon: bagian bawah dan dalam lebih gelap. bola = [[x, y, z, r], ...]
const aoMahkota = (bola, dasar = 0.42) => (x, y, z, nx, ny) => {
  let dalam = 0; for (const [a, b, c, q] of bola) dalam = Math.max(dalam, 1 - Math.hypot(x - a, y - b, z - c) / q);
  const lo = Math.min(...bola.map((b) => b[1] - b[3])), hi = Math.max(...bola.map((b) => b[1] + b[3]));
  return Math.max(dasar, (0.5 + 0.5 * halusin(lo, hi, y)) * (0.72 + 0.28 * ny) * (1 - Math.max(0, dalam - 0.12) * 1.3));
};
// kartu daun yang menempel di permukaan mahkota. petak = kolom di gambar daun
function kartuDaun(bola, perBola, ukuran, petak, warna, { gantung = false, ao = null } = {}) {
  const p = [], n = [], w = [], u = [], c = new THREE.Color(), N = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), O = new THREE.Vector3(), ac = (i) => { const f = Math.sin(i * 91.7 + petak * 13.1) * 43758.5; return f - Math.floor(f); };
  bola.forEach(([bx, by, bz, br, bs = 0.85], j) => {
    for (let i = 0; i < perBola; i++) {
      const id = j * 97 + i, y = 1 - ((i + 0.5) / perBola) * 1.72, q2 = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996 + j;
      N.set(Math.cos(a) * q2, y, Math.sin(a) * q2); O.set(bx, by, bz).addScaledVector(N, br * (0.86 + ac(id) * 0.16)); O.y = by + (O.y - by) * bs;
      if (gantung) { A.set(-Math.sin(a), 0, Math.cos(a)); B.set(Math.cos(a) * 0.62, -0.78, Math.sin(a) * 0.62); }
      else { A.set(ac(id + 1) - 0.5, ac(id + 2) - 0.5, ac(id + 3) - 0.5).cross(N).normalize(); B.crossVectors(N, A).addScaledVector(N, (ac(id + 4) - 0.5) * 1.1).normalize(); }
      const s = ukuran * (0.75 + ac(id + 5) * 0.5) * (gantung ? 1 : 1), k = (0.85 + ac(id + 6) * 0.3) * (ao ? ao(O.x, O.y, O.z, N.x, N.y, N.z) / 0.8 : 1); c.set(warna[(i + j) % warna.length]);
      const sd = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => [O.x + (A.x * sx + B.x * sy) * s * 0.5, O.y + (A.y * sx + B.y * sy) * s * 0.5, O.z + (A.z * sx + B.z * sy) * s * 0.5, (petak + 0.01 + (sx + 1) * 0.49) / 4, (sy + 1) / 2]);
      for (const t of [0, 1, 2, 0, 2, 3]) { p.push(sd[t][0], sd[t][1], sd[t][2]); n.push(N.x, N.y * 0.8 + 0.2, N.z); w.push(c.r * k, c.g * k, c.b * k); u.push(sd[t][3], sd[t][4]); }
    }
  });
  const g = new THREE.BufferGeometry();
  for (const [nm, d, z] of [['position', p, 3], ['normal', n, 3], ['uv', u, 2], ['color', w, 3]]) g.setAttribute(nm, new THREE.Float32BufferAttribute(d, z));
  return g;
}

// ---------- Rumah Jepang: dinding, atap, rincian, bagian menyala ----------
function rumah({ w = 9, d = 6.6, tinggi = 2.9, lantai = 1, miring = 0.52, tebal = 0.18, lebih = 0.9, dasar = 0xffffff, jerami = false, toko = false }) {
  const H = tinggi * lantai + (lantai - 1) * 0.3, y0 = 0.35, dinding = [], atap = [], rinci = [], nyala = [];
  dinding.push(kotak(w, H, d, dasar, [0, y0 + H / 2, 0]));
  const pl = (d / 2 + lebih) / Math.cos(miring), puncak = y0 + H + (d / 2) * Math.tan(miring);
  const seg = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, (d / 2) * Math.tan(miring))]);
  dinding.push(rapikan(new THREE.ExtrudeGeometry(seg, { depth: w - 0.02, bevelEnabled: false }), dasar, 0.5, { p: [-w / 2 + 0.01, y0 + H, 0], r: [0, Math.PI / 2, 0] }));
  for (const s of [-1, 1]) {
    atap.push(kotak(w + lebih * 1.6, tebal, pl, 0xffffff, [0, puncak - (pl / 2) * Math.sin(miring) + tebal * 0.6, s * (pl / 2) * Math.cos(miring)], [s * miring, 0, 0]));
    rinci.push(kotak(0.14, 0.2, pl, 0x3a2a22, [w / 2 + lebih * 0.8, puncak - (pl / 2) * Math.sin(miring) - 0.03, s * (pl / 2) * Math.cos(miring)], [s * miring, 0, 0]));
    rinci.push(kotak(0.14, 0.2, pl, 0x3a2a22, [-w / 2 - lebih * 0.8, puncak - (pl / 2) * Math.sin(miring) - 0.03, s * (pl / 2) * Math.cos(miring)], [s * miring, 0, 0]));
  }
  atap.push(jerami ? silinder(0.42, 0.42, w + 1.2, 8, 0xd8c39a, [0, puncak + 0.2, 0], [0, 0, Math.PI / 2]) : kotak(w + lebih * 1.7, 0.34, 0.42, 0xdfe4ee, [0, puncak + 0.26, 0]));
  rinci.push(kotak(w + 0.5, y0, d + 0.5, 0x8b8a86, [0, y0 / 2, 0]));
  for (const x of [-w / 2, -w / 6, w / 6, w / 2]) for (const z of [-d / 2, d / 2]) rinci.push(kotak(0.17, H, 0.17, 0x4a3326, [x, y0 + H / 2, z]));
  // emperan dan teras kayu
  rinci.push(kotak(w * 0.92, 0.12, 1.1, 0x8a6446, [0, y0 + 0.02, d / 2 + 0.6]));
  if (!jerami) atap.push(kotak(w + 0.5, 0.12, 1.7, 0xffffff, [0, y0 + tinggi - 0.12, d / 2 + 0.72], [0.3, 0, 0]));
  // pintu geser kertas (shoji) dan jendela
  for (let l = 0; l < lantai; l++) {
    const y = y0 + l * (tinggi + 0.3) + (l ? 1.55 : 1.15), h = l ? 1.15 : 1.95, n = 4, lb = (w * 0.8) / n;
    for (const sz of [1, -1]) for (let i = 0; i < n; i++) {
      if (sz < 0 && i % 2) continue;
      const x = (i - (n - 1) / 2) * lb;
      nyala.push(kotak(lb * 0.92, h, 0.05, i % 3 ? 0xffe2ae : 0xffd08a, [x, y, sz * (d / 2 + 0.03)]));
      for (const k of [-0.31, 0, 0.31]) rinci.push(kotak(0.035, h, 0.03, 0x3a2a22, [x + k * lb, y, sz * (d / 2 + 0.07)]));
      for (const k of [-0.25, 0.25]) rinci.push(kotak(lb * 0.92, 0.035, 0.03, 0x3a2a22, [x, y + k * h, sz * (d / 2 + 0.07)]));
    }
  }
  if (toko) {
    for (let i = 0; i < 5; i++) rinci.push(kotak(w * 0.145, 0.72, 0.03, i % 2 ? 0x274a8c : 0x2f5bb0, [(i - 2) * w * 0.15, y0 + 1.98, d / 2 + 1.5]));   // noren
    rinci.push(kotak(w * 0.8, 0.05, 0.05, 0x5a4030, [0, y0 + 2.36, d / 2 + 1.5]));
    for (const x of [-w * 0.44, w * 0.44]) nyala.push(rapikan(new THREE.SphereGeometry(0.27, 12, 10).scale(1, 1.3, 1), 0xff5a30, 1, { p: [x, y0 + 1.9, d / 2 + 1.6] }));
  }
  // sela di bawah atap, di bawah emperan, dan di dekat tanah jadi gelap
  const teduh = (x, y, z) => (0.45 + 0.55 * halusin(0.05, 1.1, y)) * (1 - 0.55 * halusin(y0 + H - 0.7, y0 + H + 0.05, y) * (Math.abs(z) > d / 2 - 0.4 ? 1 : 0.4)) * (jerami ? 0.92 : 1);
  return { dinding: gelapkan(gabung(dinding), teduh), atap: gelapkan(gabung(atap), (x, y, z, nx, ny) => (ny < -0.2 ? 0.4 : 1)), rinci: gelapkan(gabung(rinci), (x, y) => 0.6 + 0.4 * halusin(0, 0.9, y)), nyala: gabung(nyala) };
}

function kasari(geo, kuat, f = 3) {
  const g = geo.index ? geo : geo, a = g.attributes.position;
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i), y = a.getY(i), z = a.getZ(i), n = Math.sin(x * f * 1.7 + z * f) * Math.cos(z * f * 1.3 - y * f + x) + 0.5 * Math.sin((x + y) * f * 2.3 + z * 5);
    a.setXYZ(i, x * (1 + n * kuat), y * (1 + n * kuat * 0.7), z * (1 + n * kuat));
  }
  g.computeVertexNormals(); return g;
}
const daunBulat = (r, p, hex, s = [1, 0.85, 1]) => rapikan(kasari(new THREE.SphereGeometry(1, 13, 9), 0.13).scale(r * s[0], r * s[1], r * s[2]), hex, 0.8, { p });

const PEMBUAT = {
  rumahDesa: () => rumah({}),
  rumahJerami: () => rumah({ w: 10, d: 7.6, miring: 0.95, tebal: 0.5, lebih: 1.1, jerami: true }),
  rumahToko: () => rumah({ w: 8, d: 7.5, lantai: 2, miring: 0.42, toko: true }),
  sugi() {                                             // cemara Jepang
    const d = [], bola = [], H = [0x5f8f58, 0x56864f, 0x679a5e, 0x4f7f4c];
    for (let i = 0; i < 7; i++) { const t = i / 7, rr = 2.0 * (1 - t * 0.8); d.push(rapikan(kasari(new THREE.ConeGeometry(rr * 0.86, 2.9, 10, 2), 0.12, 2), H[i % 4], 0.5, { p: [0, 2.9 + i * 1.5, 0], r: [0, i * 1.3, 0] })); bola.push([0, 2.35 + i * 1.5, 0, rr * 0.95, i]); }
    const ao = (x, y, z, nx, ny) => Math.max(0.36, (0.5 + 0.5 * halusin(1.6, 12, y)) * (0.45 + 0.55 * halusin(0.2, 1.1, Math.hypot(x, z) / (2.1 * (1.08 - (y - 1.5) / 13)))) * (ny < -0.3 ? 0.6 : 1));
    const kartu = gabung(bola.map(([x, y, z, q, i]) => { const g = kartuDaun([[0, 0, 0, q, 0.0]], Math.max(5, 11 - i), 1.75 * (1 - i * 0.085), 2, H, { gantung: true }); g.rotateY(i * 0.7); g.translate(x, y, z); return g; }));
    return { daun: gelapkan(gabung(d), ao), kartu: gelapkan(kartu, ao), batang: gelapkan(silinder(0.13, 0.34, 5.4, 9, 0x6a4a38, [0, 2.3, 0]), (x, y) => 1 - 0.5 * halusin(1, 3, y)) };
  },
  sakura() {
    const B = [[0, 4.7, 0, 1.9], [1.6, 4.1, 0.5, 1.4], [-1.5, 4.2, -0.4, 1.5], [0.3, 4.0, 1.6, 1.3], [-0.4, 4.1, -1.6, 1.35], [0.9, 5.4, -0.7, 1.1]], W = [0xffc0d6, 0xffd3e2, 0xffafca, 0xffe6ee], ao = aoMahkota(B, 0.55);
    return { daun: gelapkan(gabung(B.map(([x, y, z, r], i) => daunBulat(r * 0.86, [x, y, z], W[i % 3]))), ao), kartu: kartuDaun(B, 17, 1.35, 1, W, { ao }), batang: gelapkan(gabung([silinder(0.17, 0.36, 2.6, 9, 0x5a3f3c, [0, 1.3, 0]), silinder(0.09, 0.15, 2.4, 7, 0x5a3f3c, [0.75, 3.1, 0.2], [0, 0, -0.75]), silinder(0.09, 0.15, 2.4, 7, 0x5a3f3c, [-0.7, 3.1, -0.2], [0, 0, 0.75]), silinder(0.07, 0.12, 2.0, 6, 0x5a3f3c, [0.1, 3.1, 0.65], [0.7, 0, 0])]), (x, y) => 1 - 0.45 * halusin(2, 4, y)) };
  },
  rindang() {
    const B = [[0, 5.2, 0, 2.3], [1.9, 4.4, 0.6, 1.6], [-1.8, 4.6, -0.5, 1.7], [0.3, 4.3, 1.9, 1.5], [-0.5, 4.3, -1.8, 1.6], [1.0, 5.9, -0.8, 1.3]], W = [0x78b04a, 0x6ba441, 0x86bd55, 0x94c75c], ao = aoMahkota(B);
    return { daun: gelapkan(gabung(B.map(([x, y, z, r], i) => daunBulat(r * 0.86, [x, y, z], W[i % 3]))), ao), kartu: kartuDaun(B, 20, 1.45, 0, W, { ao }), batang: gelapkan(gabung([silinder(0.2, 0.44, 4, 9, 0x6b5140, [0, 2, 0]), silinder(0.1, 0.17, 2.2, 7, 0x6b5140, [0.8, 3.7, 0.2], [0, 0, -0.8]), silinder(0.1, 0.17, 2.2, 7, 0x6b5140, [-0.8, 3.7, -0.2], [0, 0, 0.8])]), (x, y) => 1 - 0.5 * halusin(1.8, 4, y)) };
  },
  teh: () => ({ daun: gelapkan(rapikan(kasari(new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0.07, 5).scale(1.02, 0.78, 0.6), 0x7cbf4a, 0.9), (x, y) => 0.38 + 0.62 * halusin(0, 0.6, y)), kartu: kartuDaun([[0, 0.12, 0, 0.74, 0.86]], 11, 0.62, 3, [0x86ca50, 0x9ad95c, 0x74b545], { ao: (x, y) => 0.4 + 0.5 * halusin(0, 0.6, y) }) }),
  semak: () => ({ daun: gelapkan(daunBulat(0.62, [0, 0.4, 0], 0x74a850, [1.1, 0.8, 1]), (x, y) => 0.4 + 0.6 * halusin(0, 0.8, y)), kartu: kartuDaun([[0, 0.4, 0, 0.7, 0.8]], 15, 0.72, 3, [0x74a850, 0x86bb5c, 0x669845], { ao: (x, y) => 0.42 + 0.48 * halusin(0, 0.9, y) }) }),
  torii() {
    const c = 0xe2401f, h = 0x2a2226;
    return { cat: gabung([
      silinder(0.19, 0.23, 4.6, 14, c, [-1.7, 2.3, 0], [0, 0, -0.03]), silinder(0.19, 0.23, 4.6, 14, c, [1.7, 2.3, 0], [0, 0, 0.03]),
      silinder(0.27, 0.3, 0.5, 14, h, [-1.76, 0.25, 0]), silinder(0.27, 0.3, 0.5, 14, h, [1.76, 0.25, 0]),
      kotak(4.3, 0.26, 0.26, c, [0, 3.65, 0]), kotak(5.1, 0.28, 0.4, c, [0, 4.62, 0]), kotak(0.5, 0.75, 0.14, 0x33302f, [0, 4.13, 0]),
      kotak(1.7, 0.2, 0.56, h, [0, 4.85, 0]), kotak(2.05, 0.2, 0.56, h, [-1.8, 4.93, 0], [0, 0, -0.09]), kotak(2.05, 0.2, 0.56, h, [1.8, 4.93, 0], [0, 0, 0.09]),
    ]) };
  },
  lentera: () => ({ rinci: gabung([kotak(0.62, 0.18, 0.62, 0x9a988f, [0, 0.09, 0]), silinder(0.12, 0.16, 0.95, 8, 0xa3a197, [0, 0.62, 0]), kotak(0.52, 0.12, 0.52, 0x9a988f, [0, 1.14, 0]), kotak(0.46, 0.09, 0.46, 0x9a988f, [0, 1.6, 0]), rapikan(new THREE.ConeGeometry(0.52, 0.34, 4), 0x8b897f, 0.5, { p: [0, 1.8, 0], r: [0, Math.PI / 4, 0] })]), nyala: kotak(0.33, 0.36, 0.33, 0xffb45e, [0, 1.38, 0]) }),
  tiangListrik: () => ({ rinci: gabung([silinder(0.13, 0.19, 9.4, 10, 0x9d9a94, [0, 4.7, 0]), kotak(2.1, 0.12, 0.12, 0x6d6a66, [0, 8.7, 0]), kotak(1.6, 0.12, 0.12, 0x6d6a66, [0, 7.9, 0]), silinder(0.27, 0.27, 0.85, 12, 0xb6bcc2, [0.42, 7.1, 0]), ...[-0.95, 0, 0.95].map((x) => silinder(0.05, 0.05, 0.2, 6, 0xf0f0ee, [x, 8.86, 0]))]) }),
  pagarTiang: () => ({ rinci: kotak(0.1, 0.8, 0.1, 0xb9bdc2, [0, 0.4, 0]) }),
  mesin: () => ({
    cat: gabung([kotak(1.05, 1.95, 0.75, 0xffffff, [0, 0.98, 0])]),
    rinci: gabung([kotak(0.8, 0.22, 0.03, 0x20242c, [0, 0.36, 0.385]), ...Array.from({ length: 15 }, (_, i) => silinder(0.05, 0.05, 0.2, 8, [0xff4a4a, 0x3fa8ff, 0xffc83d, 0x58c878, 0xffffff][(i * 7) % 5], [(i % 5 - 2) * 0.18, 1.62 - Math.floor(i / 5) * 0.3, 0.41]))]),
    nyala: gabung([kotak(0.94, 0.98, 0.02, 0xdff2ff, [0, 1.36, 0.38]), kotak(0.9, 0.05, 0.03, 0x9fe8ff, [0, 0.78, 0.39])]),
  }),
  lampu: () => ({ rinci: gabung([silinder(0.07, 0.11, 6.4, 10, 0x4b5160, [0, 3.2, 0]), kotak(0.09, 0.09, 1.9, 0x4b5160, [0, 6.35, 0.85]), kotak(0.3, 0.1, 0.7, 0x3a3f4c, [0, 6.32, 1.75])]), nyala: kotak(0.24, 0.04, 0.6, 0xffffff, [0, 6.25, 1.75]) }),
  ac: () => ({ rinci: gabung([kotak(0.85, 0.62, 0.34, 0xc9ccd0, [0, 0, 0]), silinder(0.23, 0.23, 0.03, 14, 0x3c4048, [-0.1, 0, 0.18], [Math.PI / 2, 0, 0])]) }),
  tangki: () => ({ rinci: gabung([silinder(1.1, 1.1, 2, 14, 0xaab0b8, [0, 1.9, 0]), rapikan(new THREE.ConeGeometry(1.15, 0.5, 14), 0x8f96a0, 0.5, { p: [0, 3.15, 0] }), kotak(1.7, 0.9, 1.7, 0x5a5f69, [0, 0.45, 0])]) }),
  lampion: () => ({ nyala: rapikan(new THREE.SphereGeometry(0.24, 12, 9).scale(1, 1.25, 1), 0xff4326, 1), rinci: gabung([silinder(0.12, 0.12, 0.06, 10, 0x1c1a20, [0, 0.31, 0]), silinder(0.12, 0.12, 0.06, 10, 0x1c1a20, [0, -0.31, 0])]) }),
  petakSawah: () => ({ air: kotak(17, 0.5, 11, 0xffffff, [0, -0.2, 0], undefined, 0.1), rinci: gabung([kotak(18, 0.6, 0.5, 0x8d7a55, [0, -0.17, 5.6]), kotak(18, 0.6, 0.5, 0x8d7a55, [0, -0.17, -5.6]), kotak(0.5, 0.6, 11, 0x8d7a55, [8.7, -0.17, 0]), kotak(0.5, 0.6, 11, 0x8d7a55, [-8.7, -0.17, 0])]) }),
  bungaMatahari: () => ({ rinci: gabung([silinder(0.03, 0.04, 1.5, 5, 0x5d8f3a, [0, 0.75, 0]), silinder(0.3, 0.3, 0.05, 14, 0xffc21c, [0, 1.55, 0.05], [1.2, 0, 0]), silinder(0.14, 0.14, 0.07, 12, 0x5b3618, [0, 1.56, 0.08], [1.2, 0, 0]), kotak(0.42, 0.02, 0.16, 0x6fa544, [0.18, 0.75, 0], [0, 0, 0.5]), kotak(0.42, 0.02, 0.16, 0x6fa544, [-0.18, 0.95, 0], [0, 0, -0.5])]) }),
  gapura: () => ({ rinci: gabung([kotak(0.42, 7.4, 0.42, 0x3b4152, [-5.6, 3.7, 0]), kotak(0.42, 7.4, 0.42, 0x3b4152, [5.6, 3.7, 0]), kotak(11.8, 0.3, 0.5, 0x3b4152, [0, 7.3, 0]), kotak(11.8, 0.2, 0.4, 0x3b4152, [0, 5.4, 0])]) }),
  gedung: () => { const g = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0); return { fasad: g }; },
  kubus: () => ({ batu: kotak(1, 1, 1, 0xffffff, [0, 0.5, 0]), neon: new THREE.BoxGeometry(1, 1, 1) }),
  panah: () => ({ rinci: gabung([silinder(0.045, 0.045, 1.5, 8, 0xd8dade, [0, 0.75, -0.03])]), papan: new THREE.BoxGeometry(0.95, 0.62, 0.04).translate(0, 1.5, 0) }),
  lalin: () => ({ rinci: gabung([silinder(0.1, 0.14, 6, 10, 0x59606e, [0, 3, 0]), kotak(0.1, 0.1, 3.6, 0x59606e, [0, 5.8, 1.7]), kotak(0.34, 0.5, 1.5, 0x20242e, [0, 5.75, 3.1])]), nyala: gabung([[-0.45, 0x2effa8], [0, 0x4a3a10], [0.45, 0x4a1416]].map(([z, w]) => silinder(0.17, 0.17, 0.06, 14, w, [-0.19, 5.75, 3.1 + z], [0, 0, Math.PI / 2]))) }),
  papanTegak: () => ({ papan: new THREE.BoxGeometry(0.22, 1, 1) }),
  papanDatar: () => ({ papan: new THREE.BoxGeometry(1, 1, 0.18) }),
  rumpun() {                                           // rumput / padi: 9 helai
    const p = [], n = [], w = [];
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, r = 0.17 * Math.sqrt(i / 9), h = 0.3 + (i % 3) * 0.09, lx = Math.cos(a) * 0.028, lz = Math.sin(a) * 0.028, bx = Math.cos(a * 1.7) * r, bz = Math.sin(a * 1.7) * r, cx = bx + Math.cos(a + 1.2) * 0.13, cz = bz + Math.sin(a + 1.2) * 0.13;
      p.push(bx - lx, 0, bz - lz, bx + lx, 0, bz + lz, cx, h, cz);
      n.push(0, 1, 0, 0, 1, 0, 0, 1, 0); w.push(0.32, 0.36, 0.3, 0.32, 0.36, 0.3, 1.1, 1.12, 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(w, 3));
    return { rumput: g };
  },
};
const jadi = {};
export const bentuk = (nama) => (jadi[nama] ||= PEMBUAT[nama]());

// ---------- Bahan. waktu dibagi ke bahan yang bergerak ----------
export const waktuBersama = { value: 0 };
const GOYANG = (kuat, pangkal) => (s) => {
  s.uniforms.uWaktu = waktuBersama;
  s.vertexShader = 'uniform float uWaktu;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    { vec3 o = instanceMatrix[3].xyz; float t = max(position.y - ${pangkal.toFixed(2)}, 0.0);
      float a = sin(uWaktu * 1.7 + o.x * 0.21 + o.z * 0.17) + 0.4 * sin(uWaktu * 4.1 + o.x * 0.9 + position.x * 2.0);
      transformed.x += a * t * ${kuat.toFixed(3)}; transformed.z += a * t * ${(kuat * 0.6).toFixed(3)}; }`);
};

export function buatBahan(tema) {
  const pbr = (nama, o = {}) => { const t = tekstur(nama); return new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normalMap, roughnessMap: t.roughnessMap, vertexColors: true, metalness: 0, ...o }); };
  const basah = tema.jalan.basah, terang = tema.lampu.terang;
  const kilap = (b) => { b.roughness = 1 - basah * 0.45; return b; };
  const daun = pbr('daun', { roughness: 1 - basah * 0.3 }); daun.onBeforeCompile = GOYANG(0.012, 1); daun.customProgramCacheKey = () => 'daun';
  const kartu = new THREE.MeshStandardMaterial({ map: lukisDaun(), vertexColors: true, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.72 - basah * 0.25 }); kartu.onBeforeCompile = GOYANG(0.016, 1); kartu.customProgramCacheKey = () => 'kartu';
  const daunB = pbr('daun', { roughness: 1 - basah * 0.3 }); daunB.onBeforeCompile = GOYANG(0.012, 1); daunB.customProgramCacheKey = () => 'daun';
  const bunga = kartu.clone(); bunga.onBeforeCompile = GOYANG(0.016, 1); bunga.customProgramCacheKey = () => 'kartu';
  const rumput = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.75 });
  const embun = tema.cuaca.embun;
  rumput.onBeforeCompile = (s) => {
    GOYANG(0.13, 0)(s);
    s.vertexShader = 'varying float vUjung; varying vec3 vEmbun;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vUjung = position.y; vEmbun = instanceMatrix[3].xyz + position * 9.0;');
    // titik embun berkilau di ujung helai
    s.fragmentShader = 'varying float vUjung; varying vec3 vEmbun; uniform float uWaktu;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float a = fract(sin(dot(floor(vEmbun.xz * 3.0), vec2(12.9, 78.2))) * 43758.5);
        totalEmissiveRadiance += vec3(1.0, 0.95, 0.85) * step(0.62, a) * smoothstep(0.2, 0.3, vUjung) * pow(0.5 + 0.5 * sin(uWaktu * 2.2 + a * 60.0), 6.0) * ${(embun * 2.6).toFixed(2)}; }`);
  };
  rumput.customProgramCacheKey = () => `rumput${embun}`;

  const nyala = new THREE.MeshBasicMaterial({ vertexColors: true }); nyala.color.setScalar(terang);
  const cat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 0.9, clearcoatRoughness: 0.12 });
  const papan = (tegak) => {
    const b = new THREE.MeshBasicMaterial({ map: lukisPapan(tegak) });
    b.color.setScalar(Math.max(0.85, terang * 0.82));
    b.onBeforeCompile = (s) => {
      s.uniforms.uWaktu = waktuBersama;
      const muka = tegak ? 'abs(normal.x) > 0.5 ? vec2(position.z * sign(-normal.x) + 0.5, position.y + 0.5)' : 'abs(normal.z) > 0.5 ? vec2(position.x * sign(normal.z) + 0.5, position.y + 0.5)';
      s.vertexShader = 'uniform float uWaktu; varying float vKedip;\n' + s.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
        { float a = fract(sin(dot(instanceMatrix[3].xz, vec2(1.93, 7.31))) * 4375.5);
          vec2 u = ${muka} : vec2(0.06, 0.06);
          vMapUv = (vec2(floor(a * 8.0), floor(fract(a * 61.7) * 4.0)) + u) / vec2(8.0, 4.0);
          float r = fract(a * 317.0);                         // sebagian kecil papan berkedip
          vKedip = r > 0.93 ? 0.35 + 0.65 * step(0.25, fract(sin(floor(uWaktu * 11.0) + a * 90.0) * 437.5)) : 1.0; }`);
      s.fragmentShader = 'varying float vKedip;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= vKedip;');
    };
    b.customProgramCacheKey = () => `papan${tegak}`;
    return b;
  };
  const fasad = (gaya) => {
    const t = tekstur(gaya), b = new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normalMap, roughnessMap: t.roughnessMap, metalnessMap: t.roughnessMap, metalness: 0.75, roughness: 1 - basah * 0.35 });
    const w = (h) => { warnaTmp.set(h); return `vec3(${warnaTmp.r.toFixed(3)},${warnaTmp.g.toFixed(3)},${warnaTmp.b.toFixed(3)})`; };
    b.onBeforeCompile = (s) => {
      s.vertexShader = 'varying vec2 vFas; varying float vBenih; varying float vDatar;\n' + s.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
        { vec3 sk = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
          vDatar = step(0.5, abs(normal.y));
          vFas = vDatar > 0.5 ? vec2(0.03) : vec2((abs(normal.x) > 0.5 ? (position.z + 0.5) * sk.z : (position.x + 0.5) * sk.x) / 3.2, position.y * sk.y / 3.4);
          vMapUv = vNormalMapUv = vRoughnessMapUv = vMetalnessMapUv = vFas;
          vBenih = fract(sin(dot(instanceMatrix[3].xz, vec2(3.17, 9.73))) * 437.5); }`);
      s.fragmentShader = 'varying vec2 vFas; varying float vBenih; varying float vDatar;\n float hF(vec2 p) { p = floor(p * 64.0 + 0.5) / 64.0; return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }\n' + s.fragmentShader
        .replace('#include <map_fragment>', `#include <map_fragment>
          diffuseColor.rgb *= mix(vec3(0.82, 0.86, 0.95), vec3(1.08, 1.0, 0.9), vBenih) * (0.72 + 0.4 * fract(vBenih * 17.0));`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          { vec2 sel = floor(vFas), f = fract(vFas); float bn = floor(vBenih * 509.0 + 0.5) / 509.0;
            float jd = smoothstep(0.35, 0.8, texture2D(metalnessMap, vMetalnessMapUv).b) * (1.0 - vDatar);
            float a = hF(sel + floor(bn * 911.0)), c = hF(sel * 3.0 + floor(bn * 373.0) + 0.5), toko = step(sel.y, 1.5);          // lantai 0 terbenam di tanah
            float on = max(step(1.0 - ${tema.lampu.jendela.toFixed(2)}, a), toko * ${tema.lampu.jendela > 0.2 ? '1.0' : '0.0'});
            vec3 w = c < 0.62 ? ${w(tema.lampu.warna[0])} : c < 0.88 ? ${w(tema.lampu.warna[1])} : ${w(tema.lampu.warna[2])};
            // isi ruangan: lebih terang di atas, ada tirai dan perabot
            float isi = (0.35 + 0.65 * f.y) * (0.72 + 0.28 * step(0.18, abs(f.x - 0.25 - c * 0.5)));
            diffuseColor.rgb *= mix(1.0, 0.35 + 0.65 * smoothstep(0.0, 0.16, min(fract(f.x * 1.0), 0.86 - f.y) + 0.02), jd);      // kaca menjorok ke dalam: tepi atas teduh
            totalEmissiveRadiance += jd * on * w * isi * (0.55 + 0.75 * fract(a * 13.0) + toko * 0.6) * ${tema.lampu.kuatJendela.toFixed(2)}; }`);
    };
    b.customProgramCacheKey = () => `fasad${tema.id}`;
    return b;
  };
  // papan panah kuning-hitam di tikungan tajam
  const panah = (arah) => {
    const c = document.createElement('canvas'); c.width = 192; c.height = 128; const x = c.getContext('2d');
    x.fillStyle = '#ffcf1a'; x.fillRect(0, 0, 192, 128); x.strokeStyle = '#17171c'; x.lineWidth = 6; x.strokeRect(5, 5, 182, 118);
    x.lineWidth = 30; x.lineJoin = 'miter'; x.beginPath(); x.moveTo(96 - 26 * arah, 18); x.lineTo(96 + 30 * arah, 64); x.lineTo(96 - 26 * arah, 110); x.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.4, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: tema.id === 'malam' ? 0.55 : 0.18 });
  };
  const air = new THREE.MeshStandardMaterial({ color: 0x4d6a63, roughness: 0.04, metalness: 0.55, normalMap: tekstur('butir').normalMap, normalScale: new THREE.Vector2(0.05, 0.05) });
  // kertas shoji dan lampion: cahaya dari dalam menembus tidak rata
  nyala.onBeforeCompile = (s) => {
    s.vertexShader = 'varying vec3 vPn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vPn = position;');
    s.fragmentShader = 'varying vec3 vPn;\n float hN(vec2 p) { return fract(sin(dot(floor(p), vec2(12.99, 78.23))) * 43758.5); }\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 f = vec2(vPn.x + vPn.z, vPn.y); float serat = 0.93 + 0.07 * hN(f * vec2(26.0, 190.0)), atas = 0.8 + 0.28 * smoothstep(0.2, 2.6, mod(vPn.y, 3.2)); diffuseColor.rgb *= serat * atas; }`);
  };
  nyala.customProgramCacheKey = () => 'nyala-kertas';
  const lampion = new THREE.MeshBasicMaterial({ vertexColors: true }); lampion.color.setScalar(terang);
  lampion.onBeforeCompile = (s) => {
    s.vertexShader = 'varying vec3 vNl, vVl; varying float vYl;\n' + s.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n vNl = normalize(normalMatrix * normal); vVl = normalize(-mvPosition.xyz); vYl = position.y;');
    s.fragmentShader = 'varying vec3 vNl, vVl; varying float vYl;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { float d = clamp(dot(normalize(vNl), normalize(vVl)), 0.0, 1.0); diffuseColor.rgb *= mix(vec3(0.42, 0.2, 0.16), vec3(1.3, 1.45, 1.25), pow(d, 1.6)) * (0.84 + 0.16 * sin(vYl * 75.0)); }`);
  };
  lampion.customProgramCacheKey = () => 'lampion';
  const p = poles;
  return {
    dindingKayu: p(kilap(pbr('kayu')), 'kayu'), dindingPlester: p(kilap(pbr('plester')), 'plester'), genteng: p(kilap(pbr('genteng', { color: 0xffffff })), 'genteng'), jerami: p(pbr('jerami'), 'jerami'),
    rinci: p(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.68 - basah * 0.3 }), 'rinci'), batang: p(pbr('kayu', { roughness: 1 }), 'batang'),
    daun: p(daun, 'daun'), daunBunga: p(daunB, 'daun', { warna: [1.2, 0.75, 0.88] }), kartu: p(kartu, 'kartu'), bunga: p(bunga, 'bunga'), rumput: p(rumput, 'rumput'), nyala, lampion, cat: p(cat, 'cat'), air, papanTegak: papan(true), papanDatar: papan(false),
    panahKanan: panah(1), panahKiri: panah(-1), zebra: new THREE.MeshStandardMaterial({ color: 0xe9e9e4, roughness: 0.55 - basah * 0.3 }),
    batu: p(pbr('batu', { color: new THREE.Color(1.6, 1.55, 1.45) }), 'batu'), lis: p(pbr('plester', { color: 0xa9a7a4 }), 'rinci'), neon: (() => { const b = new THREE.MeshBasicMaterial(); b.color.setScalar(terang * 0.95); return b; })(),
    bata: p(fasad('bata'), 'fasad'), beton: p(fasad('beton'), 'fasad'), ubin: p(fasad('ubin'), 'fasad'), kaca: p(fasad('kaca'), 'fasad'),
  };
}
