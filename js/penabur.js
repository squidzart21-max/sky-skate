// ============================================================
// Procedural instancing: mencatat posisi ribuan salinan, lalu
// menggambarnya per petak supaya yang tidak terlihat bisa dilewati.
// ============================================================
import * as THREE from 'three';
import { bentuk } from './bentuk.js';
import { LAPIS_TANPA_CERMIN } from './cermin.js';

const PETAK = 110;
export class Penabur {
  constructor() { this.catatan = new Map(); this.jumlah = 0; this.daftar = []; }
  // jenis: { bentuk, bahan: {bagian: bahan}, jauh, bayang, cermin }
  tambah(kunci, jenis, x, y, z, ry = 0, sx = 1, sy = sx, sz = sx, warna = null) {
    let c = this.catatan.get(kunci);
    if (!c) this.catatan.set(kunci, c = { jenis, petak: new Map() });
    const p = `${Math.floor(x / PETAK)},${Math.floor(z / PETAK)}`;
    let l = c.petak.get(p); if (!l) c.petak.set(p, l = []);
    l.push([x, y, z, ry, sx, sy, sz, warna]);
    this.jumlah++;
  }
  bangun(grup) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), w = new THREE.Color();
    for (const { jenis, petak } of this.catatan.values()) for (const l of petak.values()) for (const [bagian, bahan] of Object.entries(jenis.bahan)) {
      const geo = bentuk(jenis.bentuk)[bagian];
      const im = new THREE.InstancedMesh(geo, bahan, l.length), kecil = jenis.bentuk === 'teh' || jenis.bentuk === 'semak';
      l.forEach(([x, y, z, ry, sx, sy, sz, warna], i) => {
        im.setMatrixAt(i, m.compose(P.set(x, y, z), q.setFromAxisAngle(Y, ry), S.set(sx, sy, sz)));
        if (warna !== null && bagian !== 'batang' && bagian !== 'nyala' && bagian !== 'rinci') im.setColorAt(i, w.set(warna));
      });
      im.computeBoundingSphere();
      im.castShadow = !!jenis.bayang && bagian !== 'nyala' && !(bagian === 'kartu' && (kecil || jenis.bentuk === 'sugi')); im.receiveShadow = bagian !== 'nyala' && bagian !== 'neon' && bagian !== 'papan';
      if (jenis.cermin === false) im.layers.set(LAPIS_TANPA_CERMIN);
      im.userData.jauh = (jenis.jauh || 600) * (bagian === 'kartu' ? (kecil ? 0.42 : jenis.bentuk === 'sugi' ? 0.34 : 0.55) : 1);   // daun rinci hanya di dekat
      this.daftar.push(im); grup.add(im);
    }
    this.catatan.clear();
  }
  // sembunyikan petak yang terlalu jauh untuk ukurannya
  saring(kam, kali = 1) {
    for (const im of this.daftar) im.visible = im.boundingSphere.center.distanceTo(kam) - im.boundingSphere.radius < im.userData.jauh * kali;
  }
}
