// ============================================================
// Langit, cuaca, tanah, dan cahaya untuk tiap map
// ============================================================
import * as THREE from 'three';
import { kabut, GLSL_KABUT } from './kabut.js';
import { tekstur, HP } from './tekstur.js';
import { waktuBersama } from './bentuk.js';
import { LAPIS_TANPA_CERMIN } from './cermin.js';
import { susunPeta } from './peta.js';
import { poles, temaPoles } from './poles.js';
import { muatLangitAsli } from './langitAsli.js';

const acak = (() => { let b = 20261228; return () => { b = (b * 1664525 + 1013904223) >>> 0; return b / 4294967296; }; })();
const antara = (a, b) => a + (b - a) * acak();
const ss = THREE.MathUtils.smoothstep;

// ---------- Langit ----------
function buatLangit(tema, arahMatahari) {
  const w = (h) => ({ value: new THREE.Color(h) }), l = tema.langit, m0 = tema.matahari;
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(1000, 48, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, depthTest: false,
      uniforms: {
        kabutBawah: w(tema.kabut.warna),
        cakrawala: w(l.cakrawala), muda: w(l.muda), biru: w(l.biru), tua: w(l.tua), tipis: { value: l.awanTipis }, bintang: { value: l.bintang }, mendung: { value: l.mendung },
        matahari: { value: arahMatahari }, cakram: { value: new THREE.Vector3(...m0.cakram) }, sinar: { value: new THREE.Vector3(...m0.sinar) }, waktu: { value: 0 },
      },
      vertexShader: `varying vec3 vArah; void main() { vArah = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        uniform vec3 kabutBawah, cakrawala, muda, biru, tua, matahari, cakram, sinar; uniform float waktu, tipis, bintang, mendung; varying vec3 vArah;
        float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
        void main() {
          vec3 a = normalize(vArah); float h = a.y;
          vec3 w = mix(cakrawala, muda, smoothstep(-0.01, 0.13, h));
          w = mix(w, biru, smoothstep(0.08, 0.42, h));
          w = mix(w, tua, smoothstep(0.38, 0.95, h));
          // bintang berkelip
          if (bintang > 0.0 && h > 0.02) {
            vec2 g = vec2(atan(a.z, a.x) * 60.0, asin(h) * 62.0), id = floor(g);
            float acak = h2(id);
            vec2 q = fract(g) - 0.5 - (vec2(h2(id + 3.1), h2(id + 7.7)) - 0.5) * 0.6;
            q.x *= max(0.25, sqrt(1.0 - h * h));
            float s0 = smoothstep(0.13 * acak, 0.0, length(q)) * step(0.72, acak);
            w += vec3(0.85, 0.92, 1.0) * s0 * bintang * smoothstep(0.02, 0.3, h) * (0.9 + 0.6 * sin(waktu * 2.0 + acak * 90.0));
          }
          // awan tipis seperti sapuan kuas
          vec2 p = a.xz / max(h + 0.12, 0.05);
          float s = ns(p * vec2(1.1, 5.0) + waktu * 0.01) * 0.6 + ns(p * vec2(2.6, 13.0) + 4.0) * 0.4;
          w = mix(w, mix(cakrawala, vec3(0.93, 0.97, 1.0), 0.6), smoothstep(0.56, 0.86, s) * smoothstep(0.1, 0.3, h) * tipis);
          // awan mendung bergumpal
          if (mendung > 0.0) {
            vec2 q = a.xz / max(h + 0.22, 0.1) * 1.3 + waktu * 0.012;
            float n = ns(q) * 0.5 + ns(q * 2.1 + 3.0) * 0.27 + ns(q * 4.3 + 7.0) * 0.15 + ns(q * 8.7) * 0.08;
            float md = smoothstep(0.62 - mendung * 0.4, 0.95 - mendung * 0.3, n) * smoothstep(0.0, 0.16, h);
            w = mix(w, mix(tua * 1.25 + cakrawala * 0.10, muda * 0.55 + cakrawala * 0.5, smoothstep(0.35, 0.72, n) * (1.0 - h * 0.8)), md * 0.85);
          }
          // matahari
          float m = max(dot(a, matahari), 0.0);
          w += sinar * (pow(m, 12.0) * 0.28 + pow(m, 160.0) * 0.6);
          w = mix(w, cakram, smoothstep(0.9982, 0.9988, m));
          w = mix(w, kabutBawah, smoothstep(0.015, -0.05, h));   // di bawah cakrawala menyatu dengan kabut
          gl_FragColor = vec4(w, 1.0);
          #include <colorspace_fragment>
        }`,
    })
  );
  m.renderOrder = -10;
  m.frustumCulled = false;
  return m;
}

// ---------- Awan lukis (4 bentuk dalam satu gambar) ----------
function lukisAwan() {
  const S = HP ? 512 : 1024, c = document.createElement('canvas');
  c.width = c.height = S * 2;
  const x = c.getContext('2d');
  for (let v = 0; v < 4; v++) {
    const l = document.createElement('canvas'); l.width = l.height = S;
    const g = l.getContext('2d');
    // kumpulan bulatan yang menumpuk membentuk awan kumulus
    const bulat = [], puncak = antara(0.35, 0.65), tinggi = [0.62, 0.8, 0.5, 0.7][v];
    for (let i = 0; i < 95; i++) {
      const u = antara(0.1, 0.9);
      const amplop = Math.exp(-(((u - puncak) / 0.24) ** 2)) * tinggi + 0.16;
      const t = acak() ** 0.75;
      const r = S * antara(0.035, 0.095) * (1.15 - t * 0.45) * (0.55 + amplop);
      bulat.push([Math.min(S - r - 6, Math.max(r + 6, u * S)), Math.max(r + 6, S * 0.86 - t * amplop * S * 0.86), r]);
    }
    bulat.sort((a, b) => a[1] - b[1]);
    const lapis = (warna, geser, besar) => {
      g.fillStyle = warna;
      for (const [a, b, r] of bulat) { g.beginPath(); g.arc(a - geser * r * 0.6, b - geser * r, r * besar, 0, 7); g.fill(); }
    };
    // tiap bulatan: bayangan, tengah, terang. Sisi atas menghadap matahari
    lapis('#a9bdf0', 0, 1);
    for (const [a, b, r] of bulat) {
      g.fillStyle = '#cfdcfb'; g.beginPath(); g.arc(a - r * 0.1, b - r * 0.16, r * 0.88, 0, 7); g.fill();
      g.fillStyle = '#f7f8ff'; g.beginPath(); g.arc(a - r * 0.2, b - r * 0.32, r * 0.72, 0, 7); g.fill();
    }
    // bagian bawah berwarna lembut lalu memudar
    g.globalCompositeOperation = 'source-atop';
    let gr = g.createLinearGradient(0, S * 0.35, 0, S * 0.92);
    gr.addColorStop(0, 'rgba(160,182,240,0)'); gr.addColorStop(1, 'rgba(172,190,243,0.85)');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    g.globalCompositeOperation = 'destination-out';
    gr = g.createLinearGradient(0, S * 0.68, 0, S * 0.95);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    x.drawImage(l, (v % 2) * S, Math.floor(v / 2) * S);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.premultiplyAlpha = true;
  t.anisotropy = 4;
  return t;
}

let gambarAwan = null;   // lukisan awan dipakai ulang di semua map
function buatAwan(tema) {
  gambarAwan ||= lukisAwan();
  const awan = [], { jumlah, besar, tinggi } = tema.awan;
  for (let i = 0; i < jumlah; i++) {
    const a = (i / jumlah) * Math.PI * 2 + antara(-0.1, 0.1), r = antara(1150, 1450), s = antara(...besar);
    awan.push({ x: Math.cos(a) * r, y: tinggi + antara(-15, 40), z: Math.sin(a) * r, s, v: Math.floor(acak() * 4), b: acak() < 0.5 ? -1 : 1 });
  }
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const aP = new THREE.InstancedBufferAttribute(new Float32Array(awan.length * 4), 4);
  const aV = new THREE.InstancedBufferAttribute(new Float32Array(awan.length * 2), 2);
  geo.setAttribute('tempat', aP); geo.setAttribute('jenis', aV);
  geo.instanceCount = awan.length;
  const bahan = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { geser: { value: new THREE.Vector3() }, gambar: { value: gambarAwan }, kabut: { value: new THREE.Color(tema.langit.cakrawala) }, warna: { value: new THREE.Color(tema.awan.warna) } },
    vertexShader: /* glsl */ `
      attribute vec4 tempat; attribute vec2 jenis; uniform vec3 geser; varying vec2 vUv; varying float vJauh; varying float vT;
      void main() {
        vec3 pusat = tempat.xyz + geser;                 // awan jauh ikut bergeser bersama kamera
        vec3 ke = cameraPosition - pusat; ke.y = 0.0;
        vec3 kanan = normalize(cross(vec3(0.0, 1.0, 0.0), ke));
        vec3 p = pusat + kanan * position.x * tempat.w + vec3(0.0, position.y * tempat.w, 0.0);
        vec2 u = vec2(position.x * jenis.y + 0.5, position.y);
        vUv = (u * 0.992 + 0.004 + vec2(mod(jenis.x, 2.0), 1.0 - floor(jenis.x / 2.0))) * 0.5;
        vT = position.y;
        vec4 mv = viewMatrix * vec4(p, 1.0); vJauh = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D gambar; uniform vec3 kabut, warna; varying vec2 vUv; varying float vJauh; varying float vT;
      void main() {
        vec4 w = texture2D(gambar, vUv);
        if (w.a < 0.01) discard;
        w.rgb = pow(pow(w.rgb, vec3(1.0 / 2.2)) / w.a, vec3(2.2)) * w.a;   // tepi memudar tetap cerah
        w *= smoothstep(6.0, 34.0, vJauh);                         // tidak menutupi kamera
        float k = mix(0.85, 0.18, smoothstep(0.05, 0.7, vT));
        gl_FragColor = vec4(mix(w.rgb * warna * 0.97, kabut * w.a, k), w.a);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(geo, bahan);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  awan.sort((a, b) => b.x ** 2 + b.z ** 2 - a.x ** 2 - a.z ** 2);
  awan.forEach((a, i) => { aP.setXYZW(i, a.x, a.y, a.z, a.s); aV.setXY(i, a.v, a.b); });
  mesh.userData.ikut = (kam) => bahan.uniforms.geser.value.set(kam.x, kam.y * 0.85, kam.z);
  return mesh;
}

// ---------- Burung ----------
function buatBurung() {
  const n = 27, geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.35, 0, 0, -0.3, -1, 0, -0.25, 0, 0, 0.35, 1, 0, -0.25, 0, 0, -0.3], 3));
  const d = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const k = Math.floor(i / 9), b = i % 9, sisi = b % 2 ? 1 : -1, baris = Math.ceil(b / 2);
    d.set([120 + k * 85 + sisi * baris * 2.6, 26 + k * 9 + antara(-1, 1), k * 2.1 - baris * 0.018, acak() * 6], i * 4);
  }
  geo.setAttribute('orbit', new THREE.InstancedBufferAttribute(d, 4));
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { waktu: { value: 0 }, pusat: { value: new THREE.Vector3() } },
    vertexShader: /* glsl */ `
      attribute vec4 orbit; uniform float waktu; uniform vec3 pusat;
      void main() {
        float a = orbit.z + waktu * 0.05;
        vec3 maju = vec3(-sin(a), 0.0, cos(a)), sisi = vec3(cos(a), 0.0, sin(a));
        float kepak = sin(waktu * 7.0 + orbit.w) * abs(position.x) * 0.55;
        vec3 p = pusat + sisi * (orbit.x + position.x * 1.1) + maju * position.z * 1.3 + vec3(0.0, orbit.y + kepak * 1.1, 0.0);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `void main() { gl_FragColor = vec4(0.95, 0.96, 1.0, 1.0);
      #include <colorspace_fragment>
    }`,
  }));
  mesh.frustumCulled = false;
  return mesh;
}

// ---------- Kelopak sakura yang terbang di sekitar kamera ----------
function buatKelopak() {
  const n = 150, geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 0.62, 0.1, 0.22, 0, 1, 0, -0.62, 0.1, 0.22], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const d = new Float32Array(n * 4); for (let i = 0; i < d.length; i++) d[i] = acak();
  geo.setAttribute('biji', new THREE.InstancedBufferAttribute(d, 4));
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { waktu: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute vec4 biji; uniform float waktu; varying float vW;
      void main() {
        vec3 kotak = vec3(34.0, 15.0, 34.0);
        vec3 p = biji.xyz * kotak + vec3(sin(waktu * 0.9 + biji.w * 30.0) * 0.8 + waktu * 1.6, -waktu * (0.5 + biji.w * 0.6), cos(waktu * 0.7 + biji.x * 20.0) * 0.8);
        p = mod(p - cameraPosition, kotak) - kotak * 0.5 + cameraPosition;
        float a = waktu * (1.5 + biji.w * 2.5) + biji.x * 40.0, b = a * 0.7 + biji.y * 20.0;
        vec3 q = position * 0.055;
        q.yz = mat2(cos(a), -sin(a), sin(a), cos(a)) * q.yz;
        q.xz = mat2(cos(b), -sin(b), sin(b), cos(b)) * q.xz;
        vec4 mv = viewMatrix * vec4(p + q, 1.0);
        if (-mv.z < 3.2) mv.xyz = vec3(0.0, 0.0, 10.0);          // jangan menempel di kamera
        vW = biji.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `varying float vW; void main() { gl_FragColor = vec4(mix(vec3(1.0, 0.46, 0.66), vec3(1.0, 0.74, 0.84), vW), 1.0);
      #include <colorspace_fragment>
    }`,
  }));
  mesh.frustumCulled = false;
  return mesh;
}

// ---------- Hujan: garis air mengikuti arah gerak kamera ----------
function buatHujan(kuat) {
  const n = Math.round(120 + kuat * kuat * 2600), geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const b = new Float32Array(n * 4); for (let i = 0; i < b.length; i++) b[i] = Math.random();
  geo.setAttribute('biji', new THREE.InstancedBufferAttribute(b, 4));
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { waktu: waktuBersama, laju: { value: new THREE.Vector3() }, tebal: { value: 0.38 + kuat * 0.4 } },
    vertexShader: /* glsl */ `
      attribute vec4 biji; uniform float waktu, tebal; uniform vec3 laju; varying float vA; varying float vT;
      void main() {
        vec3 kotak = vec3(19.0, 12.0, 19.0), jatuh = vec3(-1.6, -13.0 - biji.w * 3.0, 0.8);
        vec3 p = mod(biji.xyz * kotak + jatuh * waktu - cameraPosition, kotak) - kotak * 0.5 + cameraPosition;
        vec3 arah = (jatuh - laju) * mix(0.014, 0.028, tebal);                       // makin kencang meluncur makin miring
        vec3 kanan = normalize(cross(arah, p - cameraPosition));
        vec3 q = p + kanan * position.x * 0.0058 + arah * position.y;
        vec4 mv = viewMatrix * vec4(q, 1.0);
        vT = position.y; vA = smoothstep(0.6, 2.2, -mv.z) * smoothstep(9.5, 6.0, -mv.z);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform float tebal; varying float vA; varying float vT;
      void main() { gl_FragColor = vec4(vec3(0.78, 0.86, 1.0), vA * tebal * sin(vT * 3.14159)); }`,
  }));
  m.frustumCulled = false; m.renderOrder = 7; m.layers.set(LAPIS_TANPA_CERMIN);
  return m;
}

// ---------- Kabut pagi yang mengambang di lembah ----------
function buatGumpalKabut(tema, tempat) {
  const n = tempat.length, geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const d = new Float32Array(n * 4); tempat.forEach((t, i) => d.set(t, i * 4));
  geo.setAttribute('tempat', new THREE.InstancedBufferAttribute(d, 4));
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { waktu: waktuBersama, warna: { value: new THREE.Color(tema.kabut.warna) }, surya: { value: new THREE.Vector3(...tema.matahari.arah).normalize() }, sinar: { value: new THREE.Vector3(...tema.kabut.matahari) } },
    vertexShader: /* glsl */ `
      attribute vec4 tempat; uniform float waktu; varying vec2 vP; varying float vJ; varying vec3 vD; varying float vB;
      void main() {
        vec3 c = tempat.xyz + vec3(sin(waktu * 0.05 + tempat.x) * 9.0, 0.0, cos(waktu * 0.04 + tempat.z) * 9.0);
        vec3 ke = cameraPosition - c; ke.y = 0.0; vec3 kanan = normalize(cross(vec3(0.0, 1.0, 0.0), ke));
        vec3 p = c + kanan * position.x * tempat.w + vec3(0.0, position.y * tempat.w * 0.24, 0.0);
        vP = position.xy; vB = fract(tempat.x * 0.37) * 9.0; vD = p - cameraPosition;
        vec4 mv = viewMatrix * vec4(p, 1.0); vJ = -mv.z; gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float waktu; uniform vec3 warna, surya, sinar; varying vec2 vP; varying float vJ; varying vec3 vD; varying float vB;
      float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        float r = 1.0 - smoothstep(0.1, 1.0, length(vP));
        float n = ns(vP * vec2(2.2, 1.6) + vB + waktu * 0.03) * 0.65 + ns(vP * vec2(5.0, 3.0) - vB) * 0.35;
        float a = r * smoothstep(0.2, 0.8, n) * 0.62 * smoothstep(8.0, 45.0, vJ);
        float s = pow(max(dot(normalize(vD), surya), 0.0), 4.0);
        gl_FragColor = vec4(warna * 1.04 + sinar * s * 0.5, a);
        #include <colorspace_fragment>
      }`,
  }));
  m.frustumCulled = false; m.renderOrder = 3; m.layers.set(LAPIS_TANPA_CERMIN);
  return m;
}

// ---------- Volumetric light: kerucut cahaya di bawah lampu jalan ----------
function buatKerucut(tempat, kuat) {
  const geo = new THREE.CylinderGeometry(0.16, 2.5, 6.1, 20, 1, true).translate(0, -3.05, 0);
  const b = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { waktu: waktuBersama, kuat: { value: kuat } },
    vertexShader: /* glsl */ `
      varying float vT; varying vec3 vN, vV, vW; varying vec3 vP;
      void main() {
        vT = -position.y / 6.1; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vN = normalize(mat3(modelMatrix * instanceMatrix) * normal); vV = normalize(cameraPosition - w.xyz); vP = w.xyz; vW = instanceColor;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform float waktu, kuat; varying float vT; varying vec3 vN, vV, vW, vP;
      void main() {
        float tepi = pow(clamp(abs(dot(normalize(vN), normalize(vV))), 0.0001, 1.0), 2.2);            // lembut di pinggir kerucut
        float debu = 0.8 + 0.2 * sin(vP.y * 9.0 + waktu * 9.0 + vP.x * 5.0);     // butir air lewat di cahaya
        float a = tepi * pow(clamp(1.0 - vT, 0.0, 1.0), 1.4) * debu * kuat;
        gl_FragColor = vec4(vW * a, 1.0);
      }`,
  });
  const im = new THREE.InstancedMesh(geo, b, tempat.length), m = new THREE.Matrix4(), w = new THREE.Color();
  tempat.forEach((t, i) => { im.setMatrixAt(i, m.makeTranslation(t.x, t.y, t.z)); im.setColorAt(i, w.set(t.warna)); });
  im.frustumCulled = false; im.renderOrder = 4;
  return im;
}

// ---------- Tanah: mengikuti jalan, lalu menjadi bukit atau dataran ----------
function buatTanah(tema, medan) {
  const S = 8, LEBIH = 430, [x0, x1, z0, z1] = medan.kotak, nx = Math.ceil((x1 - x0 + LEBIH * 2) / S), nz = Math.ceil((z1 - z0 + LEBIH * 2) / S), ax = x0 - LEBIH, az = z0 - LEBIH;
  const H = new Float32Array((nx + 3) * (nz + 3)), D = new Float32Array(H.length), id = (i, j) => (i + 1) * (nz + 3) + j + 1;
  for (let i = -1; i <= nx + 1; i++) for (let j = -1; j <= nz + 1; j++) { const x = ax + i * S, z = az + j * S, q = medan.dekat(x, z); H[id(i, j)] = medan.tinggi(x, z, q); D[id(i, j)] = q.d; }
  const t = tekstur(tema.tanah.bahan), a = new THREE.Color(tema.tanah.warna), b = new THREE.Color(tema.tanah.kedua), c = new THREE.Color(), n = new THREE.Vector3(), grup = new THREE.Group();
  const bahan = new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normalMap, roughnessMap: t.roughnessMap, vertexColors: true, roughness: 1 - tema.jalan.basah * 0.45 });
  poles(bahan, tema.tanah.bahan === 'trotoar' ? 'trotoar' : 'tanah');
  const POT = 24;
  for (let pi = 0; pi < nx; pi += POT) for (let pj = 0; pj < nz; pj += POT) {
    const ex = Math.min(nx, pi + POT), ez = Math.min(nz, pj + POT), pos = [], nor = [], uv = [], w = [], idx = [], k = ez - pj + 1; let dekat = 1e9;
    for (let i = pi; i <= ex; i++) for (let j = pj; j <= ez; j++) {
      const x = ax + i * S, z = az + j * S; dekat = Math.min(dekat, D[id(i, j)]);
      pos.push(x, H[id(i, j)], z); uv.push(x / 4, z / 4);
      n.set(H[id(i - 1, j)] - H[id(i + 1, j)], 2 * S, H[id(i, j - 1)] - H[id(i, j + 1)]).normalize(); nor.push(n.x, n.y, n.z);
      c.copy(a).lerp(b, medan.derau(x * 0.021, z * 0.021)); w.push(c.r, c.g, c.b);
      if (i < ex && j < ez) { const o = (i - pi) * k + j - pj; idx.push(o, o + 1, o + k, o + 1, o + k + 1, o + k); }
    }
    if (dekat > LEBIH) continue;                            // jauh dari jalan: tidak perlu
    const g = new THREE.BufferGeometry();
    for (const [nm, d, u] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', w, 3]]) g.setAttribute(nm, new THREE.Float32BufferAttribute(d, u));
    g.setIndex(idx);
    const m = new THREE.Mesh(g, bahan); m.receiveShadow = true; grup.add(m);
  }
  return grup;
}

export function buatDunia(scene, jalan, tema, renderer) {
  const arah = new THREE.Vector3(...tema.matahari.arah).normalize(), grup = new THREE.Group();
  const langit = buatLangit(tema, arah);

  // Kabut dibagi ke semua bahan
  const dasar = 0;
  kabut.kabutArah.value.set([arah.x, arah.y, arah.z, tema.kabut.kuat]);
  kabut.kabutWarna.value.set([...tema.kabut.matahari, 0]);
  kabut.kabutRendah.value.set([dasar - 2, tema.kabut.menipis, tema.kabut.padat, 0]);
  scene.fog = new THREE.Fog(tema.kabut.warna, tema.kabut.dekat, tema.kabut.jauh);

  // Pantulan lingkungan untuk kaca, cat mobil, dan genteng basah
  const kecil = new THREE.Scene(); kecil.add(langit);
  if (tema.id === 'malam') for (let i = 0; i < 26; i++) {
    const n = new THREE.Mesh(new THREE.BoxGeometry(14, 40, 3), new THREE.MeshBasicMaterial({ color: [0xff2f8f, 0x18d8ff, 0xffa040, 0x7a3cff][i % 4], fog: false }));
    n.material.color.multiplyScalar(5); const s = (i / 26) * Math.PI * 2; n.position.set(Math.cos(s) * 90, 12 + (i % 5) * 9, Math.sin(s) * 90); n.lookAt(0, 10, 0); kecil.add(n);
  }
  temaPoles(tema);
  const pm = new THREE.PMREMGenerator(renderer); let env = pm.fromScene(kecil, 0.03, 0.1, 2000), dibuang = false;
  scene.environmentRotation.set(0, 0, 0);
  // begitu foto langit asli selesai dimuat, cahaya sekitar diganti dengan foto itu
  muatLangitAsli(tema.foto).then((f) => {
    if (dibuang) { pm.dispose(); return; }
    if (f) {
      env.dispose(); env = pm.fromEquirectangular(f.gambar);
      scene.environment = env.texture; scene.environmentIntensity = tema.foto.kuat;
      scene.environmentRotation.y = f.arah - Math.atan2(arah.z, arah.x);          // matahari di foto searah dengan matahari di game
      hemi.intensity = tema.cahaya.kuat * 0.42;
    }
    pm.dispose();
  });
  scene.environment = env.texture; scene.environmentIntensity = tema.cahaya.env;

  const awan = buatAwan(tema);
  grup.add(langit, awan);
  const hidup = [langit];
  let burung = null;
  const peta = susunPeta(tema, jalan, grup);
  grup.add(buatTanah(tema, peta.medan));
  if (tema.id === 'pagi' || tema.id === 'siang') { burung = buatBurung(); grup.add(burung); hidup.push(burung); }
  let kelopak = null, hujan = null;
  if (tema.cuaca.kelopak) { kelopak = buatKelopak(); kelopak.layers.set(LAPIS_TANPA_CERMIN); grup.add(kelopak); hidup.push(kelopak); }
  if (tema.cuaca.hujan) { hujan = buatHujan(tema.cuaca.hujan); grup.add(hujan); }
  if (tema.cuaca.gumpalKabut) grup.add(buatGumpalKabut(tema, peta.lembah(tema.cuaca.gumpalKabut)));
  if (tema.lampu.kerucut) grup.add(buatKerucut(peta.lampu, tema.lampu.kerucut));

  const hemi = new THREE.HemisphereLight(tema.cahaya.atas, tema.cahaya.bawah, tema.cahaya.kuat); grup.add(hemi);
  const matahari = new THREE.DirectionalLight(tema.matahari.warna, tema.matahari.kuat);
  const PETA_BAYANG = 4096; matahari.shadow.mapSize.set(PETA_BAYANG, PETA_BAYANG);
  const k = matahari.shadow.camera, luas = tema.id === 'malam' ? 22 : 58;
  k.left = k.bottom = -luas; k.right = k.top = luas; k.near = 1; k.far = 190;
  matahari.shadow.bias = -0.0003; matahari.shadow.normalBias = 0.03;
  matahari.shadow.radius = 0.055 / ((luas * 2) / PETA_BAYANG);        // lebar bayangan lembut per meter jarak benda ke bayangannya
  grup.add(matahari, matahari.target);
  // Dua lampu jalan terdekat benar-benar menerangi jalan dan pengendara
  const sorot = peta.lampu.length ? [0, 1].map(() => { const l = new THREE.PointLight(0xffffff, 0, 17, 1.6); grup.add(l); return l; }) : [];
  scene.add(grup);

  const kanan = new THREE.Vector3(), atasC = new THREE.Vector3(), pusatC = new THREE.Vector3();
  return {
    grup, matahari, kelopak, arah, peta, tema,
    perbarui(kamera, pusat, waktu, dt, laju, dekatSaja) {
      waktuBersama.value = waktu;
      langit.position.copy(kamera.position);
      for (const o of hidup) o.material.uniforms.waktu.value = waktu;
      awan.userData.ikut(kamera.position);
      for (const f of peta.latar) f(kamera.position);
      kabut.kabutRendah.value[0] = pusat.y - 7;            // kabut rendah turun bersama jalan
      if (burung) burung.material.uniforms.pusat.value.lerp(pusat, burung.userData.siap ? Math.min(1, dt * 0.5) : 1), burung.userData.siap = true;
      if (hujan) hujan.material.uniforms.laju.value.copy(laju);
      jalan.permukaan.material.userData.seragam.uWaktuJalan.value = waktu;
      peta.penabur.saring(kamera.position, dekatSaja ? 0.6 : 1);
      // bayangan mengikuti pemain, dikunci ke kisi piksel supaya tidak bergetar
      const px = (luas * 2) / PETA_BAYANG; pusatC.copy(pusat).addScaledVector(laju, luas > 30 ? 1.1 : 0.3);
      kanan.crossVectors(THREE.Object3D.DEFAULT_UP, arah).normalize(); atasC.crossVectors(arah, kanan);
      const a = Math.round(pusatC.dot(kanan) / px) * px, b = Math.round(pusatC.dot(atasC) / px) * px, c = pusatC.dot(arah);
      matahari.target.position.copy(kanan).multiplyScalar(a).addScaledVector(atasC, b).addScaledVector(arah, c);
      matahari.position.copy(matahari.target.position).addScaledVector(arah, 95);
      if (sorot.length) {
        const l = peta.lampuDekat(pusat);
        sorot.forEach((s, i) => { const t = l[i]; s.position.set(t.x, t.y - 0.3, t.z); s.color.set(t.warna); s.intensity = 60 * tema.lampu.terang * 0.4 * ss(30 - t.jarak, 0, 14); });
      }
    },
    buang() { dibuang = true; env.dispose(); },
  };
}
