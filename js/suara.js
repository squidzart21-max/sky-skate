// ============================================================
// Suara roda, angin, dan gesekan slide. Semuanya dibuat dari kode,
// jadi tidak perlu file audio.
// ============================================================
// saatMulai(ctx, keluar): dipanggil sekali setelah browser mengizinkan suara, dipakai oleh musik
export function buatSuara(saatMulai) {
  let ctx = null, utama = null, roda, angin, gesek, hujan, rekam = null;
  let kuatHujan = 0;
  let nyala = true;
  try { nyala = localStorage.getItem('skySkateSuara') !== 'mati'; } catch { /* penyimpanan diblokir */ }

  function lapisan(sumber, jenis, frek, q) {
    const f = ctx.createBiquadFilter();
    f.type = jenis; f.frequency.value = frek; f.Q.value = q;
    const g = ctx.createGain(); g.gain.value = 0;
    sumber.connect(f); f.connect(g); g.connect(utama);
    return { f, g };
  }

  function mulai() {
    if (ctx) { ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    utama = ctx.createGain();
    utama.gain.value = nyala ? 0.8 : 0;
    utama.connect(ctx.destination);
    // 2 detik derau acak yang diputar terus
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const derau = ctx.createBufferSource();
    derau.buffer = buf; derau.loop = true; derau.start();
    roda = lapisan(derau, 'lowpass', 200, 1);
    angin = lapisan(derau, 'bandpass', 500, 0.6);
    gesek = lapisan(derau, 'bandpass', 1900, 2.5);
    hujan = lapisan(derau, 'highpass', 2600, 0.4);
    hujan.g.gain.value = kuatHujan * 0.12;
    saatMulai?.(ctx, utama);
  }

  // dipanggil setiap frame
  function perbarui(v, slide, diam, udara) {
    if (!ctx) return;
    const t = ctx.currentTime, n = Math.min(1, v / 27);
    const k = diam ? 0 : 1;
    roda.g.gain.setTargetAtTime(k * (udara ? 0 : 0.08 + n * 0.3), t, udara ? 0.02 : 0.05);
    roda.f.frequency.setTargetAtTime(130 + n * 380, t, 0.1);
    angin.g.gain.setTargetAtTime(k * n * n * 0.22, t, 0.15);
    angin.f.frequency.setTargetAtTime(350 + n * 700, t, 0.2);
    gesek.g.gain.setTargetAtTime(k * slide * (0.05 + n * 0.3), t, 0.03);
  }

  function aturHujan(k) { kuatHujan = k; if (hujan) hujan.g.gain.setTargetAtTime(k * 0.12, ctx.currentTime, 0.4); }

  function jatuh() {
    if (!ctx) return;
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(520, t);
    o.frequency.exponentialRampToValueAtTime(70, t + 0.9);
    g.gain.setValueAtTime(0.22, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.95);
    o.connect(g); g.connect(utama); o.start(t); o.stop(t + 1);
  }

  // bunyi "tok" pendek saat papan memantul dan mendarat
  function ketuk(frek, kuat) {
    if (!ctx) return;
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(frek, t);
    o.frequency.exponentialRampToValueAtTime(frek * 0.35, t + 0.09);
    g.gain.setValueAtTime(kuat, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    o.connect(g); g.connect(utama); o.start(t); o.stop(t + 0.15);
  }

  function gantiNyala() {
    nyala = !nyala;
    if (utama) utama.gain.setTargetAtTime(nyala ? 0.8 : 0, ctx.currentTime, 0.03);
    try { localStorage.setItem('skySkateSuara', nyala ? 'nyala' : 'mati'); } catch { /* abaikan */ }
    return nyala;
  }

  // berhenti total saat pindah tab atau HP dikunci
  function tidur(ya) { if (ctx) (ya ? ctx.suspend() : ctx.resume()); }

  // jalur suara untuk rekaman klip
  function jalurRekam() {
    if (!ctx) return [];
    if (!rekam) { rekam = ctx.createMediaStreamDestination(); utama.connect(rekam); }
    return rekam.stream.getAudioTracks();
  }

  return { mulai, aturHujan, perbarui, jatuh, ketuk, gantiNyala, jalurRekam, tidur, get nyala() { return nyala; } };
}
