// ============================================================
// HDRI lighting: cahaya sekitar dan pantulan diambil dari foto langit
// asli 360 derajat (Poly Haven, lisensi CC0, bebas dipakai).
// Langit lukis yang terlihat di layar tidak berubah.
// ============================================================
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';

const ALAMAT = 'https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/';
const simpanan = {};
// hasil: { gambar: tekstur equirect, arah: sudut matahari di foto }
// satu: 0..1, seberapa jauh semua warna di foto ditarik ke rona itu
// rona: warna rata-rata yang dituju, supaya cahaya foto senada dengan suasana map
export function muatLangitAsli({ nama, batas, rona, satu = 0.1 }) {
  return (simpanan[nama] ||= new Promise((ok) => {
    new RGBELoader().setDataType(THREE.FloatType).load(`${ALAMAT}${nama}_1k.hdr`, (t) => {
      const { data: d, width: w, height: h } = t.image, n = w * h; const rt = [0, 0, 0]; let jumlah = 0, bobot = 0, paling = 0, di = 0;
      for (let y = 0; y < h; y++) { const s = Math.sin(((y + 0.5) / h) * Math.PI); for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, l = d[i] * 0.21 + d[i + 1] * 0.72 + d[i + 2] * 0.07; if (l > paling) { paling = l; di = x; } jumlah += Math.min(l, 4) * s; for (let k = 0; k < 3; k++) rt[k] += Math.min(d[i + k], 4) * s; bobot += s; } }
      // terangnya disamakan antar-foto; piksel matahari dibatasi karena matahari sudah punya lampu sendiri
      const kali = 0.5 / (jumlah / bobot), tint = rona.map((r, k) => ((r * (rt[0] + rt[1] + rt[2])) / 3 / rt[k]) ** 0.7), half = new Uint16Array(n * 4), H = THREE.DataUtils.toHalfFloat;
      for (let i = 0; i < n * 4; i += 4) { const m = Math.max(d[i], d[i + 1], d[i + 2]) * kali, k = m > batas ? (kali * batas) / m : kali; const l = (d[i] * 0.3 + d[i + 1] * 0.5 + d[i + 2] * 0.2) * k; for (let c = 0; c < 3; c++) half[i + c] = H(d[i + c] * k * tint[c] * (1 - satu) + l * rona[c] * satu); half[i + 3] = H(1); }
      const g = new THREE.DataTexture(half, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
      g.mapping = THREE.EquirectangularReflectionMapping; g.minFilter = g.magFilter = THREE.LinearFilter; g.flipY = t.flipY; g.colorSpace = THREE.LinearSRGBColorSpace; g.needsUpdate = true;
      t.dispose(); ok({ gambar: g, arah: ((di + 0.5) / w - 0.5) * Math.PI * 2 });
    }, undefined, () => { delete simpanan[nama]; ok(null); });   // tanpa internet: tetap memakai langit lukis
  }));
}
