// ============================================================
// Menyusun isi tiap map di sepanjang jalan
// ============================================================
import * as THREE from 'three';
import { Penabur } from './penabur.js';
import { buatBahan } from './bentuk.js';
import { derau } from './tekstur.js';

const ss = THREE.MathUtils.smoothstep, campur = THREE.MathUtils.lerp;

// ---------- Bentuk tanah: lereng yang ikut turun bersama jalan ----------
function buatMedan(tema, jalan) {
  const B = jalan.bingkai, L = 2, N = Math.floor((B.length - 1) / L);
  const px = new Float32Array(N), py = new Float32Array(N), pz = new Float32Array(N), sx = new Float32Array(N), sz = new Float32Array(N);
  for (let i = 0; i < N; i++) { const p = B[i * L]; px[i] = p.pos.x; py[i] = p.pos.y; pz[i] = p.pos.z; sx[i] = p.samping.x; sz[i] = p.samping.z; }
  // titik jalan terdekat: cari kasar dulu, lalu dihaluskan. e = sisi (+ kanan, - kiri)
  function dekat(x, z) {
    let bi = 0, bd = 1e12;
    for (let i = 0; i < N; i += 10) { const d = (px[i] - x) ** 2 + (pz[i] - z) ** 2; if (d < bd) { bd = d; bi = i; } }
    for (let i = Math.max(0, bi - 10), n = Math.min(N - 1, bi + 10); i <= n; i++) { const d = (px[i] - x) ** 2 + (pz[i] - z) ** 2; if (d < bd) { bd = d; bi = i; } }
    const e = (x - px[bi]) * sx[bi] + (z - pz[bi]) * sz[bi];
    return { d: Math.sqrt(bd), e, y: py[bi], s: bi * L + jalan.awal, u: (bi * L + jalan.awal) / jalan.panjang };
  }
  const nn = (x, z, f, o = 3) => { let n = 0, a = 0.5; for (let i = 0; i < o; i++) { n += a * derau(x * f + 500, z * f + 500, 4096, i); a *= 0.5; f *= 2.1; } return n / (1 - 0.5 ** o); };
  function tinggi(x, z, q = dekat(x, z)) {
    const j = q.d, t = ss(j, 11, 32), kanan = ss(q.e, -14, 14), m = j - 11;
    let ki = 0, ka = 0;
    if (tema.id === 'pagi') {           // kiri: lereng naik, kanan: jurang landai ke lembah
      ki = Math.min(70, m * 0.36) * (0.6 + nn(x, z, 0.008) * 0.8); ka = -Math.min(62, m * 0.3) + nn(x, z, 0.012) * 12 * ss(j, 30, 120) + ss(j, 260, 420) * 60 * nn(x, z, 0.005);
    } else if (tema.id === 'siang') {   // sawah bertingkat turun ke kanan, bukit di kejauhan
      ki = Math.min(16, m * 0.07) + nn(x, z, 0.02) * 1.2 + ss(j, 190, 400) * (30 + nn(x, z, 0.006) * 90); ka = -Math.min(20, m * 0.1) + nn(x, z, 0.02) * 1.1 + ss(j, 250, 430) * (24 + nn(x, z, 0.006) * 80);
    } else if (tema.id === 'senja') {   // kota berada di dataran yang lebih rendah
      ki = Math.min(5, m * 0.16) - ss(j, 45, 130) * 22; ka = -Math.min(26, m * 0.24);
    } else { ki = ka = nn(x, z, 0.02) * 0.6; }
    return q.y - 0.75 + (ki * (1 - kanan) + ka * kanan) * t;
  }
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let i = 0; i < N; i++) { x0 = Math.min(x0, px[i]); x1 = Math.max(x1, px[i]); z0 = Math.min(z0, pz[i]); z1 = Math.max(z1, pz[i]); }
  return { dekat, tinggi, derau: (x, z) => nn(x, z, 1), kotak: [x0, x1, z0, z1] };
}

export function susunPeta(tema, jalan, grup) {
  let benih = 7919 + tema.id.length * 131 + tema.id.charCodeAt(0) * 17;
  const acak = () => { benih = (benih * 1664525 + 1013904223) >>> 0; return benih / 4294967296; };
  const antara = (a, b) => a + (b - a) * acak(), pilih = (a) => a[Math.floor(acak() * a.length)], bulat = (a, b) => Math.floor(antara(a, b + 1));
  const medan = buatMedan(tema, jalan), B = buatBahan(tema), T = new Penabur(), lampu = [], latar = [];
  const tepi = jalan.setengahLebar;
  const acakS = () => antara(jalan.awal + 2, jalan.akhir - 4);
  const diSimpang = (s, r) => tema.lintas.blok && jalan.simpang.some((p) => Math.abs(p - s) < r);

  const J = {
    rumahKayu: { bentuk: 'rumahDesa', bahan: { dinding: B.dindingKayu, atap: B.genteng, rinci: B.rinci, nyala: B.nyala }, bayang: true, jauh: 420 },
    rumahPutih: { bentuk: 'rumahDesa', bahan: { dinding: B.dindingPlester, atap: B.genteng, rinci: B.rinci, nyala: B.nyala }, bayang: true, jauh: 420 },
    jerami: { bentuk: 'rumahJerami', bahan: { dinding: B.dindingKayu, atap: B.jerami, rinci: B.rinci, nyala: B.nyala }, bayang: true, jauh: 420 },
    toko: { bentuk: 'rumahToko', bahan: { dinding: B.dindingKayu, atap: B.genteng, rinci: B.rinci, nyala: B.nyala }, bayang: true, jauh: 420 },
    sugi: { bentuk: 'sugi', bahan: { daun: B.daun, kartu: B.kartu, batang: B.batang }, bayang: true, jauh: 520 },
    sakura: { bentuk: 'sakura', bahan: { daun: B.daunBunga, kartu: B.bunga, batang: B.batang }, bayang: true, jauh: 420 },
    rindang: { bentuk: 'rindang', bahan: { daun: B.daun, kartu: B.kartu, batang: B.batang }, bayang: true, jauh: 460 },
    teh: { bentuk: 'teh', bahan: { daun: B.daun, kartu: B.kartu }, bayang: true, jauh: 190 },
    semak: { bentuk: 'semak', bahan: { daun: B.daun, kartu: B.kartu }, bayang: true, jauh: 170 },
    rumput: { bentuk: 'rumpun', bahan: { rumput: B.rumput }, jauh: 62, cermin: false },
    padi: { bentuk: 'rumpun', bahan: { rumput: B.rumput }, jauh: 120, cermin: false },
    torii: { bentuk: 'torii', bahan: { cat: B.cat }, bayang: true, jauh: 420 },
    lentera: { bentuk: 'lentera', bahan: { rinci: B.rinci, nyala: B.nyala }, bayang: true, jauh: 160 },
    listrik: { bentuk: 'tiangListrik', bahan: { rinci: B.rinci }, bayang: true, jauh: 330 },
    pagar: { bentuk: 'pagarTiang', bahan: { rinci: B.rinci }, bayang: true, jauh: 110 },
    mesin: { bentuk: 'mesin', bahan: { cat: B.cat, rinci: B.rinci, nyala: B.nyala }, bayang: true, jauh: 200 },
    lampu: { bentuk: 'lampu', bahan: { rinci: B.rinci, nyala: B.nyala }, bayang: true, jauh: 420 },
    ac: { bentuk: 'ac', bahan: { rinci: B.rinci }, jauh: 130 },
    tangki: { bentuk: 'tangki', bahan: { rinci: B.rinci }, jauh: 300 },
    lampion: { bentuk: 'lampion', bahan: { nyala: B.lampion, rinci: B.rinci }, jauh: 210 },
    sawah: { bentuk: 'petakSawah', bahan: { air: B.air, rinci: B.rinci }, jauh: 420 },
    bunga: { bentuk: 'bungaMatahari', bahan: { rinci: B.rinci }, bayang: true, jauh: 120 },
    gapura: { bentuk: 'gapura', bahan: { rinci: B.rinci }, bayang: true, jauh: 420 },
    panahKanan: { bentuk: 'panah', bahan: { rinci: B.rinci, papan: B.panahKanan }, bayang: true, jauh: 260 },
    panahKiri: { bentuk: 'panah', bahan: { rinci: B.rinci, papan: B.panahKiri }, bayang: true, jauh: 260 },
    zebra: { bentuk: 'kubus', bahan: { batu: B.zebra }, jauh: 170, cermin: false },
    lalin: { bentuk: 'lalin', bahan: { rinci: B.rinci, nyala: B.nyala }, jauh: 300 },
    batu: { bentuk: 'kubus', bahan: { batu: B.batu }, bayang: true, jauh: 300 },
    lis: { bentuk: 'kubus', bahan: { batu: B.lis }, bayang: true, jauh: 240 },
    neon: { bentuk: 'kubus', bahan: { neon: B.neon }, jauh: 420 },
    papanTegak: { bentuk: 'papanTegak', bahan: { papan: B.papanTegak }, jauh: 460 },
    papanDatar: { bentuk: 'papanDatar', bahan: { papan: B.papanDatar }, jauh: 420 },
    bata: { bentuk: 'gedung', bahan: { fasad: B.bata }, bayang: true, jauh: 620 }, beton: { bentuk: 'gedung', bahan: { fasad: B.beton }, bayang: true, jauh: 620 },
    ubin: { bentuk: 'gedung', bahan: { fasad: B.ubin }, bayang: true, jauh: 620 }, kaca: { bentuk: 'gedung', bahan: { fasad: B.kaca }, bayang: true, jauh: 620 },
  };
  const taruh = (n, ...a) => T.tambah(n, J[n], ...a);

  // ---------- Pembantu penempatan ----------
  const GAYA = ['bata', 'beton', 'ubin', 'kaca'];
  const isi = new Map(), KOTAK = 40;
  const kunci = (x, z) => `${Math.floor(x / KOTAK)},${Math.floor(z / KOTAK)}`;
  function muat(x, z, r) {                              // apakah tempat ini masih kosong?
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of isi.get(kunci(x + i * KOTAK, z + j * KOTAK)) || []) if (Math.hypot(o[0] - x, o[1] - z) < o[2] + r) return false;
    return true;
  }
  const catat = (x, z, r) => { const k = kunci(x, z); if (!isi.has(k)) isi.set(k, []); isi.get(k).push([x, z, r]); };
  // titik di samping jalan: sisi -1 kiri, +1 kanan
  function diTepi(s, sisi, d) {
    const f = jalan.diJarak(s), x = f.pos.x + f.samping.x * sisi * d, z = f.pos.z + f.samping.z * sisi * d;
    return { x, z, y: f.pos.y, ry: Math.atan2(-f.samping.x * sisi, -f.samping.z * sisi), f, sisi };   // ry: menghadap jalan
  }
  function sebar(n, a, b, r, fn, coba = 5) {
    for (let i = 0; i < n; i++) for (let c = 0; c < coba; c++) {
      const t = diTepi(acakS(), acak() < 0.5 ? -1 : 1, a + (b - a) * acak() ** 1.4), q = medan.dekat(t.x, t.z);
      if (q.d < a * 0.97 || (r > 0 && !muat(t.x, t.z, r))) continue;
      if (r > 0) catat(t.x, t.z, r * 0.8);
      fn(t.x, medan.tinggi(t.x, t.z, q), t.z, q, t); break;
    }
  }
  const tiap = (jarak, fn, geser = 0) => { let i = 0; for (let s = jalan.awal + 3 + geser; s < jalan.akhir - 3; s += jarak) fn(s, i++, s / jalan.panjang); };
  // dudukkan rumah di lereng: lantai rata, pondasi batu di sisi yang rendah
  function duduk(jenis, x, z, ry, w = 5, d = 4) {
    let lo = 1e9, hi = -1e9; const c = Math.cos(ry), n = Math.sin(ry);
    for (const [i, j] of [[w, d], [-w, d], [w, -d], [-w, -d], [0, 0]]) { const h = medan.tinggi(x + c * i + n * j, z - n * i + c * j); lo = Math.min(lo, h); hi = Math.max(hi, h); }
    if (hi - lo > 5) return false;
    taruh(jenis, x, hi - 0.05, z, ry);
    if (hi - lo > 0.2) taruh('batu', x, lo - 0.6, z, ry, w * 2 + 1, hi - lo + 0.6, d * 2 + 0.8);
    return true;
  }

  function kabelListrik(sisi, jarak, d = tepi + 1.5, boleh = () => true) {
    const titik = [], tiang = [];
    tiap(jarak, (s, i, u) => {
      if (!boleh(u)) { tiang.push(null); return; }
      const t = diTepi(s, sisi, d); taruh('listrik', t.x, t.y - 0.2, t.z, t.ry);
      tiang.push(t);
    }, 6);
    const v = (t, x, y) => new THREE.Vector3(t.x + Math.cos(t.ry) * 0 + Math.sin(t.ry + Math.PI / 2) * x, t.y - 0.2 + y, t.z + Math.cos(t.ry + Math.PI / 2) * x);
    tiang.forEach((a, i) => {
      const b = tiang[i + 1]; if (!a || !b) return;
      for (const [x, y] of [[-0.95, 8.96], [0, 8.96], [0.95, 8.96], [-0.7, 8.0], [0.6, 7.95]]) {
        const p = v(a, x, y), q = v(b, x, y); let l = p.clone();
        for (let k = 1; k <= 8; k++) { const h = k / 8, c = p.clone().lerp(q, h); c.y -= Math.sin(h * Math.PI) * 0.75; titik.push(l.x, l.y, l.z, c.x, c.y, c.z); l = c; }
      }
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(titik, 3));
    const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x23252c })); m.frustumCulled = false; grup.add(m);
  }
  function lampuJalan(jarak, warna, boleh = () => true) {
    tiap(jarak, (s, i, u) => {
      if (!boleh(u)) return;
      const t = diTepi(s, i % 2 ? 1 : -1, tepi + 0.75); taruh('lampu', t.x, t.y, t.z, t.ry);
      lampu.push({ x: t.x + Math.sin(t.ry) * 1.75, y: t.y + 6.2, z: t.z + Math.cos(t.ry) * 1.75, warna: pilih(warna) });
    }, 12);
  }
  const rumputTepi = (n, w, a = tepi + 0.45, b = tepi + 5.2) => {
    for (let i = 0; i < n; i++) {
      const t = diTepi(acakS(), acak() < 0.5 ? -1 : 1, antara(a, b));
      taruh('rumput', t.x, t.y + 0.02, t.z, antara(0, 6), antara(0.7, 1.7), antara(0.5, 1.25), undefined, pilih(w));
    }
  };
  function rumah(n, a, b, jenis) {
    sebar(n, a, b, 7.5, (x, y, z, q, t) => { duduk(pilih(jenis), x, z, t.ry + pilih([0, 0, Math.PI / 2]) + antara(-0.12, 0.12)); });
  }
  // papan panah di sisi luar tikungan tajam, menghadap pengendara yang datang
  for (const t of jalan.tajam) for (let s = t.dari - 6; s < t.sampai + 8; s += 6.5) {
    const p = diTepi(s, -t.arah, tepi + 1.15); taruh(t.arah > 0 ? 'panahKanan' : 'panahKiri', p.x, p.y, p.z, Math.atan2(-p.f.maju.x, -p.f.maju.z) + t.arah * 0.35);
  }
  // panorama: isi lembah atau kejauhan dengan gedung, tanpa menempel ke jalan
  function panoramaKota(langkah, jauh, padat, lantai) {
    const [x0, x1, z0, z1] = medan.kotak;
    for (let gx = x0 - jauh; gx <= x1 + jauh; gx += langkah) for (let gz = z0 - jauh; gz <= z1 + jauh; gz += langkah) {
      const x = gx + antara(-5, 5), z = gz + antara(-5, 5), q = medan.dekat(x, z);
      if (q.d > jauh || acak() > padat(q)) continue;
      const nx = bulat(3, 6), nz = bulat(3, 6); if (!muat(x, z, Math.max(nx, nz) * 1.45)) continue;
      catat(x, z, Math.max(nx, nz) * 1.5);
      gedung(x, medan.tinggi(x, z, q) + 0.7, z, pilih([0.2, 0.2 + Math.PI / 2]), nx, Math.max(3, Math.round(lantai(q) * antara(0.55, 1.5))), nz, pilih(GAYA));
    }
  }

  function gedung(x, yJalan, z, ry, nx, ny, nz, gaya) { taruh(gaya, x, yJalan - 3.5, z, ry, nx * 3.2, (ny + 1) * 3.4, nz * 3.2); }
  const NEON = [0xff2f8f, 0x18d8ff, 0xffb02e, 0x8a4bff, 0x39ffb0, 0xff4a3a];
  // deretan gedung yang menempel di trotoar, lengkap dengan papan nama
  function deretKota({ padat, lantai, papan, cyber }) {
    for (const sisi of [-1, 1]) {
      let s = jalan.awal + 4;
      while (s < jalan.akhir - 10) {
        const u = s / jalan.panjang, p = padat(u), nx = bulat(3, 5), nz = bulat(3, 5), w = nx * 3.2, dl = nz * 3.2;
        s += w / 2 + 0.4;
        if (diSimpang(s, w / 2 + 6)) { s += 4; continue; }
        if (acak() < p) {
          const t = diTepi(s, sisi, tepi + 5.7 + dl / 2), q = medan.dekat(t.x, t.z), ny = Math.max(2, Math.round(lantai(u) * antara(0.65, 1.3)));
          if (q.d > tepi + 5 + dl / 2 - 1.2 && muat(t.x, t.z, w * 0.42)) {
            catat(t.x, t.z, Math.max(w, dl) * 0.46);
            const g = pilih(cyber ? ['bata', 'beton', 'ubin', 'kaca', 'beton'] : ['bata', 'bata', 'ubin', 'beton', 'kaca']);
            gedung(t.x, t.y, t.z, t.ry, nx, ny, nz, g);
            const H = ny * 3.4 - 0.1 + t.y, hx = Math.sin(t.ry), hz = Math.cos(t.ry), sx = Math.cos(t.ry), sz = -Math.sin(t.ry);
            const lereng = (sx * t.f.maju.x + sz * t.f.maju.z) * t.f.maju.y;      // jalan menurun: benda di trotoar ikut turun
            const muka = (a, maju, y) => [t.x + sx * a + hx * (dl / 2 + maju), t.y + y, t.z + sz * a + hz * (dl / 2 + maju)];
            // lis di atap, lis di atas toko, dan pipa supaya dinding tidak polos
            const pas = (a, maju, y) => muka(a, maju, y);
            { const [a, b, c] = pas(0, -dl / 2, ny * 3.4 - 0.12); taruh('lis', a, b, c, t.ry, w + 0.5, 0.32, dl + 0.5); }
            { const [a, b, c] = pas(0, 0.09, 3.02); taruh('lis', a, b, c, t.ry, w + 0.12, 0.16, 0.3); }
            for (const a0 of [-1, 1]) if (acak() < 0.6) { const [a, b, c] = pas(a0 * (w / 2 - 0.16), 0.08, 0); taruh('lis', a, b, c, t.ry, 0.13, ny * 3.4, 0.13, 0x9a9a9e); }
            if (g !== 'kaca') for (let l = 2; l < Math.min(ny, 6); l++) if (acak() < 0.4) { const k = bulat(0, nx - 1), [a, b, c] = pas((k - (nx - 1) / 2) * 3.2, 0.42, l * 3.4 + 0.12); taruh('lis', a, b, c, t.ry, 2.7, 0.12, 0.9); const [a2, b2, c2] = pas((k - (nx - 1) / 2) * 3.2, 0.84, l * 3.4 + 0.2); taruh('lis', a2, b2, c2, t.ry, 2.7, 0.85, 0.06, 0xd6d2ca); }   // balkon
            // papan nama
            const n = Math.round(papan * antara(0.6, 1.5) * (0.4 + p * 0.6));
            for (let i = 0; i < n; i++) {
              const l = antara(0.75, 1.25), h = l * 4, y = antara(3.6 + h / 2, Math.max(4 + h / 2, Math.min(ny * 3.4 - h / 2, 17)));
              const [a, b, c] = muka((i % 2 ? 1 : -1) * (w / 2 - 0.35 - (i >> 1) * 1.7), l / 2 + 0.1, y); taruh('papanTegak', a, b, c, t.ry, 1, h, l);
            }
            { const h = antara(0.85, 1.15), [a, b, c] = muka(antara(-0.5, 0.5), 0.14, 3.55); if (acak() < 0.85) taruh('papanDatar', a, b, c, t.ry, Math.min(w * 0.85, h * 2.67 * pilih([1, 1.3])), h, 1); }
            // lampion merah di depan toko
            if (acak() < (cyber ? 0.6 : 0.4)) for (let a = -w / 2 + 0.8; a < w / 2 - 0.4; a += 0.95) { const [x, y, z] = muka(a, 0.55, 2.75); taruh('lampion', x, y, z, 0); }
            for (let i = 0, k = cyber ? 7 : 3; i < k; i++) { const [x, y, z] = muka((bulat(0, nx - 1) - (nx - 1) / 2) * 3.2 + 0.9, 0.18, bulat(1, Math.max(1, ny - 1)) * 3.4 + 0.55); taruh('ac', x, y, z, t.ry); }
            if (acak() < 0.6) { const [x, , z] = muka(antara(-w / 3, w / 3), -dl * 0.6, 0); taruh('tangki', x, H - 0.05, z, 0, antara(0.7, 1.1)); }
            if (acak() < (cyber ? 0.5 : 0.3)) { const n2 = bulat(1, 3); for (let i = 0; i < n2; i++) { const a = (i - 1) * 1.15 + w * 0.2, [x, , z] = muka(a, 0.5, 0); taruh('mesin', x, t.y + a * lereng - 0.02, z, t.ry, 1, 1, 1, pilih([0xe8382f, 0x2f6fe8, 0xf4f4f4])); } }
            if (cyber && acak() < 0.55) {      // garis neon di tepi gedung
              const c = pilih(NEON), hh = ny * 3.4; for (const a of [-1, 1]) { const [x, y, z] = muka(a * w / 2, 0.02, hh / 2); taruh('neon', x, y, z, t.ry, 0.12, hh, 0.12, c); }
              const [x, y, z] = muka(0, 0.02, hh); taruh('neon', x, y, z, t.ry, w, 0.12, 0.12, c);
            }
          }
        }
        s += w / 2;
      }
    }
  }
  // gedung di belakang deretan depan sampai kejauhan
  function isiKota(langkah, jauh, padat, lantai, cyber) {
    const [x0, x1, z0, z1] = medan.kotak;
    for (let gx = x0 - jauh; gx <= x1 + jauh; gx += langkah) for (let gz = z0 - jauh; gz <= z1 + jauh; gz += langkah) {
      const x = gx + antara(-4, 4), z = gz + antara(-4, 4), q = medan.dekat(x, z), p = padat(q.u, q.d); if (q.d < 31 || q.d > jauh || acak() > p) continue;
      if (q.d < 95 && diSimpang(q.s, 14)) continue;
      const nx = bulat(3, 6), nz = bulat(3, 6), ny = Math.max(2, Math.round(lantai(q.u, q.d) * antara(0.55, 1.5)));
      if (!muat(x, z, Math.max(nx, nz) * 1.45)) continue;
      catat(x, z, Math.max(nx, nz) * 1.5);
      const ry = pilih([0, Math.PI / 2]) + 0.15, g = pilih(GAYA); gedung(x, medan.tinggi(x, z, q) + 0.7, z, ry, nx, ny, nz, g);
      if (cyber && acak() < 0.34) {
        const c = pilih(NEON), H = ny * 3.4 + q.y, k = nx * 1.6;
        for (const a of [-1, 1]) taruh('neon', x + Math.cos(ry) * k * a + Math.sin(ry) * nz * 1.6, q.y + ny * 1.7, z - Math.sin(ry) * k * a + Math.cos(ry) * nz * 1.6, ry, 0.35, ny * 3.4, 0.35, c);
        if (acak() < 0.6) { const l = antara(4, 7); const pj = jalan.diJarak(q.s).pos, hx = Math.atan2(pj.x - x, pj.z - z); taruh('papanTegak', x + Math.sin(hx) * (nx * 1.7 + 0.5), H - l * 2.2, z + Math.cos(hx) * (nx * 1.7 + 0.5), hx + Math.PI / 2, 1, l * 4, l); }
      }
    }
  }
  const gapuraKota = (daftar) => daftar.forEach((u, i) => {
    const t = diTepi(u * jalan.panjang, -1, 0), ry = Math.atan2(t.f.maju.x, t.f.maju.z);
    taruh('gapura', t.x, t.y, t.z, ry);
    for (const a of [-3.1, 0.2, 3.4]) taruh('papanDatar', t.x + Math.cos(ry) * a, t.y + 6.35, t.z - Math.sin(ry) * a, ry + Math.PI, 3.1, 1.25, 2);
    if (tema.id === 'malam') taruh('neon', t.x, t.y + 7.55, t.z, ry, 11.8, 0.12, 0.12, NEON[i % NEON.length]);
  });

  const toriiJalan = (u) => { const t = diTepi(u * jalan.panjang, -1, 0); taruh('torii', t.x, t.y - 0.3, t.z, Math.atan2(t.f.maju.x, t.f.maju.z), 3.2, 1.75, 2.4); };
  const pagarJalan = () => tiap(2.6, (s) => { for (const k of [-1, 1]) { const t = diTepi(s, k, tepi + 0.58); taruh('pagar', t.x, t.y, t.z, t.ry); } });

  // ============================================================
  if (tema.id === 'pagi') {
    const HIJAU = [0xffffff, 0xe6f2dc, 0xf3ffe0, 0xd2e4cf];
    // kebun teh berbaris di lereng, mengikuti jalan
    for (const [a, b, sisi, n] of [[0.02, 0.12, -1, 13], [0.1, 0.19, 1, 14], [0.27, 0.38, -1, 13], [0.36, 0.46, 1, 14], [0.55, 0.66, -1, 13], [0.63, 0.74, 1, 14], [0.8, 0.92, -1, 12]]) {
      for (let r = 0; r < n; r++) for (let s = a * jalan.panjang; s < b * jalan.panjang; s += 1.65) {
        const d = tepi + 9.5 + r * 1.95, t = diTepi(s, sisi, d), q = medan.dekat(t.x, t.z); if (q.d < d - 1.2) continue;
        taruh('teh', t.x, medan.tinggi(t.x, t.z, q) - 0.12, t.z, t.ry, antara(0.95, 1.08), antara(0.9, 1.15), 1, pilih(HIJAU));
        if (r % 4 === 0) catat(t.x, t.z, 2.5);
      }
    }
    rumah(38, tepi + 16, 120, ['jerami', 'jerami', 'rumahKayu']);
    sebar(190, tepi + 7, 50, 3.2, (x, y, z) => taruh('sakura', x, y - 0.1, z, antara(0, 6), antara(0.8, 1.35), undefined, undefined, pilih([0xffffff, 0xfff0f5, 0xffe3ec])));
    sebar(2500, tepi + 13, 280, 1.7, (x, y, z, q) => { if (q.e > 0 && acak() < 0.5) return; taruh('sugi', x, y - 0.3, z, antara(0, 6), antara(0.75, 1.5), antara(0.85, 1.7), undefined, pilih(HIJAU)); }, 3);
    sebar(560, tepi + 6.5, 70, 1, (x, y, z) => taruh('semak', x, y, z, antara(0, 6), antara(0.6, 1.4), undefined, undefined, pilih(HIJAU)));
    rumputTepi(25000, [0xb9e07a, 0xa3d06c, 0xd3ea92, 0x8fc060]);
    pagarJalan();
    for (const u of [0.14, 0.5, 0.78]) toriiJalan(u);
    for (const u of [0.24, 0.475, 0.72]) for (let i = 0; i < 26; i++) { const t = diTepi(u * jalan.panjang + i * 1.9, 1, tepi + 3.6); taruh('torii', t.x, t.y - 0.05, t.z, t.ry + Math.PI / 2, 0.62, 0.72, 0.8); }
    tiap(24, (s, i) => { const t = diTepi(s, i % 2 ? 1 : -1, tepi + 1.7); taruh('lentera', t.x, t.y, t.z, t.ry); }, 9);
    kabelListrik(-1, 38, tepi + 4.4);
    latar.push(fuji(grup, tema, jalan, [0.93, 0.37], 1750, 640));
  }

  if (tema.id === 'siang') {
    const HIJAU = [0xffffff, 0xf2ffe2, 0xe2f0cf, 0xfaffdc];
    // sawah terasering: tiap petak rata, makin ke bawah makin rendah
    for (const [a, b, sisi] of [[0.03, 0.17, 1], [0.21, 0.31, -1], [0.33, 0.47, 1], [0.52, 0.62, -1], [0.62, 0.76, 1], [0.83, 0.95, 1]]) for (let r = 0; r < 3; r++) for (let s = a * jalan.panjang; s < b * jalan.panjang; s += 19) {
      const d = tepi + 14 + r * 12.3, t = diTepi(s, sisi, d), q = medan.dekat(t.x, t.z); if (q.d < d - 2 || !muat(t.x, t.z, 7)) continue;
      catat(t.x, t.z, 8.5);
      const c = Math.cos(t.ry), n = Math.sin(t.ry); let lo = 1e9, hi = -1e9;
      for (const [i, j] of [[9, 5.5], [-9, 5.5], [9, -5.5], [-9, -5.5]]) { const h = medan.tinggi(t.x + c * i + n * j, t.z - n * i + c * j); lo = Math.min(lo, h); hi = Math.max(hi, h); }
      const y = hi + 0.15; taruh('sawah', t.x, y, t.z, t.ry); taruh('batu', t.x, lo - 0.6, t.z, t.ry, 18.4, y - lo + 0.25, 11.8);
      for (let i = -9; i <= 9; i++) for (let j = -5; j <= 5; j++) { const lx = i * 0.86 + antara(-0.1, 0.1), lz = j * 0.94; taruh('padi', t.x + c * lx + n * lz, y + 0.02, t.z - n * lx + c * lz, antara(0, 6), 1.7, antara(1.5, 2.1), undefined, pilih([0xa8e05a, 0x93d24c, 0xbdec70])); }
    }
    // rumah berjejer di tepi jalan kampung, bertingkat mengikuti turunan
    for (const sisi of [-1, 1]) tiap(17, (s) => {
      const t = diTepi(s + antara(-2, 2), sisi, tepi + antara(11, 13.5)), q = medan.dekat(t.x, t.z); if (q.d < tepi + 10 || !muat(t.x, t.z, 6.2) || acak() < 0.12) return;
      catat(t.x, t.z, 6.6); duduk(pilih(['rumahKayu', 'rumahPutih', 'rumahPutih', 'toko']), t.x, t.z, t.ry + antara(-0.05, 0.05));
      if (acak() < 0.45) { const m = diTepi(s + 6.4, sisi, tepi + 4.4); taruh('mesin', m.x, m.y - 0.02, m.z, m.ry, 1, 1, 1, pilih([0xe8382f, 0x2f6fe8, 0xf4f4f4])); }
    });
    rumah(190, tepi + 22, 180, ['rumahKayu', 'rumahPutih', 'rumahPutih', 'jerami']);
    sebar(420, tepi + 7.5, 180, 3, (x, y, z) => taruh('rindang', x, y - 0.1, z, antara(0, 6), antara(0.75, 1.35), undefined, undefined, pilih(HIJAU)));
    sebar(1700, 185, 420, 2, (x, y, z) => taruh('sugi', x, y - 0.4, z, antara(0, 6), antara(1, 1.9), undefined, undefined, pilih(HIJAU)), 2);
    sebar(520, tepi + 6, 90, 1, (x, y, z) => taruh('semak', x, y, z, antara(0, 6), antara(0.6, 1.5), undefined, undefined, pilih(HIJAU)));
    for (const [u, k] of [[0.01, -1], [0.18, 1], [0.32, -1], [0.49, 1], [0.64, -1], [0.79, 1]]) for (let i = 0; i < 200; i++) { const t = diTepi(u * jalan.panjang + antara(0, 40), k, tepi + antara(1.4, 5)); taruh('bunga', t.x, t.y, t.z, t.ry + antara(-0.5, 0.5), antara(0.75, 1.15)); }
    rumputTepi(20000, [0xc3df6e, 0xaed25f, 0xd9e48a, 0x9cc458]);
    for (const u of [0.26, 0.7]) toriiJalan(u);
    kabelListrik(-1, 34); kabelListrik(1, 52);
  }

  if (tema.id === 'senja') {
    // jalan masuk kota: tepi jalan lapang, kota menjadi latar di dataran bawah
    const HIJAU = [0xfff2d8, 0xf0dcb8, 0xe6e0b0];
    const dekatKota = (u) => ss(u, 0.25, 1.05);
    panoramaKota(29, 400, (q) => ss(q.d, 62, 105) * (0.78 + dekatKota(q.u) * 0.16), (q) => 8 + dekatKota(q.u) * 6 + ss(q.d, 90, 260) * (12 + dekatKota(q.u) * 12));
    // hanya sedikit bangunan di tepi jalan
    tiap(150, (s, i) => {
      const k = i % 2 ? 1 : -1, t = diTepi(s, k, tepi + 12), q = medan.dekat(t.x, t.z); if (q.d < tepi + 11) return;
      catat(t.x, t.z, 7); if (!duduk(pilih(['toko', 'rumahPutih']), t.x, t.z, t.ry)) return;
      for (let j = 0; j < 2; j++) { const m = diTepi(s + 6 + j * 1.15, k, tepi + 4.6); taruh('mesin', m.x, m.y - 0.02, m.z, m.ry, 1, 1, 1, pilih([0xe8382f, 0x2f6fe8, 0xf4f4f4])); }
    }, 70);
    sebar(520, tepi + 7, 60, 3, (x, y, z) => taruh('rindang', x, y - 0.1, z, antara(0, 6), antara(0.6, 1.15), undefined, undefined, pilih(HIJAU)));
    sebar(700, tepi + 6, 60, 1, (x, y, z) => taruh('semak', x, y, z, antara(0, 6), antara(0.6, 1.5), undefined, undefined, pilih(HIJAU)));
    rumputTepi(20000, [0xc9c66a, 0xb5b85c, 0xd8c983, 0x9ca653]);
    pagarJalan();
    lampuJalan(34, [0xffb765, 0xffcf96]);
    kabelListrik(-1, 38, tepi + 4.4);
    gapuraKota([0.33, 0.66, 0.93]);
  }

  if (tema.id === 'malam') {
    deretKota({ padat: () => 0.97, lantai: (u) => 7 + 3.5 * Math.sin(u * 19), papan: 5, cyber: true });
    isiKota(25, 330, () => 0.88, (u, d) => 9 + ss(d, 35, 150) * 20, true);
    lampuJalan(27, [0x66e2ff, 0xff5fc8, 0xffb765], (u) => !diSimpang(u * jalan.panjang, 9));
    kabelListrik(-1, 31, tepi + 4.3); kabelListrik(1, 43, tepi + 4.3);
    gapuraKota([0.06, 0.16, 0.27, 0.38, 0.49, 0.6, 0.71, 0.82, 0.93]);
    tiap(2.8, (s, i) => { if (diSimpang(s, 9)) return; const t = diTepi(s, i % 2 ? 1 : -1, tepi + 0.17); taruh('neon', t.x, t.y + 0.085, t.z, t.ry, 1.7, 0.03, 0.06, i % 2 ? 0xff3fae : 0x18d8ff); });
    // persimpangan datar di antara blok yang curam: zebra cross, lampu lalu lintas, jalan samping
    const aspal = new THREE.MeshStandardMaterial({ color: 0x23242c, roughness: 0.35, side: THREE.DoubleSide });
    for (const s of jalan.simpang) {
      for (const g of [-9, 9]) for (let d = -3.4; d <= 3.41; d += 0.85) { const t = diTepi(s + g, 1, d); taruh('zebra', t.x, t.y - 0.012, t.z, t.ry, 2.6, 0.02, 0.42); }
      for (const k of [-1, 1]) {
        const t = diTepi(s + 8 * k, -k, tepi + 0.8); taruh('lalin', t.x, t.y, t.z, t.ry);
        const c = diTepi(s, k, tepi + 45), m = new THREE.Mesh(new THREE.PlaneGeometry(9, 90).rotateX(-Math.PI / 2), aspal);
        m.position.set(c.x, c.y + 0.09, c.z); m.rotation.y = c.ry; m.receiveShadow = true; grup.add(m);
        for (let d = tepi + 3; d < tepi + 88; d += 6) { const p = diTepi(s, k, d); taruh('zebra', p.x, p.y + 0.09, p.z, p.ry + Math.PI / 2, 2.4, 0.02, 0.12); }
      }
    }
  }

  const penabur = T, jumlah = T.jumlah;
  T.bangun(grup);
  return {
    medan, penabur, jumlah, lampu, latar,
    lembah(n) {
      const a = [];
      for (let i = 0; i < n; i++) { const t = diTepi(acakS(), acak() < 0.8 ? 1 : -1, antara(24, 170)); a.push([t.x, medan.tinggi(t.x, t.z) + antara(1.5, 5), t.z, antara(26, 58)]); }
      return a;
    },
    lampuDekat(p) {
      let a = { jarak: 1e9 }, b = { jarak: 1e9 };
      for (const l of lampu) { const jarak = Math.hypot(l.x - p.x, l.z - p.z); if (jarak < a.jarak) { b = a; a = { ...l, jarak }; } else if (jarak < b.jarak) b = { ...l, jarak }; }
      return [a, b];
    },
  };
}

// ---------- Gunung Fuji di kejauhan ----------
function fuji(grup, tema, jalan, arah, jauh, tinggi) {
  // gunung dengan punggungan dan jurang dari noise, diterangi matahari per titik
  const KEL = 260, NA = 84, nd = (a, b, f, o) => { let n = 0, k = 0.5; for (let i = 0; i < 5; i++) { n += k * derau(a * f, b * f * 0.35 + 9, f, o + i); k *= 0.5; f *= 2; } return n; };
  const g = new THREE.CylinderGeometry(1, 1, 1, KEL, NA, true), p = g.attributes.position, w = new Float32Array(p.count * 3), c = new THREE.Color(), H = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const u = (i % (KEL + 1)) / KEL, t = Math.min(1, Math.max(0, p.getY(i) + 0.5)), a = (u % 1) * Math.PI * 2, n = nd(u % 1, t * 3, 16, 3), pg = 1 - Math.abs(n * 2 - 1);   // punggungan tajam
    const rr = (70 + 1150 * (1 - t) ** 2.1) * (1 + (pg - 0.6) * 0.24 * ss(t, 0.02, 0.2) * (1 - ss(t, 0.9, 1) * 0.7));
    p.setXYZ(i, Math.sin(a) * rr, (t + (n - 0.5) * 0.05 * ss(t, 0.05, 0.4)) * tinggi, Math.cos(a) * rr); H[i] = n;
  }
  g.computeVertexNormals();
  const N = g.attributes.normal; for (let j = 0; j <= NA; j++) { const a = j * (KEL + 1), b = a + KEL, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z); for (const k of [a, b]) N.setXYZ(k, x / l, y / l, z / l); }
  const kabut = new THREE.Color(tema.kabut.warna), salju = new THREE.Color(0xfff3ee), batu = new THREE.Color(0x7483ac), gelap = new THREE.Color(0x55608f), S = new THREE.Vector3(...tema.matahari.arah).normalize();
  for (let i = 0; i < p.count; i++) {
    const h = p.getY(i) / tinggi, n = H[i], d = N.getX(i) * S.x + N.getY(i) * S.y + N.getZ(i) * S.z, sl = ss(h + (n - 0.5) * 0.5 + (N.getY(i) - 0.5) * 0.12, 0.56, 0.63);
    c.copy(gelap).lerp(batu, ss(n, 0.35, 0.62)).lerp(salju, sl).multiplyScalar(0.66 + 0.56 * Math.max(0, d) + (n - 0.5) * 0.3 * (1 - sl * 0.6)).lerp(kabut, 0.2 + 0.77 * (1 - ss(h, 0.05, 0.62)));
    w.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(w, 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }));
  m.renderOrder = -5; m.frustumCulled = false; grup.add(m);
  const y = jalan.bingkai[jalan.bingkai.length - 1].pos.y;
  return (kam) => m.position.set(kam.x + arah[0] * jauh, y * 0.55 + kam.y * 0.45 - 60, kam.z + arah[1] * jauh);
}
