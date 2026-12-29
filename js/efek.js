// ============================================================
// Efek kecepatan: jejak cahaya papan, garis angin, asap slide
// ============================================================
import * as THREE from 'three';
import { LAPIS_TANPA_CERMIN } from './cermin.js';

// ---------- Lampu papan: warna dan gaya berbeda di tiap map ----------
// gaya 0 = sakura (lembut, berdenyut pelan), 1 = matahari (dua garis emas berkilau),
//      2 = bara (menyala tak beraturan), 3 = neon (cyan dan magenta saling melilit)
// Paket pilihan pemain (warna + efek jadi satu): 4 = pelangi, 5 = galaksi, 6 = petir, 7 = es, 8 = titik pop art
export const LAMPU = {
  rainbow: { nama: 'Rainbow', gaya: 4, warna: [1.2, 0.3, 0.5], kedua: [0.3, 0.6, 1.3], css: 'linear-gradient(90deg,#ff3b5c,#ffb52e,#5ee65a,#22c7ff,#a04dff)' },
  galaxy: { nama: 'Galaxy', gaya: 5, warna: [0.55, 0.16, 1.5], kedua: [1.25, 0.3, 1.0], css: 'radial-gradient(circle at 25% 35%,#fff 0 5%,transparent 6%),radial-gradient(circle at 72% 60%,#fff 0 4%,transparent 5%),linear-gradient(120deg,#2a1270,#8a35ff 55%,#ff5fd0)' },
  thunder: { nama: 'Thunder', gaya: 6, warna: [0.25, 0.7, 1.7], kedua: [1.5, 1.45, 0.9], css: 'linear-gradient(115deg,#0c2f8f 38%,#fff6a8 39% 46%,#2f8dff 47% 62%,#fff6a8 63% 68%,#0c2f8f 69%)' },
  frost: { nama: 'Frost', gaya: 7, warna: [0.45, 1.05, 1.4], kedua: [1.1, 1.3, 1.45], css: 'linear-gradient(135deg,#4cc9ff,#e9fbff 50%,#7be4ff)' },
  popdots: { nama: 'Pop Dots', gaya: 8, warna: [1.5, 0.2, 0.7], kedua: [1.45, 1.0, 0.08], css: 'radial-gradient(circle,#ffd92e 38%,transparent 42%) 0 0/13px 13px,#ff2f8e' },
};
const KEPALA = /* glsl */ `
  uniform float waktu; uniform int gaya; uniform vec3 w1, w2, percik;
  float garis(float x, float tajam) { x *= tajam; return exp(-x * x); }
  vec3 pelangi(float h) { return 0.12 + 1.25 * pow(0.5 + 0.5 * cos(6.2832 * (h + vec3(0.0, 0.67, 0.33))), vec3(1.6)); }
  float acak(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float zig(float x, float b) { float i = floor(x), f = fract(x); return mix(acak(vec2(i, b)), acak(vec2(i + 1.0, b)), f) * 2.0 - 1.0; }   // garis patah-patah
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
      } else if (gaya == 4) {
        w = pelangi(x * 0.42 + 0.5 - waktu * 0.25 + s * 0.02) * smoothstep(1.0, 0.8, abs(x)) * (0.62 + 0.18 * sin(s * 2.0 - waktu * 6.0));
      } else if (gaya == 5) {
        float kabut = api(s * 0.22 + x * 0.35, waktu * 0.12); vec2 sel = vec2(floor(x * 5.0), floor(s * 7.0)); float a = acak(sel);
        vec2 q = fract(vec2(x * 5.0, s * 7.0)) - 0.5; float bintang = step(0.8, a) * smoothstep(0.3, 0.0, length(q)) * (0.5 + 0.5 * sin(waktu * 5.0 + a * 40.0));
        w = mix(w1, w2, kabut) * garis(x, 1.5) * (0.35 + 0.65 * kabut) + vec3(2.4, 2.3, 2.6) * bintang * (1.0 - u * 0.5);
      } else if (gaya == 6) {
        float t = floor(waktu * 16.0), l1 = zig(s * 2.6, t) * 0.62, l2 = zig(s * 3.7 + 9.0, t + 5.0) * 0.8, kedip = 0.55 + 0.45 * step(0.3, acak(vec2(t, 2.0)));
        w = w1 * (garis(x - l1, 3.2) * 0.7 + 0.12 * garis(x, 1.6)) + (w2 * garis(x - l1, 15.0) * 1.6 + w1 * garis(x - l2, 13.0)) * kedip;
      } else if (gaya == 7) {
        float r = abs(fract(s * 1.1 + abs(x) * 1.1) - 0.5) * 2.0, k = abs(fract(s * 2.7 - abs(x) * 1.7) - 0.5) * 2.0;     // pola kristal menyirip
        w = w1 * garis(x, 1.5) * 0.42 + mix(w1, w2, r) * (smoothstep(0.82, 1.0, r) + 0.55 * smoothstep(0.86, 1.0, k)) * garis(x, 1.15) + w2 * garis(x, 11.0) * 0.8;
      } else if (gaya == 8) {
        vec2 sel = vec2(x * 3.0, s * 7.5); sel.x += 0.5 * mod(floor(sel.y), 2.0); vec2 q = fract(sel) - 0.5;
        float r = 0.52 * (1.0 - u) * (1.0 - 0.35 * abs(x)), d = smoothstep(r, r - 0.12, length(q));
        w = mix(w2, w1, smoothstep(0.0, 0.55, u)) * (d * 1.15 + 0.1);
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
      else if (gaya == 4) w = pelangi(atan(vP.y, vP.x) / 6.2832 + waktu * 0.35) * 0.95;
      else if (gaya == 5) { float a = atan(vP.y, vP.x), pusar = 0.5 + 0.5 * sin(a * 2.0 + r * 9.0 - waktu * 1.8); w = mix(w1, w2, pusar) * (0.45 + 0.9 * pusar); }
      else if (gaya == 6) { float a = atan(vP.y, vP.x) * 2.2, t = floor(waktu * 14.0); w = w1 * 0.7 + w2 * 2.6 * garis(r - 0.42 - 0.13 * zig(a * 2.0 + 14.0, t), 24.0) * step(0.25, acak(vec2(t, 7.0))); }
      else if (gaya == 7) { float a = atan(vP.y, vP.x), s6 = abs(cos(a * 3.0)); w = w1 * 0.55 + w2 * (pow(s6, 26.0) * 1.4 + 0.8 * smoothstep(0.9, 1.0, cos(r * 26.0 + s6 * 5.0))); }
      else if (gaya == 8) { vec2 q = fract(vP * vec2(9.0, 5.0)) - 0.5; w = mix(w1, w2, l) * (0.25 + 1.5 * smoothstep(0.42 * l + 0.1, 0.42 * l, length(q))); }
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
      else if (gaya == 4) w = pelangi(vX * 1.3 - waktu * 0.6) * 1.5;
      else if (gaya == 5) w = mix(w1, w2, 0.5 + 0.5 * sin(vX * 6.0 - waktu * 1.2)) * 1.2 + vec3(2.0) * step(0.93, acak(vec2(floor(vX * 60.0), floor(waktu * 4.0))));
      else if (gaya == 6) w = mix(w1, w2, step(0.6, acak(vec2(floor(vX * 9.0), floor(waktu * 16.0))))) * 1.6;
      else if (gaya == 7) w = mix(w1, w2, 0.5 + 0.5 * sin(vX * 12.0 + waktu * 1.5)) * 1.35;
      else if (gaya == 8) w = (fract(vX * 9.0 - waktu * 0.8) < 0.5 ? w1 : w2) * 1.4;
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
      else if (gaya == 4) { l = smoothstep(1.0, 0.8, length(p)) * (0.35 + 0.65 * smoothstep(0.55, 0.75, length(p))); w = pelangi(vD.y + waktu * 0.2); }
      else if (gaya == 5) { l = smoothstep(0.13, 0.0, abs(p.x * p.y)) * smoothstep(1.0, 0.15, length(p)); w = mix(vec3(1.5), w2, vD.y); }
      else if (gaya == 6) { l = smoothstep(0.3, 0.12, abs(p.x + 0.35 * sign(p.y) * (1.0 - abs(p.y) * 1.6))) * step(abs(p.y), 0.95); w = mix(w2, w1, step(0.6, vD.y)) * 1.3; }
      else if (gaya == 7) { float s6 = abs(cos(atan(p.y, p.x) * 3.0)), r = length(p); l = smoothstep(1.0, 0.9, r) * max(pow(s6, 18.0), 0.9 * smoothstep(0.12, 0.0, abs(r - 0.5) - 0.02) * step(0.6, s6)); w = w2; }
      else if (gaya == 8) l = smoothstep(1.0, 0.9, length(p));
      else l = step(max(abs(p.x), abs(p.y)), 0.6);
      gl_FragColor = vec4(w * l * min(1.0, vD.x * 2.5) * 1.15, 1.0);
    }`, { tinggiLayar }));
  serpih.frustumCulled = false; serpih.renderOrder = 4; serpih.layers.set(LAPIS_TANPA_CERMIN); scene.add(serpih);

  const titik = []; let jauh = 0, berikut = 0, utang = 0; const acak = (a, b) => a + Math.random() * (b - a);
  return {
    datar: pendar,          // tidak ikut dipantulkan cermin jalan
    // pilihan = paket LAMPU, atau kosong untuk lampu bawaan map
    pakaiTema(tema, pilihan) {
      const t = pilihan || tema[kunci]; seragam.percik.value.setRGB(...(t.percik || [1.7, 0.75, 0.2]));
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
      const g = seragam.gaya.value, S = [[26, 0.075, 1.3], [30, 0.085, 0.5], [40, 0.04, 1.0], [34, 0.035, 0.8], [30, 0.06, 0.8], [30, 0.085, 1.1], [30, 0.08, 0.4], [28, 0.085, 1.2], [30, 0.065, 0.7]][g];
      tinggiLayar.value = layar;
      for (utang += S[0] * kuat * dt; utang > 1; utang--) {
        const b = butir[berikut = (berikut + 1) % M];
        b.u = 0; b.l = S[2] * acak(0.7, 1.2); b.a = Math.random();
        b.p.copy(p).add(b.v.set(acak(-0.25, 0.25), acak(0, 0.05), acak(-0.25, 0.25)));
        b.v.copy(laju).multiplyScalar(acak(0.55, 0.8)); b.v.x += acak(-1, 1); b.v.z += acak(-1, 1); b.v.y += [acak(0.5, 1.4), acak(0.8, 2.2), acak(0.8, 2), acak(0.4, 1.6), acak(0.6, 2), acak(0.4, 1.4), acak(1, 2.8), acak(0.5, 1.4), acak(0.8, 2.4)][g];
      }
      butir.forEach((b, i) => {
        b.u += dt; const hidup = 1 - b.u / b.l;
        if (hidup > 0) {
          b.v.multiplyScalar(Math.exp(-1.1 * dt)); b.v.y += [-0.9, -5, 0.9, 0, 0.3, 0.1, -4, -0.8, -3.5][g] * dt; b.p.addScaledVector(b.v, dt);
          if (g === 0 || g === 7) b.p.y += Math.sin(b.u * 7 + b.a * 6) * 0.4 * dt;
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
