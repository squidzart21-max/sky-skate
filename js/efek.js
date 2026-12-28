// ============================================================
// Efek kecepatan: jejak cahaya papan, garis angin, asap slide
// ============================================================
import * as THREE from 'three';
import { LAPIS_TANPA_CERMIN } from './cermin.js';

// ---------- Lampu papan: warna dan gaya berbeda di tiap map ----------
// gaya 0 = sakura (lembut, berdenyut pelan), 1 = matahari (dua garis emas berkilau),
//      2 = bara (menyala tak beraturan), 3 = neon (cyan dan magenta saling melilit)
const KEPALA = /* glsl */ `
  uniform float waktu; uniform int gaya; uniform vec3 w1, w2, percik;
  float garis(float x, float tajam) { x *= tajam; return exp(-x * x); }
  float api(float x, float t) { return 0.5 + 0.22 * sin(x * 5.1 + t * 11.0) + 0.17 * sin(x * 11.7 - t * 17.0) + 0.11 * sin(x * 23.0 + t * 29.0); }
`;
// kunci = 'papan' (pemain) atau 'papanLawan': baris warna di jalur.js. Setiap papan punya lampunya sendiri.
export function buatLampuPapan(scene, papan, kunci = 'papan') {
  const seragam = { waktu: { value: 0 }, gaya: { value: 0 }, w1: { value: new THREE.Color() }, w2: { value: new THREE.Color() }, percik: { value: new THREE.Color() } };
  const bahanCahaya = (vertexShader, isi, tambahan = {}) => new THREE.ShaderMaterial({
    uniforms: { ...seragam, ...tambahan }, vertexShader, fragmentShader: KEPALA + isi,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });

  // 1. Jejak cahaya di belakang papan
  const N = 34, JARAK = 0.32, LEBAR = 0.2;
  const pos = new Float32Array(N * 6), dat = new Float32Array(N * 8), idx = [];
  for (let i = 0; i < N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('data', new THREE.BufferAttribute(dat, 4).setUsage(THREE.DynamicDrawUsage));   // sisi, umur, jarak, kuat
  geo.setIndex(idx);
  const jejak = new THREE.Mesh(geo, bahanCahaya(/* glsl */ `
    attribute vec4 data; varying vec4 vD;
    void main() { vD = data; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`, /* glsl */ `
    varying vec4 vD;
    void main() {
      float x = vD.x, u = vD.y, s = vD.z, f = 1.0 - u; vec3 w;
      if (gaya == 0) {
        float tengah = sin(s * 1.5 - waktu * 2.5) * 0.45 * u;
        w = mix(w1, w2, u) * garis(x - tengah, 2.6) * (0.85 + 0.15 * sin(waktu * 2.0));
      } else if (gaya == 1) {
        float kilau = pow(0.5 + 0.5 * sin(s * 1.4 + waktu * 9.0), 10.0);
        w = mix(w1, w2, u) * (garis(abs(x) - 0.58, 7.0) * (0.9 + 1.4 * kilau) + 0.16 * garis(x, 2.4));
      } else if (gaya == 2) {
        float a = api(s * 0.55, waktu * 0.6), l = garis(x, 1.9 + 2.2 * u + 1.6 * a);
        w = mix(w1, w2, smoothstep(0.35, 1.0, l)) * l * (0.55 + 0.9 * a);
      } else {
        float c = sin(s * 1.9), nyala = 0.55 + 0.75 * step(0.45, fract(s * 0.8 - waktu * 2.5));
        w = (w1 * garis(x - c * 0.62, 6.0) + w2 * garis(x + c * 0.62, 6.0)) * nyala + (w1 + w2) * 0.07 * garis(x, 2.0);
      }
      gl_FragColor = vec4(w * vD.w * f * f * smoothstep(1.0, 0.75, abs(x)), 1.0);
    }`));
  jejak.frustumCulled = false; jejak.renderOrder = 3; scene.add(jejak);

  // 2. Pendar di aspal, di bawah papan
  const kuatPendar = { value: 0 };
  const pendar = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.15).rotateX(-Math.PI / 2), bahanCahaya(/* glsl */ `
    varying vec2 vP; void main() { vP = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`, /* glsl */ `
    uniform float kuat; varying vec2 vP;
    void main() {
      float r = length(vP), l = pow(max(0.0, 1.0 - r), 1.5); vec3 w;
      if (gaya == 0) w = mix(w2, w1, l) * (0.72 + 0.28 * sin(waktu * 2.0));
      else if (gaya == 1) w = mix(w2, w1, l) * (0.7 + 0.45 * cos(atan(vP.y, vP.x) * 10.0 + waktu * 3.0) * smoothstep(0.15, 0.6, r));
      else if (gaya == 2) w = mix(w1, w2, l) * (0.45 + 1.0 * api(vP.x * 0.6, waktu * 0.7));
      else w = mix(w1, w2, smoothstep(-0.35, 0.35, vP.y * (sin(waktu * 2.2) > 0.0 ? 1.0 : -1.0))) * (0.75 + 0.45 * sin(r * 15.0 - waktu * 11.0));
      gl_FragColor = vec4(w * l * kuat, 1.0);
    }`, { kuat: kuatPendar }));
  pendar.renderOrder = 2; scene.add(pendar);

  // 3. Strip LED di kedua sisi bawah papan, ikut berputar saat kickflip
  const kuatStrip = { value: 1 };
  const strip = bahanCahaya(/* glsl */ `
    varying float vX; void main() { vX = position.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`, /* glsl */ `
    uniform float kuat; varying float vX;
    void main() {
      vec3 w;
      if (gaya == 0) w = mix(w1, w2, 0.5 + 0.5 * sin(vX * 4.0 + waktu * 1.5)) * (1.1 + 0.5 * sin(waktu * 2.0));
      else if (gaya == 1) w = w1 * (0.8 + 2.2 * pow(0.5 + 0.5 * sin(vX * 7.0 + waktu * 7.0), 8.0));
      else if (gaya == 2) w = mix(w1, w2, api(vX, waktu * 0.5)) * (0.4 + 2.0 * api(vX * 1.7, waktu));
      else w = (fract(vX * 3.0 + waktu * 1.6) < 0.5 ? w1 : w2) * 1.7;
      gl_FragColor = vec4(w * kuat, 1.0);
    }`, { kuat: kuatStrip });
  strip.blending = THREE.NormalBlending;
  for (const z of [-0.119, 0.119]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.014, 0.014), strip); m.position.set(0, 0.098, z); papan.add(m); }

  // 4. Serpihan: kelopak, kilau matahari, bara, atau piksel neon
  const M = 70, pp = new Float32Array(M * 3), pd = new Float32Array(M * 3), butir = Array.from({ length: M }, () => ({ u: 9, l: 1, p: new THREE.Vector3(), v: new THREE.Vector3(), a: 0 }));
  const gp = new THREE.BufferGeometry();
  gp.setAttribute('position', new THREE.BufferAttribute(pp, 3).setUsage(THREE.DynamicDrawUsage));
  gp.setAttribute('data', new THREE.BufferAttribute(pd, 3).setUsage(THREE.DynamicDrawUsage));       // sisa umur, acak, ukuran
  const tinggiLayar = { value: 700 };
  const serpih = new THREE.Points(gp, bahanCahaya(/* glsl */ `
    attribute vec3 data; uniform float tinggiLayar; varying vec2 vD;
    void main() { vD = data.xy; vec4 p = viewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; gl_PointSize = data.x > 0.0 ? data.z * tinggiLayar / max(0.3, -p.z) : 0.0; }`, /* glsl */ `
    varying vec2 vD;
    void main() {
      if (vD.x <= 0.0) discard;
      vec2 p = gl_PointCoord * 2.0 - 1.0; float a = vD.y * 6.28 + waktu * (vD.y - 0.5) * 7.0; p = mat2(cos(a), sin(a), -sin(a), cos(a)) * p;
      float l; vec3 w = mix(w1, w2, vD.y);
      if (gaya == 0) l = smoothstep(1.0, 0.75, length(vec2(p.x * 1.9, p.y + p.x * p.x * 0.5)));
      else if (gaya == 1) l = smoothstep(0.16, 0.0, abs(p.x * p.y)) * smoothstep(1.0, 0.2, length(p));
      else if (gaya == 2) { l = garis(length(p), 2.4); w = percik; }
      else l = step(max(abs(p.x), abs(p.y)), 0.6);
      gl_FragColor = vec4(w * l * min(1.0, vD.x * 2.5) * 1.15, 1.0);
    }`, { tinggiLayar }));
  serpih.frustumCulled = false; serpih.renderOrder = 4; serpih.layers.set(LAPIS_TANPA_CERMIN); scene.add(serpih);

  const titik = []; let jauh = 0, berikut = 0, utang = 0; const acak = (a, b) => a + Math.random() * (b - a);
  return {
    datar: pendar,          // tidak ikut dipantulkan cermin jalan
    pakaiTema(tema) {
      const t = tema[kunci]; seragam.percik.value.setRGB(...(t.percik || [1.7, 0.75, 0.2]));
      seragam.gaya.value = t.gaya; seragam.w1.value.setRGB(...t.warna); seragam.w2.value.setRGB(...t.kedua); this.hapus(); },
    hapus() { titik.length = 0; for (const b of butir) b.u = 9; },
    tampil(ya) { jejak.visible = pendar.visible = serpih.visible = ya; if (!ya) this.hapus(); },
    waktu(t) { seragam.waktu.value = t % 1000; },
    pendar(bayangan, atas, kuat) {
      pendar.visible = kuat > 0; kuatPendar.value = kuat; kuatStrip.value = 0.75 + 0.5 * kuat;
      pendar.position.copy(bayangan.position).addScaledVector(atas, 0.006); pendar.quaternion.copy(bayangan.quaternion);
    },
    jejak(p, samping, kuat) {
      if (titik.length) jauh += titik[0].p.distanceTo(p);
      const t = { p: p.clone(), s: samping.clone(), k: kuat, j: jauh };
      if (titik.length < 2 || titik[1].p.distanceToSquared(p) > JARAK * JARAK) titik.unshift(t); else titik[0] = t;
      if (titik.length > N) titik.length = N;
      for (let i = 0; i < N; i++) {
        const q = titik[Math.min(i, titik.length - 1)], ada = i < titik.length ? q.k : 0;
        for (const [o, sg] of [[0, -1], [1, 1]]) {
          const a = (i * 2 + o) * 3, l = LEBAR * sg;
          pos[a] = q.p.x + q.s.x * l; pos[a + 1] = q.p.y + q.s.y * l; pos[a + 2] = q.p.z + q.s.z * l;
          dat.set([sg, i / (N - 1), q.j, ada], (i * 2 + o) * 4);
        }
      }
      geo.attributes.position.needsUpdate = geo.attributes.data.needsUpdate = true;
    },
    // laju = kecepatan papan di dunia; serpihan ikut terseret sedikit lalu tertinggal
    serpih(p, laju, kuat, dt, layar) {
      const g = seragam.gaya.value, S = [[26, 0.075, 1.3], [30, 0.085, 0.5], [40, 0.04, 1.0], [34, 0.035, 0.8]][g];
      tinggiLayar.value = layar;
      for (utang += S[0] * kuat * dt; utang > 1; utang--) {
        const b = butir[berikut = (berikut + 1) % M];
        b.u = 0; b.l = S[2] * acak(0.7, 1.2); b.a = Math.random();
        b.p.copy(p).add(b.v.set(acak(-0.25, 0.25), acak(0, 0.05), acak(-0.25, 0.25)));
        b.v.copy(laju).multiplyScalar(acak(0.55, 0.8)); b.v.x += acak(-1, 1); b.v.z += acak(-1, 1); b.v.y += [acak(0.5, 1.4), acak(0.8, 2.2), acak(0.8, 2), acak(0.4, 1.6)][g];
      }
      butir.forEach((b, i) => {
        b.u += dt; const hidup = 1 - b.u / b.l;
        if (hidup > 0) {
          b.v.multiplyScalar(Math.exp(-1.1 * dt)); b.v.y += [-0.9, -5, 0.9, 0][g] * dt; b.p.addScaledVector(b.v, dt);
          if (g === 0) b.p.y += Math.sin(b.u * 7 + b.a * 6) * 0.4 * dt;
          pp.set([b.p.x, b.p.y, b.p.z], i * 3);
        }
        pd.set([Math.max(0, hidup), b.a, S[1] * (0.7 + 0.6 * b.a)], i * 3);
      });
      gp.attributes.position.needsUpdate = gp.attributes.data.needsUpdate = true;
    },
  };
}

// Garis angin di sekitar kamera saat melaju kencang
export function buatGarisAngin(kamera) {
  const n = 46, mesh = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false }), n);
  mesh.frustumCulled = false; mesh.renderOrder = 4;
  kamera.add(mesh);
  const g = Array.from({ length: n }, () => ({ a: Math.random() * 7, r: 2.4 + Math.random() * 3.5, z: -Math.random() * 40, p: 1.5 + Math.random() * 3.5 }));
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3();
  const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);
  q2.setFromAxisAngle(X, Math.PI / 2);
  return (v, kuat, dt) => {
    mesh.visible = kuat > 0.02;
    if (!mesh.visible) return;
    mesh.material.opacity = kuat * 0.5;
    g.forEach((o, i) => {
      o.z += v * 1.7 * dt;
      if (o.z > 2) { o.z = -40; o.a = Math.random() * 7; }
      q.setFromAxisAngle(Z, o.a).multiply(q2);
      m.compose(P.set(Math.cos(o.a) * o.r, Math.sin(o.a) * o.r, o.z), q, S.set(0.012, o.p, 1));
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
}
