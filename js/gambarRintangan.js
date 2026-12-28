// ============================================================
// Gambar rintangan: batu, cone, mobil, dan gerbang garis finis
// ============================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { gradienToon, tambahGarisTepi } from './gaya.js';
import { tekstur } from './tekstur.js';
import { poles } from './poles.js';

const toon = (o) => new THREE.MeshToonMaterial({ gradientMap: gradienToon, ...o });
function warnai(geo, hex) {
  const g = geo.index ? geo.toNonIndexed() : geo, n = g.attributes.position.count, c = new THREE.Color(hex), a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.deleteAttribute('uv');
  return g;
}

export function teksturBulat(tengah = 'rgba(0,0,0,1)', tepi = 'rgba(0,0,0,0)') {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 6, 32, 32, 32);
  g.addColorStop(0, tengah); g.addColorStop(1, tepi);
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

// ---------- Batu kecil: 3 bentuk, sedikit berlumut ----------
function geoBatu(b) {
  const g = new THREE.SphereGeometry(1, 14, 10), p = g.attributes.position, w = new Float32Array(p.count * 3), c = new THREE.Color(), lumut = new THREE.Color(0x9fae78);
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = Math.sin(x * 2.3 + b * 2) * Math.cos(z * 2.9 - b) * 0.2 + Math.sin(y * 4.1 + x * 3 + b * 5) * 0.09;
    // sisi-sisi agak rata seperti batu pecah
    const r = (1 + n) * Math.min(1, 0.86 / Math.max(Math.abs(x + z * 0.4) * 0.92, Math.abs(z - x * 0.3) * 0.95, Math.abs(y) * 1.05, 0.5));
    x *= r * 1.12; y = Math.max(-0.25, y * r * 0.86); z *= r;
    p.setXYZ(i, x, y, z);
    c.setScalar(0.92 + n * 0.5).lerp(lumut, Math.max(0, y - 0.35) * (0.5 + Math.sin(x * 5 + b)) * 0.9); w.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(w, 3));
  g.computeVertexNormals();
  return g;
}

// ---------- Cone ----------
function geoCone() {
  const ruas = (r1, r2, y1, y2, w) => warnai(new THREE.CylinderGeometry(r2, r1, y2 - y1, 18, 1).translate(0, (y1 + y2) / 2, 0), w);
  return mergeGeometries([
    warnai(new THREE.BoxGeometry(0.44, 0.05, 0.44).translate(0, 0.025, 0), 0xe84a14),
    ruas(0.17, 0.125, 0.05, 0.27, 0xff5f1a), ruas(0.125, 0.09, 0.27, 0.44, 0xffffff),
    ruas(0.09, 0.066, 0.44, 0.56, 0xff5f1a), ruas(0.066, 0.034, 0.56, 0.72, 0xffffff),
  ]);
}

// ---------- Mobil ----------
const WARNA_MOBIL = [0xff5d73, 0x4fc3ff, 0xffd35c, 0xf7f5ff, 0x6fd8a0];
function geoMobil() {
  const tekuk = (titik, lebar, bevel) => {
    const s = new THREE.Shape();
    titik.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: lebar - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, steps: 1 })
      .translate(0, 0, -(lebar - bevel * 2) / 2);
  };
  const kotak = (x, y, z, w, h, d, c) => warnai(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c);
  const cat = mergeGeometries([
    tekuk([[-1.78, 0.36], [1.74, 0.36], [1.8, 0.62], [1.62, 0.84], [0.95, 0.92], [-1.72, 0.92], [-1.8, 0.66]], 1.66, 0.09),
    tekuk([[-1.42, 1.44], [0.1, 1.46], [0.02, 1.52], [-1.34, 1.5]], 1.34, 0.05),   // atap
  ].map((g) => { const h = g.toNonIndexed ? (g.index ? g.toNonIndexed() : g) : g; h.deleteAttribute('uv'); return h; }));
  const rinci = [
    warnai(tekuk([[-1.62, 0.9], [0.86, 0.9], [0.16, 1.44], [-1.44, 1.44]], 1.42, 0.05), 0x2b3a6b),         // kaca
    warnai(tekuk([[0.32, 1.08], [0.52, 1.08], [0.2, 1.36], [0.06, 1.36]], 1.445, 0.01), 0x9fc4ff),          // pantulan kaca
    kotak(-1.88, 0.5, 0, 0.05, 0.13, 0.42, 0xffffff),
    kotak(0, 0.3, 0, 3.5, 0.12, 1.6, 0x2c2946),
    kotak(-0.35, 0.72, 0, 0.03, 0.44, 1.69, 0x4a4468),
  ];
  for (const px of [-1.12, 1.12]) for (const pz of [-0.74, 0.74]) {
    rinci.push(warnai(new THREE.CylinderGeometry(0.33, 0.33, 0.24, 20).rotateX(Math.PI / 2).translate(px, 0.33, pz), 0x2a2740));
    rinci.push(warnai(new THREE.CylinderGeometry(0.17, 0.17, 0.26, 12).rotateX(Math.PI / 2).translate(px, 0.33, pz), 0xd9dcf2));
  }
  const lampu = mergeGeometries([
    kotak(-1.88, 0.68, 0.58, 0.06, 0.16, 0.34, 0xff2f45), kotak(-1.88, 0.68, -0.58, 0.06, 0.16, 0.34, 0xff2f45),
    kotak(1.86, 0.62, 0.56, 0.06, 0.18, 0.34, 0xfff3c4), kotak(1.86, 0.62, -0.56, 0.06, 0.18, 0.34, 0xfff3c4),
  ]);
  return { cat, rinci: mergeGeometries(rinci), lampu };
}

export function buatGambarRintangan(scene) {
  const grup = new THREE.Group();
  scene.add(grup);
  const mobil0 = geoMobil(), bayang = teksturBulat();
  const bahanCat = WARNA_MOBIL.map((w) => new THREE.MeshPhysicalMaterial({ color: w, roughness: 0.38, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05 })); bahanCat.forEach((b) => poles(b, 'mobil'));
  const bahanRinciMobil = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.22, metalness: 0.2, clearcoat: 0.8 });
  poles(bahanRinciMobil, 'mobil', { rim: 0.4 });
  const bahanLampu = new THREE.MeshBasicMaterial({ vertexColors: true });
  bahanLampu.color.setScalar(2.4);
  const bahanBayang = new THREE.MeshBasicMaterial({ map: bayang, transparent: true, opacity: 0.6, depthWrite: false });
  const datar = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const tb = tekstur('plester'), geoBatu3 = [0, 1, 2].map(geoBatu), geoC = geoCone();
  const bahanBatu = new THREE.MeshStandardMaterial({ map: tb.map, normalMap: tb.normalMap, emissiveMap: tb.map, vertexColors: true, color: 0xc4bdb0, roughness: 0.85 });
  poles(bahanBatu, 'batu');
  const bahanCone = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.45, clearcoat: 0.6, emissive: 0xff5a1a, emissiveIntensity: 0.1 }); poles(bahanCone, 'cat', { rim: 0.5 });

  // lingkaran terang di aspal sekitar batu (map yang gelap)
  const bahanAlas = new THREE.MeshBasicMaterial({ map: teksturBulat('rgba(255,255,255,1)', 'rgba(255,255,255,0)'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  let skalaBatu = 1;

  // tanda seru kecil di atas batu, supaya terlihat dari jauh
  const bahanTanda = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d');
    x.translate(64, 64); x.rotate(Math.PI / 4);
    x.fillStyle = '#2b2140'; x.beginPath(); x.roundRect(-43, -43, 86, 86, 14); x.fill();
    x.fillStyle = '#ffd21f'; x.beginPath(); x.roundRect(-36, -36, 72, 72, 9); x.fill();
    x.rotate(-Math.PI / 4);
    x.fillStyle = '#2b2140'; x.font = '900 66px "Segoe UI", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('!', 0, 3);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false });
  })();

  const buat = {
    batu() {
      const g = new THREE.Group(), n = this.ke = ((this.ke || 0) + 1) % 3, m = new THREE.Mesh(geoBatu3[n], bahanBatu), b = new THREE.Mesh(datar, bahanBayang);
      m.castShadow = true; g.add(m, b); tambahGarisTepi(m, { tebal: 0.0011 });
      const alas = new THREE.Mesh(datar, bahanAlas); alas.renderOrder = 1; g.add(alas);
      const t = new THREE.Sprite(bahanTanda); t.renderOrder = 5; g.add(t);
      g.userData = { tanda: t, batu: m, bayang: b, alas };
      return g;
    },
    cone() {
      const g = new THREE.Group(), m = new THREE.Mesh(geoC, bahanCone), b = new THREE.Mesh(datar, bahanBayang);
      m.castShadow = true; g.add(m, b); tambahGarisTepi(m, { tebal: 0.0013 });
      b.scale.set(0.8, 1, 0.8); b.position.y = 0.012;
      return g;
    },
    mobil() {
      const g = new THREE.Group(), cat = new THREE.Mesh(mobil0.cat, bahanCat[0]), r = new THREE.Mesh(mobil0.rinci, bahanRinciMobil), l = new THREE.Mesh(mobil0.lampu, bahanLampu);
      const b = new THREE.Mesh(datar, bahanBayang);
      b.scale.set(5, 1, 2.7); b.position.y = 0.015;
      g.add(cat, r, l, b);
      tambahGarisTepi(cat, { tebal: 0.0014 });
      g.userData.cat = cat;
      return g;
    },
  };
  const gudang = { batu: [], cone: [], mobil: [] };
  const dipakai = new Map();
  const m4 = new THREE.Matrix4(), qPutar = new THREE.Quaternion(), sumbuPutar = new THREE.Vector3(0.3, 0.2, 1).normalize();

  function lepas(r) {
    const o = dipakai.get(r); o.visible = false; gudang[r.jenis].push(o); dipakai.delete(r);
  }
  return {
    pakaiTema({ batu: t }) {
      bahanBatu.color.set(t.warna); bahanBatu.emissive.set(t.nyala); bahanBatu.emissiveIntensity = t.kuat;
      bahanAlas.color.set(t.nyala); bahanAlas.opacity = t.alas; skalaBatu = t.kuat ? 1.15 : 1;
      this.kosongkan();
    },
    kosongkan() { for (const r of [...dipakai.keys()]) lepas(r); },
    perbarui(daftar, jalan, pusat, waktu) {
      const terlihat = new Set();
      bahanTanda.rotation = Math.sin(waktu * 5) * 0.08;
      for (const r of daftar) {
        if (r.s < pusat - 14 || r.s > pusat + 250 || r.terlempar > 1.4) continue;
        terlihat.add(r);
        let o = dipakai.get(r);
        if (!o) {
          o = gudang[r.jenis].pop() || buat[r.jenis]();
          if (!o.parent) grup.add(o);
          o.visible = true;
          dipakai.set(r, o);
          if (r.jenis === 'mobil') o.userData.cat.material = bahanCat[r.warna];
          if (r.jenis === 'batu') {
            const u = o.userData;
            for (const c of o.children) if (c.isMesh && c !== u.bayang && c !== u.alas) { c.scale.setScalar(r.besar * skalaBatu); c.position.y = r.besar * 0.2; c.rotation.y = r.putar; }
            u.bayang.scale.set(r.besar * 3.6, 1, r.besar * 3.6); u.bayang.position.y = 0.012;
            u.alas.scale.set(r.besar * 7, 1, r.besar * 7); u.alas.position.y = 0.014; u.alas.visible = bahanAlas.opacity > 0;
            u.tanda.visible = !daftar.some((x) => x !== r && x.grup === r.grup && x.jenis === 'batu' && x.pakaiTanda);   // satu tanda per kelompok
            r.pakaiTanda = u.tanda.visible;
          }
          r.baru = true;
        }
        if (r.pakaiTanda) {
          // tanda mengecil saat sudah dekat supaya tidak menutupi pandangan
          const t = o.userData.tanda, u = 0.6 * Math.min(1, Math.max(0, (r.s - pusat - 4) / 6));
          t.visible = u > 0.02; t.scale.setScalar(u); t.position.y = 0.95 + Math.sin(waktu * 4 + r.d) * 0.06;
        }
        if (r.baru || r.jenis === 'mobil' || r.terlempar) {
          r.baru = false;
          const f = jalan.diJarak(r.s);
          o.position.copy(f.pos).addScaledVector(f.samping, r.d);
          if (r.arah === -1) { f.maju.negate(); f.samping.negate(); }          // mobil dari arah berlawanan
          o.quaternion.setFromRotationMatrix(m4.makeBasis(f.maju, f.atas, f.samping));
          if (r.jenis === 'mobil') o.position.addScaledVector(f.atas, r.lonjak + Math.abs(Math.sin(waktu * 9 + r.warna)) * 0.012);
          if (r.terlempar) {
            const t = r.terlempar, y = Math.max(0, 4.4 * t - 5 * t * t);
            o.position.addScaledVector(f.atas, y).addScaledVector(f.samping, r.arahLempar * 3.2 * t).addScaledVector(f.maju, r.laju * 0.55 * t);
            o.quaternion.multiply(qPutar.setFromAxisAngle(sumbuPutar, -t * 9));
          }
        }
      }
      for (const r of dipakai.keys()) if (!terlihat.has(r)) lepas(r);
    },
  };
}

// ---------- Gerbang garis mulai / finis ----------
export function buatGerbang(jalan, s, tulisan) {
  const f = jalan.diJarak(s), g = new THREE.Group(), L = jalan.setengahLebar + 0.7;
  g.position.copy(f.pos);
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(f.maju, f.atas, f.samping));
  const tiang = toon({ color: 0xffffff }), pita = toon({ color: 0xff5d8f });
  for (const z of [-L, L]) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.21, 6.6, 14).translate(0, 2.6, z), tiang);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.215, 0.5, 14).translate(0, 1.6, z), pita);
    g.add(t, p); tambahGarisTepi(t);
  }
  const c = document.createElement('canvas'); c.width = 1024; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#2f5bd6'; x.fillRect(0, 0, 1024, 128);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#ffffff' : '#1d2a5c'; for (const o of [0, 768]) x.fillRect(o + i * 32, j * 32, 32, 32); }
  x.fillStyle = '#fff'; x.font = 'italic 900 78px "Segoe UI", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(tulisan, 512, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(L * 2, 1.5), new THREE.MeshBasicMaterial({ map: t }));
  panel.position.y = 5.1; panel.rotation.y = -Math.PI / 2;
  const belakang = panel.clone(); belakang.rotation.y = Math.PI / 2; belakang.position.x = 0.02;
  // garis kotak-kotak di jalan
  const k = document.createElement('canvas'); k.width = 256; k.height = 32;
  const y = k.getContext('2d');
  for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { y.fillStyle = (i + j) % 2 ? '#ffffff' : '#262247'; y.fillRect(i * 16, j * 16, 16, 16); }
  const tk = new THREE.CanvasTexture(k); tk.colorSpace = THREE.SRGBColorSpace; tk.magFilter = THREE.NearestFilter;
  const garis = new THREE.Mesh(new THREE.PlaneGeometry(jalan.setengahLebar * 2, 1.4).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tk, transparent: true, depthWrite: false }));
  garis.position.y = 0.012;
  g.add(panel, belakang, garis);
  return g;
}
