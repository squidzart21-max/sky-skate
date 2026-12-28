// ============================================================
// Lapisan akhir: berkas cahaya volumetrik (god ray), hawa panas,
// tone mapping ACES, dan color grading per map.
// ============================================================
import * as THREE from 'three';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

export function buatLapisAkhir() {
  const lapis = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null }, surya: { value: new THREE.Vector3(0.5, 0.5, 0) }, warnaSurya: { value: new THREE.Vector3(1, 1, 1) }, pancar: { value: 0 },
      bayang: { value: new THREE.Vector3(1, 1, 1) }, tengah: { value: new THREE.Vector3(1, 1, 1) }, terang: { value: new THREE.Vector3(1, 1, 1) },
      jenuh: { value: 1 }, kontras: { value: 1 }, vinyet: { value: 0.2 }, panas: { value: 0 }, kabur: { value: 0 }, cakrawala: { value: 0.5 }, waktu: { value: 0 }, nisbah: { value: 1 }, eksposur: { value: 1 },
    },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse; uniform vec3 surya, warnaSurya, bayang, tengah, terang;
      uniform float eksposur, kabur, pancar, jenuh, kontras, vinyet, panas, cakrawala, waktu, nisbah; varying vec2 vUv;
      float h1(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
      void main() {
        vec2 uv = vUv;
        if (panas > 0.0) {                                   // udara bergetar di atas aspal panas
          float a = smoothstep(0.05, 0.0, abs(uv.y - cakrawala + 0.02));
          uv.x += sin(uv.y * 210.0 + waktu * 6.0) * a * 0.0004 * panas;
          uv.y += sin(uv.y * 160.0 - waktu * 7.5 + uv.x * 34.0) * a * 0.0009 * panas;
        }
        vec3 c = texture2D(tDiffuse, uv).rgb;
        if (kabur > 0.01) {                                  // tepi layar kabur ke arah titik hilang jalan
          vec2 ph = vec2(0.5, mix(0.5, clamp(cakrawala, 0.25, 0.75), 0.7)), a = uv - ph;
          float jr = length((uv - 0.5) * vec2(min(nisbah, 1.5), 1.0)), kb = kabur * smoothstep(0.3, 0.85, jr) * 0.085;
          if (kb > 0.0004) {
            vec3 s = c; float g = h1(vUv * 613.0 + fract(waktu));
            for (int i = 1; i < 10; i++) s += min(texture2D(tDiffuse, uv - a * kb * (float(i) + g - 0.5) / 9.0).rgb, vec3(4.0));
            c = s / 10.0;
          }
        }
        if (pancar * surya.z > 0.01) {                       // cahaya matahari menembus sela-sela benda
          vec2 d = (surya.xy - uv) / 26.0, p = uv + d * h1(uv * 917.0 + fract(waktu));
          vec3 s = vec3(0.0); float w = 1.0;
          for (int i = 0; i < 26; i++) {
            vec3 t = texture2D(tDiffuse, clamp(p, 0.001, 0.999)).rgb;
            float dekat = smoothstep(0.55, 0.0, length((p - surya.xy) * vec2(nisbah, 1.0)));
            s += t * smoothstep(0.62, 1.5, lum(t)) * w * dekat; w *= 0.955; p += d;
          }
          c += min(s / 26.0, vec3(2.0)) * warnaSurya * pancar * surya.z;
        }
        // ACES: gulungan terang dan gelap seperti film. Sebagian rona asli dipertahankan supaya warna anime tidak pudar
        vec3 x = max(c * eksposur, 0.0), a1 = clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
        float mx = max(x.r, max(x.g, x.b)), m2 = (mx * (2.51 * mx + 0.03)) / (mx * (2.43 * mx + 0.59) + 0.14);
        c = mix(a1, x * (min(m2, 1.0) / max(mx, 0.0001)), 0.35 * (1.0 - smoothstep(0.8, 3.0, mx)));
        // color grading: warna terpisah untuk bayangan, tengah, dan terang
        float l = lum(c);
        c *= mix(mix(bayang, tengah, smoothstep(0.0, 0.28, l)), terang, smoothstep(0.35, 0.95, l));
        c = mix(vec3(lum(c)), c, jenuh);
        vec3 g = pow(max(c, 0.0), vec3(1.0 / 2.2));
        g = mix(vec3(0.5), g, kontras);
        vec2 v = (vUv - 0.5) * vec2(min(nisbah, 1.3), 1.0);
        g *= 1.0 - vinyet * smoothstep(0.25, 0.95, length(v));
        g += (h1(vUv * 731.0 + fract(waktu * 3.7)) - 0.5) * 0.014;
        gl_FragColor = vec4(clamp(g, 0.0, 1.0), 1.0);
      }`,
  });
  const v = new THREE.Vector3(), u = lapis.uniforms;
  lapis.pakaiTema = (t) => {
    const a = t.akhir;
    u.bayang.value.set(...a.bayang); u.tengah.value.set(...a.tengah); u.terang.value.set(...a.terang);
    u.jenuh.value = a.jenuh; u.kontras.value = a.kontras; u.vinyet.value = a.vinyet; u.pancar.value = a.pancar;
    u.eksposur.value = t.eksposur; u.panas.value = t.cuaca.panas; u.warnaSurya.value.set(...t.matahari.sinar);
  };
  lapis.perbarui = (kamera, arah, waktu) => {
    v.copy(kamera.position).addScaledVector(arah, 500).project(kamera);
    const depan = v.z < 1 && kamera.getWorldDirection(new THREE.Vector3()).dot(arah) > 0;
    u.surya.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5, depan ? THREE.MathUtils.smoothstep(1.7 - Math.max(Math.abs(v.x), Math.abs(v.y)), 0, 0.7) : 0);
    // letak garis cakrawala di layar, untuk getaran hawa panas
    kamera.getWorldDirection(v); v.y = 0; v.normalize().multiplyScalar(400).add(kamera.position).project(kamera);
    u.cakrawala.value = v.y * 0.5 + 0.5; u.waktu.value = waktu % 100; u.nisbah.value = kamera.aspect;
  };
  return lapis;
}
