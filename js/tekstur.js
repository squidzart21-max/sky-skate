// ============================================================
// Tekstur PBR yang dibuat dari kode: warna, tonjolan (normal),
// kekasaran + logam (ORM). Tidak ada file gambar.
// ============================================================
import * as THREE from 'three';

const acakTitik = (x, y, b = 0) => { const n = Math.sin(x * 127.1 + y * 311.7 + b * 74.7) * 43758.5453; return n - Math.floor(n); };
const lembut = (t) => t * t * (3 - 2 * t);
const mod = (a, n) => ((a % n) + n) % n;
export const jepit = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ss = (a, b, x) => lembut(jepit((x - a) / (b - a)));
// derau yang bersambung di tepi (periode per x per)
export function derau(x, y, per, b = 0) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = lembut(x - ix), fy = lembut(y - iy);
  const h = (i, j) => acakTitik(mod(i, per), mod(j, per), b);
  return (h(ix, iy) * (1 - fx) + h(ix + 1, iy) * fx) * (1 - fy) + (h(ix, iy + 1) * (1 - fx) + h(ix + 1, iy + 1) * fx) * fy;
}
export function fbm(u, v, per, okt = 4, b = 0) {
  let n = 0, a = 0.5, p = per;
  for (let i = 0; i < okt; i++) { n += a * derau(u * p, v * p, p, b + i); a *= 0.5; p *= 2; }
  return n / (1 - 0.5 ** okt);
}
// jarak ke tepi sel Voronoi: kecil = garis retakan
export function retak(u, v, per, b) {
  const x = u * per, y = v * per, ix = Math.floor(x), iy = Math.floor(y);
  let f1 = 9, f2 = 9;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = ix + i, cy = iy + j, a = mod(cx, per), c = mod(cy, per);
    const d = Math.hypot(cx + acakTitik(a, c, b) - x, cy + acakTitik(a, c, b + 9) - y);
    if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
  }
  return f2 - f1;
}

// sela = true: kanal R diisi cavity AO (bagian yang lebih rendah dari sekitarnya jadi gelap)
// fungsi(u, v) -> [r, g, b, tinggi(meter relatif), kasar, logam, ekstra]
export const HP = matchMedia('(pointer: coarse)').matches;   // HP dan tablet: tekstur setengah ukuran supaya cepat dimuat
function rakit(W, H, kuat, fungsi, sela = true) {
  if (HP && W > 256) { W /= 2; H /= 2; kuat /= 2; }
  const warna = new Uint8Array(W * H * 4), orm = new Uint8Array(W * H * 4), nor = new Uint8Array(W * H * 4), t = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, p = fungsi((x + 0.5) / W, (y + 0.5) / H);
    warna.set([jepit(p[0], 0, 255), jepit(p[1], 0, 255), jepit(p[2], 0, 255), 255], i * 4);
    orm.set([jepit(p[6] ?? 1) * 255, jepit(p[4]) * 255, jepit(p[5]) * 255, 255], i * 4);
    t[i] = p[3];
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, dx = (t[y * W + mod(x + 1, W)] - t[y * W + mod(x - 1, W)]) * kuat, dy = (t[mod(y + 1, H) * W + x] - t[mod(y - 1, H) * W + x]) * kuat;
    const l = 1 / Math.hypot(dx, dy, 1);
    nor.set([(-dx * l * 0.5 + 0.5) * 255, (-dy * l * 0.5 + 0.5) * 255, (l * 0.5 + 0.5) * 255, 255], i * 4);
  }
  if (sela) {
    const J = Math.max(2, Math.round(W / 64)), a = new Float32Array(W * H), b = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let n = 0; for (let k = -J; k <= J; k++) n += t[y * W + mod(x + k, W)]; a[y * W + x] = n / (2 * J + 1); }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let n = 0; for (let k = -J; k <= J; k++) n += a[mod(y + k, H) * W + x]; b[y * W + x] = n / (2 * J + 1); }
    for (let i = 0; i < W * H; i++) orm[i * 4] = jepit(1 - Math.max(0, b[i] - t[i]) * 1.2, 0.42) * 255;
  }
  const jadi = (d, srgb) => {
    const x = new THREE.DataTexture(d, W, H);
    x.wrapS = x.wrapT = THREE.RepeatWrapping; x.magFilter = THREE.LinearFilter; x.minFilter = THREE.LinearMipmapLinearFilter;
    x.generateMipmaps = true; x.anisotropy = 8; if (srgb) x.colorSpace = THREE.SRGBColorSpace; x.needsUpdate = true;
    return x;
  };
  return { map: jadi(warna, true), normalMap: jadi(nor), roughnessMap: jadi(orm), get metalnessMap() { return this.roughnessMap; } };
}

const bataPola = (x, y, w, h, celah) => {
  const br = Math.floor(y / h), gx = x + (br % 2) * w * 0.5, kl = Math.floor(gx / w), fx = gx - kl * w, fy = y - br * h;
  const d = Math.min(fx, w - fx, fy, h - fy);
  return { d: ss(0, celah, d), id: acakTitik(kl, br, 3) };
};

const RESEP = {
  // Jalan: 8 m x 16 m. ekstra = cekungan tempat air menggenang
  jalan() {
    const L = 8, P = 16;
    return rakit(512, 1024, 26, (u, v) => {
      const x = (u - 0.5) * L, y = v * P;
      const besar = fbm(u, v * 2, 3, 3, 1), butir = acakTitik(Math.floor(u * 512), Math.floor(v * 1024), 5), halus = fbm(u, v * 2, 48, 2, 2);
      const goyang = (fbm(u, v * 2, 10, 2, 6) - 0.5) * 0.09;
      const rk = retak(u + goyang, v * 2 + goyang, 5, 4) * ss(0.42, 0.62, fbm(u, v * 2, 4, 2, 8)) + (1 - ss(0.42, 0.62, fbm(u, v * 2, 4, 2, 8))) * 0.5;
      const celah = 1 - ss(0.008, 0.032, rk);
      const roda = Math.exp(-(((Math.abs(Math.abs(x) - 2) - 0.75) / 0.28) ** 2));
      // tambalan aspal
      const tb = (y > 9.2 && y < 11.6 && x > 0.7 && x < 2.6) ? 1 : 0;
      const tepiTb = tb && (y < 9.26 || y > 11.54 || x < 0.76 || x > 2.54) ? 1 : 0;
      let g = 40 + besar * 16 + (butir - 0.5) * 22 * (0.4 + halus) - roda * 7 - tb * 9;
      let t = halus * 0.05 + butir * 0.05 - celah * 0.35 - roda * 0.03 + tb * 0.05 - tepiTb * 0.1, ks = 0.86 - roda * 0.12 + tb * 0.05;
      g -= celah * 26 + tepiTb * 16;
      let r = g, gg = g + 1, b = g + 5;
      // cat garis: aus dan retak
      const aus = fbm(u, v * 2, 30, 3, 11);
      const garis = Math.max(Math.abs(Math.abs(x) - 3.72) < 0.07 ? 1 : 0, Math.abs(x) < 0.075 && mod(y, 8) < 4.2 ? 1 : 0);
      const cat = garis * ss(0.2, 0.33, aus) * (1 - celah);
      r += (232 - r) * cat; gg += (232 - gg) * cat; b += (226 - b) * cat;
      t += cat * 0.07; ks += (0.42 - ks) * cat;   // cat lebih licin dan mengilap
      return [r, gg, b, t, ks, 0, jepit(1 - besar * 1.25 + roda * 0.22 - Math.abs(x) * 0.012)];
    }, false);
  },
  bata: () => fasad('bata'), beton: () => fasad('beton'), ubin: () => fasad('ubin'), kaca: () => fasad('kaca'),
  // Genteng kawara: 2 m x 2 m
  genteng: () => rakit(512, 512, 14, (u, v) => {
    const n = 7, br = Math.floor(v * n), fy = v * n - br, fx = mod(u * n, 1), id = acakTitik(Math.floor(u * n), br, 2);
    const t = Math.cos((fx - 0.3) * Math.PI * 2) * 0.32 + fy * -0.5 + (fy < 0.08 ? -0.4 : 0);
    const g = 74 + id * 26 + (t + 0.4) * 34 + (fbm(u, v, 16, 2) - 0.5) * 20;
    return [g * 0.88, g * 0.94, g * 1.06, t, 0.42 + id * 0.2, 0.12];
  }),
  jerami: () => rakit(256, 256, 5, (u, v) => {
    const s = fbm(u * 6, v, 24, 3), l = derau(u * 90, v * 7, 90) ;
    const g = 0.55 + s * 0.35 + l * 0.35;
    return [150 * g, 122 * g, 78 * g, l * 0.6 + s * 0.4, 0.95, 0];
  }),
  // Papan kayu: 2 m
  kayu: () => rakit(512, 512, 10, (u, v) => {
    const n = 9, k = Math.floor(u * n), f = u * n - k, id = acakTitik(k, 1, 7), srt = derau(u * 64, v * 5 + id * 8, 64, 3), cl = ss(0, 0.07, Math.min(f, 1 - f));
    const g = (0.62 + id * 0.3 + srt * 0.28) * (0.35 + 0.65 * cl);
    return [122 * g, 82 * g, 56 * g, cl * 0.8 + srt * 0.25, 0.72, 0];
  }),
  plester: () => rakit(256, 256, 5, (u, v) => {
    const a = fbm(u, v, 5, 4), noda = ss(0.55, 0.8, fbm(u * 3, v, 6, 3, 4)) * 0.18, g = 232 - a * 26 - noda * 90;
    return [g, g * 0.975, g * 0.92, fbm(u, v, 40, 2, 2) * 0.4, 0.88, 0];
  }),
  batu: () => rakit(512, 512, 16, (u, v) => {
    const r = retak(u, v, 6, 2), c = ss(0.02, 0.12, r), n = fbm(u, v, 12, 3), g = (100 + n * 70) * (0.58 + 0.42 * c);
    return [g, g * 0.99, g * 0.95, c * 0.8 + n * 0.3, 0.9, 0];
  }),
  trotoar: () => rakit(256, 256, 6, (u, v) => {
    const p = bataPola(u * 2, v * 2, 0.5, 0.25, 0.018), n = fbm(u, v, 24, 2), g = (128 + p.id * 34 + n * 24) * (0.55 + 0.45 * p.d);
    return [g, g * 0.97, g * 0.94, p.d * 0.7 + n * 0.15, 0.8, 0];
  }),
  rumput: () => rakit(512, 512, 12, (u, v) => {
    const a = fbm(u, v, 8, 3), b = derau(u * 90, v * 90, 90, 4), g = 0.62 + a * 0.4 + b * 0.32;
    return [150 * g, 172 * g, 118 * g, b * 0.8, 0.95, 0];
  }),
  daun: () => rakit(256, 256, 7, (u, v) => {
    const r = retak(u, v, 30, 5), k = ss(0.0, 0.4, r), a = fbm(u, v, 6, 4, 2), g = 0.52 + k * 0.22 + a * 0.55;
    return [205 * g, 215 * g, 195 * g, k * 0.55 + a * 0.5, 0.85, 0];
  }),
  // butiran halus untuk kilap aspal dari dekat
  butir: () => rakit(256, 256, 2.6, (u, v) => { const r = retak(u, v, 34, 3), g = 128; return [g, g, g, ss(0, 0.5, r) + acakTitik(u * 256 | 0, v * 256 | 0) * 0.25, 0.8, 0]; }),
};

// Satu petak dinding: lebar 3,2 m x tinggi 3,4 m dengan jendela.
// Logam (biru ORM) = tanda kaca jendela.
function fasad(gaya) {
  const J = { bata: [0.6, 2.6, 0.95, 2.6], beton: [0.45, 2.75, 1.0, 2.55], ubin: [0.35, 2.85, 0.75, 2.75], kaca: [0.06, 3.14, 0.3, 3.2] }[gaya];
  return rakit(512, 512, 9, (u, v) => {
    const x = u * 3.2, y = v * 3.4, n = fbm(u, v, 24, 3), nb = fbm(u, v, 4, 3, 5);
    let w, t, ks, m = 0;
    if (gaya === 'bata') {
      const p = bataPola(x, y, 0.2286, 0.085, 0.011), id = p.id, g = 0.72 + id * 0.42 + n * 0.2;
      w = [168 * g, 86 * g, 66 * g].map((c) => c * p.d + 150 * (0.8 + n * 0.3) * (1 - p.d)); t = p.d * 0.5 + n * 0.12; ks = 0.88 - p.d * 0.08;
    } else if (gaya === 'beton') {
      const s = Math.min(ss(0, 0.025, Math.min(x, 3.2 - x)), ss(0, 0.025, Math.min(y, 3.4 - y))), g = (170 + nb * 46 + n * 14 - ss(0.5, 0.85, fbm(u * 5, v, 10, 2, 8)) * 34) * (0.55 + 0.45 * s);
      w = [g, g * 0.985, g * 0.96]; t = s * 0.5 + n * 0.1; ks = 0.82;
    } else if (gaya === 'ubin') {
      const p = bataPola(x, y, 0.1, 0.05, 0.007), g = (198 + p.id * 34) * (0.62 + 0.38 * p.d); w = [g, g * 0.97, g * 0.9]; t = p.d * 0.45; ks = 0.32 + (1 - p.d) * 0.4;
    } else { const g = 72 + n * 14; w = [g, g * 1.04, g * 1.12]; t = 0.5; ks = 0.3; }
    const dx = Math.min(x - J[0], J[1] - x), dy = Math.min(y - J[2], J[3] - y), d = Math.min(dx, dy);
    if (d > -0.07) { w = gaya === 'kaca' ? [44, 48, 56] : [70, 72, 80]; t = 0.75; ks = 0.35; }           // kusen
    if (d > 0) {
      const tg = Math.abs(x - (J[0] + J[1]) / 2) < 0.025 || (gaya !== 'kaca' && Math.abs(y - J[3] + 0.5) < 0.02);
      if (tg) t = 0.6; else { w = [46, 60, 78]; t = 0; ks = 0.06; m = 1; }
    }
    // ambang jendela dan garis lantai
    if (gaya !== 'kaca' && y > J[2] - 0.16 && y < J[2] - 0.07 && x > J[0] - 0.12 && x < J[1] + 0.12) { w = [182, 180, 174]; t = 0.95; ks = 0.7; }
    return [...w, t, ks, m];
  });
}

// Gambar daun (4 petak): 0 daun lebar, 1 bunga sakura, 2 ranting cemara, 3 daun kecil
export function lukisDaun() {
  if (simpanan.daunKartu) return simpanan.daunKartu;
  const S = 256, c = document.createElement('canvas'); c.width = S * 4; c.height = S; const x = c.getContext('2d', { willReadFrequently: true });
  let b = 5; const r = () => { b = (b * 1664525 + 1013904223) >>> 0; return b / 4294967296; };
  const abu = (t) => { const g = Math.round(150 + t * 105); return `rgb(${g},${g},${g})`; };
  const helai = (px, py, p, l, a, t) => { x.save(); x.translate(px, py); x.rotate(a); x.fillStyle = abu(t); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(p * 0.45, -l, p, 0); x.quadraticCurveTo(p * 0.45, l, 0, 0); x.fill(); x.strokeStyle = abu(t - 0.35); x.lineWidth = 1.4; x.beginPath(); x.moveTo(0, 0); x.lineTo(p * 0.9, 0); x.stroke(); x.restore(); };
  for (let i = 0; i < 74; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 82, t = i / 74; helai(S / 2 + Math.cos(a) * d, S / 2 + Math.sin(a) * d, 32 + r() * 14, 11 + r() * 5, a + (r() - 0.5) * 1.7, t * 0.75 + r() * 0.25); }
  for (let i = 0; i < 46; i++) {                          // bunga lima kelopak
    const a = r() * 6.28, d = Math.sqrt(r()) * 92, px = S * 1.5 + Math.cos(a) * d, py = S / 2 + Math.sin(a) * d, u = 9 + r() * 5, o = r() * 6; x.fillStyle = abu(0.25 + (i / 46) * 0.75);
    for (let k = 0; k < 5; k++) { x.beginPath(); x.ellipse(px + Math.cos(o + k * 1.2566) * u * 0.72, py + Math.sin(o + k * 1.2566) * u * 0.72, u * 0.72, u * 0.5, o + k * 1.2566, 0, 7); x.fill(); }
    x.fillStyle = abu(-0.3); x.beginPath(); x.arc(px, py, u * 0.22, 0, 7); x.fill();
  }
  for (let c2 = 0; c2 < 7; c2++) {                         // ranting jarum menggantung ke bawah
    const a0 = (c2 - 3) * 0.27, bx = S * 2.5, by = 14; let px = bx, py = by;
    for (let i = 0; i < 24; i++) { px += Math.sin(a0) * 8.6; py += Math.cos(a0 * 0.8) * 8.8; const p = 30 * (1 - i / 30); for (const s of [-1, 1]) { x.strokeStyle = abu(0.1 + (i / 24) * 0.8 + r() * 0.1); x.lineWidth = 4.6; x.lineCap = 'round'; x.beginPath(); x.moveTo(px, py); x.lineTo(px + s * p * 0.62 + Math.sin(a0) * p * 0.4, py + p * 0.62); x.stroke(); } }
  }
  for (let i = 0; i < 120; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 96; helai(S * 3.5 + Math.cos(a) * d, S / 2 + Math.sin(a) * d, 20 + r() * 8, 8 + r() * 3, a + (r() - 0.5) * 2, (i / 120) * 0.75 + r() * 0.25); }
  const d = new Uint8Array(x.getImageData(0, 0, S * 4, S).data.buffer.slice(0)); for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 40) d[i] = d[i + 1] = d[i + 2] = 205;
  const t = new THREE.DataTexture(d, S * 4, S); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return (simpanan.daunKartu = t);
}

const simpanan = {};
export const tekstur = (nama) => (simpanan[nama] ||= RESEP[nama]());

// Papan nama Jepang: 8 kolom x 4 baris
export function lukisPapan(tegak) {
  const n = `papan${tegak}`;
  if (simpanan[n]) return simpanan[n];
  const T = ['ラーメン', '居酒屋', 'カラオケ', '喫茶店', '薬局', '電脳街', '寿司', 'ホテル', '焼肉', '空滑', '古本屋', 'ゲーム', '銭湯', 'うどん', '写真館', '東京',
    '酒場', '未来', '歯科', 'たこ焼', '花屋', '占い', '麻雀', '営業中', '夜市', '電気', '天ぷら', '珈琲', '祭', '駅前', '洋食', '北斎'];
  const W = [['#ff2f6d', '#fff'], ['#12e6ff', '#04122b'], ['#ffd21f', '#30104a'], ['#7a3cff', '#fff'], ['#fff6e6', '#d81f45'], ['#101430', '#ff4fd8'], ['#0b1b2e', '#3dffb0'], ['#ff7a1a', '#fff']];
  const c = document.createElement('canvas'), cw = tegak ? 128 : 256, ch = tegak ? 512 : 96;
  c.width = cw * 8; c.height = ch * 4;
  const x = c.getContext('2d');
  x.textAlign = 'center'; x.textBaseline = 'middle';
  T.forEach((t, i) => {
    const px = (i % 8) * cw, py = Math.floor(i / 8) * ch, [dasar, tulis] = W[(i * 5 + Math.floor(i / 8)) % 8];
    x.fillStyle = dasar; x.fillRect(px, py, cw, ch);
    x.strokeStyle = tulis; x.lineWidth = 6; x.strokeRect(px + 9, py + 9, cw - 18, ch - 18);
    x.fillStyle = tulis;
    const h = [...t], uk = tegak ? Math.min(96, (ch - 50) / h.length) : Math.min(70, (cw - 40) / h.length);
    x.font = `900 ${uk}px "Yu Gothic", "Meiryo", "MS Gothic", "Hiragino Sans", "Noto Sans JP", sans-serif`;
    h.forEach((k, j) => {
      if (tegak) {
        x.save(); x.translate(px + cw / 2, py + ch / 2 + (j - (h.length - 1) / 2) * uk * 1.06);
        if (k === 'ー') x.rotate(Math.PI / 2);
        x.fillText(k, 0, 0); x.restore();
      } else x.fillText(k, px + cw / 2 + (j - (h.length - 1) / 2) * uk * 1.04, py + ch / 2 + 3);
    });
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return (simpanan[n] = t);
}
