// ============================================================
// Empat map: bentuk jalan, cahaya, cuaca, dan color grading
// ============================================================
export const LEBAR_JALAN = 8;    // meter, 2 lajur

// papan: gaya lampu 0 sakura, 1 matahari, 2 bara, 3 neon; warna & kedua = [merah, hijau, biru], boleh lebih dari 1 supaya berpendar
// papanLawan: sama seperti papan, untuk Vinz (percik = warna bara, hanya gaya 2)
// batu: warna, nyala = cahaya sendiri (kuat 0-1), alas = lingkaran terang di aspal
// poles: rimLangit & rimSurya = kilau di pinggir benda, lembap = lumut dan kilap basah 0..1
// foto: foto langit asli dari Poly Haven untuk cahaya sekitar; batas = terang paling tinggi, kuat = kekuatannya
// eksposur: terang gelap keseluruhan (ACES). oklusi: gelapnya sela-sela 0..1
// lintas: turun = kemiringan jalan (%), tajam & lembut = jari-jari tikungan (m), tiapTajam = tiap berapa tikungan ada yang tajam
// jalan: basah 0..1, genang = luas genangan air, kering = pantulan fatamorgana di aspal panas
// lampu: jendela = bagian jendela yang menyala, terang = kekuatan papan & lampu
// warna.akhir: color grading (bayangan, tengah, terang, jenuh, kontras, vinyet)
export const JALUR = [
  {
    id: 'pagi', aksen: '#ff9ac6', nama: 'Hill', ket: 'Tea fields, mist and morning dew', pagar: true,
    papanLawan: { gaya: 0, warna: [0.12, 1.2, 0.62], kedua: [0.2, 0.75, 1.2] },
    papan: { gaya: 0, warna: [1.25, 0.36, 0.72], kedua: [0.62, 0.5, 1.25] }, batu: { warna: 0xc4bdb0, nyala: 0x000000, kuat: 0, alas: 0 },
    poles: { rimLangit: 0.34, rimSurya: 1.2, lembap: 0.75 }, foto: { nama: 'kiara_1_dawn', rona: [1.1, 1, 0.86], batas: 5, kuat: 0.95 }, eksposur: 0.92, oklusi: 1,
    lintas: { panjang: 2500, benih: 41, tiapTajam: 2, tajam: [30, 37], lembut: [62, 105], lurus: [35, 95], turun: [11, 18] },
    langit: { cakrawala: 0xffd9b8, muda: 0xf7cfd0, biru: 0x7fb0e8, tua: 0x3f73c8, awanTipis: 0.75, bintang: 0, mendung: 0 },
    matahari: { arah: [0.72, 0.26, 0.64], warna: 0xffd3a0, kuat: 3.0, cakram: [5, 3.9, 2.6], sinar: [1, 0.72, 0.42] },
    cahaya: { atas: 0xd9e4ff, bawah: 0xffdcb8, kuat: 1.35, env: 0.55 },
    awan: { warna: 0xffece2, jumlah: 16, besar: [240, 420], tinggi: 90 },
    kabut: { warna: 0xf3dccb, dekat: 90, jauh: 900, matahari: [1, 0.72, 0.42], kuat: 0.85, menipis: 0.075, padat: 0.006 },
    jalan: { basah: 0.38, genang: 0.2, kering: 0.1 }, tanah: { warna: 0x8fb35c, kedua: 0x6f9450, bahan: 'rumput' },
    cuaca: { hujan: 0, embun: 1, gumpalKabut: 70, kelopak: 90, panas: 0 },
    lampu: { jendela: 0.1, terang: 1.5, kuatJendela: 1, warna: [0xffcf8a, 0xffe2b8, 0xffd9a0], kerucut: 0 },
    akhir: { bayang: [1.0, 1.0, 1.06], tengah: [1.03, 1.0, 0.97], terang: [1.06, 1.0, 0.92], jenuh: 1.2, kontras: 1.12, vinyet: 0.22, pancar: 0.75, bloom: 0.34 },
  },
  {
    id: 'siang', aksen: '#ffa033', nama: 'Village', ket: 'Old houses and rice terraces under the midday sun',
    papanLawan: { gaya: 1, warna: [0.08, 0.6, 1.6], kedua: [0.05, 1.15, 1.1] },
    papan: { gaya: 1, warna: [1.4, 0.82, 0.1], kedua: [1.3, 0.3, 0.04] }, batu: { warna: 0xd2cabb, nyala: 0x000000, kuat: 0, alas: 0 },
    poles: { rimLangit: 0.22, rimSurya: 0.8, lembap: 0.15 }, foto: { nama: 'kloofendal_48d_partly_cloudy_puresky', rona: [0.95, 1, 1.07], batas: 7, kuat: 1.2 }, eksposur: 0.8, oklusi: 1,
    lintas: { panjang: 2400, benih: 77, tiapTajam: 3, tajam: [31, 38], lembut: [75, 130], lurus: [45, 120], turun: [8, 13.5] },
    langit: { cakrawala: 0xd8f0ff, muda: 0x7cc9ff, biru: 0x1767e6, tua: 0x05259c, awanTipis: 0.35, bintang: 0, mendung: 0 },
    matahari: { arah: [-0.42, 0.78, -0.46], warna: 0xfff4d8, kuat: 4.1, cakram: [7, 6.4, 5.2], sinar: [1, 0.93, 0.75] },
    cahaya: { atas: 0xcfe6ff, bawah: 0xf2e2b8, kuat: 1.15, env: 0.6 },
    awan: { warna: 0xffffff, jumlah: 30, besar: [420, 820], tinggi: 40 },
    kabut: { warna: 0xcfe8fb, dekat: 160, jauh: 1100, matahari: [1, 0.95, 0.8], kuat: 0.35, menipis: 0.02, padat: 0.0004 },
    jalan: { basah: 0, genang: 0, kering: 0.62 }, tanah: { warna: 0x97b858, kedua: 0xb5ad72, bahan: 'rumput' },
    cuaca: { hujan: 0, embun: 0, gumpalKabut: 0, kelopak: 0, panas: 1 },
    lampu: { jendela: 0, terang: 1, kuatJendela: 0, warna: [0xffffff, 0xffffff, 0xffffff], kerucut: 0 },
    akhir: { bayang: [0.97, 1.0, 1.05], tengah: [1.03, 1.02, 0.97], terang: [1.05, 1.02, 0.94], jenuh: 1.16, kontras: 1.08, vinyet: 0.16, pancar: 0.32, bloom: 0.3 },
  },
  {
    id: 'senja', aksen: '#c79bff', nama: 'Entrance', ket: 'The road into the city at sunset, light rain', pagar: true,
    papanLawan: { gaya: 2, warna: [0.04, 0.85, 1.25], kedua: [0.25, 1.4, 0.75], percik: [0.35, 1.5, 1.2] },
    papan: { gaya: 2, warna: [0.5, 0.13, 1.5], kedua: [1.5, 0.3, 0.75] }, batu: { warna: 0xe6f6ff, nyala: 0x7fd4ff, kuat: 0.34, alas: 0.3 },
    poles: { rimLangit: 0.42, rimSurya: 0.9, lembap: 0.6 }, foto: { nama: 'belfast_sunset_puresky', rona: [1.16, 0.94, 0.94], batas: 6, kuat: 0.95 }, eksposur: 0.95, oklusi: 1,
    lintas: { panjang: 2500, benih: 23, tiapTajam: 3, tajam: [32, 40], lembut: [85, 150], lurus: [55, 130], turun: [9, 14] },
    langit: { cakrawala: 0xff9c5a, muda: 0xf0736e, biru: 0x7b4a9c, tua: 0x2b2360, awanTipis: 0.6, bintang: 0.12, mendung: 0.45 },
    matahari: { arah: [0.8, 0.17, -0.58], warna: 0xffa562, kuat: 2.9, cakram: [4.5, 2.3, 1], sinar: [0.55, 0.27, 0.12] },
    cahaya: { atas: 0xc2a9ec, bawah: 0xffab86, kuat: 1.15, env: 0.7 },
    awan: { warna: 0xf2a59c, jumlah: 20, besar: [220, 460], tinggi: 30 },
    kabut: { warna: 0xb97f8e, dekat: 130, jauh: 860, matahari: [0.9, 0.45, 0.2], kuat: 0.45, menipis: 0.03, padat: 0.0012 },
    jalan: { basah: 0.75, genang: 0.34, kering: 0 }, tanah: { warna: 0x8c9a58, kedua: 0x7d8054, bahan: 'rumput' },
    cuaca: { hujan: 0.4, embun: 0, gumpalKabut: 0, kelopak: 0, panas: 0 },
    lampu: { jendela: 0.42, terang: 1.9, kuatJendela: 1.15, warna: [0xffb765, 0xffdfae, 0xbfe0ff], kerucut: 0.35 },
    akhir: { bayang: [0.98, 0.94, 1.1], tengah: [1.05, 0.98, 0.98], terang: [1.1, 0.98, 0.86], jenuh: 1.14, kontras: 1.09, vinyet: 0.32, pancar: 0.36, bloom: 0.42 },
  },
  {
    id: 'malam', aksen: '#35e0ff', nama: 'Downtown', ket: 'Steep neon blocks in the pouring rain',
    papanLawan: { gaya: 3, warna: [0.55, 1.45, 0.08], kedua: [1.5, 0.45, 0.04] },
    papan: { gaya: 3, warna: [0.04, 0.95, 1.5], kedua: [1.5, 0.08, 0.9] }, batu: { warna: 0xf4ffd2, nyala: 0xb4ff2e, kuat: 0.42, alas: 0.3 },
    poles: { rimLangit: 1.1, rimSurya: 0.8, lembap: 1 }, foto: { nama: 'shanghai_bund', rona: [0.86, 0.68, 1.4], satu: 0.72, batas: 7, kuat: 0.45 }, eksposur: 1.08, oklusi: 0.9,
    lintas: { panjang: 2400, benih: 58, tiapTajam: 2, tajam: [27, 32], lembut: [60, 90], lurus: [52, 84], turun: [14, 19], blok: true },
    langit: { cakrawala: 0x4a2168, muda: 0x241a4e, biru: 0x0d0e2a, tua: 0x050612, awanTipis: 0.12, bintang: 0, mendung: 0.85 },
    matahari: { arah: [0.45, 0.72, 0.52], warna: 0x9fb4ff, kuat: 0.7, cakram: [0, 0, 0], sinar: [0.25, 0.1, 0.35] },
    cahaya: { atas: 0x7488e8, bawah: 0xb85aa8, kuat: 0.95, env: 0.42 },
    awan: { warna: 0x4a3a78, jumlah: 14, besar: [260, 480], tinggi: 60 },
    kabut: { warna: 0x24143f, dekat: 60, jauh: 560, matahari: [0.5, 0.2, 0.7], kuat: 0.1, menipis: 0.03, padat: 0.0016 },
    jalan: { basah: 1, genang: 0.46, kering: 0 }, tanah: { warna: 0x4a4d5c, kedua: 0x3c3f4e, bahan: 'trotoar' },
    cuaca: { hujan: 0.8, embun: 0, gumpalKabut: 0, kelopak: 0, panas: 0 },
    lampu: { jendela: 0.36, terang: 1.75, kuatJendela: 0.95, warna: [0xffb060, 0x66e2ff, 0xff4fc3], kerucut: 0.42 },
    akhir: { bayang: [0.9, 0.98, 1.16], tengah: [1.0, 0.97, 1.05], terang: [1.06, 0.98, 1.04], jenuh: 1.2, kontras: 1.12, vinyet: 0.38, pancar: 0, bloom: 0.4 },
  },
];

// Bentuk trek: dari puncak ke bawah, dirangkai dari jalan lurus dan tikungan.
// s = 0 di garis mulai, s = panjang di garis finis. Jalan masih berlanjut
// sedikit sebelum mulai dan sesudah finis.
export const SEBELUM = 60, SESUDAH = 280;
export function buatLintasan({ lintas: L }) {
  let b = L.benih; const acak = () => { b = (b * 1664525 + 1013904223) >>> 0; return b / 4294967296; };
  const antara = (r) => r[0] + (r[1] - r[0]) * acak(), total = SEBELUM + L.panjang + SESUDAH, n = total + 1, R = Math.PI / 180;
  const k0 = new Float32Array(n), m0 = new Float32Array(n), tajam = [], simpang = [];
  let i = 0, arah = 0, ke = 0, tanda = 1;
  const isi = (p, sudut, turun) => { const u = Math.max(1, Math.round(p)); for (let j = 0; j < u && i < n; j++, i++) { k0[i] = (sudut * R) / u; m0[i] = -turun / 100; } };
  isi(SEBELUM + 70, 0, L.turun[0] * 0.7);
  while (i < n) {
    if (i > SEBELUM + L.panjang - 40) { isi(60, 0, L.turun[0] * 0.6); continue; }          // lurus menjelang finis
    // jalan lurus; di kota: blok curam diselingi persimpangan datar
    if (L.blok) {
      const blok = 1 + Math.floor(acak() * 2);
      for (let j = 0; j < blok; j++) { isi(antara(L.lurus), 0, antara(L.turun)); simpang.push(i + 11 - SEBELUM); isi(22, 0, 0.8); }
    } else {   // landai dulu, lalu jatuh curam: lembah di bawah tiba-tiba terlihat
      const p = antara(L.lurus); isi(p * 0.4, 0, L.turun[0] * 0.35); isi(p * 0.6, 0, L.turun[1] * (0.95 + acak() * 0.2));
    }
    // tikungan: berbalik arah supaya trek tidak berputar balik
    ke++;
    const curam = ke % L.tiapTajam === 0, sudut = antara(curam ? [68, 92] : [24, 52]), r = antara(curam ? L.tajam : L.lembut);
    tanda = Math.abs(arah) > 18 ? -Math.sign(arah) : -tanda;
    let a = sudut * tanda; if (Math.abs(arah + a) > 62) a = Math.sign(a) * (62 - Math.abs(arah) * Math.sign(arah * a));
    const awal = i; isi((Math.abs(a) * R) * r, a, antara(L.turun) * (curam ? 0.75 : 1));
    if (curam && Math.abs(a) > 45) tajam.push({ dari: awal - SEBELUM, sampai: i - SEBELUM, arah: Math.sign(a) });
    arah += a;
  }
  // haluskan supaya masuk dan keluar tikungan mulus
  const halus = (d, w) => { let a = d; for (let p = 0; p < 2; p++) { const h = new Float32Array(n); for (let j = 0; j < n; j++) { let t = 0; for (let q = -w; q <= w; q++) t += a[Math.min(n - 1, Math.max(0, j + q))]; h[j] = t / (2 * w + 1); } a = h; } return a; };
  const k = halus(k0, 5), m = halus(m0, L.blok ? 5 : 13), x = new Float32Array(n), y = new Float32Array(n), z = new Float32Array(n), h = new Float32Array(n);
  for (let j = 1; j < n; j++) {
    h[j] = h[j - 1] + k[j - 1]; const c = Math.cos(Math.atan(m[j - 1]));
    x[j] = x[j - 1] + Math.cos(h[j - 1]) * c; z[j] = z[j - 1] + Math.sin(h[j - 1]) * c; y[j] = y[j - 1] + Math.sin(Math.atan(m[j - 1]));
  }
  return { n, k, m, x, y, z, h, tajam: tajam.filter((t) => t.dari > 60 && t.sampai < L.panjang - 40), simpang: simpang.filter((s) => s > 40 && s < L.panjang + 200) };
}
