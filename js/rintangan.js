// ============================================================
// Aturan rintangan dan otak lawan. Tidak menggambar apa pun.
// Posisi memakai s (jarak di jalan) dan d (geser dari tengah, + = kanan).
// ============================================================
// Jalan 2 arah, jalan di kiri: lajur kiri searah pemain, lajur kanan berlawanan
export const LAJUR = [-2, 2];
export const MOBIL = { panjang: 1.95, lebar: 0.86, laju: 9 };   // setengah panjang, setengah lebar, m/detik

export function buatRintangan(acak = Math.random) {
  const daftar = [];
  let berikut = 0, terakhir = '';
  const antara = (a, b) => a + (b - a) * acak();
  const pilih = (a) => a[Math.floor(acak() * a.length)];
  const tambah = (jenis, s, d, lain = {}) => daftar.push({ jenis, s, d, status: {}, ...lain });

  let nomorGrup = 0;
  // a, b = setengah ukuran yang bisa mengenai papan; besar = jari-jari batu
  const batu = (s, d) => { const besar = antara(0.17, 0.3); tambah('batu', s, d, { a: besar + 0.16, b: besar + 0.17, besar, putar: antara(0, 6), grup: nomorGrup }); };
  const POLA = {
    // beberapa batu kecil berserakan di satu lajur
    batu(s) {
      const d = pilih(LAJUR); nomorGrup++;
      for (let i = 0, n = Math.floor(antara(2, 4)); i < n; i++) batu(s + antara(-1, 1), d + antara(-1.1, 1.1));
      return 1;
    },
    duaBatu(s) { const jarak = antara(20, 26); this.batu(s); this.batu(s + jarak); return jarak; },
    // batu berserakan melintang: lompati, atau cari celah di tepi
    barisBatu(s) {
      const sisi = pilih([-1, 1]); nomorGrup++;
      for (let d = -1.75; d <= 3.3; d += 0.95) batu(s + antara(-0.5, 0.5), sisi * (d + antara(-0.15, 0.15)));
      return 1;
    },
    // tiga cone menutup satu lajur
    cone(s) {
      const d = pilih(LAJUR); nomorGrup++;
      for (const i of [-1, 0, 1]) tambah('cone', s + i * 0.9, d + i * 0.95, { a: 0.32, b: 0.38, terlempar: 0, grup: nomorGrup });
      return 2;
    },
    mobil(s) {
      const arah = pilih([1, -1]);
      tambah('mobil', s, arah > 0 ? LAJUR[0] : LAJUR[1], { arah, warna: Math.floor(acak() * 5), lonjak: 0 });
      return 6;
    },
  };

  function lempar(c, dariD, laju) { c.terlempar = 0.001; c.arahLempar = Math.sign(c.d - dariD) || 1; c.laju = laju; }

  return {
    daftar,
    mulai(s) { daftar.length = 0; berikut = s; terakhir = ''; },
    // Isi jalan sampai titik tertentu. sulit: 0..1
    // tikungan(s): true kalau di sana tikungan tajam, supaya tidak ada jebakan di titik buta
    isi(sampai, sulit, batas = Infinity, tikungan = () => false) {
      while (berikut < sampai && berikut < batas) {
        if (tikungan(berikut)) { berikut += 8; continue; }
        // lalu lintas sepi: paling banyak 2 mobil di depan (3 kalau sudah sulit)
        const mobil = daftar.filter((r) => r.jenis === 'mobil' && r.s > sampai - 280).length;
        const boleh = ['batu', 'duaBatu', 'cone'];
        if (mobil < (sulit > 0.7 ? 3 : 2)) boleh.push('mobil', 'mobil');
        if (sulit > 0.2) boleh.push('barisBatu');
        let p = pilih(boleh);
        if (p === terakhir) p = pilih(boleh);
        terakhir = p;
        berikut += POLA[p](berikut) + antara(58, 82) * (1 - 0.35 * sulit);
      }
    },
    maju(dt) {
      for (const m of daftar) {
        if (m.terlempar) m.terlempar += dt;
        if (m.jenis !== 'mobil') continue;
        for (const c of daftar) if (c.jenis === 'cone' && !c.terlempar && Math.abs(c.s - m.s) < MOBIL.panjang && Math.abs(c.d - m.d) < MOBIL.lebar + 0.2) lempar(c, m.d, MOBIL.laju * m.arah);
        m.s += MOBIL.laju * m.arah * dt;
        // mobil berguncang saat melindas batu
        const adaBatu = daftar.some((r) => r.jenis === 'batu' && Math.abs(r.s - m.s) < 2 && Math.abs(r.d - m.d) < 1.1);
        m.lonjak += ((adaBatu ? 0.3 : 0) - m.lonjak) * Math.min(1, dt * 9);
      }
    },
    // geser semua (dipakai saat Endless kembali ke puncak)
    geser(ds) { berikut += ds; for (const r of daftar) { r.s += ds; r.baru = true; } },
    buang(sebelum) {
      for (let i = daftar.length - 1; i >= 0; i--) if (daftar[i].s < sebelum) daftar.splice(i, 1);
    },
    // Periksa satu pengendara. Mengembalikan kejadian: tabrak / lompati / nyaris
    periksa(k, sLama, id, kebal) {
      const kejadian = [];
      for (const r of daftar) {
        if (r.s > k.s + 6 || r.s < sLama - 8) continue;
        const st = r.status[id] || (r.status[id] = {});
        if (st.selesai || r.terlempar) continue;
        const dd = Math.abs(r.d - k.d);
        const pj = r.jenis === 'mobil' ? MOBIL.panjang + 0.3 : r.a;
        const lb = r.jenis === 'mobil' ? MOBIL.lebar + 0.24 : r.b;
        const kena = k.s >= r.s - pj && sLama <= r.s + pj;
        if (kena) {
          if (dd < lb) {
            // jarak terdekat ke pusat rintangan selama frame ini
            const de = Math.max(0, r.s - k.s, sLama - r.s);
            const didalam = r.jenis !== 'batu' || (de / r.a) ** 2 + (dd / r.b) ** 2 < 0.85;
            const tinggi = { mobil: 1.35, cone: 0.55, batu: 0.22 }[r.jenis];
            if (k.y > tinggi) st.lompat = true;
            else if (didalam && !kebal) {
              st.selesai = true;
              if (r.jenis === 'cone') lempar(r, k.d, k.v);
              kejadian.push({ aksi: 'tabrak', r });
              continue;
            }
          }
          if (r.jenis === 'mobil' && dd < MOBIL.lebar + 0.95) st.dekat = true;
        }
        if (sLama > r.s + pj) {
          st.selesai = true;
          if (st.lompat) kejadian.push({ aksi: 'lompati', r });
          else if (st.dekat) kejadian.push({ aksi: 'nyaris', r });
        }
      }
      return kejadian;
    },
  };
}

// Otak lawan: pilih posisi paling aman, lompat kalau perlu
const PILIHAN = [-3, -2.25, -1.5, -0.75, 0, 0.75, 1.5, 2.25, 3];
export function pikirBot(k, daftar, lengkung, ingatan) {
  let terbaik = 0, biayaMin = Infinity, harusLompat = false;
  const lihatDasar = 14 + k.v * 1.5;
  for (const p of PILIHAN) {
    let biaya = Math.abs(p - k.d) * 0.35 + ((p + 0.8) / 3) ** 2 * 0.6 + (p === ingatan.tujuan ? -0.5 : 0);
    for (const r of daftar) {
      const rel = r.s - k.s, lihat = lihatDasar + (r.arah === -1 ? 18 : 0);
      if (r.terlempar || rel < -2.5 || rel > lihat) continue;
      const lb = r.jenis === 'mobil' ? 1.45 : r.b + 0.35;
      const berat = r.jenis === 'cone' ? 4 : 10;
      if (Math.abs(r.d - p) < lb) biaya += berat * (1.3 - rel / lihat);
      // jangan memotong mobil yang tepat di samping
      if (r.jenis === 'mobil' && rel < (r.arah === -1 ? 12 : 7) && (r.d - k.d) * (r.d - p) < 0) biaya += 15;
    }
    if (biaya < biayaMin) { biayaMin = biaya; terbaik = p; }
  }
  ingatan.tujuan = terbaik;
  for (const r of daftar) {
    if (r.jenis === 'mobil' || r.terlempar || r.status.bot?.selesai) continue;
    const rel = r.s - r.a - k.s;
    if (rel > 0 && rel < k.v * 0.24 && Math.abs(r.d - k.d) < r.b + 0.2) harusLompat = true;
  }
  // jangan lompat kalau sudah mengarah ke tepi: di udara tidak bisa belok
  if (Math.abs(k.d + (k.arah - lengkung * k.v * 0.45) * k.v * 0.9) > 3.5) harusLompat = false;
  const e = terbaik - (k.d + k.arah * k.v * 0.5) + lengkung * k.v * k.v * 0.22;
  return { belok: Math.max(-1, Math.min(1, e * 1.4)), lompat: harusLompat && !k.udara, aman: biayaMin < 3 };
}
