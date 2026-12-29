// ============================================================
// Motif papan: 11 gambar bergaya pop art, digambar lewat kode (tanpa file gambar).
// Kanvas 1024 x 272: kanan = depan papan. Tambah motif baru cukup dengan menambah satu baris di MOTIF.
// ============================================================
import * as THREE from 'three';
import { bahanToon } from './gaya.js';
import { HP } from './tekstur.js';

const L = 1024, T = 272, TAU = Math.PI * 2, HITAM = '#17132b';
const acakan = (b) => () => { b = (b * 16807) % 2147483647; return b / 2147483647; };

// ---------- Alat gambar ----------
const isi = (c, w) => { c.fillStyle = w; c.fillRect(0, 0, L, T); };
function bentuk(c, warna, tebal = 7) { if (warna) { c.fillStyle = warna; c.fill(); } if (tebal) { c.strokeStyle = HITAM; c.lineWidth = tebal; c.stroke(); } }
const bulat = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); };
function bintang(c, x, y, n, luar, dalam, putar = 0, acak = null) {
  c.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const r = (i % 2 ? dalam : luar) * (acak ? 0.82 + 0.36 * acak() : 1), a = putar + (i * Math.PI) / n;
    c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  c.closePath();
}
// titik-titik cetakan komik; besar(x, y) = 0..1
function halftone(c, warna, jarak, besar) {
  c.fillStyle = warna; c.beginPath();
  for (let b = 0, y = 0; y < T + jarak; y += jarak * 0.5, b++) for (let x = (b % 2) * jarak * 0.5; x < L + jarak; x += jarak) {
    const r = Math.max(0, Math.min(1, besar(x, y))) * jarak * 0.56;
    if (r > 0.8) { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); }
  }
  c.fill();
}
function tulisan(c, teks, x, y, besar, warna, putar) {
  c.save(); c.translate(x, y); c.rotate(putar); c.transform(1, 0, -0.14, 1, 0, 0);
  c.font = `italic 900 ${besar}px "Barlow Condensed", Impact, "Arial Black", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.fillStyle = c.strokeStyle = HITAM; c.lineWidth = besar * 0.17; c.strokeText(teks, 6, 8); c.strokeText(teks, 0, 0);
  c.fillStyle = warna; c.fillText(teks, 0, 0); c.restore();
}

// ---------- Sebelas motif ----------
function pop(c, r) {
  isi(c, '#19c3e6'); halftone(c, '#0b86c9', 22, (x, y) => 0.95 - Math.hypot(x - 512, (y - 136) * 1.6) / 620);
  for (const [x, y, s, w] of [[120, 70, 74, '#ff4f9a'], [905, 200, 82, '#ff4f9a'], [240, 226, 46, '#fff'], [800, 46, 46, '#fff']]) { bintang(c, x, y, 9, s, s * 0.55, r() * 3); bentuk(c, w); }
  c.save(); c.translate(512, 136); c.scale(1.75, 1);
  bintang(c, 0, 0, 14, 146, 92, 0.1, acakan(77)); c.fillStyle = HITAM; c.fill();
  bintang(c, 0, 0, 14, 130, 80, 0.1, acakan(77)); c.fillStyle = '#ff3b3b'; c.fill();
  bintang(c, 0, 0, 14, 104, 64, 0.1, acakan(77)); c.fillStyle = '#ffd92e'; c.fill(); c.restore();
  tulisan(c, 'POP!', 505, 138, 150, '#fff', -0.07);
}
function halftoneSenja(c) {
  const g = c.createLinearGradient(0, 0, L, 0); g.addColorStop(0, '#ff3f8e'); g.addColorStop(0.5, '#ff8a3c'); g.addColorStop(1, '#ffe14a'); c.fillStyle = g; c.fillRect(0, 0, L, T);
  halftone(c, '#6a2bd9', 26, (x, y) => 1.05 - (x + y * 0.5) / 560);
  halftone(c, '#fff7d6', 26, (x, y) => (x - y * 0.5 - 560) / 620);
  bulat(c, 520, 136, 104); bentuk(c, '#fff3c4', 9);
  c.save(); bulat(c, 520, 136, 99); c.clip(); c.fillStyle = '#ff3f8e'; for (let i = 0; i < 6; i++) c.fillRect(400, 118 + i * 24, 240, 5 + i * 3); c.restore();
}
function memphis(c, r) {
  isi(c, '#fff4dc'); const W = ['#ff5fa2', '#19b8c9', '#ffc928', '#7a4bff', '#ff6b3d'];
  c.fillStyle = '#ffc928'; bulat(c, 130, 250, 120); c.fill(); c.fillStyle = '#19b8c9'; bulat(c, 560, 0, 130); c.fill(); c.fillStyle = '#ff5fa2'; bulat(c, 940, 240, 130); c.fill();
  for (let i = 0; i < 36; i++) {
    const x = (i % 12) * 88 + 30 + r() * 34, y = Math.floor(i / 12) * 92 + 26 + r() * 40, w = W[Math.floor(r() * 5)], p = r() * TAU;
    c.save(); c.translate(x, y); c.rotate(p); c.lineJoin = c.lineCap = 'round';
    switch (i % 6) {
      case 0: c.beginPath(); c.moveTo(-26, 18); c.lineTo(26, 18); c.lineTo(0, -26); c.closePath(); bentuk(c, w, 6); break;
      case 1: c.beginPath(); c.moveTo(-40, 0); for (let k = 0; k < 4; k++) c.quadraticCurveTo(-30 + k * 20, k % 2 ? 20 : -20, -20 + k * 20, 0); c.strokeStyle = HITAM; c.lineWidth = 9; c.stroke(); break;
      case 2: bulat(c, 0, 0, 20); c.strokeStyle = w; c.lineWidth = 12; c.stroke(); break;
      case 3: c.fillStyle = HITAM; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { bulat(c, a * 15, b * 15, 4); c.fill(); } break;
      case 4: c.beginPath(); c.moveTo(-34, 10); for (let k = 0; k < 5; k++) c.lineTo(-20 + k * 14, k % 2 ? 10 : -12); c.strokeStyle = w; c.lineWidth = 10; c.stroke(); break;
      default: c.beginPath(); c.arc(0, 0, 28, 0, Math.PI); c.closePath(); bentuk(c, w, 6);
    }
    c.restore();
  }
}
function lengkungCatur(c) {
  isi(c, '#fff'); const n = 40, m = 8;
  const t = (i, j) => { const u = i / n, v = j / m, d = Math.exp(-((u - 0.5) ** 2) * 26); return [u * L + Math.sin(v * Math.PI) * Math.sin(u * TAU * 1.5) * 46, v * T + Math.sin(u * TAU * 1.5) * 30 + (v - 0.5) * d * 170]; };
  for (let i = -3; i < n + 3; i++) for (let j = -3; j < m + 3; j++) {
    if ((i + j) & 1) continue;
    c.beginPath(); c.moveTo(...t(i, j)); c.lineTo(...t(i + 1, j)); c.lineTo(...t(i + 1, j + 1)); c.lineTo(...t(i, j + 1)); c.closePath();
    c.fillStyle = i > 14 && i < 26 ? '#ff2f88' : HITAM; c.fill();
  }
}
function senyum(c) {
  isi(c, '#ff7ac0'); halftone(c, '#ff4fa6', 20, (x, y) => y / 300);
  const wajah = (x, y, s, w, p) => {
    c.save(); c.translate(x, y); c.rotate(p); c.scale(s, s); c.lineJoin = c.lineCap = 'round';
    c.beginPath(); c.arc(0, 0, 84, Math.PI * 0.94, Math.PI * 0.06);      // kepala dengan lelehan di bawah
    c.lineTo(80, 74); c.arc(68, 74, 12, 0, Math.PI); c.lineTo(56, 62); c.quadraticCurveTo(46, 58, 40, 76); c.lineTo(40, 112); c.arc(27, 112, 13, 0, Math.PI); c.lineTo(14, 86);
    c.quadraticCurveTo(0, 76, -12, 90); c.lineTo(-12, 98); c.arc(-24, 98, 12, 0, Math.PI); c.lineTo(-36, 78); c.quadraticCurveTo(-46, 62, -56, 70); c.lineTo(-56, 124); c.arc(-69, 124, 13, 0, Math.PI); c.closePath();
    bentuk(c, w, 9);
    c.fillStyle = HITAM; for (const e of [-28, 28]) { c.beginPath(); c.ellipse(e, -22, 10, 19, 0, 0, TAU); c.fill(); }
    c.beginPath(); c.arc(0, 2, 46, 0.12 * Math.PI, 0.88 * Math.PI); c.strokeStyle = HITAM; c.lineWidth = 9; c.stroke();
    c.beginPath(); c.arc(-34, -40, 30, Math.PI * 1.05, Math.PI * 1.4); c.strokeStyle = '#fff'; c.lineWidth = 9; c.stroke(); c.restore();
  };
  wajah(100, 120, 0.85, '#4fe3d2', -0.12); wajah(312, 112, 0.78, '#fff', 0.1); wajah(520, 114, 1.05, '#ffe02e', -0.05); wajah(735, 112, 0.78, '#fff', 0.12); wajah(925, 120, 0.85, '#4fe3d2', -0.1);
}
function bunga(c, r) {
  isi(c, '#ff9d2e'); const W = [['#fff', '#ffd21f'], ['#ff5a9e', '#fff'], ['#7bdc5a', '#fff2a8'], ['#58c7ff', '#ffd21f'], ['#ffe35a', '#ff5a3c']];
  const satu = (x, y, s, [w, t], p) => {
    c.beginPath(); for (let a = 0; a <= 60; a++) { const q = (a / 60) * TAU, d = s * (0.76 + 0.24 * Math.cos(q * 5)); c.lineTo(x + Math.cos(q + p) * d, y + Math.sin(q + p) * d); } c.closePath(); bentuk(c, w, 7);
    bulat(c, x, y, s * 0.28); bentuk(c, t, 6);
  };
  let i = 0; for (const [x, y, s] of [[58, 60, 74], [180, 190, 92], [296, 62, 70], [408, 196, 80], [520, 92, 100], [646, 210, 76], [742, 78, 84], [862, 196, 92], [972, 70, 80], [60, 232, 46], [396, 40, 40], [628, 30, 34], [968, 250, 44]]) satu(x, y, s, W[i++ % 5], r() * 2);
}
function mata(c, r) {
  isi(c, '#5b2be0'); halftone(c, '#7d4dff', 24, (x, y) => 0.75 * Math.abs(Math.sin(x / 130 + y / 90)));
  const satu = (x, y, s, iris, p) => {
    c.save(); c.translate(x, y); c.rotate(p); c.scale(s, s); c.lineJoin = c.lineCap = 'round';
    for (let k = -3; k < 4; k++) { c.beginPath(); c.moveTo(k * 20, -50 + Math.abs(k) * 7); c.lineTo(k * 29, -78 + Math.abs(k) * 9); c.strokeStyle = HITAM; c.lineWidth = 8; c.stroke(); }
    c.beginPath(); c.moveTo(-92, 0); c.quadraticCurveTo(0, -98, 92, 0); c.quadraticCurveTo(0, 86, -92, 0); c.closePath(); bentuk(c, '#fff', 9);
    bulat(c, 0, -4, 37); bentuk(c, iris, 7); bulat(c, 0, -4, 18); c.fillStyle = HITAM; c.fill(); bulat(c, 12, -17, 10); c.fillStyle = '#fff'; c.fill(); c.restore();
  };
  const W = ['#19d3c5', '#ff4f9a', '#ffc928', '#5ddc55'];
  [[90, 90, 0.8, -0.3], [235, 200, 0.72, 0.2], [360, 74, 0.72, 0.15], [512, 146, 1.25, 0], [668, 70, 0.72, -0.2], [790, 200, 0.75, -0.15], [930, 96, 0.85, 0.3]].forEach(([x, y, s, p], i) => satu(x, y, s, W[i % 4], p));
  for (let i = 0; i < 16; i++) { bintang(c, r() * L, (i % 2 ? 18 : T - 18) + r() * 12 - 6, 4, 13, 4, r()); c.fillStyle = '#ffe35a'; c.fill(); }
}
function cair(c) {
  const W = ['#1b1464', '#ff3d8b', '#ffb52e', '#fff3d6', '#22c7c0', '#1b1464', '#7a35ff', '#ff3d8b', '#ffb52e', '#fff3d6', '#22c7c0', '#7a35ff'];
  isi(c, W[0]); c.lineJoin = 'round';
  for (let k = 0; k < 14; k++) {
    const y0 = -90 + k * 34; c.beginPath(); c.moveTo(-20, T + 260);
    for (let x = -20; x <= L + 20; x += 8) c.lineTo(x, y0 + 62 * Math.sin(x / 118 + k * 0.17) + 30 * Math.sin(x / 47 + k * 0.42) + 12 * Math.sin(x / 21 - k * 0.6));
    c.lineTo(L + 20, T + 260); c.closePath(); bentuk(c, W[k % 12], 6);
  }
}
function buah(c, r) {
  isi(c, '#c8f56a'); halftone(c, '#a4e23c', 24, (x) => 0.35 + 0.45 * Math.sin(x / 100));
  const jeruk = (x, y, s, kulit, daging, p) => {
    bulat(c, x, y, s); bentuk(c, kulit, 7); bulat(c, x, y, s * 0.84); c.fillStyle = '#fffbe6'; c.fill();
    c.fillStyle = daging; for (let i = 0; i < 8; i++) { const a = p + (i * TAU) / 8; c.beginPath(); c.moveTo(x + Math.cos(a) * s * 0.12, y + Math.sin(a) * s * 0.12); c.arc(x, y, s * 0.75, a - 0.32, a + 0.32); c.closePath(); c.fill(); }
  };
  const semangka = (x, y, s, p) => {
    c.save(); c.translate(x, y); c.rotate(p); c.lineJoin = 'round';
    c.beginPath(); c.arc(0, 0, s, 0, Math.PI); c.closePath(); bentuk(c, '#1fa35a', 8);
    c.beginPath(); c.arc(0, 0, s * 0.86, 0, Math.PI); c.closePath(); c.fillStyle = '#f4ffe0'; c.fill(); c.beginPath(); c.arc(0, 0, s * 0.77, 0, Math.PI); c.closePath(); c.fillStyle = '#ff4060'; c.fill();
    c.fillStyle = HITAM; for (const [a, d] of [[0.5, 0.55], [1.05, 0.6], [1.6, 0.56], [2.15, 0.6], [2.7, 0.52], [1.1, 0.28], [2.05, 0.28]]) { c.beginPath(); c.ellipse(Math.cos(a) * s * d, Math.sin(a) * s * d, s * 0.045, s * 0.08, a - 1.57, 0, TAU); c.fill(); } c.restore();
  };
  semangka(120, 70, 104, 0.35); jeruk(262, 190, 66, '#ff8a1e', '#ffb347', 0.2); semangka(405, 66, 96, -0.3); jeruk(540, 176, 88, '#ffd21f', '#ffe66b', 0); semangka(690, 60, 98, 0.3); jeruk(810, 196, 66, '#ff5f7e', '#ff8fa3', 0.4); semangka(935, 90, 100, -0.35);
  jeruk(52, 236, 40, '#5cc72f', '#a6ea6b', 0.1); jeruk(400, 244, 40, '#5cc72f', '#a6ea6b', 0.3); jeruk(672, 236, 40, '#ff8a1e', '#ffb347', 0.5); jeruk(988, 246, 38, '#5cc72f', '#a6ea6b', 0); r();
}
function api(c) {
  isi(c, '#2b8cff'); halftone(c, '#1a5fe0', 22, (x) => (x - 250) / 700); c.lineJoin = 'round';
  // lidah api meliuk dari ekor ke depan: garis tepi dulu, lalu tiga lapis warna
  const U = [[4, 560, 0.4], [48, 330, 2.6], [84, 660, 1.2], [128, 420, 3.4], [166, 720, 0.2], [212, 350, 2.2], [250, 570, 3.8]];
  const lapis = (skala, warna, tebal) => {
    c.beginPath(); c.rect(-20, -20, 20 + 215 * skala, T + 40);
    for (const [y, p, f] of U) {
      const kiri = [], kanan = [];
      for (let i = 0; i <= 40; i++) {
        const t = i / 40, x = 150 * skala + t * p * skala, yy = y + 30 * Math.sin(t * 5.2 + f) * Math.sin(Math.min(1, t * 1.3) * 1.57), w = 33 * (0.55 + 0.45 * skala) * Math.pow(1 - t, 0.75) * (1 + 0.35 * Math.sin(t * 7 + f));
        kiri.push([x, yy - w]); kanan.unshift([x, yy + w]);
      }
      [...kiri, ...kanan].forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.closePath();
    }
    if (tebal) { c.strokeStyle = HITAM; c.lineWidth = tebal; c.stroke(); } c.fillStyle = warna; c.fill();
  };
  lapis(1, '#ff2f4f', 16); lapis(0.8, '#ff8a1e', 0); lapis(0.58, '#ffe14a', 0);
  for (const [x, y, s] of [[900, 60, 26], [960, 200, 34], [830, 214, 18]]) { bintang(c, x, y, 5, s, s * 0.45, -0.3); bentuk(c, '#ffe14a', 6); }
}
function kaset(c, r) {
  isi(c, '#7b3ff2'); halftone(c, '#5a22cf', 24, (x, y) => 0.35 + 0.5 * Math.sin(x / 95 + y / 70));
  // pita kaset yang terurai, melilit dari ujung ke ujung
  c.lineJoin = c.lineCap = 'round';
  for (const [w, t] of [[HITAM, 30], ['#ff8a3c', 17]]) {
    c.beginPath(); for (let x = -30; x <= L + 30; x += 6) c.lineTo(x + 15 * Math.sin(x / 38), 136 + 92 * Math.sin(x / 88 + 0.6)); c.strokeStyle = w; c.lineWidth = t; c.stroke();
  }
  const kotak = (x, y, l, t, s) => { c.beginPath(); c.roundRect(x, y, l, t, s); };
  const satu = (x, y, s, badan, label, garis, p) => {
    c.save(); c.translate(x, y); c.rotate(p); c.scale(s, s);
    kotak(-93, -57, 200, 130, 16); c.fillStyle = HITAM; c.fill();                       // bayangan tebal ala komik
    kotak(-100, -65, 200, 130, 16); bentuk(c, badan, 8);
    kotak(-82, -50, 164, 84, 9); bentuk(c, label, 6);
    c.fillStyle = garis; c.fillRect(-79, -30, 158, 9); c.fillRect(-79, -16, 158, 5);
    kotak(-58, -8, 116, 36, 18); bentuk(c, HITAM, 0);
    for (const k of [-1, 1]) {
      bulat(c, k * 38, 10, 14); c.fillStyle = '#fff'; c.fill();
      c.strokeStyle = HITAM; c.lineWidth = 5; for (let i = 0; i < 3; i++) { const a = p + i * 1.047; c.beginPath(); c.moveTo(k * 38 - Math.cos(a) * 11, 10 - Math.sin(a) * 11); c.lineTo(k * 38 + Math.cos(a) * 11, 10 + Math.sin(a) * 11); c.stroke(); }
      bulat(c, k * 38, 10, 4); c.fillStyle = '#fff'; c.fill();
    }
    c.beginPath(); c.moveTo(-56, 61); c.lineTo(-45, 42); c.lineTo(45, 42); c.lineTo(56, 61); c.closePath(); bentuk(c, garis, 6); c.restore();
  };
  satu(112, 118, 0.98, '#ffd92e', '#fff', '#ff4f9a', -0.42);
  satu(312, 156, 0.86, '#22d3c5', '#fff3d6', '#7b3ff2', 0.38);
  satu(716, 112, 0.86, '#ff8a3c', '#fff', '#19b8c9', -0.36);
  satu(916, 158, 0.98, '#22d3c5', '#fff3d6', '#ff4f9a', 0.42);
  satu(514, 138, 1.28, '#ff4f9a', '#fff', '#ffd92e', 0.08);
  for (const [x, y, s, w] of [[214, 36, 25, '#ffd92e'], [396, 236, 20, '#fff'], [402, 34, 19, '#ff8fc0'], [628, 238, 24, '#ffd92e'], [812, 40, 22, '#fff'], [808, 240, 18, '#ff8fc0'], [30, 238, 24, '#fff'], [1000, 34, 24, '#ffd92e'], [196, 246, 17, '#ff8fc0']]) { bintang(c, x, y, 4, s, s * 0.36, r()); bentuk(c, w, 5); }
}

export const MOTIF = {
  pop: { nama: 'Pop!', gambar: pop }, halftone: { nama: 'Halftone', gambar: halftoneSenja }, memphis: { nama: 'Memphis', gambar: memphis },
  warp: { nama: 'Warp', gambar: lengkungCatur }, smile: { nama: 'Melty', gambar: senyum }, groovy: { nama: 'Groovy', gambar: bunga },
  eyes: { nama: 'Eye Candy', gambar: mata }, liquid: { nama: 'Liquid', gambar: cair }, fruit: { nama: 'Fruit Punch', gambar: buah }, flames: { nama: 'Hot Rod', gambar: api },
  mixtape: { nama: 'Mixtape', gambar: kaset },
};

export function gambarMotif(id, lebar) {
  const k = document.createElement('canvas'); k.width = lebar; k.height = Math.round((lebar * T) / L);
  const c = k.getContext('2d'); c.scale(k.width / L, k.height / T);
  MOTIF[id].gambar(c, acakan(4321));
  return k;
}
const simpanan = {};
function teksturMotif(id) {
  if (simpanan[id]) return simpanan[id];
  const t = new THREE.CanvasTexture(gambarMotif(id, HP ? 512 : 1024));
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return (simpanan[id] = t);
}

// ---------- Memasang motif di papan ----------
// Model papan dibagi dua: permukaan dek (atas dan bawah) dan sisanya (roda, truk, tepi kayu).
// o = mesh papan yang matriksnya sudah pas: X = depan, Y = atas, Z = kanan.
export function pisahDek(o, panjang, lebar) {
  const g = o.geometry, p = g.attributes.position, n = g.attributes.normal, idx = g.index.array;
  const jumlah = p.count, X = new Float32Array(jumlah), Y = new Float32Array(jumlah), Z = new Float32Array(jumlah), N = new Float32Array(jumlah), v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld);
  const KOTAK = 40, bawah = Array.from({ length: KOTAK }, () => []), atas = new Float32Array(KOTAK), kotak = (x) => Math.max(0, Math.min(KOTAK - 1, Math.floor((x / panjang + 0.5) * KOTAK)));
  for (let i = 0; i < jumlah; i++) {
    v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); X[i] = v.x; Y[i] = v.y; Z[i] = v.z;
    N[i] = v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize().y;
    const b = kotak(X[i]); if (N[i] < -0.7) bawah[b].push(Y[i]); if (N[i] > 0.7) atas[b] = Math.max(atas[b], Y[i]);
  }
  const alas = bawah.map((d) => (d.length ? d.sort((a, b) => a - b)[Math.floor(d.length * 0.85)] : 0));
  const jenis = new Int8Array(jumlah);
  for (let i = 0; i < jumlah; i++) { const b = kotak(X[i]); jenis[i] = N[i] > 0.45 && Y[i] > atas[b] - 0.02 ? 1 : N[i] < -0.45 && Math.abs(Y[i] - alas[b]) < 0.0075 ? -1 : 0; }
  const sisa = [], pos = [], nor = [], uv = [];
  for (let i = 0; i < idx.length; i += 3) {
    const s = jenis[idx[i]];
    if (!s || jenis[idx[i + 1]] !== s || jenis[idx[i + 2]] !== s) { sisa.push(idx[i], idx[i + 1], idx[i + 2]); continue; }
    for (let j = 0; j < 3; j++) {
      const a = idx[i + j]; pos.push(p.getX(a), p.getY(a), p.getZ(a)); nor.push(n.getX(a), n.getY(a), n.getZ(a));
      uv.push(X[a] / panjang + 0.5, 0.5 - (s * Z[a]) / lebar);          // sisi bawah dibalik supaya tulisannya terbaca
    }
  }
  // Model dari Tripo punya celah halus antar potongan. Lapisan rata bermotif sama, 1 mm di balik permukaan, menutupnya.
  const NX = 48, NZ = 14, balik = o.matrixWorld.clone().invert(), arah = o.matrixWorld.clone().transpose();
  for (const s of [1, -1]) {
    const jml = new Float32Array((NX + 1) * (NZ + 1)), tot = new Float32Array(jml.length), jmlX = new Float32Array(NX + 1), totX = new Float32Array(NX + 1), tepi = new Float32Array(NX + 1);
    for (let i = 0; i < jumlah; i++) {
      if (jenis[i] !== s) continue;
      const a = Math.round((X[i] / panjang + 0.5) * NX), b = Math.round((Z[i] / lebar + 0.5) * NZ), k = a * (NZ + 1) + b;
      jml[k]++; tot[k] += Y[i]; jmlX[a]++; totX[a] += Y[i]; tepi[a] = Math.max(tepi[a], Math.abs(Z[i]));
    }
    const titik = (a, b) => {
      const k = a * (NZ + 1) + b, x = (a / NX - 0.5) * panjang, z = (b / NZ - 0.5) * lebar, y = (jml[k] ? tot[k] / jml[k] : totX[a] / jmlX[a]) - s * 0.0012;
      v.set(x, y, z).applyMatrix4(balik); pos.push(v.x, v.y, v.z);
      v.set(0, s, 0).transformDirection(arah); nor.push(v.x, v.y, v.z); uv.push(x / panjang + 0.5, 0.5 - (s * z) / lebar);
    };
    for (let a = 1; a < NX - 1; a++) for (let b = 0; b < NZ; b++) {
      const luar = Math.max(Math.abs(b / NZ - 0.5), Math.abs((b + 1) / NZ - 0.5)) * lebar;
      if (!jmlX[a] || !jmlX[a + 1] || luar > Math.min(tepi[a], tepi[a + 1]) - 0.006) continue;
      const q = s < 0 ? [[a, b], [a + 1, b], [a + 1, b + 1], [a, b], [a + 1, b + 1], [a, b + 1]] : [[a, b], [a + 1, b + 1], [a + 1, b], [a, b], [a, b + 1], [a + 1, b + 1]];
      for (const t of q) titik(...t);
    }
  }
  const gs = new THREE.BufferGeometry(); for (const k in g.attributes) gs.setAttribute(k, g.attributes[k]); gs.setIndex(sisa);
  const gd = new THREE.BufferGeometry(); gd.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gd.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); gd.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  o.name = 'papan-asli';
  for (const [nama, geo] of [['papan-sisa', gs], ['papan-dek', gd]]) {
    const m = new THREE.Mesh(geo, o.material); m.name = nama; m.visible = false; m.castShadow = true;
    m.position.copy(o.position); m.quaternion.copy(o.quaternion); m.scale.copy(o.scale); o.parent.add(m);
  }
}
// id = salah satu MOTIF, atau 'asli' untuk gambar bawaan model
export function pasangMotif(papan, id) {
  const ada = !!MOTIF[id];
  papan.traverse((o) => {
    if (o.name === 'papan-asli') o.visible = !ada;
    else if (o.name === 'papan-sisa') o.visible = ada;
    else if (o.name === 'papan-dek') {
      o.visible = ada; if (!ada) return;
      if (!o.userData.bahan) o.material = o.userData.bahan = bahanToon({ map: teksturMotif(id), color: new THREE.Color(0xffffff) }, { cahayaTepi: 0.12 });
      o.material.map = teksturMotif(id);
    }
  });
}
