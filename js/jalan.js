// ============================================================
// Membangun jalan melayang dari data di jalur.js
// ============================================================
import * as THREE from 'three';
import { tekstur } from './tekstur.js';
import { bahanJalan } from './cermin.js';
import { poles } from './poles.js';
import { LEBAR_JALAN, SEBELUM, buatLintasan } from './jalur.js';

const L = LEBAR_JALAN / 2;

// Hapus geometri dan bahan dari memori kartu grafis (tekstur dipakai ulang)
export function buangObjek(grup) {
  grup.removeFromParent();
  grup.traverse((o) => {
    o.geometry?.dispose();
    for (const b of [o.material].flat()) if (b) {
      b.dispose();
    }
  });
}

export function bangunJalan(tema, cermin) {
  const T = buatLintasan(tema), SAMPEL = T.n - 1, total = SAMPEL, panjang = tema.lintas.panjang;   // 1 titik per meter

  // Titik, arah maju, arah samping, dan arah atas di sepanjang jalur
  const bingkai = [];
  for (let i = 0; i <= SAMPEL; i++) {
    const c = Math.cos(Math.atan(T.m[i])), maju = new THREE.Vector3(Math.cos(T.h[i]) * c, Math.sin(Math.atan(T.m[i])), Math.sin(T.h[i]) * c);
    const samping = new THREE.Vector3(-Math.sin(T.h[i]), 0, Math.cos(T.h[i]));
    bingkai.push({ pos: new THREE.Vector3(T.x[i], T.y[i], T.z[i]), maju, samping, atas: new THREE.Vector3().crossVectors(samping, maju).normalize() });
  }
  const indeks = (s) => Math.min(SAMPEL, Math.max(0, Math.round(s + SEBELUM)));
  // Posisi & arah pada jarak s (meter dari garis mulai)
  function diJarak(s) {
    const f = Math.min(SAMPEL - 0.001, Math.max(0, s + SEBELUM)), i = Math.floor(f), t = f - i;
    const a = bingkai[i], b = bingkai[i + 1];
    return {
      pos: a.pos.clone().lerp(b.pos, t), maju: a.maju.clone().lerp(b.maju, t).normalize(),
      samping: a.samping.clone().lerp(b.samping, t).normalize(), atas: a.atas.clone().lerp(b.atas, t).normalize(),
    };
  }

  // Membuat pita (ribbon) di sepanjang jalur dari dua titik penampang
  // titikA/titikB = [geser ke samping, geser ke atas]
  function buatPita(titikA, titikB, ulangV = 0) {
    const posisi = [], normal = [], uv = [], indeks = [];
    const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
    for (let i = 0; i <= SAMPEL; i++) {
      const f = bingkai[i];
      tmpA.copy(f.pos).addScaledVector(f.samping, titikA[0]).addScaledVector(f.atas, titikA[1]);
      tmpB.copy(f.pos).addScaledVector(f.samping, titikB[0]).addScaledVector(f.atas, titikB[1]);
      posisi.push(tmpA.x, tmpA.y, tmpA.z, tmpB.x, tmpB.y, tmpB.z);
      // normal tegak lurus pita
      const arahPita = new THREE.Vector3().copy(tmpB).sub(tmpA).normalize();
      const n = new THREE.Vector3().crossVectors(arahPita, f.maju).normalize();
      normal.push(n.x, n.y, n.z, n.x, n.y, n.z);
      const v = ulangV ? (i / SAMPEL) * Math.round(total / ulangV) : 0;
      uv.push(0, v, 1, v);
      if (i < SAMPEL) {
        const k = i * 2;
        indeks.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(posisi, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(indeks);
    return g;
  }


  const grup = new THREE.Group();
  const tambah = (a, b, bahan, ulang) => { const m = new THREE.Mesh(buatPita(a, b, ulang), bahan); m.receiveShadow = true; grup.add(m); return m; };
  const permukaan = tambah([-L, 0], [L, 0], bahanJalan(tekstur('jalan'), tekstur('butir'), cermin, tema), 16);
  // Bahu jalan: rumput atau trotoar, lalu menurun ke tanah
  const kota = tema.tanah.bahan === 'trotoar', t = tekstur(kota ? 'trotoar' : 'rumput'), basah = tema.jalan.basah;
  const bahu = new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normalMap, roughnessMap: t.roughnessMap, color: kota ? 0xffffff : tema.tanah.warna, roughness: 1 - basah * 0.5, side: THREE.DoubleSide });
  poles(bahu, kota ? 'trotoar' : 'tanah');
  const beton = new THREE.MeshStandardMaterial({ color: 0xb9b9b4, roughness: 0.8 - basah * 0.35, side: THREE.DoubleSide });
  poles(beton, 'rinci', { rim: 0.15 });
  const uvLebar = (m, lebar) => { const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * lebar); };
  for (const s of [-1, 1]) {
    const p = (a, b) => (s < 0 ? [[-b[0], b[1]], [-a[0], a[1]]] : [a, b]);
    tambah(...p([L, 0.0], [L + 0.02, 0.07]), beton); tambah(...p([L + 0.02, 0.07], [L + 0.3, 0.07]), beton);
    uvLebar(tambah(...p([L + 0.3, 0.05], [L + 5.6, 0.02]), bahu, kota ? 2 : 3), kota ? 2.65 : 1.8);
    tambah(...p([L + 5.6, 0.02], [L + 7.5, -1.4]), bahu, 3);
  }
  // Pagar pembatas jalan putih khas Jepang (bukit dan jalan masuk kota)
  if (tema.pagar) {
    const putih = new THREE.MeshPhysicalMaterial({ color: 0xb9bdc2, roughness: 0.55, clearcoat: 0.25, side: THREE.DoubleSide }); poles(putih, 'cat', { rim: 0.15 });
    for (const s of [-1, 1]) for (const y of [0.42, 0.7]) tambah([s * (L + 0.55), y], [s * (L + 0.56), y + 0.15], putih).castShadow = true;
  }

  return {
    grup, panjang, bingkai, diJarak, permukaan, awal: -SEBELUM, akhir: total - SEBELUM, tajam: T.tajam, simpang: T.simpang,
    setengahLebar: L,
    lengkung: (s) => T.k[indeks(s)],                 // + = menikung ke kanan
    tanjakan: (s) => bingkai[indeks(s)].maju.y,      // negatif = menurun
  };
}
