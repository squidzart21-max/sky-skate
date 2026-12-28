// ============================================================
// Aturan berkendara. File ini tidak menggambar apa pun,
// jadi rasa bermain bisa diatur dari sini saja.
// ============================================================
export const ATUR = {
  KECEPATAN_AWAL: 8,        // m/detik saat mulai
  KECEPATAN_NORMAL: 17,     // m/detik (sekitar 61 km/j)
  KECEPATAN_MENUNDUK: 27,   // m/detik saat menunduk (sekitar 97 km/j)
  KECEPATAN_MIN: 3,         // paling pelan saat direm
  CENGKERAM: 9,             // kekuatan belok biasa (makin besar makin tajam)
  CENGKERAM_SLIDE: 19,      // kekuatan belok saat slide
  BELOK_MAKS: 0.95,         // batas putaran (radian/detik)
  BANTUAN: 0.45,            // 0 = jalan tidak membantu, 1 = papan ikut jalan sendiri
  LURUSKAN: 1.3,            // papan kembali lurus saat tombol belok dilepas
  BATAS_KETUK: 0.22,        // detik; lebih lama dari ini dihitung "tahan"
  LOMPAT: 8.2,              // kekuatan lompat (makin besar makin tinggi)
  GRAVITASI: 14,            // makin besar makin cepat turun
  DURASI_FLIP: 0.36,        // detik untuk satu kickflip
  REM: 13,                  // m/detik per detik saat slide ditahan
};

export function buatKeadaan(s = 0, v = ATUR.KECEPATAN_AWAL) {
  return {
    s,             // jarak di sepanjang jalan (meter)
    d: 0,          // geser dari tengah jalan (+ = kanan)
    arah: 0,       // sudut papan terhadap jalan (+ = kanan)
    v,             // kecepatan
    belok: 0,      // input belok yang sudah dihaluskan (-1..1)
    menunduk: 0,   // 0..1
    slide: 0,      // 0..1
    sisiSlide: 1,  // slide menghadap kanan (+1) atau kiri (-1)
    lamaSlide: 0,  // berapa lama Spasi ditahan
    mengerem: false,
    jarak: 0,      // total jarak tempuh
    y: 0,          // tinggi di atas jalan
    vy: 0,         // kecepatan naik/turun
    udara: false,
    flip: 0,       // 0 = tidak flip, 0..1 = putaran papan
    antre: 0,      // lompat yang ditekan sesaat sebelum mendarat
    laju: 1,       // pengali kecepatan (naik perlahan di mode Endless)
    acara: '',     // 'lompat' | 'flip' | 'mendarat', dibaca oleh main.js
    jatuh: false,
  };
}

const jepit = (x, a, b) => Math.min(b, Math.max(a, x));
const dekati = (x, tujuan, laju, dt) => x + (tujuan - x) * (1 - Math.exp(-laju * dt));

// Dipanggil sekali setiap tombol lompat ditekan
export function tekanLompat(k) {
  if (k.jatuh) return;
  if (!k.udara) {
    k.udara = true;
    k.vy = ATUR.LOMPAT;
    k.flip = 0;
    k.acara = 'lompat';
    return;
  }
  // Di udara: kickflip, hanya kalau papan sempat berputar penuh sebelum mendarat
  const sisa = (k.vy + Math.sqrt(k.vy * k.vy + 2 * ATUR.GRAVITASI * Math.max(0, k.y))) / ATUR.GRAVITASI;
  if ((k.flip === 0 || k.flip === 1) && sisa > ATUR.DURASI_FLIP + 0.03) {
    k.flip = 0.0001;
    k.acara = 'flip';
  } else if (sisa < 0.16) {
    k.antre = 0.18;
  }
}

// input: { belok: -1..1, menunduk: bool, slide: bool }
// jalan: { lengkung(s), tanjakan(s), setengahLebar }
export function langkah(k, input, jalan, dt) {
  if (k.jatuh) return k;

  // --- Lompat ---
  k.antre = Math.max(0, k.antre - dt);
  if (k.udara) {
    k.vy -= ATUR.GRAVITASI * dt;
    k.y += k.vy * dt;
    if (k.flip > 0) k.flip = Math.min(1, k.flip + dt / ATUR.DURASI_FLIP);
    if (k.y <= 0) {
      k.y = 0; k.vy = 0; k.udara = false; k.flip = 0;
      k.acara = 'mendarat';
      if (k.antre > 0) { k.antre = 0; tekanLompat(k); }
    }
  }
  if (k.udara && input.slide) input = { ...input, slide: false };   // tidak bisa slide di udara

  k.belok = dekati(k.belok, input.belok, input.belok ? 9 : 12, dt);
  k.menunduk = dekati(k.menunduk, input.menunduk && !input.slide ? 1 : 0, 6, dt);

  // --- Slide ---
  if (input.slide) {
    if (k.lamaSlide === 0) {
      const acuan = Math.abs(k.belok) > 0.1 ? k.belok : (jalan.lengkung(k.s) || 1);
      k.sisiSlide = acuan >= 0 ? 1 : -1;
    }
    k.lamaSlide += dt;
  } else {
    k.lamaSlide = 0;
  }
  k.slide = dekati(k.slide, input.slide ? 1 : 0, input.slide ? 11 : 4.5, dt);
  k.mengerem = input.slide && k.lamaSlide > ATUR.BATAS_KETUK;

  // --- Kecepatan ---
  const target = k.laju * (ATUR.KECEPATAN_NORMAL + (ATUR.KECEPATAN_MENUNDUK - ATUR.KECEPATAN_NORMAL) * k.menunduk);
  if (k.mengerem) {
    k.v = Math.max(ATUR.KECEPATAN_MIN, k.v - ATUR.REM * dt);
  } else {
    k.v = dekati(k.v, target, k.v < target ? 0.45 : 0.3, dt);
    k.v -= 9.8 * jalan.tanjakan(k.s) * 0.5 * dt;   // turunan menambah, tanjakan mengurangi
    k.v -= k.slide * 1.5 * dt;                     // ketukan slide hanya sedikit memperlambat
    k.v = Math.max(ATUR.KECEPATAN_MIN, k.v);
  }

  // --- Belok ---
  const cengkeram = ATUR.CENGKERAM + (ATUR.CENGKERAM_SLIDE - ATUR.CENGKERAM) * k.slide;
  const putaran = Math.min(ATUR.BELOK_MAKS * (1 + 0.5 * k.slide), cengkeram / Math.max(k.v, 1));
  const lengkung = jalan.lengkung(k.s);
  k.arah += k.belok * putaran * (k.udara ? 0.25 : 1) * dt;       // di udara hampir tidak bisa belok
  k.arah -= lengkung * k.v * (1 - (k.udara ? 0.92 : ATUR.BANTUAN)) * dt;            // jalan menikung menjauh dari papan
  k.arah -= k.arah * ATUR.LURUSKAN * (1 - Math.abs(k.belok) * 0.7) * dt;
  k.arah = jepit(k.arah, -1, 1);

  // --- Posisi ---
  const maju = (k.v * Math.cos(k.arah)) / Math.max(0.5, 1 - lengkung * k.d);
  k.s += maju * dt;
  k.jarak += k.v * dt;
  k.d += k.v * Math.sin(k.arah) * dt;

  if (!k.udara && Math.abs(k.d) > jalan.setengahLebar + 0.2) k.jatuh = true;
  return k;
}
