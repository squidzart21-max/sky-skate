// ============================================================
// Musik tiap map. Lagunya disusun dan dibunyikan dari kode (tanpa file
// audio), dirakit sekali di latar belakang, lalu diputar berulang.
// Dua lapis: "inti" (nada) dan "irama" (drum). Irama menguat saat ngebut.
// ============================================================
const frek = (m) => 440 * 2 ** ((m - 69) / 12);

// Semua lagu bergaya lofi. Bedanya di tempo, nada dasar, dan alat musik utamanya.
// akor per bar: nada-nada; bas = nada dasar; melodi per bar: [posisi 1/16, nada, panjang 1/16]
// iringan: 'piano' (piano elektrik) atau 'gitar'. utama: 'seruling' | 'marimba' | 'gitar' | 'lonceng'
const ulang = (a, b) => [...a, ...a, ...b, ...a];        // susunan 16 bar: A A B A
const LAGU = {
  pagi: {                                                // D mayor, seruling di atas piano
    bpm: 74, ayun: 0.3, gema: 0.34, buka: 5200, iringan: 'piano', utama: 'seruling',
    akor: ulang([[59, 62, 66, 69], [57, 61, 64, 66], [55, 59, 62, 66], [54, 57, 61, 64]], [[57, 61, 62, 66], [55, 59, 62, 66], [55, 59, 61, 66], [54, 57, 61, 64]]),
    bas: ulang([43, 42, 40, 38], [35, 40, 33, 38]),
    melodi: [[], [], [[8, 78, 3], [12, 76, 4]], [[0, 74, 10]], [[4, 81, 3], [8, 78, 6]], [[0, 76, 3], [4, 73, 6]], [[2, 74, 3], [6, 76, 2], [8, 78, 6]], [[0, 76, 4], [4, 74, 8]], [[0, 78, 6], [8, 81, 6]], [[0, 83, 6], [8, 78, 6]], [[0, 76, 4], [6, 78, 8]], [], [[4, 81, 3], [8, 78, 6]], [[0, 76, 8]], [[2, 71, 3], [6, 74, 6]], [[0, 69, 12]]],
  },
  siang: {                                               // G mayor, gitar nilon dan marimba
    bpm: 82, ayun: 0.32, gema: 0.22, buka: 5400, iringan: 'gitar', utama: 'marimba',
    akor: ulang([[55, 59, 62, 64], [57, 59, 62, 66], [55, 59, 60, 64], [54, 59, 60, 64]], [[55, 59, 62, 66], [57, 59, 62, 66], [55, 59, 62, 64], [54, 57, 60, 64]]),
    bas: ulang([36, 35, 33, 38], [40, 35, 36, 38]),
    melodi: [[], [], [[6, 76, 2], [8, 74, 4], [12, 72, 3]], [[0, 71, 6], [10, 69, 3]], [[4, 79, 2], [6, 76, 2], [8, 74, 6]], [[0, 74, 3], [4, 71, 2], [8, 69, 5]], [[2, 72, 2], [4, 76, 3], [8, 79, 5]], [[0, 78, 4], [6, 74, 8]], [[0, 79, 4], [6, 78, 2], [8, 76, 6]], [[0, 74, 4], [6, 78, 8]], [[0, 79, 3], [4, 76, 3], [8, 74, 6]], [[0, 76, 4], [8, 78, 4]], [[4, 79, 2], [6, 76, 2], [8, 74, 6]], [[0, 74, 3], [4, 71, 2], [8, 69, 5]], [[2, 72, 2], [4, 76, 3], [8, 74, 5]], [[0, 71, 12]]],
  },
  senja: {                                               // A minor, gitar melamun di atas piano
    bpm: 76, ayun: 0.34, gema: 0.3, buka: 4400, iringan: 'piano', utama: 'gitar',
    akor: ulang([[55, 57, 60, 64], [56, 59, 62, 67], [55, 59, 60, 64], [57, 58, 62, 65]], [[53, 57, 60, 64], [53, 57, 59, 64], [55, 59, 62, 64], [56, 59, 62, 67]]),
    bas: ulang([41, 40, 33, 43], [38, 43, 36, 40]),
    melodi: [[], [], [[4, 76, 3], [8, 72, 6]], [[0, 74, 6], [8, 70, 4]], [[2, 79, 2], [4, 76, 3], [8, 72, 6]], [[0, 71, 3], [4, 74, 3], [8, 68, 6]], [[0, 69, 3], [4, 72, 3], [8, 76, 6]], [[0, 74, 10]], [[0, 77, 4], [6, 76, 2], [8, 72, 6]], [[0, 74, 4], [6, 71, 8]], [[0, 79, 4], [6, 76, 8]], [[0, 74, 3], [4, 71, 3], [8, 68, 6]], [[2, 79, 2], [4, 76, 3], [8, 72, 6]], [[0, 71, 3], [4, 74, 3], [8, 68, 6]], [[0, 69, 3], [4, 72, 3], [8, 71, 6]], [[0, 70, 10]]],
  },
  malam: {                                               // C minor, lonceng lembut di tengah hujan
    bpm: 70, ayun: 0.32, gema: 0.42, buka: 4500, iringan: 'piano', utama: 'lonceng',
    akor: ulang([[58, 60, 63, 67], [58, 62, 65, 67], [56, 60, 63, 67], [58, 62, 63, 67]], [[58, 60, 63, 67], [58, 62, 65, 67], [58, 62, 63, 67], [53, 59, 63, 65]]),
    bas: ulang([32, 31, 41, 36], [32, 34, 36, 31]),
    melodi: [[], [], [[4, 79, 3], [8, 75, 6]], [[0, 72, 10]], [[4, 82, 3], [8, 79, 6]], [[0, 77, 4], [6, 74, 8]], [[2, 75, 3], [6, 77, 2], [8, 79, 6]], [[0, 74, 4], [6, 72, 8]], [[0, 84, 4], [8, 82, 6]], [[0, 77, 4], [6, 79, 8]], [[0, 75, 4], [6, 74, 2], [8, 72, 6]], [[0, 71, 8], [8, 74, 6]], [[4, 82, 3], [8, 79, 6]], [[0, 77, 4], [6, 74, 8]], [[2, 72, 3], [6, 75, 6]], [[0, 74, 3], [4, 72, 10]]],
  },
};

const senar = {};                                         // bunyi senar yang sudah dihitung, dipakai ulang
// ---------- Merakit satu lapis lagu menjadi satu putaran yang bisa diulang ----------
// Dikerjakan per 2 bar supaya ringan di HP; ekor gema tiap potongan ditumpuk ke bar berikutnya.
async function rakit(id, lapis, laju) {
  const L = LAGU[id], bar = 240 / L.bpm, n = L.akor.length, N = Math.round(bar * n * laju), kiri = new Float32Array(N), kanan = new Float32Array(N);
  let contoh;
  for (let b = 0; b < n; b += 2) {
    const h = contoh = await rakitPotong(id, lapis, laju, b, Math.min(n, b + 2)), mulai = Math.round(b * bar * laju);
    [kiri, kanan].forEach((d, k) => { const a = h.getChannelData(k); for (let i = 0; i < a.length; i++) d[(mulai + i) % N] += a[i]; });
    await new Promise((ok) => setTimeout(ok, 0));
  }
  const hasil = new AudioBuffer({ numberOfChannels: 2, length: N, sampleRate: laju });
  hasil.copyToChannel(kiri, 0); hasil.copyToChannel(kanan, 1);
  return hasil;
}
async function rakitPotong(id, lapis, laju, awal, akhirBar) {
  const L = LAGU[id], s16 = 60 / L.bpm / 4, bar = s16 * 16, panjang = bar * (akhirBar - awal);
  const O = window.OfflineAudioContext || window.webkitOfflineAudioContext, c = new O(2, Math.ceil((panjang + 2.6) * laju), laju);
  const keluar = c.createGain(), kering = c.createGain(), gema = c.createGain();
  kering.connect(keluar); keluar.gain.value = lapis === 'inti' ? 0.78 : 0.66;
  // rantai kaset: sedikit jenuh, nada tinggi diredam, dan pita yang bergoyang halus
  const jenuh = c.createWaveShaper(), hangat = c.createBiquadFilter(), bersih = c.createBiquadFilter(), pita = c.createDelay(0.1), kurva = new Float32Array(1025);
  for (let i = 0; i < 1025; i++) kurva[i] = Math.tanh(((i - 512) / 512) * 1.7) / Math.tanh(1.7);
  jenuh.curve = kurva; hangat.type = 'lowpass'; hangat.frequency.value = lapis === 'inti' ? L.buka : 6800; hangat.Q.value = 0.4; bersih.type = 'highpass'; bersih.frequency.value = 38; pita.delayTime.value = 0.012;
  if (lapis === 'inti') for (const [f, d] of [[0.55, 0.0011], [5.3, 0.00007]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.value = d; o.connect(g); g.connect(pita.delayTime); o.start(); }
  keluar.connect(jenuh); jenuh.connect(hangat); hangat.connect(bersih); bersih.connect(pita); pita.connect(c.destination);
  // gema ruangan
  const ir = c.createBuffer(2, Math.floor(laju * 1.9), laju);
  for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.2; }
  const ruang = c.createConvolver(); ruang.buffer = ir; gema.gain.value = L.gema; const potong = c.createBiquadFilter(); potong.type = 'highpass'; potong.frequency.value = 280;
  gema.connect(potong); potong.connect(ruang); ruang.connect(keluar);
  const derau = c.createBuffer(1, laju, laju); { const d = derau.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }

  const jalur = (geser = 0, basah = 1) => { const g = c.createGain(); let u = g; if (geser && c.createStereoPanner) { u = c.createStereoPanner(); u.pan.value = geser; g.connect(u); } u.connect(kering); if (basah) { const w = c.createGain(); w.gain.value = basah; u.connect(w); w.connect(gema); } return g; };
  const osc = (tipe, f, t, akhir, tujuan, detune = 0) => { const o = c.createOscillator(); o.type = tipe; o.frequency.value = f; o.detune.value = detune; o.connect(tujuan); o.start(t); o.stop(akhir); return o; };
  const amplop = (tujuan, t, naik, kuat, turun, akhir) => { const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(kuat, t + naik); g.gain.setTargetAtTime(0.0001, Math.max(t + naik, akhir), turun); g.connect(tujuan); return g; };
  const bising = (t, dur, jenis, f, q, kuat, tujuan) => { const b = c.createBufferSource(), k = c.createBiquadFilter(), g = c.createGain(); b.buffer = derau; b.loop = true; k.type = jenis; k.frequency.value = f; k.Q.value = q; g.gain.setValueAtTime(kuat, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); b.connect(k); k.connect(g); g.connect(tujuan); b.start(t, Math.random() * 0.8); b.stop(t + dur + 0.02); };
  // senar petik (Karplus-Strong): koto dan gitar
  const petik = (t, m, kuat, tujuan, lembut = 0.5, awet = 0.996) => {
    const kunci = `${laju}|${m}|${lembut}`; let b = senar[kunci];
    if (!b) {
      const p = laju / frek(m), N = Math.floor(p), len = Math.floor(laju * 2.2), k = new Float32Array(N + 1); b = senar[kunci] = c.createBuffer(1, len, laju); const d = b.getChannelData(0);
      let l = 0; for (let i = 0; i <= N; i++) { l += ((Math.random() * 2 - 1) - l) * (1 - lembut * 0.75); k[i] = l; }
      let sb = 0; for (let i = 0; i < len; i++) { const j = i % (N + 1), v = k[j]; d[i] = v; const x = (v + k[(j + 1) % (N + 1)]) * 0.5; sb = x; k[j] = sb * awet; }
      b.koreksi = frek(m) / (laju / (N + 1.5)); let mx = 0; for (const v of d) mx = Math.max(mx, Math.abs(v)); for (let i = 0; i < len; i++) d[i] /= mx || 1;
    }
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = b.koreksi; g.gain.setValueAtTime(kuat, t); g.gain.setTargetAtTime(0.0001, t + 1.3, 0.25); s.connect(g); g.connect(tujuan); s.start(t); s.stop(t + 2.1);
  };
  const seruling = (t, m, dur, kuat, tujuan) => {
    const g = amplop(tujuan, t, 0.07, kuat, 0.09, t + dur * 0.92), f = frek(m), a = t + dur + 0.6, o = osc('sine', f, t, a, g), o2g = c.createGain(); o2g.gain.value = 0.16; o2g.connect(g); const o2 = osc('triangle', f * 2, t, a, o2g);
    const v = c.createOscillator(), vg = c.createGain(); v.frequency.value = 5.1; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(dur > 0.6 ? 11 : 3, t + Math.min(dur, 0.7)); v.connect(vg); vg.connect(o.detune); vg.connect(o2.detune); v.start(t); v.stop(a);
    bising(t, 0.16, 'bandpass', f * 2, 2, kuat * 0.35, tujuan);
  };
  const piano = (t, m, dur, kuat, tujuan) => {               // piano elektrik (FM)
    const f = frek(m), a = t + dur + 0.7, g = amplop(tujuan, t, 0.006, kuat, 0.32, t + dur * 0.5), o = osc('sine', f, t, a, g);
    for (const [r, k, tr] of [[1, 1.1, 0.5], [14, 0.32, 0.06]]) { const mo = c.createOscillator(), mg = c.createGain(); mo.frequency.value = f * r; mg.gain.setValueAtTime(f * k, t); mg.gain.setTargetAtTime(0, t, tr); mo.connect(mg); mg.connect(o.frequency); mo.start(t); mo.stop(a); }
  };
  const marimba = (t, m, kuat, tujuan) => { const f = frek(m); for (const [r, k, d] of [[1, 1, 0.26], [3.93, 0.32, 0.07], [9.2, 0.1, 0.03]]) { const g = c.createGain(); g.gain.setValueAtTime(kuat * k, t); g.gain.setTargetAtTime(0.0001, t, d); g.connect(tujuan); osc('sine', f * r, t, t + 1.4, g); } };
  const hamparan = (t, nada, dur, kuat, tujuan, tipe, buka) => { const k = c.createBiquadFilter(); k.type = 'lowpass'; k.frequency.setValueAtTime(buka * 0.6, t); k.frequency.linearRampToValueAtTime(buka, t + dur * 0.6); const g = amplop(tujuan, t, 0.35, kuat, 0.3, t + dur); k.connect(g); for (const m of nada) for (const d of [-7, 7]) osc(tipe, frek(m), t, t + dur + 1.4, k, d); };
  const basNada = (t, m, dur, kuat, tujuan, tipe, buka) => { const k = c.createBiquadFilter(), g = amplop(k, t, 0.008, kuat, 0.05, t + dur * 0.85); k.type = 'lowpass'; k.Q.value = 2; k.frequency.setValueAtTime(buka, t); k.frequency.setTargetAtTime(buka * 0.35, t, 0.12); k.connect(tujuan); osc(tipe, frek(m), t, t + dur + 0.4, g); const s = c.createGain(); s.gain.value = 0.7; s.connect(g); osc('sine', frek(m), t, t + dur + 0.4, s); };
  const tendang = (t, kuat, tujuan) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(46, t + 0.11); g.gain.setValueAtTime(kuat, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34); o.connect(g); g.connect(tujuan); o.start(t); o.stop(t + 0.36); };
  const pukul = (t, kuat, tujuan, besar = false) => { bising(t, besar ? 0.3 : 0.17, 'highpass', 1300, 0.6, kuat * 0.75, tujuan); const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(230, t); o.frequency.exponentialRampToValueAtTime(165, t + 0.09); g.gain.setValueAtTime(kuat * 0.7, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13); o.connect(g); g.connect(tujuan); o.start(t); o.stop(t + 0.15); };
  const topi = (t, kuat, tujuan, buka = false) => bising(t, buka ? 0.2 : 0.045, 'highpass', Math.min(7500, laju * 0.32), 0.8, kuat, tujuan);

  const T = (b, p) => 0.02 + (b - awal) * bar + p * s16 + (p % 2 === 1 ? L.ayun * s16 : 0);      // ayun: ketukan 1/16 kedua sedikit terlambat
  const goyah = (d = 0.009) => Math.random() * d;            // tangan manusia tidak pernah tepat
  const lonceng = (t, m, kuat, tujuan) => { const f = frek(m); for (const [x, k, d] of [[1, 1, 0.7], [2.76, 0.22, 0.25], [5.4, 0.07, 0.08]]) { const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(kuat * k, t + 0.008); g.gain.setTargetAtTime(0.0001, t + 0.02, d); g.connect(tujuan); osc('sine', f * x, t, t + 2.4, g); } };
  if (lapis === 'inti') {
    const jM = jalur(0.12, 1.1), jA = jalur(-0.16, 0.7), jB = jalur(0, 0.03), jH = jalur(0.1, 0.8);
    jM.gain.value = 1.45; jB.gain.value = 0.3;
    for (let b = awal; b < akhirBar; b++) {
      const A = L.akor[b], r = L.bas[b], isi = b % 4 === 3;
      // iringan merunduk sedikit setiap kick, khas lofi
      for (const j of [jA, jH]) for (const p of [0, 10]) { j.gain.setTargetAtTime(0.72, T(b, p), 0.012); j.gain.setTargetAtTime(1, T(b, p) + 0.09, 0.11); }
      hamparan(T(b, 0), A, bar * 0.96, 0.011, jH, 'triangle', 1100);
      if (L.iringan === 'piano') {
        for (const [p, d, k] of isi ? [[0, 6, 0.1], [7, 3, 0.06], [11, 4, 0.07]] : b % 2 ? [[0, 8, 0.1], [10, 5, 0.075]] : [[0, 5, 0.1], [6, 2, 0.05], [9, 6, 0.08]])
          A.forEach((m, i) => piano(T(b, p) + i * 0.018 + goyah(), m, d * s16, k * (0.85 + Math.random() * 0.3), i % 2 ? jA : jH));
      } else {
        // petikan jari: bas lalu senar atas bergantian
        for (const [p, i, k] of [[0, 0, 0.2], [2, 2, 0.13], [4, 3, 0.15], [6, 1, 0.11], [8, 0, 0.15], [9, 2, 0.1], [11, 3, 0.15], [14, 1, 0.12]]) petik(T(b, p) + goyah(), A[i], k * (0.85 + Math.random() * 0.3), i % 2 ? jA : jH, 0.72, 0.995);
        if (b % 2 === 0) A.forEach((m, i) => piano(T(b, 0) + i * 0.02, m, s16 * 9, 0.035, jA));
      }
      for (const [p, u, d, k] of b % 2 ? [[0, 0, 6, 0.13], [7, 0, 2, 0.09], [10, 7, 4, 0.1]] : [[0, 0, 7, 0.13], [10, 0, 3, 0.1], [14, 12, 1.6, 0.07]]) basNada(T(b, p) + goyah(0.006), r + u, d * s16, k, jB, 'triangle', 420);
      for (const [p, m, d] of L.melodi[b]) {
        const t = T(b, p) + 0.012 + goyah();
        if (L.utama === 'seruling') seruling(t, m, d * s16, 0.085, jM);
        else if (L.utama === 'marimba') { marimba(t, m, 0.13, jM); marimba(t + 0.004, m - 12, 0.04, jM); }
        else if (L.utama === 'gitar') petik(t, m, 0.26, jM, 0.6, 0.997);
        else lonceng(t, m - 12, 0.1, jM);
      }
    }
    // gemeresik piringan hitam
    const jV = c.createGain(); jV.gain.value = 1; jV.connect(bersih);
    { const b = c.createBufferSource(), k = c.createBiquadFilter(), g = c.createGain(); b.buffer = derau; b.loop = true; k.type = 'bandpass'; k.frequency.value = 3200; k.Q.value = 0.5; g.gain.value = 0.0032; b.connect(k); k.connect(g); g.connect(jV); b.start(0); b.stop(panjang); }
    for (let i = 0, n2 = Math.round(panjang * 7); i < n2; i++) bising(Math.random() * (panjang - 0.02), 0.004 + Math.random() * 0.005, 'bandpass', 1500 + Math.random() * 3500, 1.5, 0.012 + Math.random() ** 5 * 0.09, jV);
  } else {
    const jK = jalur(0, 0), jS = jalur(0.04, 0.35), jT = jalur(0.2, 0.08), jG = jalur(-0.22, 0.12);
    jK.gain.value = 0.62; jS.gain.value = 1.35; jT.gain.value = jG.gain.value = 1.8;
    for (let b = awal; b < akhirBar; b++) {
      const isi = b % 4 === 3;
      for (const [p, k] of isi ? [[0, 0.5], [7, 0.3], [10, 0.45]] : b % 2 ? [[0, 0.5], [9, 0.26], [10, 0.45]] : [[0, 0.5], [10, 0.46]]) tendang(T(b, p) + goyah(0.004), k, jK);
      for (const p of [4, 12]) { const t = T(b, p) + 0.016 + goyah(0.006); pukul(t, 0.24, jS); bising(t, 0.05, 'bandpass', 1900, 1.2, 0.2, jS); }     // snare sedikit telat: santai
      if (isi) pukul(T(b, 15), 0.09, jS);
      for (let p = 0; p < 16; p += 2) topi(T(b, p) + goyah(0.006), (p % 4 === 2 ? 0.06 : 0.038) * (0.75 + Math.random() * 0.5), p % 4 ? jT : jG, p === 14 && b % 4 === 1);
      for (const p of [3, 11]) if (Math.random() < 0.6) topi(T(b, p), 0.022, jG);
    }
  }
  return new Promise((ok, gagal) => { c.oncomplete = (e) => ok(e.renderedBuffer); const j = c.startRendering(); j?.catch?.(gagal); });
}

// ---------- Pemutar ----------
export function buatMusik(hp) {
  let ctx = null, bus, saringan, sekarang = null, tujuan = null, nyala = true;
  try { nyala = localStorage.getItem('skySkateMusik') !== 'mati'; } catch { /* penyimpanan diblokir */ }
  const jadi = new Map(), KUAT = 0.8;
  const siapkan = (id) => { if (!jadi.has(id)) { const l = hp ? 24000 : 32000, inti = rakit(id, 'inti', l).catch(() => null); jadi.set(id, { inti, irama: inti.then(() => rakit(id, 'irama', l)).catch(() => null) }); if (jadi.size > 2) for (const k of jadi.keys()) if (k !== id && k !== tujuan) { jadi.delete(k); break; } } return jadi.get(id); };
  function hentikan(l, lama) { if (!l) return; const t = ctx.currentTime; l.g.gain.cancelScheduledValues(t); l.g.gain.setTargetAtTime(0, t, lama / 3); for (const s of l.s) s.stop(t + lama * 1.6); }
  async function putar(id) {
    tujuan = id;
    if (!ctx || !nyala || sekarang?.id === id) return;
    const lagu = siapkan(id), b0 = await lagu.inti;
    if (!b0 || tujuan !== id || !nyala || sekarang?.id === id) return;
    hentikan(sekarang, 0.9);
    const g = ctx.createGain(), gi = ctx.createGain(), s = [], t = ctx.currentTime + 0.06;
    const sumber = (b, ke, saat, dari) => { const x = ctx.createBufferSource(); x.buffer = b; x.loop = true; x.connect(ke); x.start(saat, dari); s.push(x); };
    gi.gain.value = 0; gi.connect(g); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 1.1); g.connect(saringan); sumber(b0, g, t, 0);
    const ini = sekarang = { id, g, gi, s };
    const b1 = await lagu.irama;                          // drum menyusul, tepat di posisi lagu yang sedang berjalan
    if (b1 && sekarang === ini) { const w = ctx.currentTime + 0.08; sumber(b1, gi, w, (w - t) % b0.duration); }
  }
  return {
    mulai(c, keluar) {
      if (ctx) return;
      ctx = c; bus = ctx.createGain(); bus.gain.value = KUAT; saringan = ctx.createBiquadFilter(); saringan.type = 'lowpass'; saringan.frequency.value = 18000; saringan.Q.value = 0.3; saringan.connect(bus);
      const pembatas = ctx.createDynamicsCompressor(); pembatas.threshold.value = -9; pembatas.ratio.value = 6; pembatas.attack.value = 0.004; pembatas.release.value = 0.18; bus.connect(pembatas); pembatas.connect(keluar);   // menjaga supaya tidak pecah
      if (tujuan) putar(tujuan);
    },
    putar,
    // keadaan: 'menu' | 'main' | 'jeda' | 'jatuh'; n = kecepatan 0..1; laju = 1 normal, lebih kecil saat slow motion
    perbarui(keadaan, n, laju) {
      if (!sekarang) return;
      const t = ctx.currentTime, irama = keadaan === 'main' ? 0.9 + 0.35 * n : keadaan === 'menu' ? 0.7 : 0.4;
      sekarang.gi.gain.setTargetAtTime(irama, t, 0.4);
      saringan.frequency.setTargetAtTime(keadaan === 'jeda' ? 520 : keadaan === 'jatuh' ? 700 : laju < 0.7 ? 1300 : 17000, t, laju < 0.7 ? 0.05 : 0.18);
    },
    gantiNyala() {
      nyala = !nyala; try { localStorage.setItem('skySkateMusik', nyala ? 'nyala' : 'mati'); } catch { /* abaikan */ }
      if (ctx) { if (nyala) putar(tujuan); else { hentikan(sekarang, 0.4); sekarang = null; } }
      return nyala;
    },
    get nyala() { return nyala; },
    get status() { return { lagu: sekarang?.id, lapis: sekarang?.s.length, audio: ctx?.state }; },
    uji: rakit,
  };
}
